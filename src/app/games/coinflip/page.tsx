import type { Metadata } from "next";
import { CoinflipGame } from "@/components/games/coinflip-game";

export const metadata: Metadata = {
  title: "Coinflip",
  description: "Call the side and double your coins — 1.96x payout, provably fair.",
};

export default function Page() {
  return <CoinflipGame />;
}
