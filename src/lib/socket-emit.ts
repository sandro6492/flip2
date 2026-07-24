/**
 * Bridge between Next.js API routes and the Socket.io server.
 *
 * When running through the custom server (server.ts) the Socket.io instance
 * is stored on globalThis, so API routes executed in the same Node process
 * can broadcast live events (big wins, notifications, ...). Under plain
 * `next dev/start` the global is simply undefined and emits no-op.
 */

type IoEmitter = {
  emit: (event: string, payload: unknown) => void;
  to: (room: string) => { emit: (event: string, payload: unknown) => void };
};

function io(): IoEmitter | null {
  return ((globalThis as Record<string, unknown>).__novaIo as IoEmitter) ?? null;
}

export interface WinFeedEvent {
  id: string;
  username: string;
  game: string;
  payout: number;
  multiplier: number;
  at: number;
}

/** Broadcast an event to every connected client. */
export function emitGlobal(event: string, payload: unknown) {
  try {
    io()?.emit(event, payload);
  } catch {
    /* socket server not running — fine */
  }
}

/** Emit to a specific user's private room (`user:{id}`). */
export function emitToUser(userId: string, event: string, payload: unknown) {
  try {
    io()?.to(`user:${userId}`)?.emit(event, payload);
  } catch {
    /* noop */
  }
}

export function emitWinFeed(event: WinFeedEvent) {
  emitGlobal("feed:win", event);
}
