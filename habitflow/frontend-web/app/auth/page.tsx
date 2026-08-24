"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/api";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "signup") {
        if (!name.trim()) { setError("Name is required"); setLoading(false); return; }
        const data: any = await auth.signup(email, password, name);
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("user", JSON.stringify(data.user));
        router.push("/onboarding");
      } else {
        const data: any = await auth.login(email, password);
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("user", JSON.stringify(data.user));
        router.push("/");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0f1923", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "Satoshi, sans-serif" }}>

      {/* Background glow */}
      <div style={{ position: "fixed", top: "20%", left: "50%", transform: "translateX(-50%)", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(20,184,166,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div style={{ width: "100%", maxWidth: 400, animation: "fadeUp 0.5s ease forwards" }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>⚡</div>
          <h1 style={{ fontFamily: "'Clash Display', sans-serif", fontSize: 28, fontWeight: 700, color: "#f0f9ff", margin: 0 }}>HabitFlow</h1>
          <p style={{ color: "#475569", fontSize: 14, marginTop: 6 }}>Win small, every day.</p>
        </div>

        {/* Card */}
        <div style={{ background: "#162032", borderRadius: 20, padding: "32px 28px", border: "1px solid #1e3048", boxShadow: "0 24px 48px rgba(0,0,0,0.4)" }}>

          {/* Tab switcher */}
          <div style={{ display: "flex", background: "#0f1923", borderRadius: 12, padding: 4, marginBottom: 28, border: "1px solid #1e3048" }}>
            {(["login", "signup"] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(""); }}
                style={{ flex: 1, padding: "9px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600, fontFamily: "Satoshi, sans-serif", background: mode === m ? "#14b8a6" : "transparent", color: mode === m ? "#fff" : "#475569", transition: "all 0.2s" }}>
                {m === "login" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            {/* Name field (signup only) */}
            {mode === "signup" && (
              <div style={{ animation: "fadeUp 0.3s ease forwards" }}>
                <label style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: 6 }}>Full name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Dev Builder"
                  required
                  style={{ width: "100%", background: "#0f1923", border: "1px solid #1e3048", borderRadius: 12, padding: "12px 14px", color: "#f0f9ff", fontSize: 15, outline: "none", fontFamily: "Satoshi, sans-serif", boxSizing: "border-box", transition: "border-color 0.2s" }}
                  onFocus={e => (e.target.style.borderColor = "#14b8a6")}
                  onBlur={e => (e.target.style.borderColor = "#1e3048")}
                />
              </div>
            )}

            {/* Email */}
            <div>
              <label style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: 6 }}>Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@email.com"
                required
                style={{ width: "100%", background: "#0f1923", border: "1px solid #1e3048", borderRadius: 12, padding: "12px 14px", color: "#f0f9ff", fontSize: 15, outline: "none", fontFamily: "Satoshi, sans-serif", boxSizing: "border-box", transition: "border-color 0.2s" }}
                onFocus={e => (e.target.style.borderColor = "#14b8a6")}
                onBlur={e => (e.target.style.borderColor = "#1e3048")}
              />
            </div>

            {/* Password */}
            <div>
              <label style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: 6 }}>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "Min. 8 characters" : "Your password"}
                  required
                  minLength={mode === "signup" ? 8 : 1}
                  style={{ width: "100%", background: "#0f1923", border: "1px solid #1e3048", borderRadius: 12, padding: "12px 44px 12px 14px", color: "#f0f9ff", fontSize: 15, outline: "none", fontFamily: "Satoshi, sans-serif", boxSizing: "border-box", transition: "border-color 0.2s" }}
                  onFocus={e => (e.target.style.borderColor = "#14b8a6")}
                  onBlur={e => (e.target.style.borderColor = "#1e3048")}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#475569", fontSize: 16, padding: 4 }}>
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#ef4444", animation: "fadeUp 0.2s ease" }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button type="submit" disabled={loading}
              style={{ width: "100%", background: loading ? "#1e3048" : "linear-gradient(135deg, #14b8a6, #0d9488)", border: "none", borderRadius: 13, padding: "14px", color: loading ? "#475569" : "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "default" : "pointer", fontFamily: "Satoshi, sans-serif", transition: "all 0.2s", marginTop: 4, boxShadow: loading ? "none" : "0 0 24px rgba(20,184,166,0.3)" }}>
              {loading ? "Please wait..." : mode === "login" ? "Sign in →" : "Create account →"}
            </button>

          </form>

          {/* Divider */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
            <div style={{ flex: 1, height: 1, background: "#1e3048" }} />
            <span style={{ fontSize: 12, color: "#475569" }}>or</span>
            <div style={{ flex: 1, height: 1, background: "#1e3048" }} />
          </div>

          {/* Social login hint */}
          <p style={{ textAlign: "center", fontSize: 12, color: "#475569", lineHeight: 1.5 }}>
            Google / Apple OAuth can be enabled via Supabase dashboard
          </p>
        </div>

        {/* Footer */}
        <p style={{ textAlign: "center", fontSize: 12, color: "#475569", marginTop: 20 }}>
          Free · No credit card · Cancel anytime
        </p>

      </div>

      <style>{`
        @import url('https://api.fontshare.com/v2/css?f[]=clash-display@700&f[]=satoshi@400,500,700&display=swap');
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        * { box-sizing: border-box; }
        input::placeholder { color: #475569; }
      `}</style>
    </div>
  );
}
