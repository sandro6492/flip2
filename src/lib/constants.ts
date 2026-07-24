/**
 * Global platform constants — game registry, economy tuning, cosmetics.
 * Pure data only: no React, no DB, safe to import anywhere.
 */

export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "NovaFlip";
export const SITE_TAGLINE = "The next-generation virtual coin arcade";
export const SITE_DESCRIPTION =
  "NovaFlip is a premium virtual-currency arcade with eight original games, provably-fair outcomes, live multiplayer action and a deep progression system.";

export type GameKey =
  | "COINFLIP"
  | "JACKPOT"
  | "CASES"
  | "TOWERS"
  | "MINES"
  | "CRASH"
  | "WHEEL"
  | "DICE";

export interface GameMeta {
  key: GameKey;
  name: string;
  href: string;
  description: string;
  accent: string; // hex accent color used for glows
  edge: string; // human readable house edge
  multiplayer: boolean;
}

export const GAMES: GameMeta[] = [
  {
    key: "COINFLIP",
    name: "Coinflip",
    href: "/games/coinflip",
    description: "Call the side. Double your coins against the house or duel live players.",
    accent: "#38e1ff",
    edge: "2%",
    multiplayer: true,
  },
  {
    key: "JACKPOT",
    name: "Jackpot",
    href: "/games/jackpot",
    description: "Everyone throws coins in the pot — one ticket takes it all.",
    accent: "#fbbf24",
    edge: "5%",
    multiplayer: true,
  },
  {
    key: "CASES",
    name: "Cases",
    href: "/cases",
    description: "Spin the reel and unbox rare original items from themed cases.",
    accent: "#a855f7",
    edge: "Varies",
    multiplayer: false,
  },
  {
    key: "TOWERS",
    name: "Towers",
    href: "/games/towers",
    description: "Climb floor by floor. One wrong step and the tower falls.",
    accent: "#8b5cf6",
    edge: "3%",
    multiplayer: false,
  },
  {
    key: "MINES",
    name: "Mines",
    href: "/games/mines",
    description: "Clear the grid, dodge the mines, cash out before it's too late.",
    accent: "#34d399",
    edge: "3%",
    multiplayer: false,
  },
  {
    key: "CRASH",
    name: "Crash",
    href: "/games/crash",
    description: "Ride the multiplier with everyone else and bail before the crash.",
    accent: "#ec4899",
    edge: "3%",
    multiplayer: true,
  },
  {
    key: "WHEEL",
    name: "Wheel",
    href: "/games/wheel",
    description: "Spin the neon wheel — from safe 1.2x slices to the 10x core.",
    accent: "#22d3ee",
    edge: "4%",
    multiplayer: false,
  },
  {
    key: "DICE",
    name: "Dice",
    href: "/games/dice",
    description: "Set your target, roll under it, and stack precision wins.",
    accent: "#60a5fa",
    edge: "3%",
    multiplayer: false,
  },
];

export const GAME_MAP = Object.fromEntries(GAMES.map((g) => [g.key, g])) as Record<GameKey, GameMeta>;

// ── Economy tuning ──────────────────────────────────────────
export const MIN_BET = 1;
export const MAX_BET = 100_000;
export const AFFILIATE_RATE = 0.01; // 1% of referred wagers, paid in coins
export const DAILY_REWARDS = [100, 150, 250, 400, 600, 900, 1500] as const;
export const DAILY_RESET_HOURS = 20; // hours between daily claims

// ── Mines ───────────────────────────────────────────────────
export const MINES_GRID = 25;
export const MINES_MAX_COUNT = 24;
export const MINES_EDGE = 0.97;

// ── Towers ──────────────────────────────────────────────────
export const TOWER_LEVELS = 8;
export const TOWER_EDGE = 0.97;
export const TOWER_MODES = {
  EASY: { label: "Easy", columns: 3, skulls: 1 },
  MEDIUM: { label: "Medium", columns: 3, skulls: 2 },
  HARD: { label: "Hard", columns: 4, skulls: 3 },
} as const;
export type TowerMode = keyof typeof TOWER_MODES;

// ── Wheel ───────────────────────────────────────────────────
// 10 segments; weight w summed to 100 for clean probabilities.
export interface WheelSegment {
  multiplier: number;
  weight: number;
  label: string;
  color: string;
}
export const WHEEL_SEGMENTS: WheelSegment[] = [
  { multiplier: 0, weight: 24, label: "0x", color: "#1b2040" },
  { multiplier: 1.2, weight: 22, label: "1.2x", color: "#22d3ee" },
  { multiplier: 0, weight: 14, label: "0x", color: "#232a52" },
  { multiplier: 2, weight: 15, label: "2x", color: "#8b5cf6" },
  { multiplier: 0.5, weight: 9, label: "0.5x", color: "#60a5fa" },
  { multiplier: 0, weight: 8, label: "0x", color: "#1b2040" },
  { multiplier: 1.5, weight: 5, label: "1.5x", color: "#34d399" },
  { multiplier: 3, weight: 2, label: "3x", color: "#fbbf24" },
  { multiplier: 5, weight: 0.7, label: "5x", color: "#ec4899" },
  { multiplier: 10, weight: 0.3, label: "10x", color: "#a855f7" },
];

// ── Coinflip ────────────────────────────────────────────────
export const COINFLIP_PAYOUT = 1.96; // 2x with 2% house edge

// ── Chat ────────────────────────────────────────────────────
export const CHAT_MAX_LENGTH = 280;
export const CHAT_RATE_MS = 1200;

// ── Rarity cosmetics ────────────────────────────────────────
export type RarityKey = "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY" | "MYTHIC";
export const RARITY_ORDER: RarityKey[] = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];
export const RARITY_META: Record<RarityKey, { label: string; color: string; glow: string }> = {
  COMMON: { label: "Common", color: "#9ca3af", glow: "rgba(156,163,175,0.35)" },
  UNCOMMON: { label: "Uncommon", color: "#34d399", glow: "rgba(52,211,153,0.35)" },
  RARE: { label: "Rare", color: "#38e1ff", glow: "rgba(56,225,255,0.4)" },
  EPIC: { label: "Epic", color: "#a855f7", glow: "rgba(168,85,247,0.45)" },
  LEGENDARY: { label: "Legendary", color: "#fbbf24", glow: "rgba(251,191,36,0.5)" },
  MYTHIC: { label: "Mythic", color: "#ec4899", glow: "rgba(236,72,153,0.55)" },
};
