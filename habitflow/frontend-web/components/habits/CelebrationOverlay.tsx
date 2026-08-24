"use client";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Habit } from "@/lib/api";

interface Props {
  habit: Habit;
  onClose: () => void;
}

const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: Math.random() * 360 - 180,
  y: Math.random() * -300 - 50,
  rotate: Math.random() * 720 - 360,
  scale: Math.random() * 0.8 + 0.4,
  color: ["#38bdf8", "#34d399", "#f97316", "#a78bfa", "#fbbf24"][i % 5],
}));

export default function CelebrationOverlay({ habit, onClose }: Props) {
  useEffect(() => {
    const t = setTimeout(onClose, 1800);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Particles */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
        {PARTICLES.map((p) => (
          <motion.div
            key={p.id}
            className="absolute w-3 h-3 rounded-sm"
            style={{ background: p.color }}
            initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
            animate={{
              x: p.x, y: p.y, scale: p.scale,
              rotate: p.rotate, opacity: 0,
            }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        ))}
      </div>

      {/* Card */}
      <motion.div
        className="bg-white rounded-3xl shadow-2xl px-8 py-6 text-center max-w-xs mx-5"
        initial={{ scale: 0.5, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 20 }}
      >
        <motion.div
          className="text-5xl mb-2"
          animate={{ scale: [1, 1.3, 1], rotate: [0, -10, 10, 0] }}
          transition={{ duration: 0.5 }}
        >
          {habit.icon}
        </motion.div>
        <div className="text-2xl font-extrabold text-slate-800">Done! 🎉</div>
        <div className="text-slate-500 font-semibold text-sm mt-1">{habit.title}</div>
        <div className="mt-3 inline-flex items-center gap-1.5 bg-amber-50 text-amber-600
                        font-bold text-sm px-4 py-1.5 rounded-full">
          ⚡ +{habit.xp_per_completion} XP earned
        </div>
      </motion.div>
    </motion.div>
  );
}
