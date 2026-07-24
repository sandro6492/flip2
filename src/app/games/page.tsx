import type { Metadata } from "next";
import { GamesGrid } from "@/components/landing/games-grid";

export const metadata: Metadata = {
  title: "All Games",
  description: "Eight original provably-fair arcade games — coinflip, jackpot, cases, towers, mines, crash, wheel and dice.",
};

export default function GamesPage() {
  return (
    <div className="pt-6">
      <GamesGrid compact />
    </div>
  );
}
