import type { Metadata } from "next";
import { DiceGame } from "@/components/games/dice-game";

export const metadata: Metadata = {
  title: "Dice",
  description: "Set your target, roll under it, stack precision wins.",
};

export default function Page() {
  return <DiceGame />;
}
