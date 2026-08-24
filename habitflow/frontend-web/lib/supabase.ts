/**
 * HabitFlow — Supabase Client (Next.js)
 * Two clients: browser (anon key) and server (service key)
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Browser client — safe to expose, uses anon key + RLS
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

// Auth helpers
export async function signUp(email: string, password: string, name: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

// API client that automatically attaches Bearer token
export async function apiFetch(path: string, options: RequestInit = {}) {
  const session = await getSession();
  const token = session?.access_token;

  const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  return fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
}
