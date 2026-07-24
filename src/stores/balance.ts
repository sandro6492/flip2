"use client";

import { create } from "zustand";

interface BalanceState {
  balance: number | null;
  setBalance: (n: number) => void;
  adjust: (delta: number) => void;
}

/** Coin balance mirror — updated from API responses so every chip stays in sync. */
export const useBalance = create<BalanceState>((set) => ({
  balance: null,
  setBalance: (balance) => set({ balance }),
  adjust: (delta) => set((s) => ({ balance: s.balance == null ? null : s.balance + delta })),
}));
