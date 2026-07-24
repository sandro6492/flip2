/**
 * Roblox account-linking helpers.
 *
 * Uses Roblox's public REST endpoints for username → user resolution,
 * avatar headshots and a collectible inventory preview. When
 * ROBLOX_OPEN_CLOUD_KEY is configured, Open Cloud can be layered on top for
 * richer data — all calls degrade gracefully when Roblox is unreachable or
 * the user's inventory is private.
 */

export interface RobloxUser {
  id: number;
  name: string;
  displayName: string;
}

export interface RobloxInventoryItem {
  assetId: number;
  name: string;
  recentAveragePrice?: number;
  serialNumber?: number | null;
}

const FETCH_TIMEOUT = 10_000;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(FETCH_TIMEOUT) });
  if (!res.ok) throw new Error(`Roblox API responded ${res.status}`);
  return (await res.json()) as T;
}

/** Resolve a Roblox username to a user profile. Returns null if not found. */
export async function lookupRobloxUser(username: string): Promise<RobloxUser | null> {
  try {
    const data = await fetchJson<{ data: { id: number; name: string; displayName: string }[] }>(
      "https://users.roblox.com/v1/usernames/users",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
      }
    );
    return data.data?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Avatar headshot URL (150x150 PNG) or null on failure. */
export async function getRobloxAvatar(robloxId: string | number): Promise<string | null> {
  try {
    const data = await fetchJson<{ data: { imageUrl: string }[] }>(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxId}&size=150x150&format=Png&isCircular=false`
    );
    return data.data?.[0]?.imageUrl ?? null;
  } catch {
    return null;
  }
}

/** Top collectibles — empty array when private/unavailable. */
export async function getRobloxInventoryPreview(robloxId: string | number): Promise<RobloxInventoryItem[]> {
  try {
    const data = await fetchJson<{
      data: { assetId: number; name: string; recentAveragePrice?: number; serialNumber?: number | null }[];
    }>(`https://inventory.roblox.com/v1/users/${robloxId}/assets/collectibles?sortOrder=Desc&limit=12`);
    return data.data ?? [];
  } catch {
    return [];
  }
}
