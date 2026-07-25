/**
 * zod schemas shared between client forms and API routes.
 * Server routes always re-validate — client validation is UX only.
 */
import { z } from "zod";
import { MAX_BET, MIN_BET, MINES_MAX_COUNT, CHAT_MAX_LENGTH } from "./constants";

export const usernameSchema = z
  .string()
  .min(3, "Der Benutzername muss mindestens 3 Zeichen lang sein.")
  .max(16, "Der Benutzername darf maximal 16 Zeichen lang sein.")
  .regex(/^[a-zA-Z0-9_]+$/, "Nur Buchstaben, Zahlen und Unterstriche sind erlaubt.");

export const passwordSchema = z
  .string()
  .min(8, "Das Passwort muss mindestens 8 Zeichen lang sein.")
  .max(72, "Das Passwort ist zu lang.") // bcrypt 72-byte limit
  .regex(/[a-zA-Z]/, "Das Passwort muss mindestens einen Buchstaben enthalten.")
  .regex(/[0-9]/, "Das Passwort muss mindestens eine Zahl enthalten.");

export const registerSchema = z.object({
  email: z.string().email("Bitte gib eine gültige E-Mail-Adresse ein."),
  username: usernameSchema,
  password: passwordSchema,
  ref: z.string().max(24).optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Bitte gib eine gültige E-Mail-Adresse ein."),
  password: z.string().min(1, "Bitte gib ein Passwort ein."),
});

export const forgotSchema = z.object({ email: z.string().email("Bitte gib eine gültige E-Mail-Adresse ein.") });

export const resetSchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

export const betAmountSchema = z
  .number({ invalid_type_error: "Enter a valid amount" })
  .int("Whole coins only")
  .min(MIN_BET, `Minimum bet is ${MIN_BET}`)
  .max(MAX_BET, `Maximum bet is ${MAX_BET.toLocaleString()}`);

export const coinflipSchema = z.object({
  amount: betAmountSchema,
  side: z.enum(["NOVA", "ORBIT"]),
});

export const diceSchema = z.object({
  amount: betAmountSchema,
  target: z.number().int().min(2).max(98),
});

export const wheelSchema = z.object({ amount: betAmountSchema });

export const minesStartSchema = z.object({
  action: z.literal("start"),
  amount: betAmountSchema,
  mines: z.number().int().min(1).max(MINES_MAX_COUNT),
});
export const minesRevealSchema = z.object({
  action: z.literal("reveal"),
  betId: z.string(),
  tile: z.number().int().min(0).max(24),
});
export const minesCashoutSchema = z.object({
  action: z.literal("cashout"),
  betId: z.string(),
});
export const minesSchema = z.discriminatedUnion("action", [minesStartSchema, minesRevealSchema, minesCashoutSchema]);

export const towerStartSchema = z.object({
  action: z.literal("start"),
  amount: betAmountSchema,
  mode: z.enum(["EASY", "MEDIUM", "HARD"]),
});
export const towerPickSchema = z.object({
  action: z.literal("pick"),
  betId: z.string(),
  level: z.number().int().min(0).max(7),
  column: z.number().int().min(0).max(3),
});
export const towerCashoutSchema = z.object({
  action: z.literal("cashout"),
  betId: z.string(),
});
export const towersSchema = z.discriminatedUnion("action", [towerStartSchema, towerPickSchema, towerCashoutSchema]);

export const caseOpenSchema = z.object({ caseSlug: z.string().min(1) });

export const promoSchema = z.object({ code: z.string().min(3).max(24) });

export const tradeUrlSchema = z.object({ tradeUrl: z.string().url().max(300) });

export const robloxConnectSchema = z.object({ username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/) });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const depositSchema = z.object({
  value: z.number().int().min(10).max(1_000_000),
  description: z.string().min(4).max(200),
});

export const withdrawSchema = z.object({
  inventoryItemIds: z.array(z.string()).min(1).max(20),
  tradeUrl: z.string().url().max(300),
});

export const sellItemsSchema = z.object({ inventoryItemIds: z.array(z.string()).min(1).max(50) });

export const upgradeSchema = z.object({
  inventoryItemId: z.string(),
  targetItemId: z.string(),
});

export const chatSchema = z.object({ content: z.string().min(1).max(CHAT_MAX_LENGTH) });

export const friendActionSchema = z.object({
  action: z.enum(["send", "accept", "decline", "remove", "cancel"]),
  username: z.string().optional(),
  requestId: z.string().optional(),
});

export const clientSeedSchema = z.object({ clientSeed: z.string().min(4).max(64).regex(/^[a-zA-Z0-9]+$/) });

// ── Admin ───────────────────────────────────────────────────
export const adminCoinAdjustSchema = z.object({
  userId: z.string(),
  amount: z.number().int().min(-1_000_000).max(1_000_000),
  reason: z.string().max(200).optional(),
});
export const adminBanSchema = z.object({
  userId: z.string(),
  banned: z.boolean(),
  reason: z.string().max(200).optional(),
});
export const adminRoleSchema = z.object({
  userId: z.string(),
  role: z.enum(["USER", "MODERATOR", "ADMIN"]),
});
export const adminPromoSchema = z.object({
  code: z.string().min(3).max(24).regex(/^[A-Z0-9_-]+$/i),
  reward: z.number().int().min(1).max(1_000_000),
  maxUses: z.number().int().min(1).max(1_000_000).default(1000),
  minLevel: z.number().int().min(1).max(1000).default(1),
  expiresAt: z.string().datetime().optional().nullable(),
});
export const adminRequestActionSchema = z.object({
  id: z.string(),
  kind: z.enum(["withdraw", "deposit"]),
  action: z.enum(["approve", "reject", "complete"]),
});
export const adminGameConfigSchema = z.object({
  game: z.enum(["COINFLIP", "JACKPOT", "CASES", "TOWERS", "MINES", "CRASH", "WHEEL", "DICE"]),
  enabled: z.boolean(),
  minBet: z.number().int().min(1).max(1_000_000),
  maxBet: z.number().int().min(1).max(10_000_000),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
