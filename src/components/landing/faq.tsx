import { Accordion } from "@/components/ui/accordion";

const faqs = [
  {
    q: "Is NovaFlip real-money gambling?",
    a: "No. NovaFlip uses virtual coins with no monetary value — they cannot be purchased for cash or cashed out for money. It's a free-to-play arcade experience with a reward loop, not a casino.",
  },
  {
    q: "What does 'provably fair' actually mean?",
    a: "Before you bet, we show you a SHA-256 hash of our secret server seed. Each outcome is computed from HMAC(serverSeed, clientSeed:nonce). After you rotate seeds we reveal the old server seed, so you can independently recompute every past round and confirm nothing was manipulated.",
  },
  {
    q: "How do I get coins?",
    a: "Daily rewards, missions, achievements, promo codes, affiliate commissions and case drops — every pathway is free. New players also receive a starter promo code on sign-up.",
  },
  {
    q: "Why connect my Roblox account?",
    a: "Linking Roblox adds your avatar to your profile, lets you preview your collectibles in the inventory hub, and speeds up item-for-coin trades with our trade URL system. We never ask for your Roblox password.",
  },
  {
    q: "How do multiplayer games like Crash and Jackpot work?",
    a: "Everyone connects to the same websocket room: crash rounds take off every ~10 seconds with a shared multiplier, and jackpot pools every entry into one pot drawn from provably fair tickets.",
  },
  {
    q: "What can I do with items I unbox?",
    a: "Items live in your NovaFlip inventory. Sell them back for coins, risk them in the Upgrade game for something rarer, or request a withdrawal to your Roblox account via trade.",
  },
];

export function FAQ() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-neon-blue">Questions</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Frequently <span className="text-gradient">asked</span>
        </h2>
      </div>
      <Accordion items={faqs} />
    </section>
  );
}
