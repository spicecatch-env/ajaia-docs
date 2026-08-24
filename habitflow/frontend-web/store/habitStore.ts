/**
 * HabitFlow — Global Store (Zustand)
 * Works for both Next.js web and React Native.
 * All API calls go through here.
 */
import { create } from "zustand";

const API = typeof window !== "undefined"
  ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000")
  : (process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000");

// ─── Types ────────────────────────────────────────────────────
export interface Habit {
  id: string;
  title: string;
  icon: string;
  color: string;
  difficulty: number;
  time_of_day: string;
  today_status: "pending" | "completed" | "skipped";
  current_streak: number;
  best_streak: number;
  xp_per_completion: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  level: number;
  xp: number;
  streak_freeze_tokens: number;
  is_premium: boolean;
}

export interface TodaySummary {
  total: number;
  completed: number;
  pending: number;
  skipped: number;
  progress_pct: number;
}

// ─── Store ────────────────────────────────────────────────────
interface HabitStore {
  // Auth
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;

  // Habits
  habits: Habit[];
  summary: TodaySummary;
  loading: boolean;
  error: string | null;

  // Actions
  fetchTodayHabits: () => Promise<void>;
  completeHabit: (habitId: string, note?: string) => Promise<{ xp_earned: number; streak: any; new_achievements: any[] }>;
  skipHabit: (habitId: string) => Promise<void>;
  createHabit: (data: Partial<Habit>) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;

  // AI
  aiDailyTip: string | null;
  fetchDailyTip: () => Promise<void>;
}

export const useHabitStore = create<HabitStore>((set, get) => ({
  user: null,
  token: null,
  habits: [],
  summary: { total: 0, completed: 0, pending: 0, skipped: 0, progress_pct: 0 },
  loading: false,
  error: null,
  aiDailyTip: null,

  setAuth: (user, token) => {
    set({ user, token });
    if (typeof localStorage !== "undefined") localStorage.setItem("access_token", token);
  },

  logout: () => {
    set({ user: null, token: null, habits: [] });
    if (typeof localStorage !== "undefined") localStorage.removeItem("access_token");
  },

  fetchTodayHabits: async () => {
    const { token } = get();
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API}/api/v1/logs/today`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch habits");
      const data = await res.json();
      set({ habits: data.habits, summary: data.summary, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  completeHabit: async (habitId, note) => {
    const { token } = get();
    const res = await fetch(`${API}/api/v1/logs/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ habit_id: habitId, note }),
    });
    const data = await res.json();

    // Optimistic update
    set(state => ({
      habits: state.habits.map(h =>
        h.id === habitId
          ? { ...h, today_status: "completed", current_streak: h.current_streak + 1 }
          : h
      ),
      summary: {
        ...state.summary,
        completed: state.summary.completed + 1,
        pending: state.summary.pending - 1,
        progress_pct: Math.round(((state.summary.completed + 1) / state.summary.total) * 100),
      },
      user: state.user ? { ...state.user, xp: state.user.xp + (data.xp_earned || 0) } : null,
    }));

    return data;
  },

  skipHabit: async (habitId) => {
    const { token } = get();
    await fetch(`${API}/api/v1/logs/skip`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ habit_id: habitId }),
    });
    set(state => ({
      habits: state.habits.map(h => h.id === habitId ? { ...h, today_status: "skipped" } : h),
    }));
  },

  createHabit: async (data) => {
    const { token } = get();
    const res = await fetch(`${API}/api/v1/habits`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Failed to create habit");
    }
    await get().fetchTodayHabits(); // Refresh
  },

  deleteHabit: async (habitId) => {
    const { token } = get();
    await fetch(`${API}/api/v1/habits/${habitId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    set(state => ({ habits: state.habits.filter(h => h.id !== habitId) }));
  },

  fetchDailyTip: async () => {
    const { token } = get();
    try {
      const res = await fetch(`${API}/api/v1/ai/daily-tip`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      set({ aiDailyTip: data.tip });
    } catch {}
  },
}));
