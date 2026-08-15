export type NoteColor = "yellow" | "blue" | "green" | "pink";

export type BoardNote = {
  id: string;
  boardId: string;
  text: string;
  color: NoteColor;
  x: number;
  y: number;
  createdAt: string;
  updatedAt: string;
};

export type BoardPayload = {
  id: string;
  createdAt: string;
  updatedAt: string;
  shareUrl: string;
  notes: BoardNote[];
};

export type BoardErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

export type CreateBoardRequest = {
  title?: string;
};

export type CreateBoardResponse = {
  board: BoardPayload;
};

export type GetBoardResponse = {
  board: BoardPayload;
};

export type CreateNoteRequest = {
  text: string;
  color: NoteColor;
  x: number;
  y: number;
};

export type CreateNoteResponse = {
  note: BoardNote;
};

export type UpdateNoteRequest = Partial<
  Pick<CreateNoteRequest, "text" | "color" | "x" | "y">
>;

export type UpdateNoteResponse = {
  note: BoardNote;
};

export type NotImplementedResponse = {
  error: {
    code: "NOT_IMPLEMENTED";
    message: string;
    endpoint: string;
  };
};
