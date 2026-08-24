"use client";
import { motion } from "framer-motion";

interface Props {
  pct: number;
  completed: number;
  total: number;
  size?: number;
}

export default function ProgressRing({ pct, completed, total, size = 90 }: Props) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const color =
    pct === 100 ? "#22c55e" :
    pct >= 60   ? "#14b8a6" :
    pct >= 30   ? "#38bdf8" :
                  "#94a3b8";

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 90 90">
        {/* Track */}
        <circle
          cx="45" cy="45" r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="8"
        />
        {/* Progress */}
        <motion.circle
          cx="45" cy="45" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={{ transformOrigin: "center", rotate: "-90deg" }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-extrabold text-slate-800 leading-none">
          {pct}%
        </span>
        <span className="text-xs text-slate-400 font-semibold mt-0.5">
          {completed}/{total}
        </span>
      </div>
    </div>
  );
}
