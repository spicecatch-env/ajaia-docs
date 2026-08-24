/**
 * HabitFlow Mobile — Habit Detail Screen
 * Edit habit, per-habit heatmap, streak history, recovery tools
 */
import React, { useState, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, Switch, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Rect } from "react-native-svg";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

interface Props {
  habitId: string;
  onBack: () => void;
  token: string;
}

const HEATMAP_COLORS = ["#1e3048", "#0d4a3f", "#0f766e", "#14b8a6"];
const DAYS_OF_WEEK = ["S", "M", "T", "W", "T", "F", "S"];

export default function HabitDetailScreen({ habitId, onBack, token }: Props) {
  const [habit, setHabit] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editReminder, setEditReminder] = useState("");
  const [editDifficulty, setEditDifficulty] = useState(2);
  const [editActive, setEditActive] = useState(true);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [habitRes, analyticsRes, logsRes] = await Promise.all([
        fetch(`${API}/api/v1/habits/${habitId}`, { headers }).then(r => r.json()),
        fetch(`${API}/api/v1/analytics/habit/${habitId}`, { headers }).then(r => r.json()),
        fetch(`${API}/api/v1/logs/history?habit_id=${habitId}&limit=60`, { headers }).then(r => r.json()),
      ]);
      setHabit(habitRes);
      setAnalytics(analyticsRes);
      setLogs(logsRes);
      setEditTitle(habitRes.title);
      setEditReminder(habitRes.reminder_time || "");
      setEditDifficulty(habitRes.difficulty);
      setEditActive(habitRes.is_active);
    } catch (e) {
      Alert.alert("Error", "Failed to load habit details");
    } finally {
      setLoading(false);
    }
  }

  async function saveEdits() {
    setSaving(true);
    try {
      await fetch(`${API}/api/v1/habits/${habitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: editTitle,
          reminder_time: editReminder || null,
          difficulty: editDifficulty,
          is_active: editActive,
        }),
      });
      await loadData();
      setEditing(false);
    } catch (e) {
      Alert.alert("Error", "Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  async function restartStreak() {
    Alert.alert("Restart streak?", "This resets your current streak to 0. Your best streak is saved.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Restart",
        style: "destructive",
        onPress: async () => {
          await fetch(`${API}/api/v1/recovery/restart`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ habit_id: habitId }),
          });
          await loadData();
        },
      },
    ]);
  }

  async function freezeStreak() {
    const res = await fetch(`${API}/api/v1/streaks/freeze`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ habit_id: habitId }),
    });
    const data = await res.json();
    Alert.alert("❄️ Freeze applied!", data.message);
    await loadData();
  }

  // Build 56-day heatmap grid (8 weeks × 7 days)
  function buildHeatmap() {
    const logMap: Record<string, string> = {};
    logs.forEach(l => { logMap[l.log_date] = l.status; });

    const cells = [];
    const today = new Date();
    for (let i = 55; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      const status = logMap[key];
      const level = status === "completed" ? 3 : status === "skipped" ? 1 : status === "missed" ? 0 : 0;
      cells.push({ date: key, level, status });
    }
    return cells;
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#14b8a6" size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  if (!habit) return null;

  const streak = habit.streaks || {};
  const heatmapCells = buildHeatmap();
  const completionRate = analytics?.completion_rate || 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={{ color: "#94a3b8", fontSize: 16 }}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setEditing(!editing)}>
            <Text style={{ color: "#14b8a6", fontSize: 15, fontWeight: "600" }}>
              {editing ? "Cancel" : "Edit"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Habit identity */}
        <View style={styles.identityCard}>
          <View style={[styles.iconWrap, { backgroundColor: `${habit.color}20` }]}>
            <Text style={{ fontSize: 32 }}>{habit.icon}</Text>
          </View>
          {editing ? (
            <TextInput
              value={editTitle}
              onChangeText={setEditTitle}
              style={styles.titleInput}
              placeholder="Habit name"
              placeholderTextColor="#475569"
            />
          ) : (
            <Text style={styles.habitTitle}>{habit.title}</Text>
          )}
          <Text style={styles.habitMeta}>
            {habit.frequency} · {habit.time_of_day}
          </Text>
        </View>

        {/* Edit form */}
        {editing && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Reminder time</Text>
            <TextInput
              value={editReminder}
              onChangeText={setEditReminder}
              placeholder="e.g. 08:00"
              placeholderTextColor="#475569"
              style={styles.input}
            />
            <Text style={[styles.sectionLabel, { marginTop: 14 }]}>Difficulty</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              {[1, 2, 3, 4, 5].map(d => (
                <TouchableOpacity key={d} onPress={() => setEditDifficulty(d)}
                  style={[styles.diffDot, { backgroundColor: d <= editDifficulty ? "#14b8a6" : "#1e3048" }]} />
              ))}
            </View>
            <View style={[styles.switchRow, { marginTop: 16 }]}>
              <Text style={{ color: "#94a3b8", fontSize: 14 }}>Habit active</Text>
              <Switch value={editActive} onValueChange={setEditActive} trackColor={{ true: "#14b8a6" }} />
            </View>
            <TouchableOpacity onPress={saveEdits} disabled={saving} style={styles.saveBtn}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save changes</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: "#f97316" }]}>{streak.current_streak || 0}</Text>
            <Text style={styles.statLbl}>🔥 current streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: "#14b8a6" }]}>{streak.best_streak || 0}</Text>
            <Text style={styles.statLbl}>🏆 best streak</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: "#22c55e" }]}>{completionRate}%</Text>
            <Text style={styles.statLbl}>✅ completion</Text>
          </View>
        </View>

        {/* 8-week heatmap */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>8-Week Activity</Text>
          <View style={{ flexDirection: "row", gap: 2, marginBottom: 4 }}>
            {DAYS_OF_WEEK.map((d, i) => (
              <Text key={i} style={{ flex: 1, textAlign: "center", fontSize: 9, color: "#475569" }}>{d}</Text>
            ))}
          </View>
          <Svg width="100%" height={86} viewBox="0 0 203 86">
            {heatmapCells.map((cell, i) => {
              const col = Math.floor(i / 7);
              const row = i % 7;
              const color = cell.status === "completed"
                ? HEATMAP_COLORS[3]
                : cell.status === "skipped"
                ? HEATMAP_COLORS[1]
                : HEATMAP_COLORS[0];
              return (
                <Rect key={i} x={col * 27} y={row * 12} width={24} height={10} rx={2} fill={color} />
              );
            })}
          </Svg>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 8, alignItems: "center" }}>
            {[{ c: HEATMAP_COLORS[3], l: "Done" }, { c: HEATMAP_COLORS[1], l: "Skipped" }, { c: HEATMAP_COLORS[0], l: "Missed" }].map(item => (
              <View key={item.l} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: item.c }} />
                <Text style={{ fontSize: 10, color: "#475569" }}>{item.l}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent log */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Recent History</Text>
          {logs.slice(0, 10).map((log, i) => (
            <View key={i} style={[styles.logRow, i < 9 && styles.logRowBorder]}>
              <Text style={{ fontSize: 13, color: "#94a3b8" }}>{log.log_date}</Text>
              <View style={[styles.statusPill, {
                backgroundColor:
                  log.status === "completed" ? "rgba(34,197,94,0.15)" :
                  log.status === "skipped" ? "rgba(249,115,22,0.12)" : "rgba(71,85,105,0.2)"
              }]}>
                <Text style={{
                  fontSize: 11, fontWeight: "600",
                  color: log.status === "completed" ? "#22c55e" : log.status === "skipped" ? "#f97316" : "#475569"
                }}>
                  {log.status}
                </Text>
              </View>
              {log.xp_earned > 0 && (
                <Text style={{ fontSize: 11, color: "#14b8a6" }}>+{log.xp_earned} XP</Text>
              )}
            </View>
          ))}
        </View>

        {/* Recovery tools */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Streak tools</Text>
          <TouchableOpacity onPress={freezeStreak} style={styles.toolBtn}>
            <Text style={{ fontSize: 16 }}>❄️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.toolBtnTitle}>Use streak freeze</Text>
              <Text style={styles.toolBtnSub}>Protect a broken streak (costs 1 token)</Text>
            </View>
            <Text style={{ color: "#475569" }}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={restartStreak} style={[styles.toolBtn, { marginTop: 8 }]}>
            <Text style={{ fontSize: 16 }}>🚀</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.toolBtnTitle}>Fresh start</Text>
              <Text style={styles.toolBtnSub}>Reset streak — psychological clean slate</Text>
            </View>
            <Text style={{ color: "#475569" }}>→</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 8 },
  backBtn: { padding: 4 },
  identityCard: { alignItems: "center", padding: 20, paddingBottom: 8 },
  iconWrap: { width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  habitTitle: { fontSize: 22, fontWeight: "700", color: "#f0f9ff", textAlign: "center" },
  habitMeta: { fontSize: 13, color: "#94a3b8", marginTop: 4 },
  titleInput: { fontSize: 20, fontWeight: "700", color: "#f0f9ff", borderBottomWidth: 1, borderColor: "#14b8a6", paddingVertical: 4, width: "100%", textAlign: "center" },
  card: { backgroundColor: "#162032", borderRadius: 16, padding: 18, marginHorizontal: 20, marginBottom: 14, borderWidth: 1, borderColor: "#1e3048" },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#f0f9ff", marginBottom: 14 },
  sectionLabel: { fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 0.08, marginBottom: 5 },
  input: { backgroundColor: "#0f1923", borderWidth: 1, borderColor: "#1e3048", borderRadius: 10, padding: 11, color: "#f0f9ff", fontSize: 14 },
  diffDot: { flex: 1, height: 6, borderRadius: 3 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  saveBtn: { marginTop: 16, backgroundColor: "#14b8a6", borderRadius: 12, padding: 13, alignItems: "center" },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  statsRow: { flexDirection: "row", gap: 10, marginHorizontal: 20, marginBottom: 14 },
  statBox: { flex: 1, backgroundColor: "#162032", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#1e3048", alignItems: "center" },
  statVal: { fontSize: 22, fontWeight: "700", lineHeight: 26 },
  statLbl: { fontSize: 10, color: "#475569", marginTop: 3, textAlign: "center" },
  logRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, gap: 8 },
  logRowBorder: { borderBottomWidth: 1, borderColor: "#1e3048" },
  statusPill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  toolBtn: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#0f1923", borderRadius: 12, padding: 13, borderWidth: 1, borderColor: "#1e3048" },
  toolBtnTitle: { fontSize: 14, fontWeight: "600", color: "#f0f9ff" },
  toolBtnSub: { fontSize: 11, color: "#94a3b8", marginTop: 2 },
});
