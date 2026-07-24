import type { CaseDto } from "@/types";
import type { RarityKey } from "@/lib/constants";

/**
 * Offline preview catalogue — shown only when the database isn't reachable.
 * The real catalogue comes from the Prisma seed (16 cases, 140+ items).
 */
const item = (id: string, name: string, rarity: RarityKey, value: number, emoji: string, color: string) => ({
  id, name, slug: id, rarity, value, emoji, color,
});

export const DEMO_CASES: CaseDto[] = [
  {
    id: "dc1", name: "Starter Capsule", slug: "starter-capsule", price: 100, emoji: "📦", color: "#38e1ff",
    tagline: "Your first taste of the vault.",
    items: [
      { chance: 0.4, item: item("i1", "Rusty Bolt", "COMMON", 60, "🔩", "#9ca3af") },
      { chance: 0.3, item: item("i2", "Copper Chip", "COMMON", 95, "🪙", "#9ca3af") },
      { chance: 0.18, item: item("i3", "Glow Stick", "UNCOMMON", 160, "🧪", "#34d399") },
      { chance: 0.09, item: item("i4", "Neon Shard", "RARE", 320, "💠", "#38e1ff") },
      { chance: 0.028, item: item("i5", "Pulse Blade", "EPIC", 750, "🗡️", "#a855f7") },
      { chance: 0.002, item: item("i6", "Nova Crown", "MYTHIC", 5200, "👑", "#ec4899") },
    ],
  },
  {
    id: "dc2", name: "Cosmic Crate", slug: "cosmic-crate", price: 500, emoji: "🌌", color: "#8b5cf6",
    tagline: "Treasures from the far orbit.",
    items: [
      { chance: 0.35, item: item("i7", "Stardust Vial", "COMMON", 320, "✨", "#9ca3af") },
      { chance: 0.3, item: item("i8", "Comet Tail", "UNCOMMON", 540, "☄️", "#34d399") },
      { chance: 0.2, item: item("i9", "Lunar Lens", "RARE", 950, "🔭", "#38e1ff") },
      { chance: 0.11, item: item("i10", "Orbit Halo", "EPIC", 2100, "😇", "#a855f7") },
      { chance: 0.037, item: item("i11", "Galaxy Core", "LEGENDARY", 6400, "🌠", "#fbbf24") },
      { chance: 0.003, item: item("i12", "Void Eternity", "MYTHIC", 24000, "🕳️", "#ec4899") },
    ],
  },
  {
    id: "dc3", name: "Dragon Vault", slug: "dragon-vault", price: 2000, emoji: "🐉", color: "#f59e0b",
    tagline: "Scales, fire and ancient gold.",
    items: [
      { chance: 0.4, item: item("i13", "Ember Scale", "UNCOMMON", 1500, "🔥", "#34d399") },
      { chance: 0.32, item: item("i14", "Dragon Fang", "RARE", 2600, "🦷", "#38e1ff") },
      { chance: 0.2, item: item("i15", "Ash Crown", "EPIC", 4300, "👑", "#a855f7") },
      { chance: 0.075, item: item("i16", "Wyrm Heart", "LEGENDARY", 11000, "❤️‍🔥", "#fbbf24") },
      { chance: 0.005, item: item("i17", "Elder Dragon", "MYTHIC", 52000, "🐲", "#ec4899") },
    ],
  },
  {
    id: "dc4", name: "Cyber Cache", slug: "cyber-cache", price: 8000, emoji: "🤖", color: "#22d3ee",
    tagline: "High-stakes machine relics.",
    items: [
      { chance: 0.42, item: item("i18", "Servo Joint", "RARE", 6200, "🦾", "#38e1ff") },
      { chance: 0.35, item: item("i19", "Chrome Visor", "EPIC", 9400, "🥽", "#a855f7") },
      { chance: 0.18, item: item("i20", "Quantum Cell", "LEGENDARY", 19000, "🔋", "#fbbf24") },
      { chance: 0.048, item: item("i21", "Sentience Chip", "MYTHIC", 61000, "🧠", "#ec4899") },
      { chance: 0.002, item: item("i22", "The Singularity", "MYTHIC", 240000, "🌐", "#ec4899") },
    ],
  },
];
