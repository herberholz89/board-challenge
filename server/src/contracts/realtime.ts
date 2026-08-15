import type { BoardNote } from "./api";

export type BoardCreateRequestedEvent = {
  type: "board.create.requested";
  occurredAt: string;
};

export type NoteCreateRequestedEvent = {
  type: "note.create.requested";
  boardId: string;
  occurredAt: string;
};

export type NoteUpdateRequestedEvent = {
  type: "note.update.requested";
  boardId: string;
  noteId: string;
  occurredAt: string;
};

export type ParticipantJoinedEvent = {
  type: "presence.participant.joined";
  boardId: string;
  participantId: string;
  connectedCount: number;
  occurredAt: string;
};

export type ParticipantLeftEvent = {
  type: "presence.participant.left";
  boardId: string;
  participantId: string;
  connectedCount: number;
  occurredAt: string;
};

export type PresenceSnapshotEvent = {
  type: "presence.snapshot";
  boardId: string;
  participants: Array<{
    participantId: string;
  }>;
  connectedCount: number;
  occurredAt: string;
};

export type CursorMovedEvent = {
  type: "presence.cursor.moved";
  boardId: string;
  participantId: string;
  x: number;
  y: number;
  occurredAt: string;
};

export type NoteDragStateEvent = {
  type: "note.drag.state.changed";
  boardId: string;
  noteId: string;
  participantId: string;
  isDragging: boolean;
  x: number;
  y: number;
  occurredAt: string;
};

export type NoteCreatedEvent = {
  type: "note.created";
  boardId: string;
  note: BoardNote;
  occurredAt: string;
};

export type NoteUpdatedEvent = {
  type: "note.updated";
  boardId: string;
  note: BoardNote;
  occurredAt: string;
};

export type NoteDeletedEvent = {
  type: "note.deleted";
  boardId: string;
  noteId: string;
  occurredAt: string;
};

export type BoardRealtimeEvent =
  | BoardCreateRequestedEvent
  | NoteCreateRequestedEvent
  | NoteUpdateRequestedEvent
  | ParticipantJoinedEvent
  | ParticipantLeftEvent
  | PresenceSnapshotEvent
  | CursorMovedEvent
  | NoteDragStateEvent
  | NoteCreatedEvent
  | NoteUpdatedEvent
  | NoteDeletedEvent;
