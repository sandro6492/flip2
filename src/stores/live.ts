"use client";

import { create } from "zustand";
import type { ChatMessageDto } from "@/types";
import type { WinFeedEvent } from "@/lib/socket-emit";

interface LiveState {
  online: number;
  connected: boolean;
  feed: WinFeedEvent[];
  messages: ChatMessageDto[];
  setOnline: (n: number) => void;
  setConnected: (v: boolean) => void;
  pushFeed: (e: WinFeedEvent) => void;
  seedFeed: (e: WinFeedEvent[]) => void;
  setMessages: (m: ChatMessageDto[]) => void;
  addMessage: (m: ChatMessageDto) => void;
}

/** Real-time state pushed by the Socket.io server (presence, chat, win feed). */
export const useLive = create<LiveState>((set) => ({
  online: 0,
  connected: false,
  feed: [],
  messages: [],
  setOnline: (online) => set({ online }),
  setConnected: (connected) => set({ connected }),
  pushFeed: (e) => set((s) => ({ feed: [e, ...s.feed].slice(0, 30) })),
  seedFeed: (e) => set({ feed: e.slice(0, 30) }),
  setMessages: (messages) => set({ messages: messages.slice(-80) }),
  addMessage: (m) => set((s) => ({ messages: [...s.messages, m].slice(-80) })),
}));
