export const NOTE_COLORS = ["yellow", "blue", "green", "pink"] as const;

export type NoteColor = (typeof NOTE_COLORS)[number];

export type NoteInput = {
  text?: unknown;
  color?: unknown;
  x?: unknown;
  y?: unknown;
};

export type NoteUpdateInput = NoteInput & {
  expectedVersion?: unknown;
};

export type NormalizedNoteInput = {
  text: string;
  color: NoteColor;
  x: number;
  y: number;
};

export type NormalizedNoteUpdateInput = {
  expectedVersion: number;
  updates: Partial<NormalizedNoteInput>;
};

export function normalizeNoteInput(input: NoteInput): NormalizedNoteInput {
  if (typeof input.text !== "string" || input.text.trim().length === 0) {
    throw new Error("Note text is required.");
  }

  if (
    typeof input.color !== "string" ||
    !NOTE_COLORS.includes(input.color as NoteColor)
  ) {
    throw new Error("Note color must be one of: yellow, blue, green, pink.");
  }

  if (typeof input.x !== "number" || typeof input.y !== "number") {
    throw new Error("Note x and y coordinates must be numbers.");
  }

  if (!Number.isFinite(input.x) || !Number.isFinite(input.y)) {
    throw new Error("Note coordinates must be finite numbers.");
  }

  return {
    text: input.text.trim(),
    color: input.color as NoteColor,
    x: input.x,
    y: input.y,
  };
}

export function normalizeNotePatchInput(input: Partial<NoteInput>): Partial<NormalizedNoteInput> {
  const next: Partial<NormalizedNoteInput> = {};

  if (input.text !== undefined) {
    if (typeof input.text !== "string" || input.text.trim().length === 0) {
      throw new Error("Note text cannot be empty.");
    }
    next.text = input.text.trim();
  }

  if (input.color !== undefined) {
    if (typeof input.color !== "string" || !NOTE_COLORS.includes(input.color as NoteColor)) {
      throw new Error("Note color must be one of: yellow, blue, green, pink.");
    }
    next.color = input.color as NoteColor;
  }

  if (input.x !== undefined) {
    if (typeof input.x !== "number" || !Number.isFinite(input.x)) {
      throw new Error("Note x coordinate must be a finite number.");
    }
    next.x = input.x;
  }

  if (input.y !== undefined) {
    if (typeof input.y !== "number" || !Number.isFinite(input.y)) {
      throw new Error("Note y coordinate must be a finite number.");
    }
    next.y = input.y;
  }

  return next;
}

export function normalizeNoteUpdateInput(
  input: Partial<NoteUpdateInput>,
): NormalizedNoteUpdateInput {
  if (
    typeof input.expectedVersion !== "number" ||
    !Number.isInteger(input.expectedVersion) ||
    input.expectedVersion < 0
  ) {
    throw new Error("expectedVersion must be a non-negative integer.");
  }

  return {
    expectedVersion: input.expectedVersion,
    updates: normalizeNotePatchInput(input),
  };
}
