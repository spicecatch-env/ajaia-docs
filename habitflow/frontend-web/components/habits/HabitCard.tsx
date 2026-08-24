"use client";
import { motion } from "framer-motion";
import { Check, SkipForward, Flame } from "lucide-react";
import { Habit } from "@/lib/api";
import clsx from "clsx";

interface Props {
  habit: Habit;
  isCompleting: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

const DIFFICULTY_LABELS = ["", "Easy", "Moderate", "Hard", "Intense", "Beast"];
const DIFFICULTY_COLORS = ["", "#22c55e", "#3b82f6", "#f97316", "#ef4444", "#7c3aed"];

export default function HabitCard({ habit, isCompleting, onComplete, onSkip }: Props) {
  const isDone = habit.today_status === "completed";
  const isSkipped = habit.today_status === "skipped";
  const streak = habit.streaks?.current_streak ?? 0;

  return (
    <motion.div
      className={clsx(
        "habit-card",
        isDone && "completed",
        isSkipped && "skipped"
      )}
      layout
      drag={!isDone && !isSkipped ? "x" : false}
      dragConstraints={{ left: -80, right: 0 }}
      onDragEnd={(_, info) => {
        if (info.offset.x < -60) onSkip();
      }}
      whileDrag={{ scale: 0.98, cursor: "grabbing" }}
    >
      {/* ── Icon bubble ───────────────────────────────── */}
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl flex-shrink-0"
        style={{ backgroundColor: habit.color + "22", border: `2px solid ${habit.color}33` }}
      >
        {habit.icon}
      </div>

      {/* ── Content ───────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={clsx(
              "font-bold text-base truncate",
              isDone ? "text-slate-400 line-through" : "text-slate-800"
            )}
          >
            {habit.title}
          </span>
          {streak >= 3 && (
            <span className="flex items-center gap-0.5 text-xs font-bold text-orange-500">
              <Flame size={11} />
              {streak}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span
            className="text-xs font-semibold"
            style={{ color: DIFFICULTY_COLORS[habit.difficulty] ?? "#64748b" }}
          >
            {DIFFICULTY_LABELS[habit.difficulty] ?? ""}
          </span>
          <span className="text-slate-300 text-xs">•</span>
          <span className="text-xs text-slate-400 font-medium">
            +{habit.xp_per_completion} XP
          </span>
        </div>
      </div>

      {/* ── Action buttons ────────────────────────────── */}
      {!isDone && !isSkipped && (
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Skip btn */}
          <motion.button
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center
                       text-slate-400 hover:bg-slate-200 transition-colors"
            whileTap={{ scale: 0.85 }}
            onClick={(e) => { e.stopPropagation(); onSkip(); }}
          >
            <SkipForward size={14} />
          </motion.button>

          {/* Complete btn */}
          <motion.button
            className="w-11 h-11 rounded-2xl flex items-center justify-center
                       text-white transition-all"
            style={{ background: isCompleting ? "#94a3b8" : habit.color }}
            whileTap={{ scale: 0.85 }}
            animate={isCompleting ? { opacity: 0.7 } : {}}
            onClick={onComplete}
            disabled={isCompleting}
          >
            {isCompleting ? (
              <motion.div
                className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.6 }}
              />
            ) : (
              <Check size={20} strokeWidth={3} />
            )}
          </motion.button>
        </div>
      )}

      {/* Completed checkmark */}
      {isDone && (
        <motion.div
          className="w-10 h-10 rounded-2xl bg-emerald-500 flex items-center justify-center flex-shrink-0"
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
        >
          <Check size={18} strokeWidth={3} className="text-white" />
        </motion.div>
      )}

      {/* Skip hint hint on drag */}
      <div className="absolute right-0 top-0 bottom-0 w-20 rounded-r-3xl
                      bg-gradient-to-l from-slate-100 to-transparent
                      flex items-center justify-end pr-3 pointer-events-none opacity-0
                      group-hover:opacity-100">
        <span className="text-xs text-slate-400 font-semibold">← skip</span>
      </div>
    </motion.div>
  );
}
