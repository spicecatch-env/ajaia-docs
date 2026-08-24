/**
 * HabitFlow Mobile — usePushNotifications hook
 * Registers device with Expo + sends token to backend on login.
 * Call this once in App.tsx after user is authenticated.
 *
 * Install: expo install expo-notifications expo-device
 */
import { useEffect, useRef, useState } from "react";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function usePushNotifications(token: string | null) {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [notification, setNotification] = useState<Notifications.Notification | null>(null);
  const notificationListener = useRef<any>();
  const responseListener = useRef<any>();

  useEffect(() => {
    if (!token) return;

    registerForPushNotifications(token).then(setExpoPushToken);

    notificationListener.current = Notifications.addNotificationReceivedListener(n => {
      setNotification(n);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      console.log("[PUSH TAP]", data);
      // Navigate based on data.action
      // e.g. if data.action === "open_home" → navigate to Home tab
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, [token]);

  return { expoPushToken, notification };
}

async function registerForPushNotifications(authToken: string): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn("[PUSH] Simulator detected — skipping registration");
    return null;
  }

  // Request permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") {
    console.warn("[PUSH] Permission denied");
    return null;
  }

  // Android notification channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("habit_reminders", {
      name: "Habit Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#14b8a6",
      sound: "default",
    });
    await Notifications.setNotificationChannelAsync("achievements", {
      name: "Achievements",
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: "default",
    });
  }

  // Get Expo push token
  let pushToken: string;
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_PROJECT_ID || "your-expo-project-id",
    });
    pushToken = tokenData.data;
  } catch (e) {
    console.error("[PUSH] Token fetch failed:", e);
    return null;
  }

  // Send token to backend — stored against user's reminders
  try {
    await fetch(`${API}/api/v1/auth/register-push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ fcm_token: pushToken }),
    });
    console.log("[PUSH] Token registered with backend");
  } catch (e) {
    console.error("[PUSH] Backend registration failed:", e);
  }

  return pushToken;
}

// ── Backend route needed (add to auth.py) ─────────────────────
/*
@router.post("/register-push")
async def register_push_token(
    body: dict,
    user: dict = Depends(get_current_user)
):
    token = body.get("fcm_token")
    if not token: raise HTTPException(400, "fcm_token required")
    # Update all of this user's reminders with the new FCM token
    db.table("reminders").update({"fcm_token": token}).eq("user_id", user["id"]).execute()
    return {"message": "Push token registered"}
*/
