import { randomUUID } from "node:crypto";
import type { IncomingMessage, Server as HttpServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import type { BoardRealtimeEvent, CursorMovedEvent, NoteDragStateEvent, PresenceSnapshotEvent } from "../contracts/realtime";
import type { BoardEventsPublisher } from "./boardEventsPublisher";

type ClientRealtimeMessage =
  | {
      type: "presence.cursor.moved";
      x: number;
      y: number;
    }
  | {
      type: "note.drag.state.changed";
      noteId: string;
      isDragging: boolean;
      x: number;
      y: number;
    };

type ConnectionRecord = {
  connectionId: string;
  boardId: string;
  participantId: string;
  socket: WebSocket;
  isAlive: boolean;
};

export class BoardRealtimeTransport implements BoardEventsPublisher {
  private readonly boardConnections = new Map<string, Map<string, ConnectionRecord>>();
  private readonly webSocketServer = new WebSocketServer({ noServer: true });
  private heartbeatTimer?: NodeJS.Timeout;

  constructor() {
    this.webSocketServer.on("connection", (socket, request) => {
      this.handleConnection(socket, request);
    });
  }

  attach(server: HttpServer) {
    server.on("upgrade", (request, socket, head) => {
      const requestUrl = this.getRequestUrl(request);

      if (!requestUrl || requestUrl.pathname !== "/ws") {
        socket.destroy();
        return;
      }

      this.webSocketServer.handleUpgrade(request, socket, head, (upgradedSocket) => {
        this.webSocketServer.emit("connection", upgradedSocket, request);
      });
    });

    this.startHeartbeat();
  }

  dispose() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = undefined;
    }

    for (const boardRoom of this.boardConnections.values()) {
      for (const connection of boardRoom.values()) {
        connection.socket.close();
      }
    }

    this.boardConnections.clear();
    this.webSocketServer.close();
  }

  async publish(event: BoardRealtimeEvent): Promise<void> {
    if (!("boardId" in event)) {
      return;
    }

    this.broadcast(event.boardId, event);
  }

  private handleConnection(socket: WebSocket, request: IncomingMessage) {
    const requestUrl = this.getRequestUrl(request);
    const boardId = requestUrl?.searchParams.get("boardId");

    if (!requestUrl || !boardId) {
      socket.close(1008, "boardId query parameter is required");
      return;
    }

    const participantId =
      requestUrl.searchParams.get("participantId")?.trim() || randomUUID();
    const connectionId = randomUUID();
    const connection: ConnectionRecord = {
      connectionId,
      boardId,
      participantId,
      socket,
      isAlive: true,
    };

    this.addConnection(connection);

    socket.on("pong", () => {
      connection.isAlive = true;
    });

    socket.on("message", (rawMessage) => {
      this.handleClientMessage(connection, rawMessage.toString());
    });

    socket.on("close", () => {
      this.removeConnection(connection);
    });

    socket.on("error", () => {
      this.removeConnection(connection);
    });

    this.send(socket, this.buildPresenceSnapshot(boardId));
    this.broadcast(
      boardId,
      {
        type: "presence.participant.joined",
        boardId,
        participantId,
        connectedCount: this.getBoardConnectionCount(boardId),
        occurredAt: new Date().toISOString(),
      },
      { excludeConnectionId: connectionId },
    );
  }

  private handleClientMessage(connection: ConnectionRecord, rawMessage: string) {
    let parsedMessage: unknown;

    try {
      parsedMessage = JSON.parse(rawMessage);
    } catch {
      return;
    }

    if (!parsedMessage || typeof parsedMessage !== "object" || !("type" in parsedMessage)) {
      return;
    }

    const clientMessage = parsedMessage as ClientRealtimeMessage;

    if (clientMessage.type === "presence.cursor.moved") {
      if (!this.isFiniteNumber(clientMessage.x) || !this.isFiniteNumber(clientMessage.y)) {
        return;
      }

      const event: CursorMovedEvent = {
        type: "presence.cursor.moved",
        boardId: connection.boardId,
        participantId: connection.participantId,
        x: clientMessage.x,
        y: clientMessage.y,
        occurredAt: new Date().toISOString(),
      };

      this.broadcast(connection.boardId, event, {
        excludeConnectionId: connection.connectionId,
      });
      return;
    }

    if (clientMessage.type === "note.drag.state.changed") {
      if (
        typeof clientMessage.noteId !== "string" ||
        !this.isFiniteNumber(clientMessage.x) ||
        !this.isFiniteNumber(clientMessage.y) ||
        typeof clientMessage.isDragging !== "boolean"
      ) {
        return;
      }

      const event: NoteDragStateEvent = {
        type: "note.drag.state.changed",
        boardId: connection.boardId,
        noteId: clientMessage.noteId,
        participantId: connection.participantId,
        isDragging: clientMessage.isDragging,
        x: clientMessage.x,
        y: clientMessage.y,
        occurredAt: new Date().toISOString(),
      };

      this.broadcast(connection.boardId, event, {
        excludeConnectionId: connection.connectionId,
      });
    }
  }

  private addConnection(connection: ConnectionRecord) {
    const boardRoom = this.boardConnections.get(connection.boardId) ?? new Map<string, ConnectionRecord>();
    boardRoom.set(connection.connectionId, connection);
    this.boardConnections.set(connection.boardId, boardRoom);
  }

  private removeConnection(connection: ConnectionRecord) {
    const boardRoom = this.boardConnections.get(connection.boardId);
    if (!boardRoom || !boardRoom.has(connection.connectionId)) {
      return;
    }

    boardRoom.delete(connection.connectionId);

    if (boardRoom.size === 0) {
      this.boardConnections.delete(connection.boardId);
    }

    this.broadcast(connection.boardId, {
      type: "presence.participant.left",
      boardId: connection.boardId,
      participantId: connection.participantId,
      connectedCount: this.getBoardConnectionCount(connection.boardId),
      occurredAt: new Date().toISOString(),
    });
  }

  private buildPresenceSnapshot(boardId: string): PresenceSnapshotEvent {
    const boardRoom = this.boardConnections.get(boardId);

    return {
      type: "presence.snapshot",
      boardId,
      participants: Array.from(boardRoom?.values() ?? []).map((connection) => ({
        participantId: connection.participantId,
      })),
      connectedCount: this.getBoardConnectionCount(boardId),
      occurredAt: new Date().toISOString(),
    };
  }

  private getBoardConnectionCount(boardId: string) {
    return this.boardConnections.get(boardId)?.size ?? 0;
  }

  private broadcast(
    boardId: string,
    event: BoardRealtimeEvent,
    options?: { excludeConnectionId?: string },
  ) {
    const boardRoom = this.boardConnections.get(boardId);

    if (!boardRoom) {
      return;
    }

    for (const connection of boardRoom.values()) {
      if (options?.excludeConnectionId === connection.connectionId) {
        continue;
      }

      this.send(connection.socket, event);
    }
  }

  private send(socket: WebSocket, event: BoardRealtimeEvent) {
    if (socket.readyState !== WebSocket.OPEN) {
      return;
    }

    socket.send(JSON.stringify(event));
  }

  private getRequestUrl(request: IncomingMessage) {
    if (!request.url || !request.headers.host) {
      return null;
    }

    return new URL(request.url, `http://${request.headers.host}`);
  }

  private startHeartbeat() {
    if (this.heartbeatTimer) {
      return;
    }

    this.heartbeatTimer = setInterval(() => {
      for (const boardRoom of this.boardConnections.values()) {
        for (const connection of boardRoom.values()) {
          if (!connection.isAlive) {
            connection.socket.terminate();
            this.removeConnection(connection);
            continue;
          }

          connection.isAlive = false;
          connection.socket.ping();
        }
      }
    }, 30_000);
  }

  private isFiniteNumber(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value);
  }
}
