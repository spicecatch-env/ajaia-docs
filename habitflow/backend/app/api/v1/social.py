"""
HabitFlow — Social API
POST /api/v1/social/friend/invite    → send friend request
GET  /api/v1/social/friends          → list friends + their streaks
GET  /api/v1/social/leaderboard      → friends leaderboard by XP
GET  /api/v1/social/challenges       → active weekly challenges
POST /api/v1/social/challenges/join  → join a challenge
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.core.security import get_current_user
from app.db.session import db
import uuid

router = APIRouter()


class FriendInviteRequest(BaseModel):
    email: str


class JoinChallengeRequest(BaseModel):
    challenge_id: str


@router.post("/friend/invite")
async def invite_friend(body: FriendInviteRequest, user: dict = Depends(get_current_user)):
    """Send a friend request by email."""
    # Find user by email
    target = db.table("users").select("id, name").eq("email", body.email).single().execute()
    if not target.data:
        raise HTTPException(404, "No user found with that email")

    target_id = target.data["id"]
    if target_id == user["id"]:
        raise HTTPException(400, "Can't add yourself!")

    # Check if already exists
    existing = (
        db.table("friend_connections")
        .select("id, status")
        .eq("requester_id", user["id"])
        .eq("addressee_id", target_id)
        .execute()
    )
    if existing.data:
        return {"message": f"Request already sent to {target.data['name']}", "status": existing.data[0]["status"]}

    db.table("friend_connections").insert({
        "id": str(uuid.uuid4()),
        "requester_id": user["id"],
        "addressee_id": target_id,
        "status": "pending",
    }).execute()

    return {"message": f"Friend request sent to {target.data['name']}! 🤝"}


@router.get("/friends")
async def get_friends(user: dict = Depends(get_current_user)):
    """Get accepted friends list with their streak info."""
    connections = (
        db.table("friend_connections")
        .select("requester_id, addressee_id, status")
        .or_(f"requester_id.eq.{user['id']},addressee_id.eq.{user['id']}")
        .eq("status", "accepted")
        .execute()
    )

    friend_ids = []
    for c in connections.data:
        fid = c["addressee_id"] if c["requester_id"] == user["id"] else c["requester_id"]
        friend_ids.append(fid)

    if not friend_ids:
        return []

    friends = db.table("users").select("id, name, level, xp, avatar_url").in_("id", friend_ids).execute()
    return friends.data


@router.get("/leaderboard")
async def get_leaderboard(user: dict = Depends(get_current_user)):
    """Friends leaderboard sorted by XP."""
    friends_res = await get_friends(user)
    friend_ids = [f["id"] for f in friends_res] + [user["id"]]

    leaders = (
        db.table("users")
        .select("id, name, level, xp, avatar_url")
        .in_("id", friend_ids)
        .order("xp", desc=True)
        .limit(20)
        .execute()
    )

    return [{"rank": i + 1, **u} for i, u in enumerate(leaders.data)]


@router.get("/challenges")
async def get_challenges():
    """Get active weekly challenges."""
    from datetime import date
    today = date.today().isoformat()
    challenges = (
        db.table("challenges")
        .select("*")
        .lte("starts_at", today)
        .gte("ends_at", today)
        .execute()
    )
    return challenges.data


@router.post("/challenges/join")
async def join_challenge(body: JoinChallengeRequest, user: dict = Depends(get_current_user)):
    """Join a weekly challenge."""
    existing = (
        db.table("challenge_participants")
        .select("user_id")
        .eq("challenge_id", body.challenge_id)
        .eq("user_id", user["id"])
        .execute()
    )
    if existing.data:
        return {"message": "Already joined this challenge!"}

    db.table("challenge_participants").insert({
        "challenge_id": body.challenge_id,
        "user_id": user["id"],
    }).execute()

    return {"message": "Challenge joined! Let's go! 🚀"}
