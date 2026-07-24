/**
 * NovaFlip database seed.
 *
 *   npx prisma migrate dev --name init
 *   npm run db:seed
 *
 * Creates: admin/demo accounts, 144 original items, 16 cases with odds,
 * promo codes, achievements, daily/weekly missions, game configs and two
 * weeks of demo activity so every page is alive on first boot.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const randomSeeds = () => {
  const serverSeed = crypto.randomBytes(32).toString("hex");
  return { serverSeed, serverSeedHash: sha256(serverSeed), clientSeed: crypto.randomBytes(12).toString("hex") };
};
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

// ───────────────────────────── items ─────────────────────────────
// [name, emoji, rarity, value, color]
type ItemTuple = [string, string, string, number, string];

const COMMON: ItemTuple[] = [
  ["Rusty Bolt", "🔩", "COMMON", 55, "#9ca3af"],
  ["Bent Spoon", "🥄", "COMMON", 45, "#9ca3af"],
  ["Foam Sword", "🗡️", "COMMON", 80, "#9ca3af"],
  ["Cardboard Helm", "🪖", "COMMON", 70, "#9ca3af"],
  ["Squeaky Hammer", "🔨", "COMMON", 90, "#9ca3af"],
  ["Paper Wings", "🪽", "COMMON", 100, "#9ca3af"],
  ["Tin Crown", "👑", "COMMON", 120, "#9ca3af"],
  ["Pocket Lint", "🧶", "COMMON", 40, "#9ca3af"],
  ["Old Boot", "🥾", "COMMON", 60, "#9ca3af"],
  ["Button Shield", "🛡️", "COMMON", 110, "#9ca3af"],
  ["Yo-Yo of Mistakes", "🪀", "COMMON", 75, "#9ca3af"],
  ["Garden Gnome", "🗿", "COMMON", 130, "#9ca3af"],
  ["Glow Pebble", "🪨", "COMMON", 95, "#9ca3af"],
  ["Bubble Wand", "🫧", "COMMON", 65, "#9ca3af"],
  ["Wool Scarf", "🧣", "COMMON", 85, "#9ca3af"],
  ["Dice of Chance", "🎲", "COMMON", 105, "#9ca3af"],
  ["Toy Raygun", "🔫", "COMMON", 115, "#9ca3af"],
  ["Soda Cap", "🥤", "COMMON", 50, "#9ca3af"],
  ["Puzzle Piece", "🧩", "COMMON", 55, "#9ca3af"],
  ["Crayon Spear", "🖍️", "COMMON", 70, "#9ca3af"],
  ["Kite Fragment", "🪁", "COMMON", 90, "#9ca3af"],
  ["Marble Eye", "🔮", "COMMON", 125, "#9ca3af"],
  ["Stick of Truth-ish", "🪄", "COMMON", 100, "#9ca3af"],
  ["Balloon Pal", "🎈", "COMMON", 60, "#9ca3af"],
  ["Teddy Guard", "🧸", "COMMON", 110, "#9ca3af"],
  ["Rubber Anchor", "⚓", "COMMON", 80, "#9ca3af"],
  ["Lucky Penny", "🪙", "COMMON", 140, "#9ca3af"],
  ["Mug o' Courage", "☕", "COMMON", 75, "#9ca3af"],
  ["Paper Star", "⭐", "COMMON", 95, "#9ca3af"],
  ["Bell of Naps", "🔔", "COMMON", 85, "#9ca3af"],
];

const UNCOMMON: ItemTuple[] = [
  ["Copper Chip", "🪙", "UNCOMMON", 180, "#34d399"],
  ["Glow Stick", "🧪", "UNCOMMON", 220, "#34d399"],
  ["Scout Goggles", "🥽", "UNCOMMON", 260, "#34d399"],
  ["Iron Badge", "🎖️", "UNCOMMON", 240, "#34d399"],
  ["Potion of Zoomies", "🧋", "UNCOMMON", 290, "#34d399"],
  ["Bamboo Katana", "🎋", "UNCOMMON", 310, "#34d399"],
  ["Jet Boots", "🚀", "UNCOMMON", 340, "#34d399"],
  ["Firefly Jar", "🏮", "UNCOMMON", 200, "#34d399"],
  ["Storm Kite", "🌀", "UNCOMMON", 330, "#34d399"],
  ["Maple Shield", "🍁", "UNCOMMON", 275, "#34d399"],
  ["Bubble Blaster", "🔫", "UNCOMMON", 300, "#34d399"],
  ["Emerald Ring", "💍", "UNCOMMON", 380, "#34d399"],
  ["Clockwork Owl", "🦉", "UNCOMMON", 360, "#34d399"],
  ["Surfer Board", "🏄", "UNCOMMON", 320, "#34d399"],
  ["Chili Pepper", "🌶️", "UNCOMMON", 190, "#34d399"],
  ["Vinyl Record", "📀", "UNCOMMON", 285, "#34d399"],
  ["Amber Lantern", "🪔", "UNCOMMON", 315, "#34d399"],
  ["Graffiti Spray", "🎨", "UNCOMMON", 250, "#34d399"],
  ["Soap Boxcar", "🛻", "UNCOMMON", 370, "#34d399"],
  ["Turbo Skates", "⛸️", "UNCOMMON", 350, "#34d399"],
  ["Pixel Pet", "🐤", "UNCOMMON", 390, "#34d399"],
  ["Honey Sword", "🍯", "UNCOMMON", 330, "#34d399"],
  ["Cactus Buddy", "🌵", "UNCOMMON", 210, "#34d399"],
  ["Moon Boots", "🌙", "UNCOMMON", 400, "#34d399"],
  ["Wave Radio", "📻", "UNCOMMON", 265, "#34d399"],
  ["Boulder Fist", "✊", "UNCOMMON", 345, "#34d399"],
  ["Magic Flute", "🪈", "UNCOMMON", 375, "#34d399"],
  ["Tide Pool", "🐠", "UNCOMMON", 230, "#34d399"],
];

const RARE: ItemTuple[] = [
  ["Neon Shard", "💠", "RARE", 480, "#38e1ff"],
  ["Cobalt Katana", "⚔️", "RARE", 720, "#38e1ff"],
  ["Arc Reactor Toy", "⚛️", "RARE", 840, "#38e1ff"],
  ["Frost Gauntlet", "🧊", "RARE", 680, "#38e1ff"],
  ["Plasma Cape", "🦸", "RARE", 900, "#38e1ff"],
  ["Void Marble", "🔮", "RARE", 760, "#38e1ff"],
  ["Steampunk Visor", "🕶️", "RARE", 640, "#38e1ff"],
  ["Comet Charm", "☄️", "RARE", 950, "#38e1ff"],
  ["Laser Lens", "🔦", "RARE", 580, "#38e1ff"],
  ["Thunder Drum", "🥁", "RARE", 820, "#38e1ff"],
  ["Glacier Rose", "🌹", "RARE", 700, "#38e1ff"],
  ["Astro Helmet", "👨‍🚀", "RARE", 1100, "#38e1ff"],
  ["Quartz Whip", "🪢", "RARE", 620, "#38e1ff"],
  ["Ion Blaster", "🔫", "RARE", 1050, "#38e1ff"],
  ["Wisp Lantern", "🏮", "RARE", 660, "#38e1ff"],
  ["Circuit Board", "🖥️", "RARE", 740, "#38e1ff"],
  ["Rocket Board", "🛹", "RARE", 1150, "#38e1ff"],
  ["Sapphire Wings", "🦋", "RARE", 980, "#38e1ff"],
  ["Meteor Case", "💼", "RARE", 870, "#38e1ff"],
  ["Holo Disc", "💿", "RARE", 790, "#38e1ff"],
  ["Static Cloak", "🧥", "RARE", 710, "#38e1ff"],
  ["Prism Spear", "🔱", "RARE", 1180, "#38e1ff"],
  ["Echo Horn", "📯", "RARE", 690, "#38e1ff"],
  ["Tidal Trinket", "🌊", "RARE", 630, "#38e1ff"],
  ["Zephyr Fan", "🪭", "RARE", 590, "#38e1ff"],
  ["Nova Pin", "📌", "RARE", 1010, "#38e1ff"],
];

const EPIC: ItemTuple[] = [
  ["Pulse Blade", "🗡️", "EPIC", 1450, "#a855f7"],
  ["Orbit Halo", "😇", "EPIC", 2100, "#a855f7"],
  ["Phantom Mask", "🎭", "EPIC", 1750, "#a855f7"],
  ["Crimson Edge", "🔪", "EPIC", 1900, "#a855f7"],
  ["Gravity Boots", "🥾", "EPIC", 2400, "#a855f7"],
  ["Nebula Cloak", "🌌", "EPIC", 2600, "#a855f7"],
  ["Aegis Core", "🛡️", "EPIC", 1600, "#a855f7"],
  ["Venom Fang", "🐍", "EPIC", 2250, "#a855f7"],
  ["Holo Samurai", "🤺", "EPIC", 2850, "#a855f7"],
  ["Lunar Scythe", "🌙", "EPIC", 2500, "#a855f7"],
  ["Thunderbird", "🦅", "EPIC", 2000, "#a855f7"],
  ["Phantom Drive", "💾", "EPIC", 1850, "#a855f7"],
  ["Obsidian Helm", "⛑️", "EPIC", 2350, "#a855f7"],
  ["Solar Flare", "🔆", "EPIC", 2700, "#a855f7"],
  ["Warp Key", "🗝️", "EPIC", 1550, "#a855f7"],
  ["Dragon Mail", "🐉", "EPIC", 2950, "#a855f7"],
  ["Mirage Dagger", "🔪", "EPIC", 1800, "#a855f7"],
  ["Tempest Staff", "🪄", "EPIC", 2650, "#a855f7"],
  ["Ghost Engine", "🚂", "EPIC", 3100, "#a855f7"],
  ["Aurora Boreal", "🌈", "EPIC", 2800, "#a855f7"],
  ["Cosmic Anchor", "⚓", "EPIC", 1950, "#a855f7"],
  ["Nightshade Bow", "🏹", "EPIC", 2450, "#a855f7"],
  ["Riot Shield", "🛡️", "EPIC", 1700, "#a855f7"],
  ["Synth Wave", "🎹", "EPIC", 2200, "#a855f7"],
];

const LEGENDARY: ItemTuple[] = [
  ["Galaxy Core", "🌠", "LEGENDARY", 5200, "#fbbf24"],
  ["Phoenix Plume", "🔥", "LEGENDARY", 6100, "#fbbf24"],
  ["Wyrm Heart", "❤️‍🔥", "LEGENDARY", 8800, "#fbbf24"],
  ["Chrono Watch", "⌚", "LEGENDARY", 4700, "#fbbf24"],
  ["Nova Crown", "👑", "LEGENDARY", 6900, "#fbbf24"],
  ["Starforge Hammer", "🔨", "LEGENDARY", 7400, "#fbbf24"],
  ["Celestial Bow", "🏹", "LEGENDARY", 5600, "#fbbf24"],
  ["Infinity Gauntlet Toy", "🧤", "LEGENDARY", 8200, "#fbbf24"],
  ["Aurora Blade", "⚔️", "LEGENDARY", 6500, "#fbbf24"],
  ["Void Walker Boots", "👢", "LEGENDARY", 5900, "#fbbf24"],
  ["Dragon Commander", "🐲", "LEGENDARY", 7900, "#fbbf24"],
  ["Solar Crown", "🌞", "LEGENDARY", 7100, "#fbbf24"],
  ["Quantum Egg", "🥚", "LEGENDARY", 5400, "#fbbf24"],
  ["Leviathan Scale", "🦈", "LEGENDARY", 6700, "#fbbf24"],
  ["Thunder Crown", "⛈️", "LEGENDARY", 6300, "#fbbf24"],
  ["Runed Greatsword", "🗡️", "LEGENDARY", 7600, "#fbbf24"],
  ["Eclipse Mask", "🌒", "LEGENDARY", 7200, "#fbbf24"],
  ["Titanium Titan", "🤖", "LEGENDARY", 8500, "#fbbf24"],
  ["Midas Touch", "✋", "LEGENDARY", 8100, "#fbbf24"],
  ["Genesis Scroll", "📜", "LEGENDARY", 5800, "#fbbf24"],
];

const MYTHIC: ItemTuple[] = [
  ["Void Eternity", "🕳️", "MYTHIC", 24000, "#ec4899"],
  ["Elder Dragon", "🐲", "MYTHIC", 52000, "#ec4899"],
  ["The Singularity", "🌐", "MYTHIC", 240000, "#ec4899"],
  ["Sentience Chip", "🧠", "MYTHIC", 61000, "#ec4899"],
  ["Nova Sovereign", "👑", "MYTHIC", 38000, "#ec4899"],
  ["Cosmic Devourer", "🦑", "MYTHIC", 45000, "#ec4899"],
  ["Eternal Flare", "🎆", "MYTHIC", 28000, "#ec4899"],
  ["Genesis Blade", "⚔️", "MYTHIC", 72000, "#ec4899"],
  ["Oblivion Mask", "🎭", "MYTHIC", 33000, "#ec4899"],
  ["Star Eater", "⭐", "MYTHIC", 99000, "#ec4899"],
  ["Dimensional Key", "🗝️", "MYTHIC", 26000, "#ec4899"],
  ["Infinity Core", "♾️", "MYTHIC", 120000, "#ec4899"],
  ["Empress of Dawn", "🌅", "MYTHIC", 58000, "#ec4899"],
  ["The First Spark", "✨", "MYTHIC", 150000, "#ec4899"],
  ["Abyss Walker", "🚶", "MYTHIC", 31000, "#ec4899"],
  ["Crown of Cinders", "🔥", "MYTHIC", 49000, "#ec4899"],
];

// ───────────────────────────── cases ─────────────────────────────
// slot weight pattern: most common → rarest (sums to 100)
const SLOT_WEIGHTS = [34, 24, 16, 10, 7, 5, 3, 1];

interface CaseSpec {
  name: string;
  slug: string;
  emoji: string;
  color: string;
  tagline: string;
  // rarity tiers drawn per slot (8 slots, ascending rarity)
  mix: number[]; // index into [COMMON, UNCOMMON, RARE, EPIC, LEGENDARY, MYTHIC]
}

const CASES: CaseSpec[] = [
  { name: "Starter Capsule", slug: "starter-capsule", emoji: "📦", color: "#38e1ff", tagline: "Your first taste of the vault.", mix: [0, 0, 0, 1, 1, 2, 3, 5] },
  { name: "Street Cache", slug: "street-cache", emoji: "🛹", color: "#34d399", tagline: "Sidewalk legends and garage gold.", mix: [0, 0, 1, 1, 2, 2, 3, 4] },
  { name: "Lucky Crate", slug: "lucky-crate", emoji: "🍀", color: "#22c55e", tagline: "Feeling lucky? Statistically, be careful.", mix: [0, 0, 1, 1, 2, 3, 3, 5] },
  { name: "Cosmic Crate", slug: "cosmic-crate", emoji: "🌌", color: "#8b5cf6", tagline: "Treasures from the far orbit.", mix: [0, 1, 1, 2, 2, 3, 4, 5] },
  { name: "Ocean Relic", slug: "ocean-relic", emoji: "🌊", color: "#0ea5e9", tagline: "Pulled from the neon trenches.", mix: [0, 1, 1, 2, 2, 3, 4, 5] },
  { name: "Ember Box", slug: "ember-box", emoji: "🔥", color: "#f97316", tagline: "Everything in here is still warm.", mix: [0, 1, 2, 2, 3, 3, 4, 5] },
  { name: "Frost Vault", slug: "frost-vault", emoji: "🧊", color: "#67e8f9", tagline: "Frozen for a thousand patches.", mix: [1, 1, 2, 2, 3, 3, 4, 5] },
  { name: "Neon Night", slug: "neon-night", emoji: "🌃", color: "#ec4899", tagline: "The city never sleeps. Neither do its drops.", mix: [1, 1, 2, 2, 3, 4, 4, 5] },
  { name: "Dragon Vault", slug: "dragon-vault", emoji: "🐉", color: "#f59e0b", tagline: "Scales, fire and ancient gold.", mix: [1, 2, 2, 3, 3, 4, 4, 5] },
  { name: "Cyber Cache", slug: "cyber-cache", emoji: "🤖", color: "#22d3ee", tagline: "High-stakes machine relics.", mix: [1, 2, 2, 3, 3, 4, 5, 5] },
  { name: "Shadow Case", slug: "shadow-case", emoji: "🌑", color: "#6366f1", tagline: "Open only if the light doesn't matter.", mix: [1, 2, 2, 3, 4, 4, 5, 5] },
  { name: "Royal Treasury", slug: "royal-treasury", emoji: "🏰", color: "#eab308", tagline: "Fit for a coin-obsessed monarch.", mix: [2, 2, 3, 3, 4, 4, 5, 5] },
  { name: "Void Chest", slug: "void-chest", emoji: "🕳️", color: "#a855f7", tagline: "The void stares back — with loot.", mix: [2, 2, 3, 3, 4, 5, 5, 5] },
  { name: "Galaxy Strongbox", slug: "galaxy-strongbox", emoji: "🌠", color: "#60a5fa", tagline: "A whole spiral arm of value.", mix: [2, 3, 3, 4, 4, 5, 5, 5] },
  { name: "Phoenix Chest", slug: "phoenix-chest", emoji: "🕊️", color: "#fb7185", tagline: "Rise from your empty balance.", mix: [2, 3, 3, 4, 4, 5, 5, 5] },
  { name: "Nova Supreme", slug: "nova-supreme", emoji: "💎", color: "#f43f5e", tagline: "The flagship. The myth. The 0.5%.", mix: [2, 3, 4, 4, 5, 5, 5, 5] },
];

async function main() {
  console.log("🌱 Seeding NovaFlip…");

  // ── items ──
  const allTuples = [...COMMON, ...UNCOMMON, ...RARE, ...EPIC, ...LEGENDARY, ...MYTHIC];
  const slugify = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const items = await Promise.all(
    allTuples.map(([name, emoji, rarity, value, color]) =>
      prisma.item.upsert({
        where: { slug: slugify(name) },
        update: { emoji, rarity: rarity as never, value, color },
        create: { name, slug: slugify(name), emoji, rarity: rarity as never, value, color },
      })
    )
  );
  console.log(`  ✓ ${items.length} items`);

  const itemsByRarity = (rarity: number) => {
    const keys = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];
    return items.filter((i: any) => i.rarity === keys[rarity]).sort((a: any, b: any) => a.value - b.value);
  };

  // ── cases & odds ──
  let evTotal = 0;
  for (const spec of CASES) {
    const kase = await prisma.case.upsert({
      where: { slug: spec.slug },
      update: { name: spec.name, emoji: spec.emoji, color: spec.color, tagline: spec.tagline, isActive: true },
      create: { name: spec.name, slug: spec.slug, emoji: spec.emoji, color: spec.color, tagline: spec.tagline, price: 100 },
    });

    // pick an item per slot from the mapped rarity pool (cycling through pool)
    const slotItems = spec.mix.map((rarityIdx, i) => {
      const pool = itemsByRarity(rarityIdx);
      return pool[(i * 3 + spec.slug.length) % pool.length];
    }).sort((a: any, b: any) => a.value - b.value);

    // expected value & price (with ~8% margin)
    let ev = 0;
    slotItems.forEach((item: any, i: number) => (ev += (SLOT_WEIGHTS[i] / 100) * item.value));
    const price = Math.max(50, Math.round((ev * 1.08) / 10) * 10);
    evTotal += ev;

    await prisma.case.update({ where: { id: kase.id }, data: { price } });
    await prisma.caseItem.deleteMany({ where: { caseId: kase.id } });
    await prisma.caseItem.createMany({
      data: slotItems.map((item: any, i: number) => ({ caseId: kase.id, itemId: item.id, chance: SLOT_WEIGHTS[i] / 100 })),
    });
  }
  console.log(`  ✓ ${CASES.length} cases (avg EV ~${Math.round(evTotal / CASES.length)} coins)`);

  // ── promo codes ──
  const promos = [
    { code: "WELCOME100", reward: 100, maxUses: 100000, minLevel: 1 },
    { code: "NOVA250", reward: 250, maxUses: 50000, minLevel: 2 },
    { code: "FIRSTFLIP", reward: 500, maxUses: 10000, minLevel: 3 },
    { code: "HIGHROLLER", reward: 2500, maxUses: 500, minLevel: 10 },
  ];
  for (const p of promos) {
    await prisma.promoCode.upsert({ where: { code: p.code }, update: p, create: p });
  }
  console.log(`  ✓ ${promos.length} promo codes`);

  // ── achievements ──
  const achievements = [
    { key: "wager-1k", name: "First Steps", description: "Wager 1,000 coins in total", icon: "👣", metric: "WAGER_COINS", threshold: 1000, xpReward: 50, coinReward: 100 },
    { key: "wager-10k", name: "Warming Up", description: "Wager 10,000 coins in total", icon: "🔥", metric: "WAGER_COINS", threshold: 10000, xpReward: 100, coinReward: 250 },
    { key: "wager-100k", name: "Regular", description: "Wager 100,000 coins in total", icon: "💪", metric: "WAGER_COINS", threshold: 100000, xpReward: 250, coinReward: 1000 },
    { key: "wager-1m", name: "Whale Watcher", description: "Wager 1,000,000 coins in total", icon: "🐋", metric: "WAGER_COINS", threshold: 1000000, xpReward: 1000, coinReward: 10000 },
    { key: "games-10", name: "Getting Started", description: "Play 10 games", icon: "🎮", metric: "PLAY_GAMES", threshold: 10, xpReward: 40, coinReward: 50 },
    { key: "games-100", name: "Grinder", description: "Play 100 games", icon: "⚙️", metric: "PLAY_GAMES", threshold: 100, xpReward: 150, coinReward: 500 },
    { key: "games-1000", name: "Machine", description: "Play 1,000 games", icon: "🤖", metric: "PLAY_GAMES", threshold: 1000, xpReward: 500, coinReward: 2500 },
    { key: "wins-5", name: "Winner", description: "Win 5 games", icon: "🏆", metric: "WIN_GAMES", threshold: 5, xpReward: 40, coinReward: 100 },
    { key: "wins-50", name: "Champion", description: "Win 50 games", icon: "🥇", metric: "WIN_GAMES", threshold: 50, xpReward: 200, coinReward: 750 },
    { key: "wins-500", name: "Legend", description: "Win 500 games", icon: "👑", metric: "WIN_GAMES", threshold: 500, xpReward: 600, coinReward: 5000 },
    { key: "cases-5", name: "Unboxer", description: "Open 5 cases", icon: "📦", metric: "OPEN_CASES", threshold: 5, xpReward: 40, coinReward: 100 },
    { key: "cases-50", name: "Collector", description: "Open 50 cases", icon: "🗃️", metric: "OPEN_CASES", threshold: 50, xpReward: 200, coinReward: 750 },
    { key: "cases-250", name: "Museum Curator", description: "Open 250 cases", icon: "🏛️", metric: "OPEN_CASES", threshold: 250, xpReward: 500, coinReward: 3000 },
    { key: "big-5k", name: "Nice Hit", description: "Win 5,000+ coins in a single round", icon: "💥", metric: "BIGGEST_WIN", threshold: 5000, xpReward: 150, coinReward: 500 },
    { key: "big-50k", name: "Monster Hit", description: "Win 50,000+ coins in a single round", icon: "🌋", metric: "BIGGEST_WIN", threshold: 50000, xpReward: 400, coinReward: 2500 },
    { key: "big-500k", name: "Myth Maker", description: "Win 500,000+ coins in a single round", icon: "🌌", metric: "BIGGEST_WIN", threshold: 500000, xpReward: 1000, coinReward: 20000 },
  ];
  for (const a of achievements) {
    await prisma.achievement.upsert({
      where: { key: a.key },
      update: a as never,
      create: a as never,
    });
  }
  console.log(`  ✓ ${achievements.length} achievements`);

  // ── missions ──
  const missions = [
    { key: "daily-games", name: "Daily Warmup", description: "Play 10 games today", type: "DAILY", metric: "PLAY_GAMES", goal: 10, reward: 200, xpReward: 25 },
    { key: "daily-wager", name: "Spender", description: "Wager 500 coins today", type: "DAILY", metric: "WAGER_COINS", goal: 500, reward: 150, xpReward: 20 },
    { key: "daily-wins", name: "Triple Threat", description: "Win 3 games today", type: "DAILY", metric: "WIN_GAMES", goal: 3, reward: 120, xpReward: 20 },
    { key: "daily-cases", name: "Unbox Therapy", description: "Open 3 cases today", type: "DAILY", metric: "OPEN_CASES", goal: 3, reward: 180, xpReward: 25 },
    { key: "weekly-games", name: "Marathon Runner", description: "Play 75 games this week", type: "WEEKLY", metric: "PLAY_GAMES", goal: 75, reward: 1000, xpReward: 150 },
    { key: "weekly-wager", name: "Deep Pockets", description: "Wager 10,000 coins this week", type: "WEEKLY", metric: "WAGER_COINS", goal: 10000, reward: 1500, xpReward: 200 },
    { key: "weekly-wins", name: "Win Machine", description: "Win 25 games this week", type: "WEEKLY", metric: "WIN_GAMES", goal: 25, reward: 1200, xpReward: 175 },
    { key: "weekly-bigwin", name: "High Impact", description: "Win 5,000+ coins in a single round this week", type: "WEEKLY", metric: "BIGGEST_WIN", goal: 5000, reward: 800, xpReward: 120 },
  ];
  for (const m of missions) {
    await prisma.mission.upsert({
      where: { key_type: { key: m.key, type: m.type as never } },
      update: { ...m, active: true } as never,
      create: m as never,
    });
  }
  console.log(`  ✓ ${missions.length} missions`);

  // ── game configs ──
  const games = ["COINFLIP", "JACKPOT", "CASES", "TOWERS", "MINES", "CRASH", "WHEEL", "DICE"];
  for (const game of games) {
    await prisma.gameConfig.upsert({
      where: { game: game as never },
      update: {},
      create: { game: game as never, enabled: true, minBet: 1, maxBet: 100000 },
    });
  }
  console.log(`  ✓ ${games.length} game configs`);

  // ── admin + demo users ──
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "NovaAdmin!2026";
  const admin = await prisma.user.upsert({
    where: { email: "admin@novaflip.gg" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@novaflip.gg",
      username: "nova_admin",
      name: "Nova Admin",
      hashedPassword: await bcrypt.hash(adminPassword, 12),
      role: "ADMIN",
      balance: 1_000_000,
      xp: 500_000,
      level: 71,
      referralCode: "NOVAADMIN",
      ...randomSeeds(),
    },
  });
  console.log(`  ✓ admin account admin@novaflip.gg (${adminPassword})`);

  const demoUsers: any[] = [];
  const demoNames = ["nova_ace", "lunarwolf", "pixelking", "voidrunner", "starcrafter", "nebulax", "cometchaser", "echo_rex", "flux_07", "aurorab"];
  for (let i = 0; i < demoNames.length; i++) {
    const xp = int(2000, 250_000);
    const user = await prisma.user.upsert({
      where: { username: demoNames[i] },
      update: {},
      create: {
        email: `${demoNames[i]}@demo.novaflip.gg`,
        username: demoNames[i],
        name: demoNames[i],
        hashedPassword: await bcrypt.hash("DemoPlayer!2026", 12),
        balance: int(5_000, 900_000),
        xp,
        level: Math.max(1, Math.floor(Math.sqrt(xp / 50))),
        totalWagered: int(50_000, 4_000_000),
        totalWon: int(40_000, 3_800_000),
        biggestWin: int(10_000, 800_000),
        gamesPlayed: int(200, 4000),
        gamesWon: int(80, 1800),
        casesOpened: int(0, 300),
        referralCode: `DEMO${i}${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
        ...randomSeeds(),
      },
    });
    demoUsers.push(user);
  }
  console.log(`  ✓ ${demoUsers.length} demo players`);

  // ── two weeks of demo activity (bets + transactions) ──
  const betGames = ["COINFLIP", "WHEEL", "DICE", "MINES", "TOWERS", "CRASH", "CASES"];
  const activity = [] as any[];
  for (let day = 13; day >= 0; day--) {
    const count = int(14, 40);
    for (let i = 0; i < count; i++) {
      const user = pick(demoUsers);
      const amount = pick([25, 50, 100, 250, 500, 1000, 2500, 5000]);
      const won = Math.random() < 0.45;
      const multiplier = won ? pick([1.2, 1.5, 1.96, 2, 2.5, 3, 5, 10]) : 0;
      const payout = won ? Math.floor(amount * multiplier) : 0;
      const createdAt = new Date(Date.now() - day * 86_400_000 - int(0, 86_400_000 / 2));
      activity.push({
        userId: user.id,
        game: pick(betGames),
        amount,
        payout,
        multiplier,
        status: "COMPLETE",
        serverSeedHash: sha256(crypto.randomBytes(8).toString("hex")),
        clientSeed: "demo",
        nonce: int(1, 9999),
        createdAt,
        settledAt: createdAt,
      });
    }
  }
  await prisma.bet.createMany({ data: activity });
  console.log(`  ✓ ${activity.length} demo bets across 14 days`);

  // welcome notification for the admin
  await prisma.notification.create({
    data: {
      userId: admin.id,
      type: "system",
      title: "Seed complete 🌱",
      body: "Platform is ready. Review games, promos and requests from the admin panel.",
      link: "/admin",
    },
  }).catch(() => {});

  console.log("✅ Seed finished!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
