"use client";

import { useId } from "react";
import { motion } from "framer-motion";

/** Lightweight animated SVG area chart — no chart library needed. */
export function AreaChart({
  data,
  height = 180,
  accent = "#38e1ff",
  formatY = (v: number) => v.toLocaleString(),
}: {
  data: { label: string; value: number }[];
  height?: number;
  accent?: string;
  formatY?: (v: number) => string;
}) {
  const gid = useId();
  if (data.length < 2) return null;

  const W = 640;
  const H = 180;
  const PAD = 8;
  const max = Math.max(...data.map((d) => d.value), 1);
  const X = (i: number) => PAD + (i / (data.length - 1)) * (W - PAD * 2);
  const Y = (v: number) => H - PAD - (v / max) * (H - PAD * 2 - 24);

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${X(i).toFixed(1)},${Y(d.value).toFixed(1)}`).join(" ");
  const area = `${line} L${X(data.length - 1).toFixed(1)},${H - PAD} L${X(0).toFixed(1)},${H - PAD} Z`;

  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${gid}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((t) => (
          <line key={t} x1={PAD} x2={W - PAD} y1={H * t} y2={H * t} stroke="rgba(148,163,184,0.1)" strokeDasharray="4 6" />
        ))}
        <motion.path
          d={area}
          fill={`url(#${gid}-fill)`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.4 }}
        />
        <motion.path
          d={line}
          fill="none"
          stroke={accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: [0.4, 0, 0.2, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${accent}66)` }}
        />
        {data.map((d, i) => (
          <motion.circle
            key={i}
            cx={X(i)}
            cy={Y(d.value)}
            r={i % Math.ceil(data.length / 7) === 0 ? 3 : 0}
            fill={accent}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 + i * 0.03 }}
          />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-600">
        <span>{data[0].label}</span>
        <span className="text-slate-400">peak {formatY(max)}</span>
        <span>{data[data.length - 1].label}</span>
      </div>
    </div>
  );
}
