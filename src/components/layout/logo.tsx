import Link from "next/link";
import { cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/constants";

/** Original NovaFlip coin mark — two mirrored arcs orbiting a spark. */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="nova-g" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38e1ff" />
          <stop offset="0.55" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="21" stroke="url(#nova-g)" strokeWidth="2.5" opacity="0.35" />
      <path
        d="M24 3a21 21 0 0 1 18.2 10.5"
        stroke="url(#nova-g)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M24 45A21 21 0 0 1 5.8 34.5"
        stroke="url(#nova-g)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M24 14l2.6 6.1 6.4.5-4.9 4.3 1.5 6.3-5.6-3.4-5.6 3.4 1.5-6.3-4.9-4.3 6.4-.5L24 14z"
        fill="url(#nova-g)"
      />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", className)}>
      <div className="transition-transform duration-500 group-hover:rotate-180">
        <LogoMark />
      </div>
      <span className="font-display text-xl font-extrabold tracking-tight text-white">
        Nova
        <span className="bg-brand-gradient bg-clip-text text-transparent">Flip</span>
      </span>
      <span className="sr-only">{SITE_NAME}</span>
    </Link>
  );
}
