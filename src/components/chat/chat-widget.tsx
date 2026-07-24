"use client";

/**
 * Global live chat — Socket.io backed, slide-in glass panel.
 */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { Send, Users, X } from "lucide-react";
import { useSocket } from "@/components/providers/socket-provider";
import { useLive } from "@/stores/live";
import { useSettings } from "@/stores/settings";
import { Avatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function ChatWidget() {
  const open = useSettings((s) => s.chatOpen);
  const toggle = useSettings((s) => s.toggleChat);
  const messages = useLive((s) => s.messages);
  const online = useLive((s) => s.online);
  const { socket, connected } = useSocket();
  const { status } = useSession();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, open]);

  const send = () => {
    const content = draft.trim();
    if (!content || !socket) return;
    socket.emit("chat:send", { content });
    setDraft("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 60 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-4 right-4 top-20 z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-night-900/90 shadow-2xl backdrop-blur-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-4 py-3">
            <div>
              <p className="font-display text-sm font-bold text-white">Global Chat</p>
              <p className="flex items-center gap-1 text-xs text-emerald-300">
                <Users className="h-3 w-3" /> {online.toLocaleString()} online
              </p>
            </div>
            <button onClick={toggle} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">
                {connected ? "No messages yet — say hi! 👋" : "Connecting to chat…"}
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className="flex items-start gap-2.5">
                <Avatar name={m.username} size={28} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs">
                    <span
                      className={cn(
                        "font-bold",
                        m.role === "ADMIN" ? "text-neon-purple" : m.role === "MODERATOR" ? "text-neon-blue" : "text-slate-300"
                      )}
                    >
                      {m.username}
                    </span>
                    <span className="rounded bg-white/10 px-1 text-[9px] font-bold text-slate-400">LV{m.level}</span>
                  </p>
                  <p className="break-words text-sm text-slate-200">{m.content}</p>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-white/[0.06] p-3">
            {status === "authenticated" ? (
              <div className="flex items-center gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  maxLength={280}
                  placeholder="Message…"
                  className="h-10 flex-1 rounded-xl border border-white/10 bg-night-950/80 px-3 text-sm text-white placeholder:text-slate-600 focus:border-neon-blue/50 focus:outline-none"
                />
                <button
                  onClick={send}
                  disabled={!draft.trim() || !connected}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-neon-blue to-neon-violet text-night-950 transition enabled:hover:brightness-110 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-slate-500">
                <a href="/login" className="text-neon-blue hover:underline">
                  Sign in
                </a>{" "}
                to join the conversation
              </p>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
