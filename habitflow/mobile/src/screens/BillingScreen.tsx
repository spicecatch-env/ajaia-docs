/**
 * HabitFlow Mobile — Billing / Upgrade Screen
 * Razorpay subscription checkout for React Native
 * Uses react-native-razorpay
 *
 * Install: npm install react-native-razorpay
 */
import React, { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert,
} from "react-native";
import RazorpayCheckout from "react-native-razorpay";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

const FEATURES = {
  free: [
    { text: "3 habits", included: true },
    { text: "Basic analytics", included: true },
    { text: "5 AI messages/day", included: true },
    { text: "Unlimited habits", included: false },
    { text: "Full AI Coach", included: false },
    { text: "Deep analytics", included: false },
    { text: "Habit buddies", included: false },
    { text: "Streak freeze x3", included: false },
  ],
  premium: [
    { text: "Unlimited habits", included: true },
    { text: "Full AI Coach (unlimited)", included: true },
    { text: "Deep analytics + heatmap", included: true },
    { text: "Habit buddies + groups", included: true },
    { text: "3 streak freeze tokens", included: true },
    { text: "Theme packs", included: true },
    { text: "Priority support", included: true },
    { text: "Early access to features", included: true },
  ],
};

export default function BillingScreen() {
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>("premium_monthly");
  const [currentStatus, setCurrentStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  const token = ""; // get from your auth store

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [plansRes, statusRes] = await Promise.all([
        fetch(`${API}/api/v1/billing/plans`).then(r => r.json()),
        fetch(`${API}/api/v1/billing/status`, {
          headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json()),
      ]);
      setPlans(plansRes.filter((p: any) => p.id !== "free"));
      setCurrentStatus(statusRes);
    } catch (e) {
      Alert.alert("Error", "Failed to load billing info");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpgrade() {
    setPurchasing(true);
    try {
      // Step 1: Create subscription on backend
      const subRes = await fetch(`${API}/api/v1/billing/create-subscription`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan_id: selectedPlan }),
      });
      if (!subRes.ok) {
        const err = await subRes.json();
        throw new Error(err.detail || "Failed to create subscription");
      }
      const subData = await subRes.json();

      // Step 2: Open Razorpay checkout
      const options = {
        key: subData.razorpay_key,
        subscription_id: subData.razorpay_subscription_id,
        name: "HabitFlow",
        description: subData.plan_name,
        currency: "INR",
        amount: subData.amount,
        prefill: {
          email: "user@email.com", // fill from user store
          contact: "9999999999",
        },
        theme: { color: "#14b8a6" },
      };

      const paymentData = await RazorpayCheckout.open(options);

      // Step 3: Verify payment on backend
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

      Alert.alert("🎉 Welcome to Premium!", "Unlimited habits, full AI Coach, and more are now unlocked!", [
        { text: "Let's go!", style: "default", onPress: () => loadData() },
      ]);
    } catch (e: any) {
      if (e.code !== "PAYMENT_CANCELLED") {
        Alert.alert("Payment failed", e.message || "Please try again");
      }
    } finally {
      setPurchasing(false);
    }
  }

  async function handleCancel() {
    Alert.alert(
      "Cancel subscription?",
      "You'll keep premium until your billing period ends.",
      [
        { text: "Keep Premium", style: "cancel" },
        {
          text: "Cancel",
          style: "destructive",
          onPress: async () => {
            await fetch(`${API}/api/v1/billing/cancel`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ cancel_immediately: false }),
            });
            loadData();
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#14b8a6" size="large" style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  const isPremium = currentStatus?.is_premium;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <LinearGradient colors={["#0f1923", "#162032"]} style={styles.header}>
          <Text style={styles.badge}>✦ HABITFLOW PREMIUM</Text>
          <Text style={styles.title}>
            {isPremium ? "You're on Premium 🎉" : "Unlock your\nfull potential"}
          </Text>
          {!isPremium && <Text style={styles.subtitle}>Join 10,000+ builders growing daily</Text>}
        </LinearGradient>

        {/* Current status banner */}
        {isPremium && currentStatus?.subscription && (
          <View style={styles.activeBanner}>
            <Text style={styles.activeBannerText}>
              ✅ Active until {currentStatus.subscription.current_period_end?.split("T")[0]}
            </Text>
            <TouchableOpacity onPress={handleCancel}>
              <Text style={{ color: "#f97316", fontSize: 13, fontWeight: "500" }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Plan selector */}
        {!isPremium && (
          <View style={styles.planSelector}>
            {plans.map(plan => {
              const isSelected = selectedPlan === plan.id;
              const isYearly = plan.id === "premium_yearly";
              return (
                <TouchableOpacity
                  key={plan.id}
                  onPress={() => setSelectedPlan(plan.id)}
                  style={[styles.planCard, isSelected && styles.planCardSelected]}>
                  {isYearly && (
                    <View style={styles.savingsBadge}>
                      <Text style={styles.savingsBadgeText}>Save 37%</Text>
                    </View>
                  )}
                  <Text style={[styles.planName, isSelected && { color: "#14b8a6" }]}>{plan.name}</Text>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 4 }}>
                    <Text style={[styles.planPrice, isSelected && { color: "#f0f9ff" }]}>
                      ₹{Math.round(plan.price_inr / 100)}
                    </Text>
                    <Text style={styles.planInterval}>/{plan.interval}</Text>
                  </View>
                  {isYearly && (
                    <Text style={{ fontSize: 11, color: "#14b8a6", marginTop: 2 }}>
                      ₹{Math.round(plan.price_inr / 100 / 12)}/month
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Features */}
        <View style={styles.featuresCard}>
          <Text style={styles.featuresTitle}>{isPremium ? "Your premium features" : "What you get"}</Text>
          {FEATURES.premium.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <Text style={{ color: "#14b8a6", fontSize: 14 }}>✓</Text>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* CTA */}
        {!isPremium && (
          <TouchableOpacity onPress={handleUpgrade} disabled={purchasing} style={styles.ctaWrap}>
            <LinearGradient colors={["#14b8a6", "#0d9488"]} style={styles.cta}>
              {purchasing
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.ctaText}>
                    Start Premium — ₹{Math.round((plans.find(p => p.id === selectedPlan)?.price_inr || 19900) / 100)}/{plans.find(p => p.id === selectedPlan)?.interval}
                  </Text>
              }
            </LinearGradient>
          </TouchableOpacity>
        )}

        <Text style={styles.legal}>
          Payments secured by Razorpay. Cancel anytime. No hidden fees.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923" },
  header: { padding: 24, paddingTop: 16, paddingBottom: 28 },
  badge: { fontSize: 11, fontWeight: "700", color: "#14b8a6", letterSpacing: 0.1, marginBottom: 10 },
  title: { fontSize: 28, fontWeight: "700", color: "#f0f9ff", lineHeight: 34 },
  subtitle: { fontSize: 14, color: "#94a3b8", marginTop: 6 },
  activeBanner: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(20,184,166,0.1)", borderBottomWidth: 1, borderTopWidth: 1, borderColor: "rgba(20,184,166,0.2)", padding: 14, marginBottom: 16 },
  activeBannerText: { fontSize: 13, color: "#14b8a6", fontWeight: "500" },
  planSelector: { flexDirection: "row", gap: 10, paddingHorizontal: 20, marginBottom: 20 },
  planCard: { flex: 1, backgroundColor: "#162032", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#1e3048", position: "relative", overflow: "hidden" },
  planCardSelected: { borderColor: "#14b8a6", backgroundColor: "rgba(20,184,166,0.08)" },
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
  legal: { textAlign: "center", fontSize: 11, color: "#475569", marginHorizontal: 20 },
});
