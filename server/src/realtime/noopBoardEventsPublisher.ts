import type { BoardRealtimeEvent } from "../contracts/realtime";
import type { BoardEventsPublisher } from "./boardEventsPublisher";

export class NoopBoardEventsPublisher implements BoardEventsPublisher {
  async publish(_event: BoardRealtimeEvent): Promise<void> {
    void _event;
    return;
  }
}
