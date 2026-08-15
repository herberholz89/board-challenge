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

export type BoardRealtimeEvent =
  | BoardCreateRequestedEvent
  | NoteCreateRequestedEvent
  | NoteUpdateRequestedEvent;
