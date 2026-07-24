/**
 * XP / level curve.
 * Total XP required to *reach* level L:  100 * L * (L - 1) / 2
 * Level 1 -> 0xp, Level 2 -> 100xp, Level 10 -> 4500xp, Level 50 -> 122,500xp
 */

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor((100 * level * (level - 1)) / 2);
}

export function levelFromXp(xp: number): number {
  // Invert the triangular-number curve: xp = 50*L*(L-1)
  // L = (1 + sqrt(1 + xp/12.5)) / 2
  const level = Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2);
  return Math.max(1, level);
}

export interface LevelProgress {
  level: number;
  /** xp earned inside the current level */
  into: number;
  /** xp needed to complete the current level */
  needed: number;
  /** 0..1 progress through the current level */
  progress: number;
}

export function levelProgress(xp: number): LevelProgress {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const into = xp - base;
  const needed = next - base;
  return { level, into, needed, progress: Math.min(1, into / needed) };
}

/** XP granted for a wager — 1 XP per 10 coins, always at least 1. */
export function xpForWager(amount: number): number {
  return Math.max(1, Math.floor(amount / 10));
}
