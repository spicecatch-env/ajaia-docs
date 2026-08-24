/**
 * HabitFlow Mobile — Notification Setup
 * Registers device with FCM, sends token to backend
 * Uses expo-notifications
 */
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";

const API = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

// Configure how notifications appear when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotifications(
  habitId: string,
  token: string
): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn("Push notifications require a real device");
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
    console.warn("Push notification permission denied");
    return null;
  }

  // Get Expo push token (works with FCM under the hood)
  const pushToken = (await Notifications.getExpoPushTokenAsync({
    projectId: "your-expo-project-id", // replace with your Expo project ID
  })).data;

  // Android channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("habit_reminders", {
      name: "Habit Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#14b8a6",
      sound: "default",
    });
  }

  // Send token to backend
  try {
    await fetch(`${API}/api/v1/habits/${habitId}/register-push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ fcm_token: pushToken }),
    });
  } catch (e) {
    console.error("Failed to register push token:", e);
  }

  return pushToken;
}

// Schedule a local notification (fallback when backend not available)
export async function scheduleLocalReminder(
  habitTitle: string,
  habitIcon: string,
  hour: number,
  minute: number
) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${habitIcon} Time for your habit!`,
      body: `Ready for '${habitTitle}'? Tap to mark it done.`,
      sound: "default",
      data: { type: "habit_reminder" },
    },
    trigger: {
      hour,
      minute,
      repeats: true,
    },
  });
}

// Listen for notification taps (navigate to home screen)
export function addNotificationListener(
  onReceive: (notification: Notifications.Notification) => void,
  onTap: (response: Notifications.NotificationResponse) => void
) {
  const receiveSubscription = Notifications.addNotificationReceivedListener(onReceive);
  const tapSubscription = Notifications.addNotificationResponseReceivedListener(onTap);

  return () => {
    receiveSubscription.remove();
    tapSubscription.remove();
  };
}
