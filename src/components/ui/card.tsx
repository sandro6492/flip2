import { type HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Glassmorphism card — the platform's core surface.
 * `glow` adds a colored top-edge gradient line + ambient shadow.
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: string; // hex color for ambient glow
  hover?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, glow, hover, style, children, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl shadow-inner-glow",
        hover && "transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.16] hover:bg-white/[0.06]",
        className
      )}
      style={{
        ...style,
        ...(glow ? { boxShadow: `0 0 40px ${glow}22, inset 0 1px 0 0 rgba(255,255,255,0.08)` } : {}),
      }}
      {...props}
    >
      {glow && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-8 top-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${glow}, transparent)` }}
        />
      )}
      {children}
    </div>
  );
});

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center justify-between gap-3 p-5 pb-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("font-display text-lg font-bold text-white", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-2", className)} {...props} />;
}
