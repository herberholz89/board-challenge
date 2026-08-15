import { Router } from "express";
import type { Request, Response } from "express";
import type {
  CreateNoteRequest,
  CreateNoteResponse,
  NotImplementedResponse,
  UpdateNoteRequest,
  UpdateNoteResponse,
} from "../contracts/api";
import type { BoardEventsPublisher } from "../realtime/boardEventsPublisher";
import { sendNotImplemented } from "./notImplemented";

type CreateNotesRouterDependencies = {
  boardEventsPublisher: BoardEventsPublisher;
};

type CreateNoteParams = {
  boardId: string;
};

type UpdateNoteParams = {
  boardId: string;
  noteId: string;
};

export function createNotesRouter({
  boardEventsPublisher,
}: CreateNotesRouterDependencies) {
  const notesRouter = Router();

  notesRouter.post(
    "/:boardId/notes",
    async (
      request: Request<
        CreateNoteParams,
        CreateNoteResponse | NotImplementedResponse,
        CreateNoteRequest
      >,
      response: Response<CreateNoteResponse | NotImplementedResponse>,
    ) => {
      void request.body;
      await boardEventsPublisher.publish({
        type: "note.create.requested",
        boardId: request.params.boardId,
        occurredAt: new Date().toISOString(),
      });

      sendNotImplemented(
        response,
        "POST /api/boards/:boardId/notes",
        "Create note handler placeholder",
      );
    },
  );

  notesRouter.patch(
    "/:boardId/notes/:noteId",
    async (
      request: Request<
        UpdateNoteParams,
        UpdateNoteResponse | NotImplementedResponse,
        UpdateNoteRequest
      >,
      response: Response<UpdateNoteResponse | NotImplementedResponse>,
    ) => {
      void request.body;
      await boardEventsPublisher.publish({
        type: "note.update.requested",
        boardId: request.params.boardId,
        noteId: request.params.noteId,
        occurredAt: new Date().toISOString(),
      });

      sendNotImplemented(
        response,
        "PATCH /api/boards/:boardId/notes/:noteId",
        "Update note handler placeholder",
      );
    },
  );

  return notesRouter;
}
