import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BoardCanvas } from "../components/BoardCanvas";
import { apiConfig } from "../../../lib/api/config";

export function BoardPage() {
  const navigate = useNavigate();
  const { boardId = "new" } = useParams<{ boardId: string }>();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateBoard = async () => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await fetch(`${apiConfig.baseUrl}/boards`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      const payload = (await response.json()) as
        | { board?: { id?: string; shareUrl?: string } }
        | { error?: { message?: string } };

      if (!response.ok || !("board" in payload) || !payload.board?.id) {
        throw new Error(
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "Unable to create board.",
        );
      }

      navigate(`/boards/${payload.board.id}`);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to create board.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  if (boardId === "new") {
    return (
      <div className="board-page">
        <p className="board-meta">API base URL: {apiConfig.baseUrl}</p>
        <button type="button" onClick={handleCreateBoard} disabled={isCreating}>
          {isCreating ? "Creating board..." : "Create new board"}
        </button>
        {error ? <p role="alert">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="board-page">
      <p className="board-meta">API base URL: {apiConfig.baseUrl}</p>
      <BoardCanvas boardId={boardId} />
    </div>
  );
}
