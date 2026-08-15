import { createServer, type Server } from "node:http";
import { WebSocket } from "ws";
import { afterEach, describe, expect, it } from "vitest";
import type { BoardNote } from "../contracts/api";
import { BoardRealtimeTransport } from "./boardRealtimeTransport";

type ParsedRealtimeMessage =
  | {
      type: "presence.snapshot";
      boardId: string;
      connectedCount: number;
      participants: Array<{ participantId: string }>;
    }
  | {
      type: "presence.participant.joined";
      boardId: string;
      connectedCount: number;
      participantId: string;
    }
  | {
      type: "note.updated";
      boardId: string;
      note: BoardNote;
    }
  | {
      type: "note.deleted";
      boardId: string;
      noteId: string;
    };

function waitForOpen(socket: WebSocket) {
  return new Promise<void>((resolve) => {
    socket.once("open", () => resolve());
  });
}

function createMessageCollector(socket: WebSocket) {
  const messages: ParsedRealtimeMessage[] = [];

  socket.on("message", (rawMessage: Buffer) => {
    messages.push(JSON.parse(rawMessage.toString()) as ParsedRealtimeMessage);
  });

  return messages;
}

function waitForMessage<TMessage extends ParsedRealtimeMessage>(
  messages: ParsedRealtimeMessage[],
  predicate: (message: ParsedRealtimeMessage) => message is TMessage,
) {
  return new Promise<TMessage>((resolve) => {
    const timer = setInterval(() => {
      const matchingMessage = messages.find(predicate);

      if (!matchingMessage) {
        return;
      }

      clearInterval(timer);
      resolve(matchingMessage);
    }, 10);
  });
}

describe("BoardRealtimeTransport", () => {
  let server: Server | undefined;
  let transport: BoardRealtimeTransport | undefined;

  afterEach(async () => {
    transport?.dispose();

    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }
  });

  it("broadcasts presence and note updates to clients connected to the same board", async () => {
    transport = new BoardRealtimeTransport();
    server = createServer((_request, response) => {
      response.statusCode = 200;
      response.end("ok");
    });
    transport.attach(server);

    await new Promise<void>((resolve) => {
      server?.listen(0, "127.0.0.1", () => resolve());
    });

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("Unable to resolve realtime test server address.");
    }

    const firstClient = new WebSocket(
      `ws://127.0.0.1:${address.port}/ws?boardId=board-1&participantId=alpha`,
    );
    const firstClientMessages = createMessageCollector(firstClient);
    await waitForOpen(firstClient);
    const firstSnapshot = await waitForMessage(
      firstClientMessages,
      (message): message is Extract<ParsedRealtimeMessage, { type: "presence.snapshot" }> =>
        message.type === "presence.snapshot",
    );

    expect(firstSnapshot.connectedCount).toBe(1);
    expect(firstSnapshot.participants).toEqual([{ participantId: "alpha" }]);

    const joinedPromise = waitForMessage(
      firstClientMessages,
      (
        message,
      ): message is Extract<ParsedRealtimeMessage, { type: "presence.participant.joined" }> =>
        message.type === "presence.participant.joined",
    );

    const secondClient = new WebSocket(
      `ws://127.0.0.1:${address.port}/ws?boardId=board-1&participantId=beta`,
    );
    const secondClientMessages = createMessageCollector(secondClient);
    await waitForOpen(secondClient);

    const secondSnapshot = await waitForMessage(
      secondClientMessages,
      (message): message is Extract<ParsedRealtimeMessage, { type: "presence.snapshot" }> =>
        message.type === "presence.snapshot",
    );
    const joinedEvent = await joinedPromise;

    expect(secondSnapshot.connectedCount).toBe(2);
    expect(joinedEvent.connectedCount).toBe(2);
    expect(joinedEvent.participantId).toBe("beta");

    const updatedNoteMessagePromise = waitForMessage(
      secondClientMessages,
      (message): message is Extract<ParsedRealtimeMessage, { type: "note.updated" }> =>
        message.type === "note.updated",
    );

    await transport.publish({
      type: "note.updated",
      boardId: "board-1",
      note: {
        id: "note-1",
        boardId: "board-1",
        text: "Remote change",
        color: "yellow",
        x: 10,
        y: 15,
        version: 2,
        createdAt: "2024-01-01T00:00:00.000Z",
        updatedAt: "2024-01-01T00:00:01.000Z",
      },
      occurredAt: new Date().toISOString(),
    });

    const updatedNoteMessage = await updatedNoteMessagePromise;

    expect(updatedNoteMessage.note).toMatchObject({
      id: "note-1",
      text: "Remote change",
      version: 2,
    });

    const deletedNoteMessagePromise = waitForMessage(
      secondClientMessages,
      (message): message is Extract<ParsedRealtimeMessage, { type: "note.deleted" }> =>
        message.type === "note.deleted",
    );

    await transport.publish({
      type: "note.deleted",
      boardId: "board-1",
      noteId: "note-1",
      occurredAt: new Date().toISOString(),
    });

    const deletedNoteMessage = await deletedNoteMessagePromise;

    expect(deletedNoteMessage.noteId).toBe("note-1");

    firstClient.close();
    secondClient.close();
  });
});
