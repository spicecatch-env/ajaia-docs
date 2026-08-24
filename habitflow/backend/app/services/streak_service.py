"""
HabitFlow — Streak Service
Core streak logic: update, freeze, break detection, achievement unlocks.
"""
from datetime import date, timedelta
from app.db.session import db


async def initialize_streak(habit_id: str) -> None:
    """Create a fresh streak row for a new habit."""
    db.table("streaks").insert({
        "habit_id": habit_id,
        "current_streak": 0,
        "best_streak": 0,
        "last_completed": None,
    }).execute()


async def update_streak(habit_id: str, log_date: str) -> dict:
    """
    Called after a habit is marked complete.
    - If completed yesterday → continue streak
    - If completed today already → no-op (shouldn't reach here)
    - If gap > 1 day and no freeze → reset to 1
    Returns updated streak data.
    """
    streak = (
        db.table("streaks")
        .select("*")
        .eq("habit_id", habit_id)
        .single()
        .execute()
    )

    if not streak.data:
        await initialize_streak(habit_id)
        streak_data = {"current_streak": 0, "best_streak": 0, "last_completed": None}
    else:
        streak_data = streak.data

    today = date.fromisoformat(log_date)
    last = date.fromisoformat(streak_data["last_completed"]) if streak_data["last_completed"] else None

    if last is None:
        # First ever completion
        new_streak = 1
    elif last == today:
        # Already counted (duplicate call)
        return streak_data
    elif last == today - timedelta(days=1):
        # Consecutive day — increment
        new_streak = streak_data["current_streak"] + 1
    else:
        # Gap detected — check for freeze token
        gap_days = (today - last).days
        freeze_used = streak_data.get("freeze_used_on")

        if gap_days == 2 and freeze_used != str(today - timedelta(days=1)):
            # Auto-apply freeze if they had a 1-day gap
            # (We check if the freeze wasn't already used this period)
            habit_user = db.table("habits").select("user_id").eq("id", habit_id).single().execute()
            user_id = habit_user.data["user_id"]
            user = db.table("users").select("streak_freeze_tokens").eq("id", user_id).single().execute()

            if user.data["streak_freeze_tokens"] > 0:
                # Use freeze token
                db.table("users").update({
                    "streak_freeze_tokens": user.data["streak_freeze_tokens"] - 1
                }).eq("id", user_id).execute()

                db.table("streaks").update({
                    "freeze_used_on": str(today - timedelta(days=1))
                }).eq("habit_id", habit_id).execute()

                new_streak = streak_data["current_streak"] + 1
            else:
                new_streak = 1  # reset
        else:
            new_streak = 1  # reset

    new_best = max(new_streak, streak_data["best_streak"])

    updated = db.table("streaks").update({
        "current_streak": new_streak,
        "best_streak": new_best,
        "last_completed": str(today),
    }).eq("habit_id", habit_id).execute()

    return updated.data[0] if updated.data else {}


async def check_achievements(user_id: str, habit_id: str) -> list:
    """
    Check if user just unlocked any achievements.
    Returns list of newly unlocked achievement names.
    """
    new_unlocks = []

    streak = db.table("streaks").select("current_streak").eq("habit_id", habit_id).single().execute()
    current_streak = streak.data["current_streak"] if streak.data else 0

    # Total completions for user
    total_completions = (
        db.table("habit_logs")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .eq("status", "completed")
        .execute()
    )
    total = total_completions.count or 0

    # Already earned achievements
    earned = (
        db.table("user_achievements")
        .select("achievement_id")
        .eq("user_id", user_id)
        .execute()
    )
    earned_ids = {e["achievement_id"] for e in earned.data}

    # All achievements
    all_achievements = db.table("achievements").select("*").execute()

    for ach in all_achievements.data:
        if ach["id"] in earned_ids:
            continue

        unlocked = False
        if ach["trigger_type"] == "streak_count" and current_streak >= ach["trigger_value"]:
            unlocked = True
        elif ach["trigger_type"] == "completion_count" and total >= ach["trigger_value"]:
            unlocked = True

        if unlocked:
            db.table("user_achievements").insert({
                "user_id": user_id,
                "achievement_id": ach["id"],
            }).execute()
            # Award XP
            db.rpc("increment_user_xp", {"uid": user_id, "amount": ach["xp_reward"]}).execute()
            new_unlocks.append({
                "name": ach["name"],
                "icon": ach["icon"],
                "xp_reward": ach["xp_reward"],
            })

    return new_unlocks


async def mark_missed_habits():
    """
    Called by background scheduler at end of day (23:59).
    Marks all pending habits as 'missed' for today.
    """
    today = date.today().isoformat()

    # Get all active habits
    habits = db.table("habits").select("id, user_id").eq("is_active", True).execute()

    for habit in habits.data:
        # Check if already logged today
        log = (
            db.table("habit_logs")
            .select("id, status")
            .eq("habit_id", habit["id"])
            .eq("log_date", today)
            .execute()
        )

        if not log.data:
            # No log today → missed
            import uuid
            db.table("habit_logs").insert({
                "id": str(uuid.uuid4()),
                "habit_id": habit["id"],
                "user_id": habit["user_id"],
                "log_date": today,
                "status": "missed",
                "xp_earned": 0,
            }).execute()
