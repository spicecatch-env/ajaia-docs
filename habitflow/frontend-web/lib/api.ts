/**
 * HabitFlow — Complete API Client (Next.js)
 * All endpoints wired to real backend with auth token.
 */
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) },
  });
  if (res.status === 401) { localStorage.removeItem("access_token"); window.location.href = "/auth"; throw new Error("Unauthorized"); }
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw Object.assign(new Error(err.detail || `API ${res.status}`), { status: res.status, detail: err.detail }); }
  if (res.status === 204) return {} as T;
  return res.json();
}

export const auth = {
  signup: (email: string, password: string, name: string) => apiFetch("/api/v1/auth/signup", { method: "POST", body: JSON.stringify({ email, password, name }) }),
  login: (email: string, password: string) => apiFetch<{ access_token: string; user: any }>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => apiFetch<any>("/api/v1/auth/me"),
  setIdentity: (identity_ids: number[]) => apiFetch("/api/v1/auth/identity", { method: "POST", body: JSON.stringify({ identity_ids }) }),
};

export const habits = {
  list: () => apiFetch<any[]>("/api/v1/habits"),
  templates: () => apiFetch<any[]>("/api/v1/habits/templates"),
  create: (data: any) => apiFetch("/api/v1/habits", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: any) => apiFetch(`/api/v1/habits/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) => apiFetch(`/api/v1/habits/${id}`, { method: "DELETE" }),
  get: (id: string) => apiFetch<any>(`/api/v1/habits/${id}`),
};

export const logs = {
  today: () => apiFetch<any>("/api/v1/logs/today"),
  complete: (habit_id: string, note?: string) => apiFetch<any>("/api/v1/logs/complete", { method: "POST", body: JSON.stringify({ habit_id, note }) }),
  skip: (habit_id: string, reason?: string) => apiFetch("/api/v1/logs/skip", { method: "POST", body: JSON.stringify({ habit_id, reason }) }),
  history: (habit_id?: string, limit = 30) => apiFetch<any[]>(`/api/v1/logs/history?limit=${limit}${habit_id ? `&habit_id=${habit_id}` : ""}`),
};

export const streaks = {
  all: () => apiFetch<any[]>("/api/v1/streaks"),
  freeze: (habit_id: string) => apiFetch("/api/v1/streaks/freeze", { method: "POST", body: JSON.stringify({ habit_id }) }),
};

export const analytics = {
  heatmap: (days = 90) => apiFetch<any[]>(`/api/v1/analytics/heatmap?days=${days}`),
  summary: () => apiFetch<any>("/api/v1/analytics/summary"),
  weekly: () => apiFetch<any[]>("/api/v1/analytics/weekly"),
  habit: (id: string) => apiFetch<any>(`/api/v1/analytics/habit/${id}`),
};

export const aiCoach = {
  chat: (message: string) => apiFetch<{ reply: string }>("/api/v1/ai/chat", { method: "POST", body: JSON.stringify({ message, include_context: true }) }),
  analyze: (habit_id?: string) => apiFetch<{ insight: string }>("/api/v1/ai/analyze", { method: "POST", body: JSON.stringify({ habit_id }) }),
  dailyTip: () => apiFetch<{ tip: string }>("/api/v1/ai/daily-tip"),
  insights: () => apiFetch<any[]>("/api/v1/ai/insights"),
  acceptInsight: (id: string) => apiFetch(`/api/v1/ai/insights/${id}/accept`, { method: "POST" }),
};

export const social = {
  friends: () => apiFetch<any[]>("/api/v1/social/friends"),
  leaderboard: () => apiFetch<any[]>("/api/v1/social/leaderboard"),
  invite: (email: string) => apiFetch("/api/v1/social/friend/invite", { method: "POST", body: JSON.stringify({ email }) }),
  challenges: () => apiFetch<any[]>("/api/v1/social/challenges"),
  joinChallenge: (challenge_id: string) => apiFetch("/api/v1/social/challenges/join", { method: "POST", body: JSON.stringify({ challenge_id }) }),
};

export const billing = {
  plans: () => apiFetch<any[]>("/api/v1/billing/plans"),
  status: () => apiFetch<any>("/api/v1/billing/status"),
  createSubscription: (plan_id: string) => apiFetch<any>("/api/v1/billing/create-subscription", { method: "POST", body: JSON.stringify({ plan_id }) }),
  verifyPayment: (data: any) => apiFetch("/api/v1/billing/verify-payment", { method: "POST", body: JSON.stringify(data) }),
  cancel: (cancel_immediately = false) => apiFetch("/api/v1/billing/cancel", { method: "POST", body: JSON.stringify({ cancel_immediately }) }),
};

export const recovery = {
  reflect: (habit_id: string, reason?: string) => apiFetch<any>("/api/v1/recovery/reflect", { method: "POST", body: JSON.stringify({ habit_id, reason }) }),
  restart: (habit_id: string) => apiFetch("/api/v1/recovery/restart", { method: "POST", body: JSON.stringify({ habit_id }) }),
  message: () => apiFetch<any>("/api/v1/recovery/message"),
};
