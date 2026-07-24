import { Hero } from "@/components/landing/hero";
import { LiveWins } from "@/components/landing/live-wins";
import { StatsCards } from "@/components/landing/stats-cards";
import { GamesGrid } from "@/components/landing/games-grid";
import { DailyRewards } from "@/components/landing/daily-rewards";
import { Features } from "@/components/landing/features";
import { FAQ } from "@/components/landing/faq";
import { CTA } from "@/components/landing/cta";

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <Hero />
      <LiveWins />
      <StatsCards />
      <GamesGrid />
      <DailyRewards />
      <Features />
      <FAQ />
      <CTA />
    </div>
  );
}
