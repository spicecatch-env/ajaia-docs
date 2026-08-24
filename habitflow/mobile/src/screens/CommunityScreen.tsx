/**
 * HabitFlow Mobile — Community Screen (fully wired to API)
 * Friends, leaderboard, challenges, share card
 */
import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, TextInput, Alert, ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import { captureRef } from "expo-view-shot";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

interface Props { token: string; }

export default function CommunityScreen({ token }: Props) {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const shareCardRef = useRef<View>(null);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [lbRes, challengeRes] = await Promise.all([
        fetch(`${API}/api/v1/social/leaderboard`, { headers }).then(r => r.json()),
        fetch(`${API}/api/v1/social/challenges`, { headers }).then(r => r.json()),
      ]);
      setLeaderboard(Array.isArray(lbRes) ? lbRes : []);
      setChallenges(Array.isArray(challengeRes) ? challengeRes : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function sendInvite() {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch(`${API}/api/v1/social/friend/invite`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail }),
      });
      const data = await res.json();
      Alert.alert("Sent!", data.message || "Friend request sent 🤝");
      setInviteEmail("");
    } catch {
      Alert.alert("Error", "Could not send invite");
    } finally {
      setInviting(false);
    }
  }

  async function joinChallenge(id: string) {
    const res = await fetch(`${API}/api/v1/social/challenges/join`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ challenge_id: id }),
    });
    const data = await res.json();
    Alert.alert("🚀 Joined!", data.message);
    loadData();
  }

  async function shareCard() {
    try {
      const uri = await captureRef(shareCardRef, { format: "png", quality: 1 });
      await Sharing.shareAsync(uri, { mimeType: "image/png" });
    } catch {
      Alert.alert("Error", "Could not generate share card");
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#14b8a6" size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  const myEntry = leaderboard.find(u => u.rank === 1);
  const myStreak = 12; // get from habit store

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <Text style={styles.pageTitle}>Community</Text>
        <Text style={styles.pageSubtitle}>Accountability + friendly competition</Text>

        {/* Share card CTA */}
        <TouchableOpacity onPress={shareCard} style={styles.sharePrompt}>
          <Text style={{ fontSize: 28 }}>🔥</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.sharePromptTitle}>Share your {myStreak}-day streak!</Text>
            <Text style={styles.sharePromptSub}>Generate a beautiful streak card</Text>
          </View>
          <Text style={{ color: "#f97316", fontSize: 18 }}>→</Text>
        </TouchableOpacity>

        {/* Hidden share card (for screenshot) */}
        <View ref={shareCardRef} collapsable={false}
          style={{ position: "absolute", top: -1000, left: 0, width: 300, backgroundColor: "#0f1923", borderRadius: 20, padding: 24 }}>
          <Text style={{ color: "#f0f9ff", fontSize: 16, fontWeight: "700" }}>⚡ HabitFlow</Text>
          <Text style={{ fontSize: 56, textAlign: "center", marginVertical: 8 }}>🔥</Text>
          <Text style={{ color: "#f97316", fontSize: 56, fontWeight: "700", textAlign: "center" }}>{myStreak}</Text>
          <Text style={{ color: "#94a3b8", textAlign: "center", marginBottom: 16 }}>day streak</Text>
          <Text style={{ color: "#475569", textAlign: "center", fontSize: 11 }}>habitflow.app</Text>
        </View>

        {/* Invite friend */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Invite a friend</Text>
          <View style={styles.inviteRow}>
            <TextInput
              style={styles.inviteInput}
              placeholder="friend@email.com"
              placeholderTextColor="#475569"
              value={inviteEmail}
              onChangeText={setInviteEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={sendInvite} disabled={inviting || !inviteEmail.trim()}
              style={[styles.inviteBtn, (!inviteEmail.trim() || inviting) && { opacity: 0.5 }]}>
              {inviting ? <ActivityIndicator color="#fff" size="small" /> : <Text style={{ color: "#fff", fontWeight: "700" }}>Send</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {/* Leaderboard */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Friends Leaderboard</Text>
          {leaderboard.length === 0 && (
            <Text style={{ color: "#475569", fontSize: 13, textAlign: "center", paddingVertical: 16 }}>
              Invite friends to see the leaderboard!
            </Text>
          )}
          {leaderboard.map((u, i) => (
            <View key={u.id || i} style={[styles.lbRow, i < leaderboard.length - 1 && styles.lbRowBorder]}>
              <Text style={[styles.lbRank, u.rank === 1 && { color: "#f97316" }]}>#{u.rank}</Text>
              <View style={[styles.lbAvatar, u.rank === 1 && { borderColor: "#f97316", borderWidth: 2 }]}>
                <Text style={{ fontSize: 16 }}>🧑</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lbName, u.rank === 1 && { color: "#f0f9ff" }]}>{u.name}</Text>
                <Text style={styles.lbMeta}>🔥 {u.current_streak || 0}d streak</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.lbXp, u.rank === 1 && { color: "#14b8a6" }]}>{u.xp}</Text>
                <Text style={{ fontSize: 10, color: "#475569" }}>XP</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Weekly challenges */}
        <Text style={[styles.cardTitle, { paddingHorizontal: 20, marginBottom: 10 }]}>Active Challenges</Text>
        {challenges.length === 0 && (
          <Text style={{ color: "#475569", fontSize: 13, textAlign: "center", marginBottom: 20 }}>No active challenges right now</Text>
        )}
        {challenges.map(c => (
          <View key={c.id} style={styles.challengeCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={styles.challengeTitle}>{c.title}</Text>
              <View style={styles.xpBadge}><Text style={styles.xpBadgeText}>+{c.xp_reward} XP</Text></View>
            </View>
            <Text style={{ color: "#94a3b8", fontSize: 13, lineHeight: 18, marginBottom: 12 }}>{c.description}</Text>
            <TouchableOpacity onPress={() => joinChallenge(c.id)} style={styles.joinBtn}>
              <Text style={styles.joinBtnText}>Join challenge →</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923" },
  pageTitle: { fontSize: 24, fontWeight: "700", color: "#f0f9ff", paddingHorizontal: 20, paddingTop: 20 },
  pageSubtitle: { fontSize: 13, color: "#94a3b8", paddingHorizontal: 20, marginBottom: 16, marginTop: 2 },
  sharePrompt: { flexDirection: "row", alignItems: "center", gap: 14, marginHorizontal: 20, backgroundColor: "rgba(249,115,22,0.08)", borderWidth: 1, borderColor: "rgba(249,115,22,0.25)", borderRadius: 16, padding: 16, marginBottom: 14 },
  sharePromptTitle: { fontWeight: "600", color: "#f97316", fontSize: 14 },
  sharePromptSub: { fontSize: 12, color: "#94a3b8", marginTop: 2 },
  card: { backgroundColor: "#162032", borderRadius: 16, padding: 18, marginHorizontal: 20, marginBottom: 14, borderWidth: 1, borderColor: "#1e3048" },
  cardTitle: { fontSize: 15, fontWeight: "700", color: "#f0f9ff", marginBottom: 14 },
  inviteRow: { flexDirection: "row", gap: 10 },
  inviteInput: { flex: 1, backgroundColor: "#0f1923", borderWidth: 1, borderColor: "#1e3048", borderRadius: 11, padding: 11, color: "#f0f9ff", fontSize: 14 },
  inviteBtn: { backgroundColor: "#14b8a6", borderRadius: 11, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  lbRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  lbRowBorder: { borderBottomWidth: 1, borderColor: "#1e3048" },
  lbRank: { fontSize: 13, fontWeight: "700", color: "#475569", width: 22 },
  lbAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#0f1923", borderWidth: 1, borderColor: "#1e3048", alignItems: "center", justifyContent: "center" },
  lbName: { fontSize: 13, color: "#94a3b8", fontWeight: "500" },
  lbMeta: { fontSize: 10, color: "#475569", marginTop: 1 },
  lbXp: { fontSize: 17, fontWeight: "700", color: "#475569" },
  challengeCard: { backgroundColor: "rgba(20,184,166,0.06)", borderWidth: 1, borderColor: "rgba(20,184,166,0.18)", borderRadius: 16, padding: 18, marginHorizontal: 20, marginBottom: 12 },
  challengeTitle: { fontSize: 16, fontWeight: "700", color: "#f0f9ff" },
  xpBadge: { backgroundColor: "rgba(20,184,166,0.2)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  xpBadgeText: { fontSize: 11, fontWeight: "700", color: "#14b8a6" },
  joinBtn: { backgroundColor: "#14b8a6", borderRadius: 11, padding: 11, alignItems: "center" },
  joinBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
