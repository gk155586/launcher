"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { RealtimeEventPayload } from "@/lib/realtime";

export function useRealtimeRefresh(
  onEvent?: (payload: RealtimeEventPayload) => void
) {
  const router = useRouter();

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const es = new EventSource("/api/realtime/stream");

    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as { type: string; entityId?: string; ts: number };
        if (parsed.type === "CONNECTED") return;
        router.refresh();
        if (onEvent) onEvent(parsed as RealtimeEventPayload);
      } catch {
        // Ignore malformed pings
      }
    };

    return () => {
      es.close();
    };
  }, [router, onEvent]);
}

export default function RealtimeListener() {
  useRealtimeRefresh();
  return null;
}
