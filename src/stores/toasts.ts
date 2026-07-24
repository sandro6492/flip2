"use client";

import { create } from "zustand";

export type ToastType = "success" | "error" | "info" | "win";

export interface Toast {
  id: number;
  type: ToastType;
  title: string;
  description?: string;
}

interface ToastState {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

/** Global toast notifications. */
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (toast) =>
    set((s) => ({
      toasts: [...s.toasts.slice(-4), { ...toast, id: nextId++ }],
    })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Convenience helpers usable outside React components. */
export const toast = {
  success: (title: string, description?: string) => useToasts.getState().push({ type: "success", title, description }),
  error: (title: string, description?: string) => useToasts.getState().push({ type: "error", title, description }),
  info: (title: string, description?: string) => useToasts.getState().push({ type: "info", title, description }),
  win: (title: string, description?: string) => useToasts.getState().push({ type: "win", title, description }),
};
