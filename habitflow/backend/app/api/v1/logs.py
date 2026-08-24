"""
HabitFlow — Habit Logs API
POST /api/v1/logs/complete    → mark habit as complete
POST /api/v1/logs/skip        → skip today's habit
GET  /api/v1/logs/today       → get today's status for all habits
GET  /api/v1/logs/history     → paginated log history
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
import uuid

from app.core.security import get_current_user
from app.db.session import db
from app.services.streak_service import update_streak, check_achievements

router = APIRouter()


class CompleteRequest(BaseModel):
    habit_id: str
    note: Optional[str] = None
    log_date: Optional[str] = None   # "2024-01-15" — for backdating (premium)


class SkipRequest(BaseModel):
    habit_id: str
    reason: Optional[str] = None


@router.get("/today")
async def get_today(user: dict = Depends(get_current_user)):
    """
    Returns all active habits with today's completion status.
    This is the Home Dashboard data endpoint.
    """
    today = date.today().isoformat()

    habits = (
        db.table("habits")
        .select("id, title, icon, color, difficulty, time_of_day, xp_per_completion, streaks(current_streak, best_streak)")
        .eq("user_id", user["id"])
        .eq("is_active", True)
        .order("order_index")
        .execute()
    )

    logs_today = (
        db.table("habit_logs")
        .select("habit_id, status, xp_earned")
        .eq("user_id", user["id"])
        .eq("log_date", today)
        .execute()
    )

    log_map = {l["habit_id"]: l for l in logs_today.data}

    result = []
    for habit in habits.data:
        log = log_map.get(habit["id"])
        result.append({
            **habit,
            "today_status": log["status"] if log else "pending",
            "today_xp": log["xp_earned"] if log else 0,
        })

    completed = sum(1 for h in result if h["today_status"] == "completed")
    total = len(result)

    return {
        "habits": result,
        "summary": {
            "total": total,
            "completed": completed,
            "skipped": sum(1 for h in result if h["today_status"] == "skipped"),
            "pending": sum(1 for h in result if h["today_status"] == "pending"),
            "progress_pct": round((completed / total * 100) if total > 0 else 0),
        },
        "date": today,
    }


@router.post("/complete")
async def complete_habit(
    body: CompleteRequest,
    user: dict = Depends(get_current_user)
):
    """
    Mark a habit as completed.
    Awards XP, updates streak, checks achievements.
    """
    log_date = body.log_date or date.today().isoformat()

    # Check if already logged today
    existing = (
        db.table("habit_logs")
        .select("id, status")
        .eq("habit_id", body.habit_id)
        .eq("log_date", log_date)
        .execute()
    )

    habit = (
        db.table("habits")
        .select("xp_per_completion, user_id")
        .eq("id", body.habit_id)
        .single()
        .execute()
    )

    if not habit.data or habit.data["user_id"] != user["id"]:
        raise HTTPException(404, "Habit not found")

    xp = habit.data["xp_per_completion"]

    if existing.data:
        if existing.data[0]["status"] == "completed":
            raise HTTPException(400, "Already completed today!")
        # Update existing log (was skipped/missed)
        db.table("habit_logs").update({
            "status": "completed",
            "xp_earned": xp,
            "completed_at": datetime.utcnow().isoformat(),
            "note": body.note,
        }).eq("id", existing.data[0]["id"]).execute()
    else:
        # New log
        db.table("habit_logs").insert({
            "id": str(uuid.uuid4()),
            "habit_id": body.habit_id,
            "user_id": user["id"],
            "log_date": log_date,
            "status": "completed",
            "xp_earned": xp,
            "completed_at": datetime.utcnow().isoformat(),
            "note": body.note,
        }).execute()

    # Award XP to user
    db.rpc("increment_user_xp", {"uid": user["id"], "amount": xp}).execute()

    # Update streak + check level up
    streak_result = await update_streak(body.habit_id, log_date)

    # Check achievement unlocks
    new_achievements = await check_achievements(user["id"], body.habit_id)

    # Track analytics
    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "habit_completed",
        "properties": {"habit_id": body.habit_id, "xp_earned": xp},
    }).execute()

    return {
        "message": "Habit completed! 🎉",
        "xp_earned": xp,
        "streak": streak_result,
        "new_achievements": new_achievements,
    }


@router.post("/skip")
async def skip_habit(
    body: SkipRequest,
    user: dict = Depends(get_current_user)
):
    """Skip a habit for today (no streak penalty)."""
    today = date.today().isoformat()

    existing = (
        db.table("habit_logs")
        .select("id, status")
        .eq("habit_id", body.habit_id)
        .eq("log_date", today)
        .execute()
    )

    if existing.data and existing.data[0]["status"] == "completed":
        raise HTTPException(400, "Already completed — can't skip a done habit")

    if existing.data:
        db.table("habit_logs").update({
            "status": "skipped",
            "note": body.reason,
        }).eq("id", existing.data[0]["id"]).execute()
    else:
        db.table("habit_logs").insert({
            "id": str(uuid.uuid4()),
            "habit_id": body.habit_id,
            "user_id": user["id"],
            "log_date": today,
            "status": "skipped",
            "note": body.reason,
        }).execute()

    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "habit_skipped",
        "properties": {"habit_id": body.habit_id, "reason": body.reason},
    }).execute()

    return {"message": "Habit skipped for today"}


@router.get("/history")
async def get_history(
    habit_id: Optional[str] = None,
    limit: int = 30,
    user: dict = Depends(get_current_user)
):
    """Get habit log history. Filter by habit_id or get all."""
    query = (
        db.table("habit_logs")
        .select("*")
        .eq("user_id", user["id"])
        .order("log_date", desc=True)
        .limit(limit)
    )
    if habit_id:
        query = query.eq("habit_id", habit_id)

    result = query.execute()
    return result.data
