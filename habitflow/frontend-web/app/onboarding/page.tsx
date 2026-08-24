"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth, habits } from "@/lib/api";

const IDENTITIES = [
  { id: 1, icon: "🏋️", label: "Athlete",  desc: "Build physical strength daily" },
  { id: 2, icon: "📚", label: "Reader",   desc: "Grow through knowledge" },
  { id: 3, icon: "🛠️", label: "Builder",  desc: "Create things that matter" },
  { id: 4, icon: "🧘", label: "Mindful",  desc: "Cultivate inner peace" },
  { id: 5, icon: "🌍", label: "Explorer", desc: "Seek new experiences" },
  { id: 6, icon: "🎨", label: "Creator",  desc: "Express through art" },
];

const TEMPLATES = [
  { title: "Drink 8 glasses of water", icon: "💧", color: "#38BDF8", difficulty: 1, time_of_day: "flexible" },
  { title: "Read for 10 minutes",       icon: "📚", color: "#A78BFA", difficulty: 1, time_of_day: "evening" },
  { title: "Morning workout",           icon: "🏋️", color: "#F97316", difficulty: 3, time_of_day: "morning" },
  { title: "Meditate 5 minutes",        icon: "🧘", color: "#34D399", difficulty: 1, time_of_day: "morning" },
  { title: "Write 3 gratitudes",        icon: "✍️", color: "#FBBF24", difficulty: 1, time_of_day: "evening" },
  { title: "Walk 7,000 steps",          icon: "👟", color: "#4ADE80", difficulty: 2, time_of_day: "flexible" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [customHabit, setCustomHabit] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleIdentity(id: number) {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }

  async function saveIdentity() {
    setLoading(true);
    setError("");
    try {
      await auth.setIdentity(selectedIds);
      setStep(2);
    } catch (e: any) {
      setError(e.message || "Failed to save. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function addHabitAndFinish(template?: typeof TEMPLATES[0]) {
    setLoading(true);
    setError("");
    try {
      const habitData = template
        ? { title: template.title, icon: template.icon, color: template.color, difficulty: template.difficulty, time_of_day: template.time_of_day }
        : { title: customHabit, icon: "⚡", color: "#14b8a6", difficulty: 2, time_of_day: "flexible" };

      if (!habitData.title.trim()) { setError("Enter a habit name"); setLoading(false); return; }
      await habits.create(habitData);
      router.push("/");
    } catch (e: any) {
      setError(e.message || "Failed to create habit.");
    } finally {
      setLoading(false);
    }
  }

  const steps = [
    /* ── Step 0: Welcome ─────────────────────────────── */
    <div key="s0" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", textAlign: "center", padding: 28, animation: "fadeUp 0.6s ease forwards" }}>
      <div style={{ fontSize: 52, marginBottom: 16, animation: "float 3s ease-in-out infinite" }}>⚡</div>
      <h1 style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 38, fontWeight: 700, color: "#f0f9ff", lineHeight: 1.1, marginBottom: 12 }}>
        Win small<br />
        <span style={{ background: "linear-gradient(135deg,#14b8a6,#38bdf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>every day.</span>
      </h1>
      <p style={{ color: "#94a3b8", fontSize: 16, lineHeight: 1.6, maxWidth: 300, marginBottom: 40 }}>
        Habits built with psychology, powered by AI. Not willpower.
      </p>
      <button onClick={() => setStep(1)}
        style={{ background: "linear-gradient(135deg,#14b8a6,#0d9488)", border: "none", borderRadius: 16, padding: "16px 52px", color: "#fff", fontWeight: 700, fontSize: 17, cursor: "pointer", fontFamily: "Satoshi,sans-serif", boxShadow: "0 0 32px rgba(20,184,166,0.4)" }}>
        Let's build →
      </button>
      <p style={{ color: "#475569", fontSize: 13, marginTop: 16 }}>Takes 60 seconds</p>
    </div>,

    /* ── Step 1: Identity ─────────────────────────────── */
    <div key="s1" style={{ maxWidth: 420, margin: "0 auto", padding: "40px 24px", animation: "fadeUp 0.5s ease forwards" }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= 1 ? "#14b8a6" : "#1e3048" }} />
        ))}
      </div>
      <p style={{ fontSize: 11, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Step 1 of 2</p>
      <h2 style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 28, fontWeight: 700, color: "#f0f9ff", marginBottom: 6 }}>Who are you<br />becoming?</h2>
      <p style={{ color: "#94a3b8", fontSize: 14, marginBottom: 24 }}>Pick your identity — shapes your habits and AI coach messages.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 28 }}>
        {IDENTITIES.map(id => (
          <button key={id.id} onClick={() => toggleIdentity(id.id)}
            style={{ background: selectedIds.includes(id.id) ? "rgba(20,184,166,0.12)" : "#162032", border: `2px solid ${selectedIds.includes(id.id) ? "#14b8a6" : "#1e3048"}`, borderRadius: 14, padding: "16px 12px", cursor: "pointer", textAlign: "left", transition: "all 0.2s", boxShadow: selectedIds.includes(id.id) ? "0 0 16px rgba(20,184,166,0.2)" : "none" }}>
            <div style={{ fontSize: 26, marginBottom: 8 }}>{id.icon}</div>
            <div style={{ fontWeight: 600, color: "#f0f9ff", fontSize: 14 }}>{id.label}</div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3, lineHeight: 1.3 }}>{id.desc}</div>
          </button>
        ))}
      </div>

      {error && <p style={{ color: "#ef4444", fontSize: 13, marginBottom: 12 }}>{error}</p>}

      <button onClick={saveIdentity} disabled={selectedIds.length === 0 || loading}
        style={{ width: "100%", background: selectedIds.length > 0 && !loading ? "linear-gradient(135deg,#14b8a6,#0d9488)" : "#1e3048", border: "none", borderRadius: 14, padding: "15px", color: selectedIds.length > 0 ? "#fff" : "#475569", fontWeight: 700, fontSize: 16, cursor: selectedIds.length > 0 ? "pointer" : "default", fontFamily: "Satoshi,sans-serif", transition: "all 0.2s" }}>
        {loading ? "Saving..." : "Continue →"}
      </button>
      <p style={{ textAlign: "center", fontSize: 12, color: "#475569", marginTop: 12 }}>Select at least one</p>
    </div>,

    /* ── Step 2: First habit ──────────────────────────── */
    <div key="s2" style={{ maxWidth: 420, margin: "0 auto", padding: "40px 24px", animation: "fadeUp 0.5s ease forwards" }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: "#14b8a6" }} />
        ))}
      </div>
      <p style={{ fontSize: 11, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Step 2 of 2</p>
      <h2 style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 28, fontWeight: 700, color: "#f0f9ff", marginBottom: 6 }}>Your first<br />small win</h2>
      <p style={{ color: "#94a3b8", fontSize: 14, marginBottom: 20 }}>Pick a template or type your own. You can add more later.</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
        {TEMPLATES.map(t => (
          <button key={t.title} onClick={() => addHabitAndFinish(t)} disabled={loading}
            style={{ display: "flex", alignItems: "center", gap: 14, background: "#162032", border: "1px solid #1e3048", borderRadius: 14, padding: "13px 16px", cursor: "pointer", textAlign: "left", transition: "border-color 0.15s", opacity: loading ? 0.6 : 1 }}
            onMouseEnter={e => !loading && (e.currentTarget.style.borderColor = "#14b8a6")}
            onMouseLeave={e => (e.currentTarget.style.borderColor = "#1e3048")}>
            <div style={{ width: 40, height: 40, borderRadius: 11, background: `${t.color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>{t.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, color: "#f0f9ff", fontSize: 14 }}>{t.title}</div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{"⭐".repeat(t.difficulty)} · {t.time_of_day}</div>
            </div>
            <span style={{ color: "#475569", fontSize: 16 }}>→</span>
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <input
          value={customHabit}
          onChange={e => setCustomHabit(e.target.value)}
          onKeyDown={e => e.key === "Enter" && addHabitAndFinish()}
          placeholder="Or type your own habit..."
          style={{ flex: 1, background: "#162032", border: "1px solid #1e3048", borderRadius: 12, padding: "12px 14px", color: "#f0f9ff", fontSize: 14, outline: "none", fontFamily: "Satoshi,sans-serif" }}
          onFocus={e => (e.target.style.borderColor = "#14b8a6")}
          onBlur={e => (e.target.style.borderColor = "#1e3048")}
        />
        <button onClick={() => addHabitAndFinish()} disabled={!customHabit.trim() || loading}
          style={{ background: customHabit.trim() ? "#14b8a6" : "#1e3048", border: "none", borderRadius: 12, padding: "0 18px", color: "#fff", fontWeight: 700, fontSize: 16, cursor: customHabit.trim() ? "pointer" : "default" }}>
          +
        </button>
      </div>

      {error && <p style={{ color: "#ef4444", fontSize: 13, marginTop: 10 }}>{error}</p>}
      {loading && <p style={{ color: "#14b8a6", fontSize: 13, marginTop: 10, textAlign: "center" }}>Creating your habit... ⚡</p>}
    </div>,
  ];

  return (
    <div style={{ background: "#0f1923", minHeight: "100vh", fontFamily: "Satoshi,sans-serif" }}>
      {steps[step]}
      <style>{`
        @import url('https://api.fontshare.com/v2/css?f[]=clash-display@700&f[]=satoshi@400,500,700&display=swap');
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        @keyframes float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-8px); } }
        * { box-sizing:border-box; margin:0; padding:0; }
      `}</style>
    </div>
  );
}
