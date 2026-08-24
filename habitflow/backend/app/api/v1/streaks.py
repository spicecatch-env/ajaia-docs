"""
HabitFlow — Streaks API
GET  /api/v1/streaks           → all habit streaks for user
POST /api/v1/streaks/freeze    → use streak freeze token
GET  /api/v1/streaks/leaderboard → friends leaderboard
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.core.security import get_current_user
from app.db.session import db

router = APIRouter()


@router.get("")
async def get_streaks(user: dict = Depends(get_current_user)):
    """Return all habit streaks with habit names."""
    habits = (
        db.table("habits")
        .select("id, title, icon, streaks(*)")
        .eq("user_id", user["id"])
        .eq("is_active", True)
        .execute()
    )
    return habits.data


class FreezeRequest(BaseModel):
    habit_id: str


@router.post("/freeze")
async def use_freeze(body: FreezeRequest, user: dict = Depends(get_current_user)):
    """Manually apply a streak freeze token to a broken streak."""
    user_id = user["id"]

    profile = db.table("users").select("streak_freeze_tokens").eq("id", user_id).single().execute()
    tokens = profile.data["streak_freeze_tokens"]

    if tokens < 1:
        raise HTTPException(400, "No streak freeze tokens available. Complete 7-day streak to earn one!")

    # Apply freeze: set current streak to 1 (protect it)
    streak = db.table("streaks").select("current_streak").eq("habit_id", body.habit_id).single().execute()
    if not streak.data:
        raise HTTPException(404, "Streak not found")

    # Restore streak to what it was
    db.table("streaks").update({
        "current_streak": max(streak.data["current_streak"], 1),
    }).eq("habit_id", body.habit_id).execute()

    # Deduct token
    db.table("users").update({
        "streak_freeze_tokens": tokens - 1
    }).eq("id", user_id).execute()

    db.table("analytics_events").insert({
        "user_id": user_id,
        "event_name": "streak_freeze_used",
        "properties": {"habit_id": body.habit_id},
    }).execute()

    return {"message": "Streak freeze applied! ❄️", "tokens_remaining": tokens - 1}
