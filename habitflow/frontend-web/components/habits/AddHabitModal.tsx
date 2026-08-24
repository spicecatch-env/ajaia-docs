"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Clock, Zap } from "lucide-react";
import { useStore } from "@/store/useStore";
import { habitsAPI } from "@/lib/api";
import toast from "react-hot-toast";
import clsx from "clsx";

const ICONS = ["⚡", "💧", "📚", "🏋️", "🧘", "✍️", "👟", "😴", "🚿", "🎯", "🥗", "💊"];
const COLORS = ["#38BDF8", "#34D399", "#F97316", "#A78BFA", "#FB7185", "#FBBF24", "#4ADE80", "#22D3EE"];
const TIME_OPTIONS = [
  { value: "morning", label: "🌅 Morning" },
  { value: "afternoon", label: "☀️ Afternoon" },
  { value: "evening", label: "🌙 Evening" },
  { value: "flexible", label: "🕐 Flexible" },
];

export default function AddHabitModal() {
  const { addHabitOpen, setAddHabitOpen, addHabit, user } = useStore();
  const [tab, setTab] = useState<"template" | "custom">("template");
  const [templates, setTemplates] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "", icon: "⚡", color: "#38BDF8",
    frequency: "daily", time_of_day: "flexible",
    reminder_time: "", difficulty: 2,
    is_micro_habit: false,
  });

  useEffect(() => {
    habitsAPI.templates().then((r) => setTemplates(r.data)).catch(() => {});
  }, []);

  const resetForm = () =>
    setForm({ title: "", icon: "⚡", color: "#38BDF8", frequency: "daily", time_of_day: "flexible", reminder_time: "", difficulty: 2, is_micro_habit: false });

  const handleSubmit = async () => {
    if (!form.title.trim()) return toast.error("Give your habit a name!");
    setIsSubmitting(true);
    try {
      await addHabit({ ...form, reminder_time: form.reminder_time || undefined });
      toast.success("Habit created! 🌱");
      setAddHabitOpen(false);
      resetForm();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Failed to create habit");
    }
    setIsSubmitting(false);
  };

  const useTemplate = (t: any) => {
    setForm((f) => ({ ...f, title: t.title, icon: t.icon, color: t.color, difficulty: t.difficulty, time_of_day: t.time_of_day }));
    setTab("custom");
  };

  return (
    <AnimatePresence>
      {addHabitOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setAddHabitOpen(false)}
          />

          {/* Sheet */}
          <motion.div
            className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 max-h-[90vh] overflow-y-auto"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
          >
            {/* Handle */}
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mt-3 mb-1" />

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <h2 className="text-lg font-extrabold text-slate-800">Add Habit</h2>
              <button className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
                onClick={() => setAddHabitOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 px-5 pt-4">
              {(["template", "custom"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={clsx("flex-1 py-2 rounded-xl text-sm font-bold transition-all",
                    tab === t ? "bg-primary-500 text-white" : "bg-slate-100 text-slate-500")}>
                  {t === "template" ? "🚀 Templates" : "✏️ Custom"}
                </button>
              ))}
            </div>

            <div className="px-5 pb-8 pt-4">
              {tab === "template" ? (
                <div className="grid grid-cols-2 gap-3">
                  {templates.map((t, i) => (
                    <motion.button
                      key={i}
                      className="text-left p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-100"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => useTemplate(t)}
                    >
                      <div className="text-2xl mb-2">{t.icon}</div>
                      <div className="text-sm font-bold text-slate-700 leading-tight">{t.title}</div>
                      <div className="text-xs text-slate-400 mt-1">{t.time_of_day}</div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Preview */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl"
                    style={{ background: form.color + "15", border: `2px solid ${form.color}30` }}>
                    <div className="text-3xl">{form.icon}</div>
                    <div>
                      <div className="font-bold text-slate-800">{form.title || "Your habit name"}</div>
                      <div className="text-xs text-slate-400">{form.time_of_day} · difficulty {form.difficulty}/5</div>
                    </div>
                  </div>

                  {/* Name */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">
                      Habit Name
                    </label>
                    <input
                      className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-slate-800
                                 font-semibold focus:outline-none focus:border-primary-400 focus:ring-2
                                 focus:ring-primary-100 transition-all"
                      placeholder="e.g. Drink 8 glasses of water"
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    />
                  </div>

                  {/* Icon picker */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">Icon</label>
                    <div className="flex flex-wrap gap-2">
                      {ICONS.map((ic) => (
                        <button key={ic} onClick={() => setForm((f) => ({ ...f, icon: ic }))}
                          className={clsx("w-10 h-10 rounded-xl text-xl transition-all",
                            form.icon === ic ? "bg-primary-100 ring-2 ring-primary-400 scale-110" : "bg-slate-100")}>
                          {ic}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color picker */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">Color</label>
                    <div className="flex gap-2">
                      {COLORS.map((c) => (
                        <button key={c} onClick={() => setForm((f) => ({ ...f, color: c }))}
                          className={clsx("w-8 h-8 rounded-full transition-transform",
                            form.color === c && "scale-125 ring-2 ring-offset-2 ring-slate-400")}
                          style={{ background: c }} />
                      ))}
                    </div>
                  </div>

                  {/* Time of day */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">
                      <Clock size={11} className="inline mr-1" /> Time of Day
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {TIME_OPTIONS.map((opt) => (
                        <button key={opt.value} onClick={() => setForm((f) => ({ ...f, time_of_day: opt.value }))}
                          className={clsx("py-2.5 rounded-xl text-sm font-semibold transition-all",
                            form.time_of_day === opt.value ? "bg-primary-500 text-white" : "bg-slate-100 text-slate-600")}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Difficulty */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">
                      <Zap size={11} className="inline mr-1" /> Difficulty (1–5)
                    </label>
                    <input type="range" min={1} max={5} step={1}
                      value={form.difficulty}
                      onChange={(e) => setForm((f) => ({ ...f, difficulty: Number(e.target.value) }))}
                      className="w-full accent-primary-500" />
                    <div className="flex justify-between text-xs text-slate-400 mt-1 font-semibold">
                      <span>Easy</span><span>Moderate</span><span>Beast</span>
                    </div>
                  </div>

                  {/* Reminder */}
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">
                      Reminder Time (optional)
                    </label>
                    <input type="time" value={form.reminder_time}
                      onChange={(e) => setForm((f) => ({ ...f, reminder_time: e.target.value }))}
                      className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-slate-800
                                 font-semibold focus:outline-none focus:border-primary-400 transition-all" />
                  </div>

                  {/* Micro habit toggle */}
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-purple-50 border border-purple-100">
                    <div>
                      <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <Sparkles size={14} className="text-purple-500" /> Micro habit
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">Start tiny, build up gradually</div>
                    </div>
                    <button onClick={() => setForm((f) => ({ ...f, is_micro_habit: !f.is_micro_habit }))}
                      className={clsx("w-12 h-6 rounded-full transition-all relative",
                        form.is_micro_habit ? "bg-purple-500" : "bg-slate-200")}>
                      <div className={clsx("absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all",
                        form.is_micro_habit ? "left-7" : "left-1")} />
                    </button>
                  </div>

                  {/* Free tier warning */}
                  {!user?.is_premium && (
                    <div className="text-xs text-amber-600 bg-amber-50 rounded-xl px-4 py-3 font-semibold">
                      ⚠️ Free plan: 3 habits max. Upgrade to Premium for unlimited habits.
                    </div>
                  )}

                  <button className="btn-primary w-full text-base py-4" onClick={handleSubmit} disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Habit 🌱"}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
