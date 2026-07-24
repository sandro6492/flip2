"use client";

import { useCountUp } from "@/hooks/use-count-up";
import { formatCompact, formatNumber } from "@/lib/utils";

/** Smooth animated number. */
export function CountUp({
  value,
  format = "number",
  duration,
  className,
  prefix = "",
  suffix = "",
}: {
  value: number;
  format?: "number" | "compact";
  duration?: number;
  className?: string;
  prefix?: string;
  suffix?: string;
}) {
  const animated = useCountUp(value, duration);
  return (
    <span className={className}>
      {prefix}
      {format === "compact" ? formatCompact(animated) : formatNumber(animated)}
      {suffix}
    </span>
  );
}
