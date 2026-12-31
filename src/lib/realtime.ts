import { EventEmitter } from "node:events";

export type RealtimeEventType =
  | "PLATFORM_FEE_UPDATED"
  | "EXPERT_VERIFIED"
  | "EXPERT_PROFILE_UPDATED"
  | "PROBLEM_CREATED"
  | "PROBLEM_UPDATED"
  | "CONTACT_UNLOCKED"
  | "PROPOSAL_CREATED"
  | "CONSULTATION_UPDATED"
  | "MESSAGE_SENT"
  | "REVIEW_CREATED";

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  entityId?: string;
  ts: number;
}

const globalForBus = globalThis as unknown as {
  nandedSetuBus: EventEmitter | undefined;
};

export const realtimeBus =
  globalForBus.nandedSetuBus ?? new EventEmitter();

realtimeBus.setMaxListeners(200);

if (process.env.NODE_ENV !== "production") {
  globalForBus.nandedSetuBus = realtimeBus;
}

export function emitRealtimeEvent(
  type: RealtimeEventType,
  entityId?: string
): void {
  const payload: RealtimeEventPayload = {
    type,
    entityId,
    ts: Date.now(),
  };
  realtimeBus.emit("change", payload);
}
