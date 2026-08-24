"""
HabitFlow — Entitlement Middleware
Reusable dependency to gate premium-only features.

Usage:
    @router.get("/advanced-analytics")
    async def advanced(user = Depends(require_premium)):
        ...
"""
from fastapi import Depends, HTTPException, status
from app.core.security import get_current_user
from app.db.session import db
from datetime import datetime, timezone
from functools import lru_cache


async def get_user_plan(user: dict = Depends(get_current_user)) -> dict:
    """Returns user profile with subscription info attached."""
    profile = db.table("users").select("*").eq("id", user["id"]).single().execute()
    if not profile.data:
        raise HTTPException(404, "User not found")

    sub = (
        db.table("subscriptions")
        .select("plan_id, status, current_period_end, cancel_at_period_end")
        .eq("user_id", user["id"])
        .eq("status", "active")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )

    is_premium = False
    if sub.data:
        s = sub.data[0]
        period_end = s.get("current_period_end")
        if period_end:
            end_dt = datetime.fromisoformat(period_end.replace("Z", "+00:00"))
            is_premium = end_dt > datetime.now(timezone.utc)

    return {
        **profile.data,
        "is_premium": is_premium,
        "subscription": sub.data[0] if sub.data else None,
    }


async def require_premium(user_plan: dict = Depends(get_user_plan)) -> dict:
    """Raises 403 if user is not premium. Use as a route dependency."""
    if not user_plan.get("is_premium"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": "premium_required",
                "message": "This feature requires a HabitFlow Premium subscription.",
                "upgrade_url": "/billing/upgrade",
            },
        )
    return user_plan


async def check_habit_limit(user: dict = Depends(get_current_user)) -> None:
    """
    Raises 403 if free user tries to create more than 3 habits.
    Use on POST /habits.
    """
    profile = db.table("users").select("is_premium").eq("id", user["id"]).single().execute()
    if profile.data and profile.data["is_premium"]:
        return  # premium — no limit

    count = (
        db.table("habits")
        .select("id", count="exact")
        .eq("user_id", user["id"])
        .eq("is_active", True)
        .execute()
    )
    if (count.count or 0) >= 3:
        raise HTTPException(
            status_code=403,
            detail={
                "error": "habit_limit_reached",
                "message": "Free plan limited to 3 habits. Upgrade to Premium for unlimited habits.",
                "current": count.count,
                "limit": 3,
            },
        )


# AI message rate limit for free users (5 messages/day)
async def check_ai_limit(user: dict = Depends(get_current_user)) -> None:
    from datetime import date
    profile = db.table("users").select("is_premium").eq("id", user["id"]).single().execute()
    if profile.data and profile.data["is_premium"]:
        return

    today = date.today().isoformat()
    count = (
        db.table("ai_chat_history")
        .select("id", count="exact")
        .eq("user_id", user["id"])
        .eq("role", "user")
        .gte("created_at", f"{today}T00:00:00")
        .execute()
    )
    if (count.count or 0) >= 5:
        raise HTTPException(
            status_code=403,
            detail={
                "error": "ai_limit_reached",
                "message": "Free plan: 5 AI messages/day. Upgrade for unlimited coaching.",
                "limit": 5,
            },
        )
