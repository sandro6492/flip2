"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { ChatWidget } from "@/components/chat/chat-widget";

/** Chrome around every page — footer hidden inside the admin panel. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  return (
    <>
      <Navbar />
      <main className="relative z-10 min-h-screen pt-16">{children}</main>
      {!isAdmin && <Footer />}
      <ChatWidget />
    </>
  );
}
