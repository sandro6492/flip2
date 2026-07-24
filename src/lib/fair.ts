/**
 * Provably-fair engine.
 *
 * Every outcome derives from  HMAC-SHA256(serverSeed, `${clientSeed}:${nonce}:${cursor}`)
 * The server seed hash is shown to the player *before* the bet; after rotating
 * seeds the plaintext server seed is revealed so anyone can recompute history.
 *
 * Cursor expansion lets one bet draw as many independent floats as needed
 * (mine layouts, tower columns, case reel positions, ...).
 */
import crypto from "crypto";

export function generateServerSeed(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function randomClientSeed(): string {
  return crypto.randomBytes(12).toString("hex");
}

export function hashSeed(seed: string): string {
  return crypto.createHash("sha256").update(seed).digest("hex");
}

function hmac(serverSeed: string, message: string): Buffer {
  return crypto.createHmac("sha256", serverSeed).update(message).digest();
}

/** One uniform float in [0, 1) from the given seed tuple + cursor. */
export function floatAt(serverSeed: string, clientSeed: string, nonce: number, cursor = 0): number {
  const digest = hmac(serverSeed, `${clientSeed}:${nonce}:${cursor}`);
  // 52 bits of entropy (13 hex chars) -> IEEE-754 double precision range
  const value = parseInt(digest.subarray(0, 8).toString("hex").slice(0, 13), 16);
  return value / Math.pow(2, 52);
}

/** `count` independent floats from the same tuple. */
export function floats(serverSeed: string, clientSeed: string, nonce: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => floatAt(serverSeed, clientSeed, nonce, i));
}

export function floatToInt(f: number, minInclusive: number, maxExclusive: number): number {
  return Math.floor(f * (maxExclusive - minInclusive)) + minInclusive;
}

/** Deterministic Fisher–Yates shuffle of [0..size) driven by fair floats. */
export function shuffledIndices(serverSeed: string, clientSeed: string, nonce: number, size: number): number[] {
  const arr = Array.from({ length: size }, (_, i) => i);
  const fs = floats(serverSeed, clientSeed, nonce, size);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(fs[i] * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─── Game-specific calculators ──────────────────────────────

export type CoinflipSide = "NOVA" | "ORBIT";
export function coinflipResult(serverSeed: string, clientSeed: string, nonce: number): CoinflipSide {
  return floatAt(serverSeed, clientSeed, nonce) < 0.5 ? "NOVA" : "ORBIT";
}

/** Dice roll 0.00 – 100.00 (two decimals), standard for over/under games. */
export function diceRoll(serverSeed: string, clientSeed: string, nonce: number): number {
  const f = floatAt(serverSeed, clientSeed, nonce);
  return Math.floor(f * 10001) / 100;
}

/** Bustabit-style crash point with ~3% instant-bust probability. */
export function crashPoint(serverSeed: string, clientSeed: string, nonce: number): number {
  const digest = hmac(serverSeed, `${clientSeed}:${nonce}:crash`);
  const h = parseInt(digest.subarray(0, 8).toString("hex").slice(0, 13), 16);
  const e = Math.pow(2, 52);
  if (h % 33 === 0) return 1;
  const point = Math.floor(((100 * e - h) / (e - h)) * 0.97) / 100; // 3% edge
  return Math.min(1000, Math.max(1, point));
}

/** Pick an index using cumulative weights (weights need not sum to 1). */
export function pickWeighted(f: number, weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = f * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  return weights.length - 1;
}

/** Mines layout — sorted mine positions within a size*N grid. */
export function minesLayout(serverSeed: string, clientSeed: string, nonce: number, size: number, mines: number): number[] {
  return shuffledIndices(serverSeed, clientSeed, nonce, size).slice(0, mines).sort((a, b) => a - b);
}

/**
 * Towers — `skulls` losing columns per level, `levels` floats drawn in order.
 * Returns array of skull column indices per level.
 */
export function towersLayout(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  columns: number,
  skulls: number,
  levels: number
): number[][] {
  const fs = floats(serverSeed, clientSeed, nonce, levels * columns);
  const out: number[][] = [];
  for (let level = 0; level < levels; level++) {
    const cols = Array.from({ length: columns }, (_, i) => i);
    // shuffle the columns for this level and take the first `skulls`
    for (let i = columns - 1; i > 0; i--) {
      const j = Math.floor(fs[level * columns + i] * (i + 1));
      [cols[i], cols[j]] = [cols[j], cols[i]];
    }
    out.push(cols.slice(0, skulls).sort((a, b) => a - b));
  }
  return out;
}

/** Combinatorial mines multiplier after `revealed` safe tiles. */
export function minesMultiplier(grid: number, mines: number, revealed: number, edge = 0.97): number {
  let multi = edge;
  for (let i = 0; i < revealed; i++) multi *= (grid - i) / (grid - mines - i);
  return Math.floor(multi * 10_000) / 10_000;
}

/** Towers multiplier after clearing `level` floors (1-indexed). */
export function towerMultiplier(columns: number, skulls: number, level: number, edge = 0.97): number {
  const safe = columns - skulls;
  let multi = 1;
  for (let i = 0; i < level; i++) multi *= edge * (columns / safe);
  return Math.floor(multi * 10_000) / 10_000;
}
