"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";

export function CTA() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7 }}
        className="relative overflow-hidden rounded-4xl border border-white/10 px-6 py-16 text-center"
      >
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-neon-blue/15 via-neon-violet/10 to-neon-pink/15" />
        <div className="absolute left-1/2 top-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neon-purple/20 blur-[100px]" />
        <div className="mx-auto mb-6 w-fit animate-float">
          <LogoMark size={64} />
        </div>
        <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold text-white sm:text-5xl">
          Your first streak starts <span className="text-gradient">tonight</span>
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-slate-400">
          Free coins on sign-up, a daily reward waiting, and eight games that settle instantly. No deposits, no card —
          just play.
        </p>
        <Link href="/register" className="mt-8 inline-block">
          <motion.span
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex h-14 items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-blue to-neon-violet px-10 text-base font-bold text-night-950 shadow-glow-blue"
          >
            Create free account <ArrowRight className="h-5 w-5" />
          </motion.span>
        </Link>
      </motion.div>
    </section>
  );
}
