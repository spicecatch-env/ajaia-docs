"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { aiAPI } from "@/lib/api";

export default function DailyTip() {
  const [tip, setTip] = useState<string>("");

  useEffect(() => {
    aiAPI.dailyTip()
      .then((r) => setTip(r.data.tip))
      .catch(() => {});
  }, []);

  if (!tip) return null;

  return (
    <motion.div
      className="bg-gradient-to-r from-primary-50 to-teal-50 rounded-3xl p-4
                 border border-primary-100"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <div className="flex items-start gap-3">
        <div className="w-7 h-7 rounded-xl bg-primary-500 flex items-center justify-center flex-shrink-0">
          <Sparkles size={14} className="text-white" />
        </div>
        <div>
          <div className="text-xs font-bold text-primary-600 mb-1">AI Coach Tip ✨</div>
          <p className="text-sm text-slate-600 font-semibold leading-relaxed">{tip}</p>
        </div>
      </div>
    </motion.div>
  );
}
