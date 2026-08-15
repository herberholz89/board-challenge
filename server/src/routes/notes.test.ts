import { createServer, type Server } from "node:http";
import express from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  board: {
    findUnique: vi.fn(),
  },
  note: {
    create: vi.fn(),
    delete: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    updateMany: vi.fn(),
  },
}));

vi.mock("../db/prisma", () => ({
  prisma: prismaMock,
}));

import { NoopBoardEventsPublisher } from "../realtime/noopBoardEventsPublisher";
import { createNotesRouter } from "./notes";

describe("notes router", () => {
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    vi.clearAllMocks();

    const app = express();
    app.use(express.json());
    app.use(
      "/api/boards",
      createNotesRouter({
        boardEventsPublisher: new NoopBoardEventsPublisher(),
      }),
    );

    server = createServer(app);

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("Unable to determine test server address.");
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  });

  it("returns 409 with the latest note when the expected version is stale", async () => {
    prismaMock.note.findFirst.mockResolvedValue({
      id: "note-1",
      boardId: "board-1",
      text: "Current note",
      color: "yellow",
      x: 20,
      y: 40,
      version: 4,
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    });

    const response = await fetch(`${baseUrl}/api/boards/board-1/notes/note-1`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expectedVersion: 3,
        text: "Conflicting edit",
      }),
    });

    const payload = (await response.json()) as {
      error: { code: string; message: string };
      note: { id: string; version: number; text: string };
    };

    expect(response.status).toBe(409);
    expect(payload.error.code).toBe("NOTE_VERSION_CONFLICT");
    expect(payload.note).toMatchObject({
      id: "note-1",
      version: 4,
      text: "Current note",
    });
    expect(prismaMock.note.updateMany).not.toHaveBeenCalled();
  });

  it("deletes a note and returns the deleted note id", async () => {
    prismaMock.note.findFirst.mockResolvedValue({
      id: "note-2",
      boardId: "board-1",
      text: "Delete me",
      color: "pink",
      x: 10,
      y: 20,
      version: 1,
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    });
    prismaMock.note.delete.mockResolvedValue({
      id: "note-2",
    });

    const response = await fetch(`${baseUrl}/api/boards/board-1/notes/note-2`, {
      method: "DELETE",
    });

    const payload = (await response.json()) as {
      deletedNoteId: string;
    };

    expect(response.status).toBe(200);
    expect(payload.deletedNoteId).toBe("note-2");
    expect(prismaMock.note.delete).toHaveBeenCalledWith({
      where: {
        id: "note-2",
      },
    });
  });
});
