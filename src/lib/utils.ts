import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind-aware className combiner. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 123456 -> "123,456" */
export function formatNumber(n: number): string {
  return Math.floor(n).toLocaleString("en-US");
}

/** 1_540_000 -> "1.54M" / 12_400 -> "12.4K" */
export function formatCompact(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${Math.floor(n)}`;
}

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Ambiguity-free referral/promo codes, e.g. "NOVA-7KQ2MX". */
export function generateCode(length = 6): string {
  let out = "";
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  return out;
}

export function timeAgo(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** "2026-07-24" — daily reset key (UTC). */
export function dailyResetKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** "2026-W30" — ISO week reset key (UTC). */
export function weeklyResetKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/** Validate that a URL is a legitimate roblox.com link (trade/profile). */
export function isRobloxUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      (u.protocol === "https:" || u.protocol === "http:") &&
      (u.hostname === "www.roblox.com" || u.hostname === "roblox.com" || u.hostname.endsWith(".roblox.com"))
    );
  } catch {
    return false;
  }
}

/** Random display name for demo/guest purposes. */
export function randomGuestName(): string {
  return `Guest${Math.floor(1000 + Math.random() * 9000)}`;
}
