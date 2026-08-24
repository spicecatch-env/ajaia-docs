/**
 * HabitFlow Mobile — Auth Screen
 * Login + Signup → saves token to AsyncStorage → navigates to app
 */
import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView,
  ActivityIndicator, Alert, StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

interface Props {
  onAuthSuccess: (token: string, user: any) => void;
}

export default function AuthScreen({ onAuthSuccess }: Props) {
  const [mode, setMode]         = useState<"login"|"signup">("login");
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState("");

  async function handleSubmit() {
    setError(""); setLoading(true);
    try {
      const endpoint = mode === "signup" ? "/api/v1/auth/signup" : "/api/v1/auth/login";
      const body = mode === "signup"
        ? { email, password, name }
        : { email, password };

      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Authentication failed");
      }

      // Persist token
      await AsyncStorage.setItem("access_token", data.access_token);
      await AsyncStorage.setItem("user", JSON.stringify(data.user));

      onAuthSuccess(data.access_token, data.user);
    } catch (e: any) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Logo */}
          <View style={styles.logo}>
            <Text style={styles.logoIcon}>⚡</Text>
            <Text style={styles.logoText}>HabitFlow</Text>
            <Text style={styles.logoSub}>Win small, every day.</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {/* Tab switcher */}
            <View style={styles.tabs}>
              {(["login", "signup"] as const).map(m => (
                <TouchableOpacity key={m} onPress={() => { setMode(m); setError(""); }} style={[styles.tab, mode === m && styles.tabActive]}>
                  <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                    {m === "login" ? "Sign in" : "Sign up"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Name (signup only) */}
            {mode === "signup" && (
              <View style={styles.field}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Dev Builder"
                  placeholderTextColor="#475569"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>
            )}

            {/* Email */}
            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="you@email.com"
                placeholderTextColor="#475569"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
              />
            </View>

            {/* Password */}
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={{ position: "relative" }}>
                <TextInput
                  style={styles.input}
                  placeholder={mode === "signup" ? "Min. 8 characters" : "Your password"}
                  placeholderTextColor="#475569"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Text style={{ fontSize: 16 }}>{showPass ? "🙈" : "👁️"}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Error */}
            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Submit */}
            <TouchableOpacity onPress={handleSubmit} disabled={loading || !email || !password} style={{ marginTop: 8 }}>
              <LinearGradient
                colors={loading || !email || !password ? ["#1e3048", "#1e3048"] : ["#14b8a6", "#0d9488"]}
                style={styles.submitBtn}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.submitText}>{mode === "login" ? "Sign in →" : "Create account →"}</Text>
                }
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>Free · No credit card · Cancel anytime</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1923" },
  scroll: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 24, paddingVertical: 40 },
  logo: { alignItems: "center", marginBottom: 36 },
  logoIcon: { fontSize: 44, marginBottom: 10 },
  logoText: { fontSize: 30, fontWeight: "700", color: "#f0f9ff" },
  logoSub: { fontSize: 14, color: "#475569", marginTop: 5 },
  card: { width: "100%", maxWidth: 380, backgroundColor: "#162032", borderRadius: 20, padding: 28, borderWidth: 1, borderColor: "#1e3048" },
  tabs: { flexDirection: "row", backgroundColor: "#0f1923", borderRadius: 12, padding: 4, marginBottom: 24, borderWidth: 1, borderColor: "#1e3048" },
  tab: { flex: 1, padding: 10, borderRadius: 9, alignItems: "center" },
  tabActive: { backgroundColor: "#14b8a6" },
  tabText: { fontSize: 14, fontWeight: "600", color: "#475569" },
  tabTextActive: { color: "#fff" },
  field: { marginBottom: 14 },
  label: { fontSize: 11, color: "#475569", fontWeight: "600", letterSpacing: 0.08, textTransform: "uppercase", marginBottom: 6 },
  input: { backgroundColor: "#0f1923", borderWidth: 1, borderColor: "#1e3048", borderRadius: 12, padding: 13, paddingRight: 44, color: "#f0f9ff", fontSize: 15 },
  eyeBtn: { position: "absolute", right: 12, top: "50%", marginTop: -12, padding: 4 },
  errorBox: { backgroundColor: "rgba(239,68,68,0.1)", borderWidth: 1, borderColor: "rgba(239,68,68,0.2)", borderRadius: 10, padding: 12, marginBottom: 8 },
  errorText: { color: "#ef4444", fontSize: 13 },
  submitBtn: { borderRadius: 13, padding: 15, alignItems: "center" },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  footer: { color: "#475569", fontSize: 12, marginTop: 24, textAlign: "center" },
});
