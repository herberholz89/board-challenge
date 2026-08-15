import { Navigate, Route, Routes } from "react-router-dom";
import { App } from "./App";
import { BoardPage } from "../features/board/pages/BoardPage";
import { NotFoundPage } from "../features/board/pages/NotFoundPage";

export function AppRouter() {
  return (
    <Routes>
      <Route element={<App />}>
        <Route index element={<Navigate to="/boards/new" replace />} />
        <Route path="/boards/:boardId" element={<BoardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
