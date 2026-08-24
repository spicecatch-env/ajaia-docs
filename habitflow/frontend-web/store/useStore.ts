/**
 * HabitFlow — Global State (Zustand)
 * Single store for auth, habits, and UI state.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authAPI, habitsAPI, logsAPI, Habit, TodaySummary } from "@/lib/api";

// ── Auth slice ─────────────────────────────────────────────
interface User {
  id: string;
  email: string;
  name: string;
  level: number;
  xp: number;
  is_premium: boolean;
  streak_freeze_tokens: number;
  identities?: { id: number; tag_name: string; icon: string }[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
}

// ── Habit slice ────────────────────────────────────────────
interface HabitState {
  today: TodaySummary | null;
  habits: Habit[];
  isLoadingHabits: boolean;
  fetchToday: () => Promise<void>;
  completeHabit: (id: string, note?: string) => Promise<{ xp_earned: number; new_achievements: any[] }>;
  skipHabit: (id: string, reason?: string) => Promise<void>;
  addHabit: (data: any) => Promise<Habit>;
  deleteHabit: (id: string) => Promise<void>;
}

// ── UI slice ───────────────────────────────────────────────
interface UIState {
  addHabitOpen: boolean;
  setAddHabitOpen: (open: boolean) => void;
  celebrationHabit: Habit | null;
  setCelebrationHabit: (habit: Habit | null) => void;
}

type Store = AuthState & HabitState & UIState;

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      // ── Auth ─────────────────────────────────────────────
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await authAPI.login(email, password);
          const { access_token, user } = res.data;
          localStorage.setItem("habitflow_token", access_token);
          set({ token: access_token, user, isLoading: false });
        } catch {
          set({ isLoading: false });
          throw new Error("Invalid credentials");
        }
      },

      signup: async (email, password, name) => {
        set({ isLoading: true });
        try {
          const res = await authAPI.signup(email, password, name);
          const { access_token, user } = res.data;
          localStorage.setItem("habitflow_token", access_token);
          set({ token: access_token, user, isLoading: false });
        } catch (e: any) {
          set({ isLoading: false });
          throw new Error(e.response?.data?.detail || "Signup failed");
        }
      },

      logout: () => {
        localStorage.removeItem("habitflow_token");
        set({ user: null, token: null, today: null, habits: [] });
      },

      fetchMe: async () => {
        try {
          const res = await authAPI.me();
          set({ user: res.data });
        } catch {}
      },

      // ── Habits ───────────────────────────────────────────
      today: null,
      habits: [],
      isLoadingHabits: false,

      fetchToday: async () => {
        set({ isLoadingHabits: true });
        try {
          const res = await logsAPI.today();
          set({ today: res.data, habits: res.data.habits, isLoadingHabits: false });
        } catch {
          set({ isLoadingHabits: false });
        }
      },

      completeHabit: async (id, note) => {
        const res = await logsAPI.complete(id, note);
        // Optimistically update local state
        set((state) => ({
          habits: state.habits.map((h) =>
            h.id === id ? { ...h, today_status: "completed" } : h
          ),
          today: state.today
            ? {
                ...state.today,
                summary: {
                  ...state.today.summary,
                  completed: state.today.summary.completed + 1,
                  pending: Math.max(0, state.today.summary.pending - 1),
                  progress_pct: Math.round(
                    ((state.today.summary.completed + 1) / state.today.summary.total) * 100
                  ),
                },
              }
            : null,
          // Update XP in user profile
          user: state.user
            ? { ...state.user, xp: state.user.xp + res.data.xp_earned }
            : null,
        }));
        return res.data;
      },

      skipHabit: async (id, reason) => {
        await logsAPI.skip(id, reason);
        set((state) => ({
          habits: state.habits.map((h) =>
            h.id === id ? { ...h, today_status: "skipped" } : h
          ),
        }));
      },

      addHabit: async (data) => {
        const res = await habitsAPI.create(data);
        await get().fetchToday(); // refresh full list
        return res.data;
      },

      deleteHabit: async (id) => {
        await habitsAPI.delete(id);
        set((state) => ({
          habits: state.habits.filter((h) => h.id !== id),
        }));
      },

      // ── UI ───────────────────────────────────────────────
      addHabitOpen: false,
      setAddHabitOpen: (open) => set({ addHabitOpen: open }),
      celebrationHabit: null,
      setCelebrationHabit: (habit) => set({ celebrationHabit: habit }),
    }),
    {
      name: "habitflow-store",
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);
