"""
HabitFlow — Failure Recovery API
POST /api/v1/recovery/reflect   → log why habit was missed + get AI encouragement
POST /api/v1/recovery/restart   → restart streak (psychological fresh start)
GET  /api/v1/recovery/message   → get a gentle recovery message for missed habits

Psychology: No red colors, no shame, pure data + encouragement.
"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import date
import httpx, uuid

from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import db

router = APIRouter()

RECOVERY_MESSAGES = [
    {"trigger": "first_miss", "msg": "Missing one day doesn't erase your progress. You're still the person who built this habit. Tomorrow is a clean slate. 🌱"},
    {"trigger": "streak_broken", "msg": "Your streak ended — and that's okay. The goal was never perfection, it was direction. You know how to do this. Start again today."},
    {"trigger": "three_day_gap", "msg": "It's been a few days. Life happens. The fact that you're back here means you haven't given up. That matters more than the streak number."},
    {"trigger": "motivation", "msg": "You don't need motivation right now — you need a tiny action. Just 2 minutes. That's all. The feeling follows the action, not the other way around."},
]

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"


class ReflectionRequest(BaseModel):
    habit_id: str
    missed_date: Optional[str] = None
    reason: Optional[str] = None   # too_tired / forgot / too_busy / no_motivation / other


class RestartRequest(BaseModel):
    habit_id: str


@router.post("/reflect")
async def reflect_on_miss(
    body: ReflectionRequest,
    user: dict = Depends(get_current_user)
):
    """
    User reflects on why they missed.
    Stores reason, returns AI encouragement + smart suggestion.
    Never shaming. Always forward-looking.
    """
    # Update the log with the reason
    missed_date = body.missed_date or date.today().isoformat()
    db.table("habit_logs").update({
        "note": body.reason,
    }).eq("habit_id", body.habit_id).eq("log_date", missed_date).execute()

    # Get habit info
    habit = db.table("habits").select("title, difficulty, time_of_day").eq("id", body.habit_id).single().execute()
    habit_title = habit.data["title"] if habit.data else "your habit"
    time_of_day = habit.data.get("time_of_day", "flexible") if habit.data else "flexible"

    # Generate personalized recovery message via Groq
    reason_context = {
        "too_tired": "They were too tired",
        "forgot": "They simply forgot",
        "too_busy": "They were too busy",
        "no_motivation": "They had no motivation",
        "other": "Something came up",
    }.get(body.reason or "other", "Something came up")

    prompt = f"""
A user missed their habit '{habit_title}' (normally done in the {time_of_day}).
Reason: {reason_context}.

Give them:
1. One sentence of warm, non-shaming acknowledgment
2. One SPECIFIC behavioral suggestion to prevent this tomorrow (based on the reason)
3. One identity-based motivation (1 sentence)

Keep it under 4 sentences total. Warm. Human. No bullet points.
"""
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.post(
                GROQ_URL,
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}", "Content-Type": "application/json"},
                json={"model": settings.GROQ_MODEL, "messages": [{"role": "user", "content": prompt}], "max_tokens": 200},
            )
            ai_message = res.json()["choices"][0]["message"]["content"]
    except Exception:
        ai_message = RECOVERY_MESSAGES[1]["msg"]

    # Store insight
    db.table("ai_insights").insert({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "habit_id": body.habit_id,
        "insight_type": "recovery",
        "content": ai_message,
    }).execute()

    # Track
    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "habit_miss_reflected",
        "properties": {"habit_id": body.habit_id, "reason": body.reason},
    }).execute()

    return {
        "message": ai_message,
        "suggestion": _get_suggestion(body.reason or "other", time_of_day),
    }


@router.post("/restart")
async def restart_streak(body: RestartRequest, user: dict = Depends(get_current_user)):
    """
    Psychological fresh start — resets streak counter to 0 with encouragement.
    Research shows naming a restart increases follow-through vs silent failure.
    """
    db.table("streaks").update({
        "current_streak": 0,
        "last_completed": None,
        "freeze_used_on": None,
    }).eq("habit_id", body.habit_id).execute()

    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "streak_restarted",
        "properties": {"habit_id": body.habit_id},
    }).execute()

    return {
        "message": "Fresh start activated. Your best streak is still saved. Today is day 1 of your next record. 🚀",
        "restart_date": date.today().isoformat(),
    }


@router.get("/message")
async def get_recovery_message(user: dict = Depends(get_current_user)):
    """Returns a contextual recovery message based on recent miss pattern."""
    # Check how many days missed
    recent = (
        db.table("habit_logs")
        .select("status, log_date")
        .eq("user_id", user["id"])
        .eq("status", "missed")
        .order("log_date", desc=True)
        .limit(5)
        .execute()
    )

    missed_count = len(recent.data) if recent.data else 0

    if missed_count == 0:
        return {"message": "You're on track! Keep that momentum going. 🔥", "type": "encouragement"}
    elif missed_count == 1:
        return {"message": RECOVERY_MESSAGES[0]["msg"], "type": "first_miss"}
    elif missed_count <= 3:
        return {"message": RECOVERY_MESSAGES[1]["msg"], "type": "streak_broken"}
    else:
        return {"message": RECOVERY_MESSAGES[2]["msg"], "type": "extended_gap"}


def _get_suggestion(reason: str, time_of_day: str) -> str:
    suggestions = {
        "too_tired": f"Try moving this to {time_of_day if time_of_day != 'flexible' else 'morning'} when energy is highest. Or shrink the habit to 2 minutes.",
        "forgot": "Set a specific time reminder — people with reminders complete habits 3x more. Go set one now.",
        "too_busy": "Attach this habit to an existing routine (after coffee, before bed). 'Habit stacking' removes the decision overhead.",
        "no_motivation": "Motivation follows action, not the other way. Start with 1% of the habit — just 60 seconds. The feeling will come.",
        "other": "Tomorrow, put this habit first before checking your phone. First action of the day wins.",
    }
    return suggestions.get(reason, suggestions["other"])
