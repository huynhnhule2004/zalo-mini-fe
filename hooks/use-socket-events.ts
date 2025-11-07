"use client";

import { useEffect } from "react";
import { useSocket } from "./use-socket";
import type { SocketEventName, SocketEvents } from "@/lib/socket-events";

export function useSocketEvent<K extends SocketEventName>(
  event: K,
  callback: SocketEvents[K]
) {
  const { socket, on, off } = useSocket();

  useEffect(() => {
    if (!socket) return;

    on(event, callback);

    return () => {
      off(event, callback);
    };
  }, [socket, event, callback, on, off]);
}

// Example usage:
// useSocketEvent("new_message", (message) => {
//   console.log("New message:", message);
// });
