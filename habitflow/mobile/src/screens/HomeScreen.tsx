/**
 * HabitFlow Mobile — Home Screen
 * React Native + Expo
 * Features: habit list, completion tap, streak display, progress ring
 */
import React, { useState, useRef, useCallback } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Animated, Dimensions, Vibration, Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

const { width: SCREEN_W } = Dimensions.get("window");
const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

// ─── Types ────────────────────────────────────────────────────
interface Habit {
  id: string;
  title: string;
  icon: string;
  color: string;
  difficulty: number;
  time_of_day: string;
  today_status: "pending" | "completed" | "skipped";
  current_streak: number;
  xp_per_completion: number;
}

// ─── Progress Ring ────────────────────────────────────────────
function ProgressRing({ pct }: { pct: number }) {
  const size = 88;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e3048" strokeWidth={stroke} />
        <Circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="#14b8a6" strokeWidth={stroke}
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation={-90} origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={{ position: "absolute", alignItems: "center" }}>
        <Text style={{ color: "#f0f9ff", fontSize: 18, fontWeight: "700" }}>{pct}%</Text>
      </View>
    </View>
  );
}

// ─── Habit Card ───────────────────────────────────────────────
function HabitCard({ habit, onComplete, onSkip }: {
  habit: Habit;
  onComplete: (id: string) => void;
  onSkip: (id: string) => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const bgAnim = useRef(new Animated.Value(0)).current;

  const handleComplete = useCallback(() => {
    if (habit.today_status === "completed") return;

    // Haptic feedback
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Bounce animation
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1.04, useNativeDriver: true, speed: 50 }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 20 }),
    ]).start();

    // Background flash
    Animated.sequence([
      Animated.timing(bgAnim, { toValue: 1, duration: 200, useNativeDriver: false }),
      Animated.timing(bgAnim, { toValue: 0, duration: 300, useNativeDriver: false }),
    ]).start();

    onComplete(habit.id);
  }, [habit]);

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#162032", `${habit.color}30`],
  });

  const isDone = habit.today_status === "completed";
  const isSkipped = habit.today_status === "skipped";

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Animated.View style={[styles.habitCard, { backgroundColor: bgColor, opacity: isSkipped ? 0.5 : 1, borderColor: isDone ? `${habit.color}50` : "#1e3048" }]}>
        {/* Color accent bar */}
        <View style={[styles.accentBar, { backgroundColor: habit.color }]} />

        {/* Icon */}
        <View style={[styles.habitIcon, { backgroundColor: `${habit.color}20` }]}>
          <Text style={{ fontSize: 22 }}>{isDone ? "✅" : habit.icon}</Text>
        </View>

        {/* Content */}
        <View style={styles.habitContent}>
          <Text style={[styles.habitTitle, isDone && styles.habitDone]}>{habit.title}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 }}>
            {habit.current_streak > 0 && (
              <Text style={{ fontSize: 11, color: "#f97316" }}>🔥 {habit.current_streak}d</Text>
            )}
            <Text style={{ fontSize: 11, color: "#475569" }}>+{habit.xp_per_completion} XP</Text>
          </View>
        </View>

        {/* Action buttons */}
        {habit.today_status === "pending" && (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity onPress={() => onSkip(habit.id)} style={styles.skipBtn}>
              <Text style={{ color: "#475569", fontSize: 14 }}>→</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleComplete} style={[styles.completeBtn, { borderColor: `${habit.color}60`, backgroundColor: `${habit.color}20` }]}>
              <Text style={{ fontSize: 18 }}>○</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

// ─── Home Screen ──────────────────────────────────────────────
export default function HomeScreen() {
  const [habits, setHabits] = useState<Habit[]>([
    { id: "1", title: "Drink 8 glasses of water", icon: "💧", color: "#38BDF8", difficulty: 1, time_of_day: "flexible", today_status: "completed", current_streak: 12, xp_per_completion: 5 },
    { id: "2", title: "Read for 10 minutes", icon: "📚", color: "#A78BFA", difficulty: 1, time_of_day: "evening", today_status: "pending", current_streak: 4, xp_per_completion: 5 },
    { id: "3", title: "Morning workout", icon: "🏋️", color: "#F97316", difficulty: 3, time_of_day: "morning", today_status: "pending", current_streak: 2, xp_per_completion: 15 },
    { id: "4", title: "Meditate 5 minutes", icon: "🧘", color: "#34D399", difficulty: 1, time_of_day: "morning", today_status: "skipped", current_streak: 0, xp_per_completion: 5 },
  ]);

  const [showXPToast, setShowXPToast] = useState<string | null>(null);
  const toastAnim = useRef(new Animated.Value(0)).current;

  const completed = habits.filter(h => h.today_status === "completed").length;
  const total = habits.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const bestStreak = Math.max(...habits.map(h => h.current_streak));

  function completeHabit(id: string) {
    const habit = habits.find(h => h.id === id);
    if (!habit) return;

    setHabits(prev => prev.map(h =>
      h.id === id
        ? { ...h, today_status: "completed", current_streak: h.current_streak + 1 }
        : h
    ));

    // Show XP toast
    setShowXPToast(`+${habit.xp_per_completion} XP`);
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(1000),
      Animated.timing(toastAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setShowXPToast(null));
  }

  function skipHabit(id: string) {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, today_status: "skipped" } : h));
  }

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* XP Toast */}
      {showXPToast && (
        <Animated.View style={[styles.xpToast, {
          opacity: toastAnim,
          transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }]
        }]}>
          <Text style={{ color: "#14b8a6", fontWeight: "700", fontSize: 16 }}>{showXPToast} ⚡</Text>
        </Animated.View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.dateText}>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</Text>
            <Text style={styles.greetingText}>{greeting()}, Dev 👋</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.streakNumber}>{bestStreak}</Text>
            <Text style={{ fontSize: 11, color: "#475569" }}>day streak 🔥</Text>
          </View>
        </View>

        {/* Progress card */}
        <LinearGradient colors={["#162032", "#1a2b40"]} style={styles.progressCard}>
          <ProgressRing pct={pct} />
          <View style={{ marginLeft: 20, flex: 1 }}>
            <Text style={{ color: "#94a3b8", fontSize: 13, marginBottom: 4 }}>Today's progress</Text>
            <Text style={styles.progressMain}>
              {completed}<Text style={{ fontSize: 16, color: "#475569", fontWeight: "400" }}>/{total} done</Text>
            </Text>
            <Text style={{ color: "#14b8a6", fontSize: 13, marginTop: 6 }}>
              {completed === total ? "🎉 All done!" : pct > 50 ? "🔥 On fire!" : "Keep going! 💪"}
            </Text>
          </View>
        </LinearGradient>

        {/* AI Tip */}
        <View style={styles.aiTip}>
          <Text style={{ fontSize: 14, marginRight: 6 }}>✦</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: "#14b8a6", fontWeight: "700", marginBottom: 2 }}>AI Coach tip</Text>
            <Text style={{ fontSize: 13, color: "#94a3b8", lineHeight: 18 }}>
              Your reading habit succeeds 40% more with an evening reminder. Try 8:30pm!
            </Text>
          </View>
        </View>

        {/* Habits */}
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={styles.sectionTitle}>Today's Habits</Text>
          <View style={{ gap: 10, marginTop: 12 }}>
            {habits.map(h => (
              <HabitCard key={h.id} habit={h} onComplete={completeHabit} onSkip={skipHabit} />
            ))}
          </View>
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => Alert.alert("Add Habit", "This opens the Add Habit modal!")}>
        <LinearGradient colors={["#14b8a6", "#0d9488"]} style={styles.fabGradient}>
          <Text style={{ color: "#fff", fontSize: 28, lineHeight: 30 }}>+</Text>
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", padding: 20, paddingBottom: 0 },
  dateText: { color: "#94a3b8", fontSize: 13 },
  greetingText: { color: "#f0f9ff", fontSize: 24, fontWeight: "700", marginTop: 2 },
  streakNumber: { color: "#f97316", fontSize: 28, fontWeight: "700" },
  progressCard: { margin: 20, borderRadius: 20, padding: "20px 24px" as any, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#1e3048" },
  progressMain: { color: "#f0f9ff", fontSize: 28, fontWeight: "700", lineHeight: 32 },
  aiTip: { marginHorizontal: 20, marginBottom: 20, backgroundColor: "rgba(20,184,166,0.08)", borderWidth: 1, borderColor: "rgba(20,184,166,0.2)", borderRadius: 14, padding: 12, flexDirection: "row" },
  sectionTitle: { color: "#f0f9ff", fontSize: 18, fontWeight: "700" },
  habitCard: { borderRadius: 16, padding: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: 14, position: "relative", overflow: "hidden" },
  accentBar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 3, borderRadius: 3 },
  habitIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  habitContent: { flex: 1 },
  habitTitle: { color: "#f0f9ff", fontSize: 15, fontWeight: "500" },
  habitDone: { color: "#475569", textDecorationLine: "line-through" },
  skipBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#0f1923", borderWidth: 1, borderColor: "#1e3048", alignItems: "center", justifyContent: "center" },
  completeBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", bottom: 90, right: 20, borderRadius: 28, elevation: 10, shadowColor: "#14b8a6", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 16 },
  fabGradient: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  xpToast: { position: "absolute", top: 60, alignSelf: "center", backgroundColor: "rgba(20,184,166,0.15)", borderWidth: 1, borderColor: "rgba(20,184,166,0.3)", borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8, zIndex: 999 },
});
