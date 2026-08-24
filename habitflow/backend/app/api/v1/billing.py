"""
HabitFlow — Billing API (Razorpay)
POST /api/v1/billing/create-subscription   → create Razorpay subscription
POST /api/v1/billing/verify-payment        → verify + activate premium
POST /api/v1/billing/webhook               → Razorpay webhook handler
GET  /api/v1/billing/status                → current subscription info
POST /api/v1/billing/cancel                → cancel at period end
GET  /api/v1/billing/plans                 → list all plans
"""
import hmac, hashlib, uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from pydantic import BaseModel
from typing import Optional
import httpx

from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import db

router = APIRouter()

RAZORPAY_BASE = "https://api.razorpay.com/v1"


# ── Razorpay HTTP helper ──────────────────────────────────────
async def rz_post(path: str, data: dict) -> dict:
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(
            f"{RAZORPAY_BASE}{path}",
            json=data,
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
        )
        if res.status_code not in (200, 201):
            raise HTTPException(502, f"Razorpay error: {res.text}")
        return res.json()


async def rz_get(path: str) -> dict:
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.get(
            f"{RAZORPAY_BASE}{path}",
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
        )
        if res.status_code != 200:
            raise HTTPException(502, f"Razorpay error: {res.text}")
        return res.json()


# ── Schemas ───────────────────────────────────────────────────
class CreateSubscriptionRequest(BaseModel):
    plan_id: str   # 'premium_monthly' | 'premium_yearly'


class VerifyPaymentRequest(BaseModel):
    razorpay_payment_id: str
    razorpay_subscription_id: str
    razorpay_signature: str


class CancelRequest(BaseModel):
    cancel_immediately: bool = False


# ── Endpoints ─────────────────────────────────────────────────

@router.get("/plans")
async def get_plans():
    """Return all plans with features."""
    plans = db.table("plans").select("*").eq("is_active", True).execute()
    return plans.data


@router.get("/status")
async def get_billing_status(user: dict = Depends(get_current_user)):
    """Return user's current subscription status."""
    sub = (
        db.table("subscriptions")
        .select("*, plans(*)")
        .eq("user_id", user["id"])
        .eq("status", "active")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )

    if not sub.data:
        free_plan = db.table("plans").select("*").eq("id", "free").single().execute()
        return {
            "is_premium": False,
            "plan": free_plan.data,
            "subscription": None,
        }

    s = sub.data[0]
    return {
        "is_premium": True,
        "plan": s["plans"],
        "subscription": {
            "id": s["id"],
            "status": s["status"],
            "current_period_end": s["current_period_end"],
            "cancel_at_period_end": s["cancel_at_period_end"],
            "razorpay_subscription_id": s["razorpay_subscription_id"],
        },
    }


@router.post("/create-subscription")
async def create_subscription(
    body: CreateSubscriptionRequest,
    user: dict = Depends(get_current_user),
):
    """
    Step 1: Create a Razorpay subscription.
    Returns subscription_id + Razorpay key for frontend checkout.
    """
    # Fetch plan
    plan = db.table("plans").select("*").eq("id", body.plan_id).single().execute()
    if not plan.data or not plan.data.get("razorpay_plan_id"):
        raise HTTPException(400, "Invalid plan or Razorpay plan not configured")

    p = plan.data

    # Check not already subscribed
    existing = (
        db.table("subscriptions")
        .select("id")
        .eq("user_id", user["id"])
        .eq("status", "active")
        .execute()
    )
    if existing.data:
        raise HTTPException(400, "Already have an active subscription. Cancel first.")

    # Create Razorpay subscription
    rz_sub = await rz_post("/subscriptions", {
        "plan_id": p["razorpay_plan_id"],
        "total_count": 12 if p["interval"] == "monthly" else 5,
        "quantity": 1,
        "customer_notify": 1,
        "notes": {
            "user_id": user["id"],
            "plan_id": body.plan_id,
        },
    })

    # Store pending subscription in DB
    db.table("subscriptions").insert({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "plan_id": body.plan_id,
        "status": "pending",
        "razorpay_subscription_id": rz_sub["id"],
    }).execute()

    return {
        "razorpay_subscription_id": rz_sub["id"],
        "razorpay_key": settings.RAZORPAY_KEY_ID,
        "plan_name": p["name"],
        "amount": p["price_inr"],
        "currency": "INR",
    }


@router.post("/verify-payment")
async def verify_payment(
    body: VerifyPaymentRequest,
    user: dict = Depends(get_current_user),
):
    """
    Step 2: Called after successful Razorpay checkout.
    Verifies signature, activates premium.
    """
    # Verify Razorpay signature
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        f"{body.razorpay_payment_id}|{body.razorpay_subscription_id}".encode(),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, body.razorpay_signature):
        raise HTTPException(400, "Payment verification failed — invalid signature")

    # Fetch subscription details from Razorpay
    rz_sub = await rz_get(f"/subscriptions/{body.razorpay_subscription_id}")

    # Determine period dates
    now = datetime.now(timezone.utc)
    period_start = datetime.fromtimestamp(rz_sub.get("current_start", now.timestamp()), tz=timezone.utc)
    period_end = datetime.fromtimestamp(rz_sub.get("current_end", now.timestamp()), tz=timezone.utc)

    # Activate subscription in DB
    db.table("subscriptions").update({
        "status": "active",
        "current_period_start": period_start.isoformat(),
        "current_period_end": period_end.isoformat(),
        "razorpay_customer_id": rz_sub.get("customer_id"),
    }).eq("razorpay_subscription_id", body.razorpay_subscription_id).execute()

    # Mark user as premium + add freeze tokens
    db.table("users").update({
        "is_premium": True,
        "streak_freeze_tokens": 3,
    }).eq("id", user["id"]).execute()

    # Log payment
    db.table("payments").insert({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "razorpay_payment_id": body.razorpay_payment_id,
        "razorpay_order_id": rz_sub.get("order_id"),
        "amount_inr": rz_sub.get("amount", 0),
        "status": "captured",
    }).execute()

    # Analytics event
    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "subscription_activated",
        "properties": {"plan_id": rz_sub.get("plan_id"), "amount": rz_sub.get("amount")},
    }).execute()

    return {
        "success": True,
        "message": "Premium activated! 🎉 Welcome to HabitFlow Premium.",
        "period_end": period_end.isoformat(),
    }


@router.post("/cancel")
async def cancel_subscription(
    body: CancelRequest,
    user: dict = Depends(get_current_user),
):
    """Cancel subscription — immediately or at period end."""
    sub = (
        db.table("subscriptions")
        .select("*")
        .eq("user_id", user["id"])
        .eq("status", "active")
        .single()
        .execute()
    )
    if not sub.data:
        raise HTTPException(404, "No active subscription found")

    rz_id = sub.data["razorpay_subscription_id"]

    # Cancel on Razorpay
    await rz_post(f"/subscriptions/{rz_id}/cancel", {
        "cancel_at_cycle_end": 0 if body.cancel_immediately else 1,
    })

    if body.cancel_immediately:
        db.table("subscriptions").update({
            "status": "cancelled",
            "cancelled_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", sub.data["id"]).execute()
        db.table("users").update({"is_premium": False}).eq("id", user["id"]).execute()
        msg = "Subscription cancelled. You've been downgraded to the free plan."
    else:
        db.table("subscriptions").update({
            "cancel_at_period_end": True,
            "cancelled_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", sub.data["id"]).execute()
        msg = f"Subscription will cancel on {sub.data['current_period_end'][:10]}. You keep premium until then."

    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "subscription_cancelled",
        "properties": {"immediately": body.cancel_immediately},
    }).execute()

    return {"success": True, "message": msg}


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: Optional[str] = Header(None),
):
    """
    Razorpay webhook handler.
    Handles: subscription.activated, payment.captured,
             subscription.cancelled, payment.failed
    Configure webhook URL in Razorpay dashboard:
    https://your-api.railway.app/api/v1/billing/webhook
    """
    raw_body = await request.body()

    # Verify webhook signature
    if x_razorpay_signature:
        expected = hmac.new(
            settings.RAZORPAY_WEBHOOK_SECRET.encode(),
            raw_body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, x_razorpay_signature):
            raise HTTPException(400, "Invalid webhook signature")

    payload = await request.json()
    event_type = payload.get("event")
    event_id = payload.get("id", str(uuid.uuid4()))

    # Deduplicate
    existing = db.table("webhook_events").select("id").eq("razorpay_event_id", event_id).execute()
    if existing.data:
        return {"status": "duplicate"}

    # Log event
    db.table("webhook_events").insert({
        "id": str(uuid.uuid4()),
        "event_type": event_type,
        "razorpay_event_id": event_id,
        "payload": payload,
    }).execute()

    entity = payload.get("payload", {})

    try:
        if event_type == "subscription.activated":
            sub_data = entity.get("subscription", {}).get("entity", {})
            rz_sub_id = sub_data.get("id")
            if rz_sub_id:
                period_end = datetime.fromtimestamp(
                    sub_data.get("current_end", 0), tz=timezone.utc
                )
                db.table("subscriptions").update({
                    "status": "active",
                    "current_period_end": period_end.isoformat(),
                }).eq("razorpay_subscription_id", rz_sub_id).execute()

        elif event_type == "payment.captured":
            pay_data = entity.get("payment", {}).get("entity", {})
            rz_pay_id = pay_data.get("id")
            if rz_pay_id:
                db.table("payments").update({"status": "captured"}).eq(
                    "razorpay_payment_id", rz_pay_id
                ).execute()

        elif event_type in ("subscription.cancelled", "subscription.expired"):
            sub_data = entity.get("subscription", {}).get("entity", {})
            rz_sub_id = sub_data.get("id")
            if rz_sub_id:
                sub = db.table("subscriptions").select("user_id").eq(
                    "razorpay_subscription_id", rz_sub_id
                ).single().execute()
                if sub.data:
                    db.table("subscriptions").update({"status": "expired"}).eq(
                        "razorpay_subscription_id", rz_sub_id
                    ).execute()
                    db.table("users").update({"is_premium": False}).eq(
                        "id", sub.data["user_id"]
                    ).execute()

        elif event_type == "payment.failed":
            pay_data = entity.get("payment", {}).get("entity", {})
            rz_pay_id = pay_data.get("id")
            if rz_pay_id:
                db.table("payments").update({"status": "failed"}).eq(
                    "razorpay_payment_id", rz_pay_id
                ).execute()

        db.table("webhook_events").update({"processed": True}).eq(
            "razorpay_event_id", event_id
        ).execute()

    except Exception as e:
        db.table("webhook_events").update({"error": str(e)}).eq(
            "razorpay_event_id", event_id
        ).execute()

    return {"status": "ok"}
