import { createServer } from "node:http";
import { createApp } from "./app";
import { env } from "./config/env";
import { BoardRealtimeTransport } from "./realtime/boardRealtimeTransport";

const boardRealtimeTransport = new BoardRealtimeTransport();
const app = createApp({
  boardEventsPublisher: boardRealtimeTransport,
});
const server = createServer(app);

boardRealtimeTransport.attach(server);

server.listen(env.port, () => {
  console.log(`server listening on port ${env.port}`);
});
