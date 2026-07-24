"use client";

/**
 * Animated case opening: a decelerating horizontal reel lands on the
 * server-decided item. Rarities glow, ticks play, confetti on big pulls.
 */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Coins, Package } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiFetch, type CaseDto, type ItemDto } from "@/types";
import { RARITY_META, type RarityKey } from "@/lib/constants";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { toast } from "@/stores/toasts";
import { fireWinConfetti } from "@/lib/confetti";
import { formatNumber, sleep } from "@/lib/utils";
import { useSession } from "next-auth/react";

const CARD_W = 104; // px incl. gap
const REEL_LEN = 62;
const WIN_INDEX = 56;

/** Weighted random pick for the reel's filler cards (visual only). */
function pickFiller(items: CaseDto["items"]): ItemDto {
  const total = items.reduce((a, i) => a + i.chance, 0);
  let roll = Math.random() * total;
  for (const entry of items) {
    roll -= entry.chance;
    if (roll < 0) return entry.item;
  }
  return items[items.length - 1].item;
}

function ReelCard({ item }: { item: ItemDto }) {
  const rarity = RARITY_META[item.rarity as RarityKey] ?? RARITY_META.COMMON;
  return (
    <div
      className="flex h-28 w-24 shrink-0 flex-col items-center justify-center rounded-xl border bg-night-900/90"
      style={{ borderColor: `${rarity.color}55`, boxShadow: `inset 0 -26px 30px -26px ${rarity.glow}` }}
    >
      <span className="text-3xl drop-shadow">{item.emoji}</span>
      <span className="mt-1.5 w-full truncate px-1.5 text-center text-[10px] font-semibold text-slate-300">{item.name}</span>
      <span className="mt-0.5 font-mono text-[10px] font-bold" style={{ color: rarity.color }}>
        {formatNumber(item.value)}
      </span>
    </div>
  );
}

interface OpenResponse {
  item: ItemDto;
  inventoryItemId: string;
  balance: number;
  multiplier: number;
}

export function CaseOpener({ caseData, open, onClose }: { caseData: CaseDto | null; open: boolean; onClose: () => void }) {
  const { status } = useSession();
  const [reel, setReel] = useState<ItemDto[]>([]);
  const [result, setResult] = useState<OpenResponse | null>(null);
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">("idle");
  const controls = useAnimationControls();
  const containerRef = useRef<HTMLDivElement>(null);
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);

  useEffect(() => {
    if (open && caseData) {
      setPhase("idle");
      setResult(null);
      setReel(Array.from({ length: REEL_LEN }, () => pickFiller(caseData.items)));
      controls.set({ x: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, caseData]);

  if (!caseData) return null;

  const spin = async () => {
    if (status !== "authenticated") return toast.info("Sign in to open cases");
    setPhase("spinning");
    setResult(null);
    sfx.bet();

    let data: OpenResponse;
    try {
      const res = await apiFetch<OpenResponse>("/api/games/cases", {
        method: "POST",
        body: JSON.stringify({ caseSlug: caseData.slug }),
      });
      data = res.data;
    } catch (e) {
      setPhase("idle");
      toast.error("Couldn't open case", e instanceof Error ? e.message : undefined);
      return;
    }

    setBalance(data.balance);

    // rebuild the reel with the true winner at WIN_INDEX
    const next = Array.from({ length: REEL_LEN }, () => pickFiller(caseData.items));
    next[WIN_INDEX] = data.item;
    setReel(next);
    controls.set({ x: 0 });

    // landing x: center the winning card in the viewport
    const viewport = containerRef.current?.offsetWidth ?? 480;
    const jitter = (Math.random() - 0.5) * 52;
    const targetX = -(WIN_INDEX * CARD_W - viewport / 2 + CARD_W / 2 + 8) + jitter;

    // decelerating tick sounds
    void (async () => {
      for (let i = 0; i < 40; i++) {
        sfx.caseTick(i);
        await sleep(40 + Math.pow(i, 1.7));
      }
    })();

    await controls.start({ x: targetX, transition: { duration: 5.4, ease: [0.12, 0.72, 0.08, 1] } });

    setResult(data);
    setPhase("done");
    if (data.multiplier >= 2) fireWinConfetti(data.multiplier >= 5);
    if (data.multiplier >= 1) sfx.win();
    else sfx.reveal();
  };

  const sellNow = async () => {
    if (!result) return;
    try {
      const res = await apiFetch<{ credited: number; balance: number }>("/api/inventory/sell", {
        method: "POST",
        body: JSON.stringify({ inventoryItemIds: [result.inventoryItemId] }),
      });
      setBalance(res.data.balance);
      toast.success(`Sold for ${formatNumber(res.data.credited)} coins`);
      setResult(null);
      setPhase("idle");
    } catch (e) {
      toast.error("Sell failed", e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="xl" title={
      <span className="flex items-center gap-2">
        <span className="text-2xl">{caseData.emoji}</span> {caseData.name}
        <Badge tone="gold">{formatNumber(caseData.price)} coins</Badge>
      </span>
    }>
      <div className="space-y-5">
        {/* reel */}
        <div ref={containerRef} className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-night-950/70 py-4">
          {/* center marker */}
          <div className="absolute inset-y-0 left-1/2 z-10 w-0.5 -translate-x-1/2 bg-gradient-to-b from-transparent via-amber-300 to-transparent shadow-[0_0_18px_rgba(251,191,36,0.8)]" />
          <div className="absolute -top-0.5 left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-8 border-t-[10px] border-x-transparent border-t-amber-300" />
          <motion.div animate={controls} className="flex gap-2 pl-4">
            {reel.map((item, i) => (
              <ReelCard key={`${item.id}-${i}`} item={item} />
            ))}
          </motion.div>
        </div>

        {/* action row */}
        {!result ? (
          <Button onClick={spin} loading={phase === "spinning"} size="lg" className="w-full" disabled={phase === "spinning"}>
            <Package className="h-4 w-4" /> Open for {formatNumber(caseData.price)} coins
          </Button>
        ) : (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="rounded-2xl border p-5 text-center"
              style={{
                borderColor: `${RARITY_META[result.item.rarity as RarityKey].color}66`,
                background: `radial-gradient(ellipse at top, ${RARITY_META[result.item.rarity as RarityKey].glow}, transparent 65%)`,
              }}
            >
              <p className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: RARITY_META[result.item.rarity as RarityKey].color }}>
                {RARITY_META[result.item.rarity as RarityKey].label} pull · {result.multiplier}×
              </p>
              <motion.p
                initial={{ scale: 0.4, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 15 }}
                className="my-3 text-6xl"
              >
                {result.item.emoji}
              </motion.p>
              <p className="font-display text-xl font-extrabold text-white">{result.item.name}</p>
              <p className="mt-1 flex items-center justify-center gap-1 font-mono text-sm font-bold text-amber-300">
                <Coins className="h-4 w-4" /> {formatNumber(result.item.value)}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Button variant="secondary" onClick={() => { setResult(null); setPhase("idle"); }}>
                  Keep it
                </Button>
                <Button variant="gold" onClick={sellNow}>
                  Sell for {formatNumber(result.item.value)}
                </Button>
                <Button onClick={() => { setResult(null); spin(); }}>
                  Open again
                </Button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {/* contents & odds */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">Contents & odds</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {caseData.items.map(({ item, chance }) => {
              const r = RARITY_META[item.rarity as RarityKey];
              return (
                <div key={item.id} className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 text-center">
                  <span className="text-2xl">{item.emoji}</span>
                  <p className="mt-1 truncate text-[11px] font-semibold text-white">{item.name}</p>
                  <p className="mt-0.5 text-[10px] font-bold" style={{ color: r.color }}>
                    {(chance * 100).toFixed(chance < 0.01 ? 2 : 1)}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
