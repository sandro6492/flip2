"use client";

import { motion } from "framer-motion";
import { Gift, Medal, ShieldCheck, Users, Zap, Bot } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useInView } from "@/hooks/use-count-up";

const features = [
  {
    icon: ShieldCheck,
    title: "Provably fair",
    description: "Every outcome derives from an HMAC-SHA256 seed pair. Rotate seeds anytime, verify every round yourself.",
    accent: "#38e1ff",
  },
  {
    icon: Users,
    title: "Live multiplayer",
    description: "Real-time crash rounds, shared jackpot pots, coinflip duels and global chat over websockets.",
    accent: "#34d399",
  },
  {
    icon: Zap,
    title: "Instant settlement",
    description: "Atomic wallet updates mean your balance, stats, XP and missions move in perfect sync — no pending wins.",
    accent: "#fbbf24",
  },
  {
    icon: Bot,
    title: "Roblox integration",
    description: "Link your Roblox account for avatar flair, inventory previews and streamlined item trades.",
    accent: "#ec4899",
  },
  {
    icon: Medal,
    title: "Deep progression",
    description: "XP levels, daily missions, weekly challenges and achievements that pay real coin rewards.",
    accent: "#a855f7",
  },
  {
    icon: Gift,
    title: "Rewarding economy",
    description: "Daily streaks, promo codes, affiliate earnings and case drops keep your balance moving.",
    accent: "#22d3ee",
  },
];

export function Features() {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);
  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-neon-blue">Why NovaFlip</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Engineered like a <span className="text-gradient">serious platform</span>
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 24 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: (i % 3) * 0.1, duration: 0.55 }}
          >
            <Card hover className="h-full p-6">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ background: `${f.accent}1f`, color: f.accent }}
              >
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.description}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
