"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { getAccessToken } from "@/lib/api";
import type { SocketEvents, SocketEmitEvents, SocketEventName, SocketEmitEventName } from "@/lib/socket-events";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3000";

interface UseSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  emit: <K extends SocketEmitEventName>(event: K, data: Parameters<SocketEmitEvents[K]>[0]) => void;
  on: <K extends SocketEventName>(event: K, callback: SocketEvents[K]) => void;
  off: <K extends SocketEventName>(event: K, callback?: SocketEvents[K]) => void;
  joinRoom: (chatId: string) => void;
  leaveRoom: (chatId: string) => void;
  reconnect: () => void;
}

export function useSocket(): UseSocketReturn {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const tokenRef = useRef<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Connect socket with current token
  const connectSocket = useCallback(() => {
    const token = getAccessToken();
    
    if (!token) {
      console.warn("No access token found, skipping socket connection");
      return null;
    }

    // Disconnect existing socket if any
    if (socket) {
      socket.disconnect();
    }

    tokenRef.current = token;

    const newSocket = io(WS_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      transports: ["websocket", "polling"],
    });

    // Connection event handlers
    newSocket.on("connect", () => {
      console.log("✅ Socket connected:", newSocket.id);
      setIsConnected(true);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("❌ Socket disconnected:", reason);
      setIsConnected(false);

      // Auto reconnect with new token if disconnected
      if (reason === "io server disconnect" || reason === "transport close") {
        reconnectTimeoutRef.current = setTimeout(() => {
          const currentToken = getAccessToken();
          if (currentToken && currentToken !== tokenRef.current) {
            console.log("🔄 Token changed, reconnecting...");
            connectSocket();
          }
        }, 2000);
      }
    });

    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      setIsConnected(false);

      // If auth error, try reconnecting with fresh token
      if (error.message.includes("auth") || error.message.includes("token")) {
        const currentToken = getAccessToken();
        if (currentToken && currentToken !== tokenRef.current) {
          console.log("🔄 Auth error, reconnecting with new token...");
          setTimeout(() => connectSocket(), 1000);
        }
      }
    });

    setSocket(newSocket);
    return newSocket;
  }, [socket]);

  // Initialize socket connection
  useEffect(() => {
    const socketInstance = connectSocket();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketInstance) {
        socketInstance.disconnect();
      }
    };
  }, []);

  // Monitor token changes and reconnect if needed
  useEffect(() => {
    const checkTokenInterval = setInterval(() => {
      const currentToken = getAccessToken();
      if (currentToken && currentToken !== tokenRef.current) {
        console.log("🔄 Token updated, reconnecting socket...");
        connectSocket();
      }
    }, 5000); // Check every 5 seconds

    return () => clearInterval(checkTokenInterval);
  }, [connectSocket]);

  // Emit event (type-safe)
  const emit = useCallback(
    <K extends SocketEmitEventName>(
      event: K,
      data: Parameters<SocketEmitEvents[K]>[0]
    ) => {
      if (!socket || !isConnected) {
        console.warn(`Cannot emit ${event}: socket not connected`);
        return;
      }
      socket.emit(event, data);
    },
    [socket, isConnected]
  );

  // Listen to event (type-safe)
  const on = useCallback(
    <K extends SocketEventName>(event: K, callback: SocketEvents[K]) => {
      if (!socket) {
        console.warn(`Cannot listen to ${event}: socket not initialized`);
        return;
      }
      socket.on(event, callback as any);
    },
    [socket]
  );

  // Remove event listener (type-safe)
  const off = useCallback(
    <K extends SocketEventName>(event: K, callback?: SocketEvents[K]) => {
      if (!socket) return;
      if (callback) {
        socket.off(event, callback as any);
      } else {
        socket.off(event);
      }
    },
    [socket]
  );

  // Join chat room
  const joinRoom = useCallback(
    (chatId: string) => {
      emit("join_chat", { chatId });
    },
    [emit]
  );

  // Leave chat room
  const leaveRoom = useCallback(
    (chatId: string) => {
      emit("leave_chat", { chatId });
    },
    [emit]
  );

  // Manual reconnect
  const reconnect = useCallback(() => {
    console.log("🔄 Manual reconnect triggered");
    connectSocket();
  }, [connectSocket]);

  return {
    socket,
    isConnected,
    emit,
    on,
    off,
    joinRoom,
    leaveRoom,
    reconnect,
  };
}
