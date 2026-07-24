"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SettingsState {
  sound: boolean;
  theme: "dark" | "light";
  chatOpen: boolean;
  toggleSound: () => void;
  setTheme: (theme: "dark" | "light") => void;
  toggleChat: () => void;
}

/** User preferences — persisted to localStorage. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      sound: true,
      theme: "dark",
      chatOpen: false,
      toggleSound: () => set((s) => ({ sound: !s.sound })),
      setTheme: (theme) => set({ theme }),
      toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),
    }),
    { name: "novaflip-settings" }
  )
);
