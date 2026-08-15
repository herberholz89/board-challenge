import type { BoardRealtimeEvent } from "../contracts/realtime";

export interface BoardEventsPublisher {
  publish(event: BoardRealtimeEvent): Promise<void>;
}
