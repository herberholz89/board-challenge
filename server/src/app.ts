import cors from "cors";
import express from "express";
import { env } from "./config/env";
import type { BoardEventsPublisher } from "./realtime/boardEventsPublisher";
import { createBoardsRouter } from "./routes/boards";
import { healthRouter } from "./routes/health";
import { createNotesRouter } from "./routes/notes";

type CreateAppDependencies = {
  boardEventsPublisher: BoardEventsPublisher;
};

export function createApp({ boardEventsPublisher }: CreateAppDependencies) {
  const app = express();
  const apiRouter = express.Router();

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
