import { Router } from "express";
import type { Request, Response } from "express";
import type {
  BoardErrorResponse,
  BoardNote,
  CreateNoteRequest,
  CreateNoteResponse,
  DeleteNoteResponse,
  NoteConflictResponse,
  UpdateNoteRequest,
  UpdateNoteResponse,
} from "../contracts/api";
import { prisma } from "../db/prisma";
import type { BoardEventsPublisher } from "../realtime/boardEventsPublisher";
import { normalizeNoteInput, normalizeNoteUpdateInput } from "../services/noteService";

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

function serializeNote(note: {
  id: string;
  boardId: string;
  text: string;
  color: string;
  x: number;
  y: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: note.id,
    boardId: note.boardId,
    text: note.text,
    color: note.color as BoardNote["color"],
    x: Number(note.x),
    y: Number(note.y),
    version: note.version,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

export function createNotesRouter({
  boardEventsPublisher,
}: CreateNotesRouterDependencies) {
  const notesRouter = Router();

  notesRouter.post(
    "/:boardId/notes",
    async (
      request: Request<CreateNoteParams, CreateNoteResponse | BoardErrorResponse, CreateNoteRequest>,
      response: Response<CreateNoteResponse | BoardErrorResponse>,
    ) => {
      try {
        const normalized = normalizeNoteInput(request.body ?? {});
        const board = await prisma.board.findUnique({
          where: { id: request.params.boardId },
          select: { id: true },
        });

        if (!board) {
          return response.status(404).json({
            error: {
              code: "BOARD_NOT_FOUND",
              message: `Board "${request.params.boardId}" was not found.`,
            },
          });
        }

        const note = await prisma.note.create({
          data: {
            boardId: request.params.boardId,
            text: normalized.text,
            color: normalized.color,
            x: normalized.x,
            y: normalized.y,
          },
        });

        const serializedNote = serializeNote(note);

        await boardEventsPublisher.publish({
          type: "note.created",
          boardId: request.params.boardId,
          note: serializedNote,
          occurredAt: new Date().toISOString(),
        });

        return response.status(201).json({ note: serializedNote });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to create note.";

        return response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message,
          },
        });
      }
    },
  );

  notesRouter.patch(
    "/:boardId/notes/:noteId",
    async (
      request: Request<
        UpdateNoteParams,
        UpdateNoteResponse | NoteConflictResponse | BoardErrorResponse,
        UpdateNoteRequest
      >,
      response: Response<UpdateNoteResponse | NoteConflictResponse | BoardErrorResponse>,
    ) => {
      try {
        const { expectedVersion, updates } = normalizeNoteUpdateInput(request.body ?? {});

        if (Object.keys(updates).length === 0) {
          throw new Error("At least one note field must be provided.");
        }

        const note = await prisma.note.findFirst({
          where: {
            id: request.params.noteId,
            boardId: request.params.boardId,
          },
        });

        if (!note) {
          return response.status(404).json({
            error: {
              code: "NOTE_NOT_FOUND",
              message: `Note "${request.params.noteId}" was not found on board "${request.params.boardId}".`,
            },
          });
        }

        if (note.version !== expectedVersion) {
          return response.status(409).json({
            error: {
              code: "NOTE_VERSION_CONFLICT",
              message: `Note "${request.params.noteId}" has changed since version ${expectedVersion}.`,
            },
            note: serializeNote(note),
          });
        }

        const updateResult = await prisma.note.updateMany({
          where: {
            id: request.params.noteId,
            boardId: request.params.boardId,
            version: expectedVersion,
          },
          data: {
            ...updates,
            version: {
              increment: 1,
            },
          },
        });

        if (updateResult.count === 0) {
          const currentNote = await prisma.note.findFirst({
            where: {
              id: request.params.noteId,
              boardId: request.params.boardId,
            },
          });

          if (!currentNote) {
            return response.status(404).json({
              error: {
                code: "NOTE_NOT_FOUND",
                message: `Note "${request.params.noteId}" was not found on board "${request.params.boardId}".`,
              },
            });
          }

          return response.status(409).json({
            error: {
              code: "NOTE_VERSION_CONFLICT",
              message: `Note "${request.params.noteId}" changed before the update could be applied.`,
            },
            note: serializeNote(currentNote),
          });
        }

        const updatedNote = await prisma.note.findUnique({
          where: { id: request.params.noteId },
        });

        if (!updatedNote) {
          return response.status(404).json({
            error: {
              code: "NOTE_NOT_FOUND",
              message: `Note "${request.params.noteId}" was not found on board "${request.params.boardId}".`,
            },
          });
        }

        const serializedNote = serializeNote(updatedNote);

        await boardEventsPublisher.publish({
          type: "note.updated",
          boardId: request.params.boardId,
          note: serializedNote,
          occurredAt: new Date().toISOString(),
        });

        return response.status(200).json({ note: serializedNote });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to update note.";

        return response.status(400).json({
          error: {
            code: "INVALID_REQUEST",
            message,
          },
        });
      }
    },
  );

  notesRouter.delete(
    "/:boardId/notes/:noteId",
    async (
      request: Request<UpdateNoteParams, DeleteNoteResponse | BoardErrorResponse>,
      response: Response<DeleteNoteResponse | BoardErrorResponse>,
    ) => {
      const note = await prisma.note.findFirst({
        where: {
          id: request.params.noteId,
          boardId: request.params.boardId,
        },
      });

      if (!note) {
        return response.status(404).json({
          error: {
            code: "NOTE_NOT_FOUND",
            message: `Note "${request.params.noteId}" was not found on board "${request.params.boardId}".`,
          },
        });
      }

      await prisma.note.delete({
        where: {
          id: request.params.noteId,
        },
      });

      await boardEventsPublisher.publish({
        type: "note.deleted",
        boardId: request.params.boardId,
        noteId: request.params.noteId,
        occurredAt: new Date().toISOString(),
      });

      return response.status(200).json({
        deletedNoteId: request.params.noteId,
      });
    },
  );

  return notesRouter;
}
