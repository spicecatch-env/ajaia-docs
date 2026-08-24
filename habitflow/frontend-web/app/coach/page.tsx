"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, Sparkles, TrendingUp, Brain, Zap } from "lucide-react";
import { aiAPI } from "@/lib/api";
import { useStore } from "@/store/useStore";
import clsx from "clsx";

interface Message {
  role: "user" | "assistant";
  content: string;
  id: string;
}

const QUICK_PROMPTS = [
  { label: "Motivate me", icon: <Zap size={13} />, msg: "I need motivation to keep going today." },
  { label: "Analyze patterns", icon: <TrendingUp size={13} />, msg: "Analyze my habit patterns and tell me where I'm struggling." },
  { label: "Simplify a habit", icon: <Brain size={13} />, msg: "Help me simplify my hardest habit into something achievable." },
  { label: "Burnout check", icon: <Sparkles size={13} />, msg: "Am I at risk of burnout based on my habits?" },
];

export default function CoachPage() {
  const { user } = useStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "0",
      role: "assistant",
      content: `Hey ${user?.name?.split(" ")[0] || "there"}! 👋 I'm your HabitFlow AI Coach, powered by behavioral science. I can see your habit data and help you build consistency. What's on your mind today?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    setInput("");

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await aiAPI.chat(text);
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: res.data.reply,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: "err", role: "assistant", content: "Sorry, I'm having a moment. Try again in a bit! 🙏" },
      ]);
    }
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* ── Header ─────────────────────────────────────── */}
      <div className="bg-white px-5 pt-8 pb-4 shadow-soft flex-shrink-0">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-400 to-teal-400
                          flex items-center justify-center shadow-glow">
            <Bot size={22} className="text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-800 text-lg leading-tight">AI Coach</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-slate-400 font-semibold">Powered by Groq · llama3-70b</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Messages ───────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 max-w-xl mx-auto w-full">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={clsx("flex mb-4", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-teal-400
                                flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                  <Bot size={14} className="text-white" />
                </div>
              )}
              <div
                className={clsx(
                  "max-w-[80%] px-4 py-3 rounded-2xl text-sm font-semibold leading-relaxed",
                  msg.role === "user"
                    ? "bg-primary-500 text-white rounded-tr-sm"
                    : "bg-white text-slate-700 shadow-soft rounded-tl-sm"
                )}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 mb-4"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-teal-400
                            flex items-center justify-center">
              <Bot size={14} className="text-white" />
            </div>
            <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-soft">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-slate-300"
                    animate={{ y: [-2, 2, -2] }}
                    transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Quick prompts ──────────────────────────────── */}
      <div className="flex-shrink-0 px-4 pb-2 max-w-xl mx-auto w-full">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {QUICK_PROMPTS.map((p) => (
            <button
              key={p.label}
              onClick={() => sendMessage(p.msg)}
              disabled={isLoading}
              className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl
                         bg-white border border-slate-200 text-slate-600 text-xs font-bold
                         hover:border-primary-300 hover:text-primary-600 transition-all
                         disabled:opacity-50"
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Input ──────────────────────────────────────── */}
      <div className="flex-shrink-0 bg-white px-4 py-4 border-t border-slate-100 max-w-xl mx-auto w-full">
        <div className="flex gap-3 items-end">
          <textarea
            className="flex-1 resize-none border border-slate-200 rounded-2xl px-4 py-3
                       text-slate-800 font-semibold text-sm focus:outline-none
                       focus:border-primary-400 focus:ring-2 focus:ring-primary-100
                       transition-all max-h-32 min-h-[48px]"
            placeholder="Ask your coach anything..."
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
          />
          <motion.button
            className="w-12 h-12 rounded-2xl bg-primary-500 flex items-center justify-center
                       text-white disabled:opacity-50 flex-shrink-0"
            whileTap={{ scale: 0.88 }}
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
          >
            <Send size={18} strokeWidth={2.5} />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
