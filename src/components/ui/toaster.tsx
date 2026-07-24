"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, Trophy, X, XCircle } from "lucide-react";
import { useToasts, type Toast } from "@/stores/toasts";
import { cn } from "@/lib/utils";

const icons = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
  error: <XCircle className="h-5 w-5 text-rose-400" />,
  info: <Info className="h-5 w-5 text-neon-blue" />,
  win: <Trophy className="h-5 w-5 text-amber-400" />,
};

const accents = {
  success: "border-emerald-400/40",
  error: "border-rose-400/40",
  info: "border-neon-blue/40",
  win: "border-amber-400/50 shadow-glow-gold",
};

function ToastCard({ toast }: { toast: Toast }) {
  const dismiss = useToasts((s) => s.dismiss);
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), 4500);
    return () => clearTimeout(t);
  }, [toast.id, dismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 60, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={cn(
        "pointer-events-auto flex w-80 items-start gap-3 rounded-2xl border bg-night-900/95 p-4 shadow-xl backdrop-blur-xl",
        accents[toast.type]
      )}
    >
      {icons[toast.type]}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">{toast.title}</p>
        {toast.description && <p className="mt-0.5 text-xs text-slate-400">{toast.description}</p>}
      </div>
      <button onClick={() => dismiss(toast.id)} className="text-slate-500 transition hover:text-white">
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[100] flex flex-col gap-3">
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
