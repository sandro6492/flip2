/**
 * Shared client/server DTO types (independent from generated Prisma types
 * so the codebase compiles even before `prisma generate` runs).
 */

export type RoleName = "USER" | "MODERATOR" | "ADMIN";

export interface PublicUser {
  id: string;
  username: string;
  image: string | null;
  level: number;
  robloxUsername: string | null;
  robloxAvatar: string | null;
  createdAt: string;
}

export interface UserProfile extends PublicUser {
  email: string;
  role: RoleName;
  balance: number;
  xp: number;
  totalWagered: number;
  totalWon: number;
  biggestWin: number;
  gamesPlayed: number;
  gamesWon: number;
  casesOpened: number;
  referralCode: string;
  affiliateEarnings: number;
  referralCount: number;
  dailyStreak: number;
  lastDailyClaim: string | null;
  clientSeed: string;
  serverSeedHash: string;
  nonce: number;
  tradeUrl: string | null;
  unreadNotifications: number;
}

export interface ItemDto {
  id: string;
  name: string;
  slug: string;
  rarity: "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY" | "MYTHIC";
  value: number;
  emoji: string;
  color: string;
}

export interface InventoryItemDto {
  id: string;
  source: string;
  createdAt: string;
  item: ItemDto;
}

export interface CaseDto {
  id: string;
  name: string;
  slug: string;
  price: number;
  emoji: string;
  color: string;
  tagline: string | null;
  items: { chance: number; item: ItemDto }[];
}

export interface BetDto {
  id: string;
  game: string;
  amount: number;
  payout: number;
  multiplier: number;
  status: string;
  createdAt: string;
}

export interface TransactionDto {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface ChatMessageDto {
  id: string;
  userId: string;
  username: string;
  level: number;
  role: RoleName;
  content: string;
  at: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  image: string | null;
  level: number;
  value: number; // balance | payout | xp | weekly wagered
  extra?: string;
}

export interface SiteStats {
  totalWagered: number;
  totalUsers: number;
  gamesPlayed: number;
  biggestWin: number;
  jackpot: number;
  online: number;
  demo?: boolean;
}

export interface MissionDto {
  id: string;
  key: string;
  name: string;
  description: string;
  type: "DAILY" | "WEEKLY";
  goal: number;
  reward: number;
  xpReward: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface AchievementDto {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  threshold: number;
  unlockedAt: string | null;
}

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface FriendDto {
  id: string; // request id
  userId: string;
  username: string;
  level: number;
  image: string | null;
  since: string;
}

/** Standard API envelope */
export type ApiOk<T> = { ok: true; data: T };
export type ApiErr = { ok: false; error: string };
export type ApiResult<T> = ApiOk<T> | ApiErr;

/** Client-side fetch helper with typed envelope */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<ApiOk<T>> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = (await res.json().catch(() => null)) as ApiResult<T> | null;
  if (!res.ok || !body || !body.ok) {
    throw new Error((body as ApiErr | null)?.error ?? `Request failed (${res.status})`);
  }
  return body;
}
