"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "gold" | "outline";
type Size = "sm" | "md" | "lg" | "xl" | "icon";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children">, Pick<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type" | "disabled" | "onClick" | "title" | "name" | "value" | "form"> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-neon-blue to-neon-violet text-night-950 font-bold shadow-glow-blue hover:brightness-110",
  secondary:
    "bg-white/[0.06] border border-white/10 text-white hover:bg-white/[0.1] hover:border-white/20 backdrop-blur",
  ghost: "text-slate-300 hover:text-white hover:bg-white/[0.06]",
  danger: "bg-gradient-to-r from-rose-500 to-red-500 text-white font-semibold hover:brightness-110",
  gold: "bg-gradient-to-r from-amber-400 to-yellow-500 text-night-950 font-bold shadow-glow-gold hover:brightness-110",
  outline: "border border-neon-blue/40 text-neon-blue hover:bg-neon-blue/10",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-base rounded-xl gap-2",
  xl: "h-14 px-8 text-lg rounded-2xl gap-2.5",
  icon: "h-9 w-9 rounded-xl",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, disabled, className, children, ...props },
  ref
) {
  return (
    <motion.button
      ref={ref}
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      whileHover={disabled || loading ? undefined : { y: -1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      disabled={disabled || loading}
      className={cn(
        "relative inline-flex select-none items-center justify-center font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue/60",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </motion.button>
  );
});
