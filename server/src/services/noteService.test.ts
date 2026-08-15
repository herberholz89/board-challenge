import { describe, expect, it } from "vitest";
import { normalizeNoteInput, normalizeNotePatchInput } from "./noteService";

describe("note service", () => {
  it("normalizes note creation input and keeps numeric canvas coordinates", () => {
    expect(
      normalizeNoteInput({
        text: "  brainstorm  ",
        color: "green",
        x: 120,
        y: 250,
      }),
    ).toEqual({
      text: "brainstorm",
      color: "green",
      x: 120,
      y: 250,
    });
  });

  it("validates partial note updates without allowing invalid content", () => {
    expect(
      normalizeNotePatchInput({
        text: "updated note",
        x: 20.5,
        y: 40,
      }),
    ).toEqual({
      text: "updated note",
      x: 20.5,
      y: 40,
    });

    expect(() =>
      normalizeNotePatchInput({
        color: "orange",
      }),
    ).toThrow("Note color must be one of: yellow, blue, green, pink.");
  });
});
