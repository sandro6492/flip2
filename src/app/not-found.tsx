import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="animate-float opacity-80">
        <LogoMark size={72} />
      </div>
      <div>
        <p className="font-mono text-sm font-bold uppercase tracking-[0.3em] text-neon-blue">404</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-white">
          Lost in the <span className="text-gradient">void</span>
        </h1>
        <p className="mt-3 max-w-sm text-slate-400">
          This page drifted out of orbit. Head back to the arcade and try your luck there instead.
        </p>
      </div>
      <Link href="/">
        <Button size="lg">Back to the arcade</Button>
      </Link>
    </div>
  );
}
