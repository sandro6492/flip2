import type { Metadata } from "next";
import { JackpotGame } from "@/components/games/jackpot-game";

export const metadata: Metadata = {
  title: "Jackpot",
  description: "One pot, one winner — tickets drawn provably fair.",
};

export default function Page() {
  return <JackpotGame />;
}
