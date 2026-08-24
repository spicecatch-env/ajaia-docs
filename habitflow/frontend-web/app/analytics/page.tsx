"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { analyticsAPI } from "@/lib/api";
import clsx from "clsx";

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [weekly, setWeekly] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsAPI.summary(),
      analyticsAPI.heatmap(90),
      analyticsAPI.weekly(),
    ]).then(([s, h, w]) => {
      setSummary(s.data);
      setHeatmap(h.data);
      setWeekly(w.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-primary-400 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const xpForNext = summary?.xp_to_next_level ?? 100;
  const xpPct = Math.min(100, Math.round(((summary?.xp ?? 0) % xpForNext) / xpForNext * 100));

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Header */}
      <div className="bg-white px-5 pt-8 pb-5 shadow-soft">
        <div className="max-w-xl mx-auto">
          <h1 className="text-2xl font-extrabold text-slate-800">Analytics</h1>
          <p className="text-slate-400 text-sm mt-0.5 font-semibold">Your habit journey at a glance</p>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 mt-5 space-y-5">

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Completion Rate", value: `${summary?.completion_rate ?? 0}%`, color: "#14b8a6", emoji: "🎯" },
            { label: "Best Streak", value: `${summary?.best_streak ?? 0} days`, color: "#f97316", emoji: "🔥" },
            { label: "Current Streak", value: `${summary?.current_streak ?? 0} days`, color: "#38bdf8", emoji: "⚡" },
            { label: "Total Done", value: summary?.completed ?? 0, color: "#22c55e", emoji: "✅" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              className="card"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
            >
              <div className="text-xl mb-1">{stat.emoji}</div>
              <div className="text-2xl font-extrabold" style={{ color: stat.color }}>
                {stat.value}
              </div>
              <div className="text-xs text-slate-400 font-semibold mt-0.5">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Level + XP bar */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="font-extrabold text-slate-800 text-lg">Level {summary?.level ?? 1}</div>
              <div className="text-xs text-slate-400 font-semibold">{summary?.xp ?? 0} XP total</div>
            </div>
            <div className="text-3xl">🏆</div>
          </div>
          <div className="bg-slate-100 rounded-full h-3 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-primary-400 to-teal-400"
              initial={{ width: 0 }}
              animate={{ width: `${xpPct}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
          <div className="text-xs text-slate-400 font-semibold mt-1.5 text-right">
            {xpPct}% to Level {(summary?.level ?? 1) + 1}
          </div>
        </div>

        {/* Weekly bar chart */}
        <div className="card">
          <h3 className="font-extrabold text-slate-700 mb-4">This Week</h3>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={weekly} barSize={28}>
              <XAxis dataKey="day" tick={{ fontSize: 11, fontWeight: 600, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.1)", fontWeight: 600 }}
                formatter={(val: any) => [`${val}%`, "Completion"]}
              />
              <Bar dataKey="pct" radius={[8, 8, 0, 0]}>
                {weekly.map((entry, i) => (
                  <Cell key={i} fill={entry.pct >= 80 ? "#14b8a6" : entry.pct >= 50 ? "#38bdf8" : "#e2e8f0"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Heatmap */}
        <div className="card">
          <h3 className="font-extrabold text-slate-700 mb-4">90-Day Heatmap</h3>
          <Heatmap data={heatmap} />
          <div className="flex items-center gap-2 mt-3 justify-end">
            <span className="text-xs text-slate-400 font-semibold">Less</span>
            {["#f1f5f9", "#bae6fd", "#38bdf8", "#0ea5e9"].map((c) => (
              <div key={c} className="w-3.5 h-3.5 rounded-sm" style={{ background: c }} />
            ))}
            <span className="text-xs text-slate-400 font-semibold">More</span>
          </div>
        </div>

        {/* Streak freeze tokens */}
        <div className="card flex items-center justify-between">
          <div>
            <div className="font-extrabold text-slate-800">Streak Freeze ❄️</div>
            <div className="text-xs text-slate-400 font-semibold mt-0.5">
              Protects your streak if you miss a day
            </div>
          </div>
          <div className="text-2xl font-extrabold text-primary-500">
            ×{summary?.streak_freeze_tokens ?? 0}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Heatmap component ──────────────────────────────────────
const LEVEL_COLORS = ["#f1f5f9", "#bae6fd", "#38bdf8", "#0ea5e9"];

function Heatmap({ data }: { data: any[] }) {
  const weeks: any[][] = [];
  let week: any[] = [];

  data.forEach((day, i) => {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  });
  if (week.length > 0) weeks.push(week);

  return (
    <div className="flex gap-1 overflow-x-auto pb-1">
      {weeks.map((w, wi) => (
        <div key={wi} className="flex flex-col gap-1">
          {w.map((day, di) => (
            <motion.div
              key={di}
              className="w-3.5 h-3.5 rounded-sm cursor-default"
              style={{ background: LEVEL_COLORS[day.level] ?? LEVEL_COLORS[0] }}
              whileHover={{ scale: 1.4 }}
              title={`${day.date}: ${day.count} completed`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: (wi * 7 + di) * 0.002 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
