import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { NoopBoardEventsPublisher } from "./realtime/noopBoardEventsPublisher";
import { createBoardsRouter } from "./routes/boards";
import { healthRouter } from "./routes/health";
import { createNotesRouter } from "./routes/notes";

export function createApp() {
  const app = express();
  const apiRouter = express.Router();
  const boardEventsPublisher = new NoopBoardEventsPublisher();

  app.use(
    cors({
      origin: env.clientOrigin,
    }),
  );
  app.use(express.json());

  apiRouter.use("/health", healthRouter);
  apiRouter.use("/boards", createBoardsRouter({ boardEventsPublisher }));
  apiRouter.use("/boards", createNotesRouter({ boardEventsPublisher }));
  app.use("/api", apiRouter);

  return app;
}
