import type { Metadata } from "next";
import { MinesGame } from "@/components/games/mines-game";

export const metadata: Metadata = {
  title: "Mines",
  description: "Clear the grid, dodge mines, cash out in time.",
};

export default function Page() {
  return <MinesGame />;
}
