/**
 * HabitFlow — BillingScreen.tsx (Store-Compliant Version)
 *
 * CHANGES FROM ORIGINAL:
 * - iOS: shows "Subscribe on web" button → opens habitflow.app
 *   (Apple rule 3.1.1 blocks Razorpay inside iOS apps)
 * - Android: Razorpay checkout works as before — no change
 *
 * This is the ONLY file that needs changing for iOS compliance.
 */
import React, { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert,
  Platform, Linking,   // ← ADD THESE TWO
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

// Only import Razorpay on Android — not available/needed on iOS
let RazorpayCheckout: any = null;
if (Platform.OS === "android") {
  RazorpayCheckout = require("react-native-razorpay").default;
}

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";
const WEB_URL = "https://habitflow.vercel.app"; // ← your Vercel URL

const FEATURES_FREE = [
  "3 habits only",
  "Basic analytics",
  "5 AI messages per day",
];

const FEATURES_PREMIUM = [
  "Unlimited habits",
  "Full AI Coach (unlimited)",
  "Deep analytics + heatmap",
  "Habit buddies + groups",
  "3 streak freeze tokens",
  "Theme packs",
  "Priority support",
];

export default function BillingScreen() {
  const [plans, setPlans]         = useState<any[]>([]);
  const [selected, setSelected]   = useState("premium_monthly");
  const [status, setStatus]       = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  const token = ""; // get from your auth store / AsyncStorage

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [p, s] = await Promise.all([
        fetch(`${API}/api/v1/billing/plans`).then(r => r.json()),
        fetch(`${API}/api/v1/billing/status`, {
          headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json()),
      ]);
      setPlans((p || []).filter((x: any) => x.id !== "free"));
      setStatus(s);
    } catch {}
    finally { setLoading(false); }
  }

  // ── iOS: open web checkout ─────────────────────────────────
  function handleIOSUpgrade() {
    // Opens your Vercel web app where Razorpay works fine.
    // Apple explicitly allows this (guideline 3.1.3).
    Linking.openURL(`${WEB_URL}/billing`);
  }

  // ── Android: Razorpay native checkout ─────────────────────
  async function handleAndroidUpgrade() {
    setPurchasing(true);
    try {
      const subRes = await fetch(`${API}/api/v1/billing/create-subscription`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan_id: selected }),
      });
      if (!subRes.ok) throw new Error((await subRes.json()).detail);
      const subData = await subRes.json();

      const paymentData = await RazorpayCheckout.open({
        key: subData.razorpay_key,
        subscription_id: subData.razorpay_subscription_id,
        name: "HabitFlow",
        description: subData.plan_name,
        currency: "INR",
        amount: subData.amount,
        theme: { color: "#14b8a6" },
      });

      const verifyRes = await fetch(`${API}/api/v1/billing/verify-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          razorpay_payment_id: paymentData.razorpay_payment_id,
          razorpay_subscription_id: paymentData.razorpay_subscription_id,
          razorpay_signature: paymentData.razorpay_signature,
        }),
      });

      if (!verifyRes.ok) throw new Error("Payment verification failed");
      Alert.alert("Welcome to Premium! 🎉", "All features unlocked.", [
        { text: "Let's go!", onPress: () => loadData() }
      ]);
    } catch (e: any) {
      if (e.code !== "PAYMENT_CANCELLED") {
        Alert.alert("Payment failed", e.message || "Please try again");
      }
    } finally { setPurchasing(false); }
  }

  // ── Route to correct handler based on platform ────────────
  function handleUpgrade() {
    if (Platform.OS === "ios") {
      handleIOSUpgrade();
    } else {
      handleAndroidUpgrade();
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#14b8a6" size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  const isPremium = status?.is_premium;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header */}
        <LinearGradient colors={["#0f1923", "#162032"]} style={styles.header}>
          <Text style={styles.badge}>✦ HABITFLOW PREMIUM</Text>
          <Text style={styles.title}>
            {isPremium ? "You're on Premium 🎉" : "Unlock everything"}
          </Text>
          {!isPremium && (
            <Text style={styles.subtitle}>
              {Platform.OS === "ios"
                ? "Subscribe on our website — secure & instant"
                : "Join 10,000+ builders growing daily"}
            </Text>
          )}
        </LinearGradient>

        {/* Active subscription banner */}
        {isPremium && status?.subscription && (
          <View style={styles.activeBanner}>
            <Text style={styles.activeBannerText}>
              Active until {status.subscription.current_period_end?.split("T")[0]}
            </Text>
          </View>
        )}

        {/* Plan selector — only show on Android (iOS goes to web) */}
        {!isPremium && Platform.OS === "android" && (
          <View style={styles.planRow}>
            {plans.map(plan => {
              const sel = selected === plan.id;
              const yearly = plan.id === "premium_yearly";
              return (
                <TouchableOpacity key={plan.id} onPress={() => setSelected(plan.id)}
                  style={[styles.planCard, sel && styles.planCardSel]}>
                  {yearly && (
                    <View style={styles.savingsBadge}>
                      <Text style={styles.savingsBadgeText}>Save 37%</Text>
                    </View>
                  )}
                  <Text style={[styles.planName, sel && { color: "#14b8a6" }]}>{plan.name}</Text>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: 3, marginTop: 4 }}>
                    <Text style={[styles.planPrice, sel && { color: "#f0f9ff" }]}>
                      ₹{Math.round(plan.price_inr / 100)}
                    </Text>
                    <Text style={styles.planInterval}>/{plan.interval}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Features list */}
        <View style={styles.featuresCard}>
          <Text style={styles.featuresTitle}>
            {isPremium ? "Your premium features" : "What you get with Premium"}
          </Text>
          {FEATURES_PREMIUM.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={{ color: "#14b8a6", fontSize: 14, fontWeight: "700" }}>✓</Text>
              <Text style={styles.featureText}>{f}</Text>
            </View>
          ))}
          <View style={[styles.featureRow, { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: "#1e3048" }]}>
            <Text style={{ color: "#475569", fontSize: 14 }}>✗</Text>
            <Text style={[styles.featureText, { color: "#475569" }]}>Free: 3 habits, 5 AI msgs/day</Text>
          </View>
        </View>

        {/* CTA button */}
        {!isPremium && (
          <>
            <TouchableOpacity onPress={handleUpgrade} disabled={purchasing} style={styles.ctaWrap}>
              <LinearGradient colors={["#14b8a6", "#0d9488"]} style={styles.cta}>
                {purchasing
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.ctaText}>
                      {Platform.OS === "ios"
                        ? "Subscribe on habitflow.app →"
                        : `Start Premium — ₹${Math.round((plans.find(p => p.id === selected)?.price_inr || 19900) / 100)}/${plans.find(p => p.id === selected)?.interval}`
                      }
                    </Text>
                }
              </LinearGradient>
            </TouchableOpacity>

            {/* iOS explanation text — required by Apple */}
            {Platform.OS === "ios" && (
              <Text style={styles.iosNote}>
                You will be taken to habitflow.app to complete your subscription. 
                Your account is linked — premium activates instantly after payment.
              </Text>
            )}
          </>
        )}

        <Text style={styles.legal}>
          {Platform.OS === "ios"
            ? "Payment processed securely on habitflow.app via Razorpay. Cancel anytime."
            : "Payments secured by Razorpay. Cancel anytime. No hidden fees."}
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923" },
  header: { padding: 24, paddingTop: 20, paddingBottom: 28 },
  badge: { fontSize: 11, fontWeight: "700", color: "#14b8a6", letterSpacing: 0.1, marginBottom: 10 },
  title: { fontSize: 28, fontWeight: "700", color: "#f0f9ff", lineHeight: 34 },
  subtitle: { fontSize: 14, color: "#94a3b8", marginTop: 6 },
  activeBanner: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(20,184,166,0.1)", borderBottomWidth: 1, borderTopWidth: 1, borderColor: "rgba(20,184,166,0.2)", padding: 14, marginBottom: 16 },
  activeBannerText: { fontSize: 13, color: "#14b8a6", fontWeight: "500" },
  planRow: { flexDirection: "row", gap: 10, paddingHorizontal: 20, marginBottom: 20 },
  planCard: { flex: 1, backgroundColor: "#162032", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#1e3048", position: "relative", overflow: "hidden" },
  planCardSel: { borderColor: "#14b8a6", backgroundColor: "rgba(20,184,166,0.08)" },
  planName: { fontSize: 12, fontWeight: "600", color: "#94a3b8" },
  planPrice: { fontSize: 24, fontWeight: "700", color: "#475569" },
  planInterval: { fontSize: 12, color: "#475569" },
  savingsBadge: { position: "absolute", top: 8, right: 8, backgroundColor: "rgba(249,115,22,0.2)", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  savingsBadgeText: { fontSize: 10, fontWeight: "700", color: "#f97316" },
  featuresCard: { backgroundColor: "#162032", borderRadius: 16, marginHorizontal: 20, padding: 20, borderWidth: 1, borderColor: "#1e3048", marginBottom: 20 },
  featuresTitle: { fontSize: 15, fontWeight: "700", color: "#f0f9ff", marginBottom: 14 },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  featureText: { fontSize: 14, color: "#94a3b8", flex: 1, lineHeight: 20 },
  ctaWrap: { marginHorizontal: 20, borderRadius: 16, overflow: "hidden", marginBottom: 12 },
  cta: { padding: 16, alignItems: "center" },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  iosNote: { marginHorizontal: 20, fontSize: 12, color: "#475569", textAlign: "center", lineHeight: 18, marginBottom: 12 },
  legal: { textAlign: "center", fontSize: 11, color: "#475569", marginHorizontal: 20 },
});
