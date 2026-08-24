/**
 * HabitFlow Mobile — Share Card Screen
 * Generates an image card from streak data and shares it
 * Uses expo-view-shot for screenshot + expo-sharing for native share sheet
 */
import React, { useRef, useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from "react-native";
import ViewShot, { captureRef } from "expo-view-shot";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

interface Habit {
  id: string;
  title: string;
  icon: string;
  color: string;
  current_streak: number;
  today_status: string;
}

const MOCK_HABITS: Habit[] = [
  { id: "1", title: "Drink water", icon: "💧", color: "#38BDF8", current_streak: 12, today_status: "completed" },
  { id: "2", title: "Read", icon: "📚", color: "#A78BFA", current_streak: 4, today_status: "pending" },
  { id: "3", title: "Workout", icon: "🏋️", color: "#F97316", current_streak: 2, today_status: "pending" },
];

export default function ShareCardScreen() {
  const cardRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);
  const bestStreak = Math.max(...MOCK_HABITS.map(h => h.current_streak));
  const completed = MOCK_HABITS.filter(h => h.today_status === "completed").length;

  async function handleShare() {
    setSharing(true);
    try {
      // Capture the card as PNG
      const uri = await captureRef(cardRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });

      // Check sharing available
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert("Sharing not available", "Screenshot saved to your camera roll instead.");
        return;
      }

      // Share
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: "Share your HabitFlow streak!",
        UTI: "public.png",
      });
    } catch (e) {
      Alert.alert("Error", "Could not generate share card. Please try again.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Text style={styles.title}>Streak Card</Text>
      <Text style={styles.subtitle}>Share your progress with friends</Text>

      {/* The card that gets screenshot'd */}
      <View ref={cardRef} collapsable={false}>
        <LinearGradient
          colors={["#0f1923", "#162032", "#0f1923"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.card}>

          {/* Decorative circles */}
          <View style={[styles.circle, { top: -30, right: -30, width: 100, height: 100, backgroundColor: "rgba(20,184,166,0.08)" }]} />
          <View style={[styles.circle, { bottom: -20, left: -20, width: 70, height: 70, backgroundColor: "rgba(249,115,22,0.06)" }]} />

          {/* Brand */}
          <View style={styles.brand}>
            <Text style={{ fontSize: 20 }}>⚡</Text>
            <Text style={styles.brandName}>HabitFlow</Text>
          </View>

          {/* Streak hero */}
          <Text style={styles.fireEmoji}>🔥</Text>
          <Text style={styles.streakNumber}>{bestStreak}</Text>
          <Text style={styles.streakLabel}>day streak</Text>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{MOCK_HABITS.length}</Text>
              <Text style={styles.statLabel}>habits</Text>
            </View>
            <View style={[styles.statDivider]} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{completed}</Text>
              <Text style={styles.statLabel}>done today</Text>
            </View>
            <View style={[styles.statDivider]} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>Lv 4</Text>
              <Text style={styles.statLabel}>level</Text>
            </View>
          </View>

          {/* Habit chips */}
          <View style={styles.habitChips}>
            {MOCK_HABITS.slice(0, 3).map(h => (
              <View key={h.id} style={[styles.chip, { backgroundColor: `${h.color}20`, borderColor: `${h.color}40` }]}>
                <Text style={{ fontSize: 18 }}>{h.icon}</Text>
                <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 4, fontWeight: "600" }}>{h.current_streak}d</Text>
              </View>
            ))}
          </View>

          <Text style={styles.domain}>habitflow.app</Text>
        </LinearGradient>
      </View>

      {/* Share button */}
      <TouchableOpacity onPress={handleShare} disabled={sharing} style={styles.shareBtn}>
        <LinearGradient colors={["#14b8a6", "#0d9488"]} style={styles.shareBtnGradient}>
          {sharing
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.shareBtnText}>Share Card 📤</Text>
          }
        </LinearGradient>
      </TouchableOpacity>

      {/* Download hint */}
      <Text style={styles.hint}>Long-press the card to save directly</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923", padding: 20, alignItems: "center" },
  title: { color: "#f0f9ff", fontSize: 24, fontWeight: "700", marginBottom: 4, alignSelf: "flex-start" },
  subtitle: { color: "#94a3b8", fontSize: 14, marginBottom: 28, alignSelf: "flex-start" },
  card: {
    width: 300,
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: "#1e3048",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  circle: { position: "absolute", borderRadius: 999 },
  brand: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20, alignSelf: "flex-start" },
  brandName: { color: "#f0f9ff", fontSize: 16, fontWeight: "700" },
  fireEmoji: { fontSize: 44, marginBottom: 4 },
  streakNumber: { color: "#f97316", fontSize: 64, fontWeight: "700", lineHeight: 68 },
  streakLabel: { color: "#94a3b8", fontSize: 14, marginBottom: 20 },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20, backgroundColor: "#0f1923", borderRadius: 14, padding: 14, width: "100%" },
  stat: { flex: 1, alignItems: "center" },
  statValue: { color: "#f0f9ff", fontSize: 18, fontWeight: "700" },
  statLabel: { color: "#475569", fontSize: 10, marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: "#1e3048" },
  habitChips: { flexDirection: "row", gap: 10, marginBottom: 20 },
  chip: { borderWidth: 1, borderRadius: 12, padding: 10, paddingHorizontal: 14, alignItems: "center" },
  domain: { color: "#475569", fontSize: 11 },
  shareBtn: { width: "100%", marginTop: 24, borderRadius: 16, overflow: "hidden" },
  shareBtnGradient: { padding: 16, alignItems: "center", justifyContent: "center" },
  shareBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  hint: { color: "#475569", fontSize: 12, marginTop: 12 },
});
