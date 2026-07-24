"use client";

/**
 * Socket.io client provider.
 *  - connects same-origin (the custom server.ts hosts both Next and Socket.io)
 *  - exchanges the Auth.js session for a short-lived socket token
 *  - pipes presence / chat / win-feed events into the live store
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useSession } from "next-auth/react";
import { useLive } from "@/stores/live";
import type { WinFeedEvent } from "@/lib/socket-emit";
import type { ChatMessageDto } from "@/types";

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextValue>({ socket: null, connected: false });

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const { status } = useSession();
  const authedFor = useRef<string | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL || undefined; // undefined = same origin
    const s = io(url, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnectionDelay: 1500,
      reconnectionAttempts: 10,
    });

    const live = () => useLive.getState();

    s.on("connect", () => {
      setConnected(true);
      live().setConnected(true);
    });
    s.on("disconnect", () => {
      setConnected(false);
      live().setConnected(false);
    });
    s.on("presence", (count: number) => live().setOnline(count));
    s.on("feed:win", (e: WinFeedEvent) => live().pushFeed(e));
    s.on("chat:message", (m: ChatMessageDto) => live().addMessage(m));
    s.on("chat:history", (m: ChatMessageDto[]) => live().setMessages(m));

    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, []);

  // authenticate the socket once the session resolves
  useEffect(() => {
    if (!socket || !connected) return;
    if (status !== "authenticated") {
      if (authedFor.current) {
        socket.emit("auth:logout");
        authedFor.current = null;
      }
      return;
    }
    if (authedFor.current) return;
    let cancelled = false;
    fetch("/api/socket-token")
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (cancelled || !body?.data?.token) return;
        socket.emit("auth", { token: body.data.token });
        authedFor.current = body.data.userId ?? "ok";
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [socket, connected, status]);

  return <SocketContext.Provider value={{ socket, connected }}>{children}</SocketContext.Provider>;
}
