"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Zap, Flame, Trophy } from "lucide-react";
import { useStore } from "@/store/useStore";
import HabitCard from "@/components/habits/HabitCard";
import ProgressRing from "@/components/habits/ProgressRing";
import AddHabitModal from "@/components/habits/AddHabitModal";
import CelebrationOverlay from "@/components/habits/CelebrationOverlay";
import DailyTip from "@/components/coach/DailyTip";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const {
    user, today, habits, isLoadingHabits,
    fetchToday, completeHabit, skipHabit,
    addHabitOpen, setAddHabitOpen,
    celebrationHabit, setCelebrationHabit,
  } = useStore();

  const [completingId, setCompletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchToday();
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const handleComplete = async (habitId: string) => {
    setCompletingId(habitId);
    try {
      const result = await completeHabit(habitId);
      const habit = habits.find((h) => h.id === habitId);

      // Show celebration overlay
      if (habit) setCelebrationHabit(habit);

      // Toast with XP
      toast.success(`+${result.xp_earned} XP! 🎉`, { duration: 2000 });

      // Achievement toasts
      if (result.new_achievements?.length > 0) {
        result.new_achievements.forEach((ach: any) => {
          setTimeout(() => {
            toast(`${ach.icon} Achievement unlocked: ${ach.name}!`, {
              duration: 4000,
              style: { background: "#fef3c7", color: "#92400e", fontWeight: 700 },
            });
          }, 800);
        });
      }
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Already done!");
    }
    setCompletingId(null);
  };

  const handleSkip = async (habitId: string) => {
    await skipHabit(habitId);
    toast("Habit skipped for today", { icon: "⏭️" });
  };

  const summary = today?.summary;
  const pendingHabits = habits.filter((h) => h.today_status === "pending");
  const completedHabits = habits.filter((h) => h.today_status === "completed");
  const skippedHabits = habits.filter((h) => h.today_status === "skipped");

  const bestStreak = habits.reduce(
    (max, h) => Math.max(max, h.streaks?.current_streak ?? 0), 0
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="bg-white px-5 pt-8 pb-6 shadow-soft">
        <div className="max-w-xl mx-auto">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-500 font-semibold text-sm">
                {greeting()},
              </p>
              <h1 className="text-2xl font-extrabold text-slate-800 mt-0.5">
                {user?.name?.split(" ")[0]} 👋
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long", month: "long", day: "numeric",
                })}
              </p>
            </div>

            {/* Streak badge */}
            {bestStreak > 0 && (
              <motion.div
                className="streak-badge animate-streak-fire"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.3 }}
              >
                <Flame size={14} />
                {bestStreak} days
              </motion.div>
            )}
          </div>

          {/* Progress ring + stats row */}
          <div className="flex items-center gap-5 mt-5">
            <ProgressRing
              pct={summary?.progress_pct ?? 0}
              completed={summary?.completed ?? 0}
              total={summary?.total ?? 0}
            />
            <div className="flex-1 grid grid-cols-2 gap-3">
              <StatPill
                icon={<Zap size={14} className="text-amber-500" />}
                label="XP Today"
                value={`+${habits.filter(h => h.today_status === "completed").reduce((s, h) => s + h.xp_per_completion, 0)}`}
              />
              <StatPill
                icon={<Trophy size={14} className="text-purple-500" />}
                label="Level"
                value={`Lv ${user?.level ?? 1}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────── */}
      <div className="max-w-xl mx-auto px-4 mt-5 space-y-5">

        {/* Daily AI tip */}
        <DailyTip />

        {/* Pending habits */}
        {pendingHabits.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
              Today's Habits
            </h2>
            <div className="space-y-3">
              <AnimatePresence>
                {pendingHabits.map((habit, i) => (
                  <motion.div
                    key={habit.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -30, height: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <HabitCard
                      habit={habit}
                      isCompleting={completingId === habit.id}
                      onComplete={() => handleComplete(habit.id)}
                      onSkip={() => handleSkip(habit.id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* Empty state */}
        {!isLoadingHabits && habits.length === 0 && (
          <motion.div
            className="card text-center py-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="text-5xl mb-3">🌱</div>
            <h3 className="font-bold text-slate-700 text-lg">No habits yet</h3>
            <p className="text-slate-400 text-sm mt-1 mb-5">
              Add your first habit and start your streak!
            </p>
            <button className="btn-primary" onClick={() => setAddHabitOpen(true)}>
              Add first habit
            </button>
          </motion.div>
        )}

        {/* All done state */}
        {pendingHabits.length === 0 && completedHabits.length > 0 && (
          <motion.div
            className="card text-center py-10"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="text-5xl mb-2">🎉</div>
            <h3 className="font-bold text-emerald-600 text-xl">All done!</h3>
            <p className="text-slate-400 text-sm mt-1">
              You crushed it today. See you tomorrow!
            </p>
          </motion.div>
        )}

        {/* Completed section */}
        {completedHabits.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
              ✅ Completed ({completedHabits.length})
            </h2>
            <div className="space-y-2">
              {completedHabits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  isCompleting={false}
                  onComplete={() => {}}
                  onSkip={() => {}}
                />
              ))}
            </div>
          </section>
        )}

        {/* Skipped section */}
        {skippedHabits.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
              ⏭️ Skipped ({skippedHabits.length})
            </h2>
            <div className="space-y-2">
              {skippedHabits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  isCompleting={false}
                  onComplete={() => handleComplete(habit.id)}
                  onSkip={() => {}}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── FAB ──────────────────────────────────────────── */}
      <motion.button
        className="fixed bottom-24 right-5 w-14 h-14 rounded-full bg-primary-500
                   shadow-glow flex items-center justify-center text-white
                   hover:bg-primary-600 active:scale-90 transition-all z-40"
        whileTap={{ scale: 0.88 }}
        onClick={() => setAddHabitOpen(true)}
      >
        <Plus size={26} strokeWidth={2.5} />
      </motion.button>

      {/* ── Modals ───────────────────────────────────────── */}
      <AddHabitModal />
      <AnimatePresence>
        {celebrationHabit && (
          <CelebrationOverlay
            habit={celebrationHabit}
            onClose={() => setCelebrationHabit(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StatPill({
  icon, label, value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-slate-50 rounded-2xl p-3">
      <div className="flex items-center gap-1 text-xs text-slate-400 font-semibold mb-0.5">
        {icon} {label}
      </div>
      <div className="text-slate-800 font-extrabold text-base">{value}</div>
    </div>
  );
}
