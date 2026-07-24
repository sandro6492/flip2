import type { Metadata } from "next";
import { CrashGame } from "@/components/games/crash-game";

export const metadata: Metadata = {
  title: "Crash",
  description: "Ride the shared multiplier and bail before the crash.",
};

export default function Page() {
  return <CrashGame />;
}
