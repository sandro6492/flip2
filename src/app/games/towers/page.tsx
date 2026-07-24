import type { Metadata } from "next";
import { TowersGame } from "@/components/games/towers-game";

export const metadata: Metadata = {
  title: "Towers",
  description: "Climb floor by floor — one skull ends the run.",
};

export default function Page() {
  return <TowersGame />;
}
