"""
HabitFlow — XP & Level System
Handles XP awards, level-up detection, and streak freeze token grants.

Level formula: Level N requires N*100 + (N-1)*50 cumulative XP
  Level 1:    0 XP
  Level 2:  100 XP
  Level 3:  250 XP
  Level 4:  450 XP
  Level 5:  700 XP
  Level 10: 3,250 XP
"""
from app.db.session import db
import logging

logger = logging.getLogger(__name__)


def xp_for_level(level: int) -> int:
    """Total XP needed to reach this level from 0."""
    if level <= 1:
        return 0
    return sum(n * 100 + (n - 1) * 50 for n in range(1, level))


def level_from_xp(total_xp: int) -> int:
    """Calculate current level from total XP."""
    level = 1
    while xp_for_level(level + 1) <= total_xp:
        level += 1
    return level


def xp_progress(total_xp: int) -> dict:
    """Returns current level, XP into this level, XP needed for next level."""
    current_level = level_from_xp(total_xp)
    xp_this_level = total_xp - xp_for_level(current_level)
    xp_needed = xp_for_level(current_level + 1) - xp_for_level(current_level)
    return {
        "level": current_level,
        "xp_into_level": xp_this_level,
        "xp_for_next": xp_needed,
        "pct": round(xp_this_level / xp_needed * 100) if xp_needed > 0 else 100,
        "total_xp": total_xp,
    }


async def award_xp(user_id: str, amount: int, reason: str = "") -> dict:
    """
    Award XP to a user. Returns level-up info if they leveled up.
    Called after: habit completion, achievement unlock, challenge win.
    """
    user = db.table("users").select("xp, level").eq("id", user_id).single().execute()
    if not user.data:
        return {}

    old_xp = user.data["xp"]
    old_level = user.data["level"]
    new_xp = old_xp + amount
    new_level = level_from_xp(new_xp)

    db.table("users").update({
        "xp": new_xp,
        "level": new_level,
    }).eq("id", user_id).execute()

    result = {
        "xp_earned": amount,
        "total_xp": new_xp,
        "level": new_level,
        "leveled_up": new_level > old_level,
        "reason": reason,
    }

    if new_level > old_level:
        logger.info(f"User {user_id} leveled up: {old_level} → {new_level}")

        # Award a streak freeze token every 5 levels
        if new_level % 5 == 0:
            db.table("users").update({
                "streak_freeze_tokens": db.rpc("increment_field", {
                    "table_name": "users",
                    "field": "streak_freeze_tokens",
                    "uid": user_id,
                    "amount": 1,
                })
            }).eq("id", user_id).execute()
            result["freeze_token_awarded"] = True

        # Track analytics
        db.table("analytics_events").insert({
            "user_id": user_id,
            "event_name": "level_up",
            "properties": {
                "old_level": old_level,
                "new_level": new_level,
                "total_xp": new_xp,
            },
        }).execute()

    return result


# XP amounts for different actions
XP_REWARDS = {
    "habit_complete_easy":   5,
    "habit_complete_medium": 10,
    "habit_complete_hard":   15,
    "habit_complete_expert": 20,
    "streak_7_days":         50,
    "streak_30_days":        200,
    "streak_100_days":       1000,
    "first_habit":           25,
    "challenge_complete":    100,
    "friend_invite_accepted": 20,
}
