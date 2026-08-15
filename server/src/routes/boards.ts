import { Router } from "express";
import type { Request, Response } from "express";
import type {
  CreateBoardResponse,
  GetBoardResponse,
  NotImplementedResponse,
} from "../contracts/api";
import type { BoardEventsPublisher } from "../realtime/boardEventsPublisher";
import { sendNotImplemented } from "./notImplemented";

type CreateBoardsRouterDependencies = {
  boardEventsPublisher: BoardEventsPublisher;
};

type BoardRouteParams = {
  boardId: string;
};

export function createBoardsRouter({
  boardEventsPublisher,
}: CreateBoardsRouterDependencies) {
  const boardsRouter = Router();

  boardsRouter.post(
    "/",
    async (
      _request: Request,
      response: Response<CreateBoardResponse | NotImplementedResponse>,
    ) => {
      await boardEventsPublisher.publish({
        type: "board.create.requested",
        occurredAt: new Date().toISOString(),
      });

      sendNotImplemented(
        response,
        "POST /api/boards",
        "Create board handler placeholder",
      );
    },
  );

  boardsRouter.get(
    "/:boardId",
    (
      request: Request<BoardRouteParams>,
      response: Response<GetBoardResponse | NotImplementedResponse>,
    ) => {
      void request.params.boardId;
      sendNotImplemented(
        response,
        "GET /api/boards/:boardId",
        "Get board handler placeholder",
      );
    },
  );

  return boardsRouter;
}
