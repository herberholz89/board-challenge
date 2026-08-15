import { Router } from "express";
import type { Request, Response } from "express";
import { env } from "../config/env";
import type {
  BoardErrorResponse,
  BoardNote,
  CreateBoardRequest,
  CreateBoardResponse,
  GetBoardResponse,
} from "../contracts/api";
import { prisma } from "../db/prisma";
import type { BoardEventsPublisher } from "../realtime/boardEventsPublisher";
import { buildBoardShareUrl, createBoard } from "../services/boardService";

type CreateBoardsRouterDependencies = {
  boardEventsPublisher: BoardEventsPublisher;
};

type BoardRouteParams = {
  boardId: string;
};

function serializeBoard(board: {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  notes: Array<{
    id: string;
    boardId: string;
    text: string;
    color: string;
    x: number;
    y: number;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }>;
}) {
  return {
    id: board.id,
    createdAt: board.createdAt.toISOString(),
    updatedAt: board.updatedAt.toISOString(),
    shareUrl: buildBoardShareUrl(board.id, env.clientOrigin),
    notes: board.notes.map((note) => ({
      id: note.id,
      boardId: note.boardId,
      text: note.text,
      color: note.color as BoardNote["color"],
      x: Number(note.x),
      y: Number(note.y),
      version: note.version,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    })),
  };
}

export function createBoardsRouter({
  boardEventsPublisher,
}: CreateBoardsRouterDependencies) {
  const boardsRouter = Router();

  boardsRouter.post(
    "/",
    async (
      request: Request<{}, CreateBoardResponse | BoardErrorResponse, CreateBoardRequest>,
      response: Response<CreateBoardResponse | BoardErrorResponse>,
    ) => {
      try {
        if (request.body && typeof request.body !== "object") {
          throw new Error("Request body must be an object.");
        }

        if (
          request.body?.title !== undefined &&
          (typeof request.body.title !== "string" || request.body.title.trim().length === 0)
        ) {
          throw new Error("Board title must be a non-empty string when provided.");
        }

        await boardEventsPublisher.publish({
          type: "board.create.requested",
          occurredAt: new Date().toISOString(),
        });

        const result = await createBoard({
          boardRepository: prisma.board,
          clientOrigin: env.clientOrigin,
        });

        return response.status(201).json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to create board.";

        return response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message,
          },
        });
      }
    },
  );

  boardsRouter.get(
    "/:boardId",
    async (
      request: Request<BoardRouteParams>,
      response: Response<GetBoardResponse | BoardErrorResponse>,
    ) => {
      const board = await prisma.board.findUnique({
        where: { id: request.params.boardId },
        include: { notes: true },
      });

      if (!board) {
        return response.status(404).json({
          error: {
            code: "BOARD_NOT_FOUND",
            message: `Board "${request.params.boardId}" was not found.`,
          },
        });
      }

      return response.status(200).json({
        board: serializeBoard(board),
      });
    },
  );

  return boardsRouter;
}
