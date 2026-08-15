import { describe, expect, it } from "vitest";
import { buildBoardShareUrl, createBoard } from "./boardService";

describe("board service", () => {
  it("builds a shareable board URL from a client origin and board id", () => {
    expect(buildBoardShareUrl("board_123", "http://localhost:5173")).toBe(
      "http://localhost:5173/boards/board_123",
    );

    expect(buildBoardShareUrl("board_456", "http://localhost:5173/")).toBe(
      "http://localhost:5173/boards/board_456",
    );
  });

  it("creates a board payload with the share URL and empty note list", async () => {
    const result = await createBoard({
      boardRepository: {
        create: async () => ({
          id: "board_123",
          createdAt: new Date("2024-01-01T00:00:00.000Z"),
          updatedAt: new Date("2024-01-01T00:00:00.000Z"),
        }),
      },
      clientOrigin: "http://localhost:5173",
    });

    expect(result.board).toEqual({
      id: "board_123",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
      shareUrl: "http://localhost:5173/boards/board_123",
      notes: [],
    });
  });
});
