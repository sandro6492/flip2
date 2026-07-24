import type { Metadata } from "next";
import { WheelGame } from "@/components/games/wheel-game";

export const metadata: Metadata = {
  title: "Wheel",
  description: "Spin the neon wheel for up to 10x.",
};

export default function Page() {
  return <WheelGame />;
}
