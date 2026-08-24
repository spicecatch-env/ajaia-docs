"""
HabitFlow — Firebase Push Notification Service
Wires up FCM to send real push notifications to iOS + Android + Web.

Install: pip install firebase-admin
"""
import firebase_admin
from firebase_admin import credentials, messaging
from app.core.config import settings
import json, logging

logger = logging.getLogger(__name__)
_firebase_initialized = False


def init_firebase():
    global _firebase_initialized
    if _firebase_initialized:
        return
    try:
        cred = credentials.Certificate({
            "type": "service_account",
            "project_id": settings.FIREBASE_PROJECT_ID,
            "private_key": settings.FIREBASE_PRIVATE_KEY.replace("\\n", "\n"),
            "client_email": settings.FIREBASE_CLIENT_EMAIL,
            "token_uri": "https://oauth2.googleapis.com/token",
        })
        firebase_admin.initialize_app(cred)
        _firebase_initialized = True
        logger.info("Firebase initialized successfully")
    except Exception as e:
        logger.warning(f"Firebase init failed (notifications disabled): {e}")


async def send_push(fcm_token: str, title: str, body: str, data: dict = None) -> bool:
    """Send a single push notification. Returns True if successful."""
    if not _firebase_initialized:
        init_firebase()
    if not _firebase_initialized:
        logger.warning(f"[PUSH SKIPPED — Firebase not configured] {title}: {body}")
        return False
    try:
        message = messaging.Message(
            notification=messaging.Notification(title=title, body=body),
            data={k: str(v) for k, v in (data or {}).items()},
            token=fcm_token,
            android=messaging.AndroidConfig(
                priority="high",
                notification=messaging.AndroidNotification(
                    icon="ic_notification",
                    color="#14b8a6",
                    sound="default",
                    channel_id="habit_reminders",
                ),
            ),
            apns=messaging.APNSConfig(
                payload=messaging.APNSPayload(
                    aps=messaging.Aps(
                        sound="default",
                        badge=1,
                        content_available=True,
                    )
                )
            ),
        )
        response = messaging.send(message)
        logger.info(f"Push sent: {response}")
        return True
    except Exception as e:
        logger.error(f"Push failed for token {fcm_token[:20]}...: {e}")
        return False


async def send_habit_reminder(fcm_token: str, habit_title: str, habit_icon: str, user_name: str):
    """Standard habit reminder notification."""
    return await send_push(
        fcm_token=fcm_token,
        title=f"{habit_icon} Time for your habit!",
        body=f"Hey {user_name}, ready for '{habit_title}'?",
        data={"type": "habit_reminder", "action": "open_app"},
    )


async def send_streak_broken(fcm_token: str, habit_title: str, streak_days: int):
    """Gentle notification when streak is broken."""
    return await send_push(
        fcm_token=fcm_token,
        title="Streak interrupted — that's okay 💙",
        body=f"You had a {streak_days}-day streak on '{habit_title}'. Tomorrow is a fresh start.",
        data={"type": "streak_broken", "action": "open_recovery"},
    )


async def send_achievement_unlocked(fcm_token: str, achievement_name: str, achievement_icon: str, xp: int):
    """Celebration notification for new achievement."""
    return await send_push(
        fcm_token=fcm_token,
        title=f"{achievement_icon} Achievement unlocked!",
        body=f"You earned '{achievement_name}' + {xp} XP! Keep it up! 🎉",
        data={"type": "achievement", "action": "open_profile"},
    )


async def send_daily_checkin(fcm_token: str, user_name: str, pending_count: int):
    """Evening nudge if habits still pending."""
    if pending_count == 0:
        return False
    return await send_push(
        fcm_token=fcm_token,
        title=f"Hey {user_name}, {pending_count} habit{'s' if pending_count > 1 else ''} waiting! ⚡",
        body="Quick tap to keep your streak going before midnight.",
        data={"type": "daily_nudge", "action": "open_home"},
    )
