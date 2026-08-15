import { useParams } from "react-router-dom";
import { BoardCanvasPlaceholder } from "../components/BoardCanvasPlaceholder";
import { apiConfig } from "../../../lib/api/config";

export function BoardPage() {
  const { boardId = "new" } = useParams<{ boardId: string }>();

  return (
    <div className="board-page">
      <p className="board-meta">API base URL: {apiConfig.baseUrl}</p>
      <BoardCanvasPlaceholder boardId={boardId} />
    </div>
  );
}
