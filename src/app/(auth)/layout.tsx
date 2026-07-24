import type { Metadata } from "next";
import { Logo } from "@/components/layout/logo";

export const metadata: Metadata = {
  title: "Account",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col items-center justify-center px-4 py-12">
      <Logo className="mb-8 scale-125" />
      <div className="w-full rounded-3xl border border-white/[0.08] bg-white/[0.04] p-8 shadow-inner-glow backdrop-blur-xl">
        {children}
      </div>
      <p className="mt-6 text-center text-xs leading-relaxed text-slate-600">
        Virtual currency only — no real money. 18+ recommended. By continuing you agree to play responsibly.
      </p>
    </div>
  );
}
