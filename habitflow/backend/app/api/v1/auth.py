"""
HabitFlow — Auth API
POST /api/v1/auth/signup
POST /api/v1/auth/login
GET  /api/v1/auth/me
POST /api/v1/auth/logout
"""
from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, EmailStr
from supabase import create_client
from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import db

router = APIRouter()


# ── Schemas ───────────────────────────────────────────────────
class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class IdentitySetupRequest(BaseModel):
    identity_ids: list[int]   # [1, 3] = Athlete + Builder


# ── Endpoints ─────────────────────────────────────────────────

@router.post("/signup", status_code=status.HTTP_201_CREATED)
async def signup(body: SignupRequest):
    """Register new user via Supabase Auth."""
    try:
        client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
        res = client.auth.sign_up({
            "email": body.email,
            "password": body.password,
        })
        if not res.user:
            raise HTTPException(400, "Signup failed")

        user_id = str(res.user.id)

        # Create profile row in public.users
        db.table("users").insert({
            "id": user_id,
            "email": body.email,
            "name": body.name,
        }).execute()

        # Create user_streaks row
        db.table("user_streaks").insert({"user_id": user_id}).execute()

        return {
            "access_token": res.session.access_token,
            "refresh_token": res.session.refresh_token,
            "user": {"id": user_id, "email": body.email, "name": body.name},
        }
    except Exception as e:
        raise HTTPException(400, str(e))


@router.post("/login")
async def login(body: LoginRequest):
    """Login with email/password."""
    try:
        client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
        res = client.auth.sign_in_with_password({
            "email": body.email,
            "password": body.password,
        })
        if not res.session:
            raise HTTPException(401, "Invalid credentials")

        user_id = str(res.user.id)
        profile = db.table("users").select("*").eq("id", user_id).single().execute()

        return {
            "access_token": res.session.access_token,
            "refresh_token": res.session.refresh_token,
            "user": profile.data,
        }
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(401, "Invalid credentials")


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    """Return current user profile + identity tags."""
    profile = db.table("users").select("*").eq("id", user["id"]).single().execute()
    identities = (
        db.table("user_identity")
        .select("identity_tags(id, tag_name, icon, description)")
        .eq("user_id", user["id"])
        .execute()
    )
    return {
        **profile.data,
        "identities": [r["identity_tags"] for r in identities.data],
    }


@router.post("/identity")
async def set_identity(
    body: IdentitySetupRequest,
    user: dict = Depends(get_current_user)
):
    """Set user identity tags (called during onboarding)."""
    # Remove old
    db.table("user_identity").delete().eq("user_id", user["id"]).execute()
    # Insert new
    rows = [{"user_id": user["id"], "identity_id": iid} for iid in body.identity_ids]
    db.table("user_identity").insert(rows).execute()
    return {"message": "Identity updated", "identity_ids": body.identity_ids}


@router.post("/logout")
async def logout(user: dict = Depends(get_current_user)):
    return {"message": "Logged out successfully"}


class PushTokenRequest(BaseModel):
    fcm_token: str


@router.post("/register-push")
async def register_push_token(
    body: PushTokenRequest,
    user: dict = Depends(get_current_user)
):
    """Register device FCM token — called once after app login."""
    db.table("reminders").update(
        {"fcm_token": body.fcm_token}
    ).eq("user_id", user["id"]).execute()
    return {"message": "Push token registered"}
