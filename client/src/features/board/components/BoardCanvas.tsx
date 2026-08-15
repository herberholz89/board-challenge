import { useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { apiConfig } from "../../../lib/api/config";

type NoteColor = "yellow" | "blue" | "green" | "pink";

type BoardNote = {
  id: string;
  boardId: string;
  text: string;
  color: NoteColor;
  x: number;
  y: number;
  version: number;
  createdAt: string;
  updatedAt: string;
};

type BoardCanvasProps = {
  boardId: string;
};

const NOTE_COLORS: NoteColor[] = ["yellow", "blue", "green", "pink"];

const NOTE_COLOR_MAP: Record<NoteColor, string> = {
  yellow: "#fef08a",
  blue: "#bfdbfe",
  green: "#bbf7d0",
  pink: "#fbcfe8",
};

function readBoardNotes(payload: { board?: { notes?: BoardNote[] } }) {
  return payload.board?.notes ?? [];
}

export function BoardCanvas({ boardId }: BoardCanvasProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ noteId: string; offsetX: number; offsetY: number } | null>(null);
  const draggingNoteRef = useRef<{ noteId: string; x: number; y: number } | null>(null);
  const [notes, setNotes] = useState<BoardNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBoardNotes = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${apiConfig.baseUrl}/boards/${boardId}`);
      const payload = (await response.json()) as { board?: { notes?: BoardNote[] } };

      if (!response.ok || !payload.board) {
        throw new Error("Unable to load board notes.");
      }

      setNotes(readBoardNotes(payload));
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to load board notes.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBoardNotes();
  }, [boardId]);

  const persistNoteUpdate = async (
    note: BoardNote,
    partial: Partial<Pick<BoardNote, "text" | "color" | "x" | "y">>,
  ) => {
    const response = await fetch(`${apiConfig.baseUrl}/boards/${boardId}/notes/${note.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...partial,
        expectedVersion: note.version,
      }),
    });

    const payload = (await response.json()) as { note?: BoardNote } | { error?: { message?: string } };

    if (!response.ok || !payload || !("note" in payload) || !payload.note) {
      const message = "error" in payload && payload.error?.message ? payload.error.message : "Unable to update note.";
      throw new Error(message);
    }

    return payload.note;
  };

  const getNoteById = (noteId: string) =>
    notes.find((candidateNote) => candidateNote.id === noteId);

  const addNoteAt = async (x: number, y: number) => {
    const response = await fetch(`${apiConfig.baseUrl}/boards/${boardId}/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: "New note",
        color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
        x,
        y,
      }),
    });

    const payload = (await response.json()) as { note?: BoardNote } | { error?: { message?: string } };

    if (!response.ok || !payload || !("note" in payload) || !payload.note) {
      const message = "error" in payload && payload.error?.message ? payload.error.message : "Unable to create note.";
      throw new Error(message);
    }

    setNotes((currentNotes) => [...currentNotes, payload.note!]);
  };

  const handleCanvasClick = async (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest(".sticky-note")) {
      return;
    }

    const canvasRect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, event.clientX - canvasRect.left - 70);
    const y = Math.max(0, event.clientY - canvasRect.top - 55);

    try {
      await addNoteAt(Math.round(x), Math.round(y));
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to create note.",
      );
    }
  };

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    note: BoardNote,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const canvasRect = canvasRef.current?.getBoundingClientRect();
    if (!canvasRect) {
      return;
    }

    dragOffsetRef.current = {
      noteId: note.id,
      offsetX: event.clientX - canvasRect.left - note.x,
      offsetY: event.clientY - canvasRect.top - note.y,
    };
    draggingNoteRef.current = { noteId: note.id, x: note.x, y: note.y };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!dragOffsetRef.current || !canvasRef.current) {
        return;
      }

      const nextCanvasRect = canvasRef.current.getBoundingClientRect();
      const x = Math.max(0, moveEvent.clientX - nextCanvasRect.left - dragOffsetRef.current.offsetX);
      const y = Math.max(0, moveEvent.clientY - nextCanvasRect.top - dragOffsetRef.current.offsetY);

      draggingNoteRef.current = { noteId: dragOffsetRef.current.noteId, x, y };

      setNotes((currentNotes) =>
        currentNotes.map((currentNote) =>
          currentNote.id === dragOffsetRef.current?.noteId
            ? { ...currentNote, x, y }
            : currentNote,
        ),
      );
    };

    const handlePointerUp = async () => {
      const activeMove = draggingNoteRef.current;
      if (!activeMove) {
        return;
      }

      try {
        const currentNote = getNoteById(activeMove.noteId);
        if (!currentNote) {
          throw new Error("Unable to locate note for move update.");
        }

        const updatedNote = await persistNoteUpdate(currentNote, {
          x: activeMove.x,
          y: activeMove.y,
        });

        setNotes((currentNotes) =>
          currentNotes.map((currentNote) =>
            currentNote.id === updatedNote.id ? updatedNote : currentNote,
          ),
        );
      } catch (caughtError) {
        setError(
          caughtError instanceof Error ? caughtError.message : "Unable to move note.",
        );
      } finally {
        dragOffsetRef.current = null;
        draggingNoteRef.current = null;
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp, { once: true });
  };

  const handleNoteTextChange = async (noteId: string, value: string) => {
    setNotes((currentNotes) =>
      currentNotes.map((currentNote) =>
        currentNote.id === noteId ? { ...currentNote, text: value } : currentNote,
      ),
    );

    try {
      const currentNote = getNoteById(noteId);
      if (!currentNote) {
        throw new Error("Unable to locate note for text update.");
      }

      const updatedNote = await persistNoteUpdate(currentNote, { text: value });

      setNotes((currentNotes) =>
        currentNotes.map((currentNoteState) =>
          currentNoteState.id === updatedNote.id ? updatedNote : currentNoteState,
        ),
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to update note text.",
      );
    }
  };

  const handleColorChange = async (noteId: string, color: NoteColor) => {
    setNotes((currentNotes) =>
      currentNotes.map((currentNote) =>
        currentNote.id === noteId ? { ...currentNote, color } : currentNote,
      ),
    );

    try {
      const currentNote = getNoteById(noteId);
      if (!currentNote) {
        throw new Error("Unable to locate note for color update.");
      }

      const updatedNote = await persistNoteUpdate(currentNote, { color });

      setNotes((currentNotes) =>
        currentNotes.map((currentNoteState) =>
          currentNoteState.id === updatedNote.id ? updatedNote : currentNoteState,
        ),
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to update note color.",
      );
    }
  };

  return (
    <section className="board-canvas" ref={canvasRef} onClick={handleCanvasClick}>
      <div className="board-canvas-header">
        <h2>Board: {boardId}</h2>
        <span>{notes.length} note{notes.length === 1 ? "" : "s"}</span>
      </div>

      {isLoading ? <p>Loading notes…</p> : null}
      {error ? <p role="alert">{error}</p> : null}

      {notes.map((note) => (
        <div
          key={note.id}
          className="sticky-note"
          style={{
            left: `${note.x}px`,
            top: `${note.y}px`,
            backgroundColor: NOTE_COLOR_MAP[note.color],
          }}
          onPointerDown={(event) => handlePointerDown(event, note)}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="sticky-note-header">
            <select
              value={note.color}
              aria-label={`Color for note ${note.id}`}
              onChange={(event) => handleColorChange(note.id, event.target.value as NoteColor)}
              onPointerDown={(event) => event.stopPropagation()}
            >
              {NOTE_COLORS.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={note.text}
            onChange={(event) => handleNoteTextChange(note.id, event.target.value)}
            onPointerDown={(event) => event.stopPropagation()}
          />
        </div>
      ))}
    </section>
  );
}
