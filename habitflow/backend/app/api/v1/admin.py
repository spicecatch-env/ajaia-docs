"""
HabitFlow — Admin API
GET /api/v1/admin/stats        → revenue, users, churn overview
GET /api/v1/admin/users        → paginated user list
GET /api/v1/admin/churn-risks  → at-risk users
GET /api/v1/admin/events       → analytics events stream
POST /api/v1/admin/broadcast   → send push to all users

Protected by ADMIN_SECRET header — NOT the user JWT.
"""
from fastapi import APIRouter, Depends, HTTPException, Header
from typing import Optional
from datetime import date, timedelta, datetime

from app.core.config import settings
from app.db.session import db

router = APIRouter()


def require_admin(x_admin_secret: Optional[str] = Header(None)):
    """Simple secret-based admin auth. Replace with proper RBAC in v2."""
    if x_admin_secret != settings.ADMIN_SECRET:
        raise HTTPException(401, "Invalid admin secret")
    return True


@router.get("/stats")
async def get_admin_stats(_=Depends(require_admin)):
    """Revenue, user, and engagement overview."""
    today = date.today().isoformat()
    thirty_ago = (date.today() - timedelta(days=30)).isoformat()
    seven_ago = (date.today() - timedelta(days=7)).isoformat()

    # Total users
    total_users = db.table("users").select("id", count="exact").execute()

    # Premium users
    premium_users = db.table("subscriptions").select("id", count="exact").eq("status", "active").execute()

    # New users last 7 days
    new_7d = db.table("users").select("id", count="exact").gte("created_at", seven_ago).execute()

    # Total revenue (sum of captured payments)
    payments = db.table("payments").select("amount_inr").eq("status", "captured").execute()
    total_revenue_paise = sum(p["amount_inr"] for p in payments.data) if payments.data else 0

    # Habit completions today
    completions_today = db.table("habit_logs").select("id", count="exact").eq("log_date", today).eq("status", "completed").execute()

    # Churn risks (from analytics events last 7 days)
    churn_risks = db.table("analytics_events").select("user_id", count="exact").eq("event_name", "churn_risk_detected").gte("created_at", seven_ago).execute()

    # Monthly revenue (last 30 days)
    payments_30d = db.table("payments").select("amount_inr").eq("status", "captured").gte("created_at", thirty_ago).execute()
    mrr_paise = sum(p["amount_inr"] for p in payments_30d.data) if payments_30d.data else 0

    return {
        "users": {
            "total": total_users.count or 0,
            "premium": premium_users.count or 0,
            "new_7d": new_7d.count or 0,
            "conversion_rate": round((premium_users.count or 0) / max(total_users.count or 1, 1) * 100, 1),
        },
        "revenue": {
            "total_inr": round(total_revenue_paise / 100, 2),
            "mrr_inr": round(mrr_paise / 100, 2),
            "currency": "INR",
        },
        "engagement": {
            "completions_today": completions_today.count or 0,
            "churn_risks_7d": churn_risks.count or 0,
        },
        "generated_at": datetime.utcnow().isoformat(),
    }


@router.get("/users")
async def list_users(
    page: int = 1,
    limit: int = 50,
    _=Depends(require_admin),
):
    """Paginated user list with subscription status."""
    offset = (page - 1) * limit
    users = (
        db.table("users")
        .select("id, name, email, level, xp, is_premium, created_at")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    total = db.table("users").select("id", count="exact").execute()
    return {
        "users": users.data,
        "total": total.count or 0,
        "page": page,
        "pages": max(1, ((total.count or 0) + limit - 1) // limit),
    }


@router.get("/churn-risks")
async def get_churn_risks(_=Depends(require_admin)):
    """Users flagged as churn risk in last 7 days."""
    seven_ago = (date.today() - timedelta(days=7)).isoformat()
    events = (
        db.table("analytics_events")
        .select("user_id, properties, created_at")
        .eq("event_name", "churn_risk_detected")
        .gte("created_at", seven_ago)
        .order("created_at", desc=True)
        .limit(100)
        .execute()
    )
    # Enrich with user info
    if not events.data:
        return []
    user_ids = list({e["user_id"] for e in events.data})
    users = db.table("users").select("id, name, email, is_premium").in_("id", user_ids).execute()
    user_map = {u["id"]: u for u in users.data}
    return [
        {**e, "user": user_map.get(e["user_id"])}
        for e in events.data
    ]


@router.get("/revenue-by-day")
async def revenue_by_day(days: int = 30, _=Depends(require_admin)):
    """Daily revenue breakdown for charts."""
    since = (date.today() - timedelta(days=days)).isoformat()
    payments = (
        db.table("payments")
        .select("amount_inr, created_at")
        .eq("status", "captured")
        .gte("created_at", since)
        .execute()
    )
    # Group by date
    by_date: dict = {}
    for p in payments.data:
        d = p["created_at"][:10]
        by_date[d] = by_date.get(d, 0) + p["amount_inr"]

    result = []
    for i in range(days):
        d = (date.today() - timedelta(days=days - i - 1)).isoformat()
        result.append({"date": d, "revenue_inr": round(by_date.get(d, 0) / 100, 2)})
    return result


@router.get("/events")
async def get_events(
    event_name: Optional[str] = None,
    limit: int = 100,
    _=Depends(require_admin),
):
    """Analytics event stream."""
    query = (
        db.table("analytics_events")
        .select("*")
        .order("created_at", desc=True)
        .limit(limit)
    )
    if event_name:
        query = query.eq("event_name", event_name)
    return query.execute().data
