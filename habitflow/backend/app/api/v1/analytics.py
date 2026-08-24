"""
HabitFlow — Analytics API
GET /api/v1/analytics/heatmap      → GitHub-style calendar heatmap data
GET /api/v1/analytics/summary      → overall user stats
GET /api/v1/analytics/habit/{id}   → per-habit trend
GET /api/v1/analytics/weekly       → this week breakdown
"""
from fastapi import APIRouter, Depends
from datetime import date, timedelta
from collections import defaultdict

from app.core.security import get_current_user
from app.db.session import db

router = APIRouter()


@router.get("/heatmap")
async def get_heatmap(
    days: int = 90,
    user: dict = Depends(get_current_user)
):
    """
    Returns daily completion counts for the last N days.
    Format: [{ date: "2024-01-15", count: 3, level: 2 }]
    Level 0=none, 1=low, 2=mid, 3=high (for color intensity)
    """
    since = (date.today() - timedelta(days=days)).isoformat()

    logs = (
        db.table("habit_logs")
        .select("log_date, status")
        .eq("user_id", user["id"])
        .eq("status", "completed")
        .gte("log_date", since)
        .execute()
    )

    # Count completions per day
    counts = defaultdict(int)
    for log in logs.data:
        counts[log["log_date"]] += 1

    # Get max for normalization
    max_count = max(counts.values(), default=1)

    result = []
    for i in range(days):
        d = (date.today() - timedelta(days=days - i - 1)).isoformat()
        count = counts.get(d, 0)
        level = 0 if count == 0 else (1 if count < max_count * 0.33 else (2 if count < max_count * 0.66 else 3))
        result.append({"date": d, "count": count, "level": level})

    return result


@router.get("/summary")
async def get_summary(user: dict = Depends(get_current_user)):
    """
    User's overall habit performance summary.
    Powers the Analytics screen.
    """
    user_id = user["id"]

    # Total habits
    habits = db.table("habits").select("id", count="exact").eq("user_id", user_id).eq("is_active", True).execute()

    # All logs
    all_logs = (
        db.table("habit_logs")
        .select("status, log_date")
        .eq("user_id", user_id)
        .execute()
    )

    total = len(all_logs.data)
    completed = sum(1 for l in all_logs.data if l["status"] == "completed")
    skipped = sum(1 for l in all_logs.data if l["status"] == "skipped")
    missed = sum(1 for l in all_logs.data if l["status"] == "missed")

    # Best streak across all habits
    streaks = (
        db.table("streaks")
        .select("current_streak, best_streak, habit_id")
        .in_("habit_id", [h["id"] for h in habits.data] if habits.data else ["none"])
        .execute()
    )

    best_streak = max((s["best_streak"] for s in streaks.data), default=0)
    current_streak = max((s["current_streak"] for s in streaks.data), default=0)

    # User level + XP
    profile = db.table("users").select("level, xp, streak_freeze_tokens").eq("id", user_id).single().execute()

    return {
        "total_habits": habits.count or 0,
        "total_logs": total,
        "completed": completed,
        "skipped": skipped,
        "missed": missed,
        "completion_rate": round((completed / total * 100) if total > 0 else 0, 1),
        "best_streak": best_streak,
        "current_streak": current_streak,
        "level": profile.data["level"],
        "xp": profile.data["xp"],
        "streak_freeze_tokens": profile.data["streak_freeze_tokens"],
        "xp_to_next_level": _xp_for_level(profile.data["level"] + 1),
    }


@router.get("/weekly")
async def get_weekly(user: dict = Depends(get_current_user)):
    """Returns this week's per-day completion breakdown."""
    today = date.today()
    week_start = today - timedelta(days=today.weekday())  # Monday

    result = []
    for i in range(7):
        d = week_start + timedelta(days=i)
        logs = (
            db.table("habit_logs")
            .select("status")
            .eq("user_id", user["id"])
            .eq("log_date", d.isoformat())
            .execute()
        )
        completed = sum(1 for l in logs.data if l["status"] == "completed")
        total = len(logs.data)
        result.append({
            "day": d.strftime("%a"),
            "date": d.isoformat(),
            "completed": completed,
            "total": total,
            "pct": round((completed / total * 100) if total > 0 else 0),
        })

    return result


@router.get("/habit/{habit_id}")
async def get_habit_analytics(
    habit_id: str,
    user: dict = Depends(get_current_user)
):
    """Per-habit detailed analytics."""
    logs = (
        db.table("habit_logs")
        .select("log_date, status, xp_earned")
        .eq("habit_id", habit_id)
        .eq("user_id", user["id"])
        .order("log_date", desc=True)
        .limit(60)
        .execute()
    )

    streak = (
        db.table("streaks")
        .select("*")
        .eq("habit_id", habit_id)
        .single()
        .execute()
    )

    total = len(logs.data)
    completed = sum(1 for l in logs.data if l["status"] == "completed")

    return {
        "habit_id": habit_id,
        "total_days": total,
        "completed_days": completed,
        "completion_rate": round((completed / total * 100) if total > 0 else 0, 1),
        "streak": streak.data,
        "recent_logs": logs.data[:30],
    }


def _xp_for_level(level: int) -> int:
    """XP threshold formula: each level needs more XP."""
    return level * 100 + (level - 1) * 50
