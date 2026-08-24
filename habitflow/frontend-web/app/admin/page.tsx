"use client";
import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const ADMIN_SECRET = process.env.NEXT_PUBLIC_ADMIN_SECRET || "";

async function adminFetch(path: string) {
  const res = await fetch(`${API}${path}`, {
    headers: { "x-admin-secret": ADMIN_SECRET },
  });
  if (!res.ok) throw new Error(`Admin fetch failed: ${res.status}`);
  return res.json();
}

function StatCard({ label, value, sub, color = "#14b8a6" }: any) {
  return (
    <div style={{ background: "#162032", borderRadius: 16, padding: "18px 20px", border: "1px solid #1e3048", flex: 1, minWidth: 140 }}>
      <p style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>{label}</p>
      <p style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 30, fontWeight: 700, color, lineHeight: 1 }}>{value}</p>
      {sub && <p style={{ fontSize: 12, color: "#475569", marginTop: 5 }}>{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [churnRisks, setChurnRisks] = useState<any[]>([]);
  const [revenue, setRevenue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "users" | "churn" | "revenue">("overview");

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    try {
      const [s, u, c, r] = await Promise.all([
        adminFetch("/api/v1/admin/stats"),
        adminFetch("/api/v1/admin/users?limit=50"),
        adminFetch("/api/v1/admin/churn-risks"),
        adminFetch("/api/v1/admin/revenue-by-day?days=30"),
      ]);
      setStats(s); setUsers(u.users || []); setChurnRisks(c); setRevenue(r);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const maxRevenue = Math.max(...revenue.map((r: any) => r.revenue_inr), 1);

  if (loading) return (
    <div style={{ background: "#0f1923", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: "#14b8a6", fontSize: 16 }}>Loading admin dashboard...</div>
    </div>
  );

  return (
    <div style={{ background: "#0f1923", minHeight: "100vh", fontFamily: "Satoshi,sans-serif", padding: "28px 32px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Clash Display',sans-serif", fontSize: 28, fontWeight: 700, color: "#f0f9ff" }}>⚡ Admin</h1>
          <p style={{ color: "#475569", fontSize: 13, marginTop: 2 }}>HabitFlow internal dashboard</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
          <span style={{ fontSize: 12, color: "#475569" }}>Live</span>
          <button onClick={loadAll} style={{ background: "#162032", border: "1px solid #1e3048", borderRadius: 8, padding: "6px 14px", color: "#94a3b8", cursor: "pointer", fontSize: 12, marginLeft: 8 }}>Refresh</button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
        <StatCard label="Total users" value={stats?.users?.total ?? "—"} sub={`+${stats?.users?.new_7d ?? 0} this week`} color="#f0f9ff" />
        <StatCard label="Premium users" value={stats?.users?.premium ?? "—"} sub={`${stats?.users?.conversion_rate ?? 0}% conversion`} color="#14b8a6" />
        <StatCard label="MRR" value={`₹${stats?.revenue?.mrr_inr ?? 0}`} sub="Last 30 days" color="#22c55e" />
        <StatCard label="Total revenue" value={`₹${stats?.revenue?.total_inr ?? 0}`} sub="All time" color="#f97316" />
        <StatCard label="Completions today" value={stats?.engagement?.completions_today ?? 0} color="#a78bfa" />
        <StatCard label="Churn risks" value={stats?.engagement?.churn_risks_7d ?? 0} sub="Last 7 days" color="#fb923c" />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "#162032", borderRadius: 12, padding: 4, width: "fit-content", border: "1px solid #1e3048" }}>
        {(["overview", "users", "churn", "revenue"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: "7px 16px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500, background: tab === t ? "#14b8a6" : "transparent", color: tab === t ? "#fff" : "#475569", transition: "all 0.15s", textTransform: "capitalize" }}>
            {t}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {/* Revenue chart */}
          <div style={{ background: "#162032", borderRadius: 16, padding: 20, border: "1px solid #1e3048" }}>
            <h3 style={{ color: "#f0f9ff", fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Revenue — last 30 days</h3>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 100 }}>
              {revenue.slice(-30).map((r: any, i: number) => (
                <div key={i} title={`${r.date}: ₹${r.revenue_inr}`}
                  style={{ flex: 1, background: r.revenue_inr > 0 ? "#14b8a6" : "#1e3048", borderRadius: "3px 3px 0 0", height: `${Math.max((r.revenue_inr / maxRevenue) * 100, r.revenue_inr > 0 ? 8 : 3)}%`, transition: "height 0.3s", cursor: "default" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "#2dd4bf")}
                  onMouseLeave={e => (e.currentTarget.style.background = r.revenue_inr > 0 ? "#14b8a6" : "#1e3048")} />
              ))}
            </div>
            <p style={{ fontSize: 11, color: "#475569", marginTop: 8 }}>
              Total: ₹{revenue.reduce((s: number, r: any) => s + r.revenue_inr, 0).toFixed(0)} in last 30 days
            </p>
          </div>

          {/* Quick churn risks */}
          <div style={{ background: "#162032", borderRadius: 16, padding: 20, border: "1px solid #1e3048" }}>
            <h3 style={{ color: "#f0f9ff", fontSize: 15, fontWeight: 600, marginBottom: 14 }}>At-risk users</h3>
            {churnRisks.slice(0, 5).map((c: any, i: number) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: i < 4 ? "1px solid #1e3048" : "none" }}>
                <div>
                  <p style={{ fontSize: 13, color: "#f0f9ff", fontWeight: 500 }}>{c.user?.name || "Unknown"}</p>
                  <p style={{ fontSize: 11, color: "#475569" }}>{c.user?.email}</p>
                </div>
                <div style={{ background: "rgba(249,115,22,0.15)", border: "1px solid rgba(249,115,22,0.3)", borderRadius: 8, padding: "3px 10px" }}>
                  <span style={{ fontSize: 11, color: "#f97316", fontWeight: 600 }}>{c.properties?.rate ?? 0}% rate</span>
                </div>
              </div>
            ))}
            {churnRisks.length === 0 && <p style={{ color: "#475569", fontSize: 13 }}>No churn risks detected 🎉</p>}
          </div>
        </div>
      )}

      {/* Users tab */}
      {tab === "users" && (
        <div style={{ background: "#162032", borderRadius: 16, border: "1px solid #1e3048", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #1e3048" }}>
                {["Name", "Email", "Level", "XP", "Premium", "Joined"].map(h => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u: any, i: number) => (
                <tr key={u.id} style={{ borderBottom: i < users.length - 1 ? "1px solid #1e3048" : "none" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "#1a2b40")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                  <td style={{ padding: "11px 16px", color: "#f0f9ff", fontSize: 13, fontWeight: 500 }}>{u.name}</td>
                  <td style={{ padding: "11px 16px", color: "#94a3b8", fontSize: 12 }}>{u.email}</td>
                  <td style={{ padding: "11px 16px", color: "#14b8a6", fontSize: 13, fontWeight: 700 }}>{u.level}</td>
                  <td style={{ padding: "11px 16px", color: "#94a3b8", fontSize: 13 }}>{u.xp}</td>
                  <td style={{ padding: "11px 16px" }}>
                    <span style={{ background: u.is_premium ? "rgba(20,184,166,0.15)" : "rgba(71,85,105,0.2)", color: u.is_premium ? "#14b8a6" : "#475569", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20 }}>
                      {u.is_premium ? "Premium" : "Free"}
                    </span>
                  </td>
                  <td style={{ padding: "11px 16px", color: "#475569", fontSize: 12 }}>{u.created_at?.split("T")[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Churn tab */}
      {tab === "churn" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 4 }}>Users with completion rate &lt;30% or 3+ missed days in last 7 days</p>
          {churnRisks.map((c: any, i: number) => (
            <div key={i} style={{ background: "#162032", borderRadius: 14, padding: 16, border: "1px solid #1e3048", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <p style={{ color: "#f0f9ff", fontWeight: 500, fontSize: 14 }}>{c.user?.name || "Unknown"}</p>
                <p style={{ color: "#475569", fontSize: 12, marginTop: 2 }}>{c.user?.email} · {c.user?.is_premium ? "Premium" : "Free"}</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ background: "rgba(249,115,22,0.12)", borderRadius: 8, padding: "4px 12px", textAlign: "center" }}>
                  <p style={{ color: "#f97316", fontSize: 14, fontWeight: 700 }}>{c.properties?.rate ?? 0}%</p>
                  <p style={{ color: "#475569", fontSize: 10 }}>completion</p>
                </div>
                <div style={{ background: "rgba(239,68,68,0.1)", borderRadius: 8, padding: "4px 12px", textAlign: "center" }}>
                  <p style={{ color: "#ef4444", fontSize: 14, fontWeight: 700 }}>{c.properties?.missed ?? 0}</p>
                  <p style={{ color: "#475569", fontSize: 10 }}>missed days</p>
                </div>
              </div>
            </div>
          ))}
          {churnRisks.length === 0 && (
            <div style={{ background: "#162032", borderRadius: 14, padding: 32, textAlign: "center", border: "1px solid #1e3048" }}>
              <p style={{ fontSize: 32, marginBottom: 8 }}>🎉</p>
              <p style={{ color: "#94a3b8", fontSize: 14 }}>No churn risks detected in last 7 days!</p>
            </div>
          )}
        </div>
      )}

      {/* Revenue tab */}
      {tab === "revenue" && (
        <div style={{ background: "#162032", borderRadius: 16, padding: 20, border: "1px solid #1e3048" }}>
          <h3 style={{ color: "#f0f9ff", fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Daily revenue breakdown</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {revenue.filter((r: any) => r.revenue_inr > 0).reverse().slice(0, 20).map((r: any, i: number) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 0", borderBottom: "1px solid #1e3048" }}>
                <span style={{ color: "#475569", fontSize: 13, width: 100, flexShrink: 0 }}>{r.date}</span>
                <div style={{ flex: 1, height: 6, background: "#0f1923", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(r.revenue_inr / maxRevenue) * 100}%`, background: "#14b8a6", borderRadius: 3 }} />
                </div>
                <span style={{ color: "#22c55e", fontSize: 14, fontWeight: 600, width: 80, textAlign: "right" }}>₹{r.revenue_inr}</span>
              </div>
            ))}
            {revenue.filter((r: any) => r.revenue_inr > 0).length === 0 && (
              <p style={{ color: "#475569", fontSize: 13, textAlign: "center", padding: "24px 0" }}>No revenue recorded yet. Make your first sale! 🚀</p>
            )}
          </div>
        </div>
      )}

      <style>{`
        @import url('https://api.fontshare.com/v2/css?f[]=clash-display@700&f[]=satoshi@400,500&display=swap');
      `}</style>
    </div>
  );
}
