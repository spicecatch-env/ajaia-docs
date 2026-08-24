"""
HabitFlow — Habits API
GET    /api/v1/habits            → list all habits
POST   /api/v1/habits            → create habit
GET    /api/v1/habits/{id}       → get single habit
PATCH  /api/v1/habits/{id}       → update habit
DELETE /api/v1/habits/{id}       → delete habit
GET    /api/v1/habits/templates  → get template suggestions
POST   /api/v1/habits/{id}/reorder → reorder habits
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from app.core.security import get_current_user
from app.db.session import db
from app.services.streak_service import initialize_streak
import uuid

router = APIRouter()

# ── Schemas ───────────────────────────────────────────────────
class HabitCreate(BaseModel):
    title: str
    description: Optional[str] = None
    icon: str = "⚡"
    color: str = "#38BDF8"
    frequency: str = "daily"           # daily / weekly / custom
    custom_days: Optional[list[str]] = None  # ['mon','tue','wed']
    time_of_day: str = "flexible"
    reminder_time: Optional[str] = None  # "08:00"
    difficulty: int = 2
    is_micro_habit: bool = False


class HabitUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    frequency: Optional[str] = None
    custom_days: Optional[list[str]] = None
    time_of_day: Optional[str] = None
    reminder_time: Optional[str] = None
    difficulty: Optional[int] = None
    is_active: Optional[bool] = None


# ── Habit Templates ───────────────────────────────────────────
HABIT_TEMPLATES = [
    {"title": "Drink 8 glasses of water", "icon": "💧", "color": "#38BDF8", "difficulty": 1, "time_of_day": "flexible"},
    {"title": "Read for 10 minutes", "icon": "📚", "color": "#A78BFA", "difficulty": 1, "time_of_day": "evening"},
    {"title": "30-min workout", "icon": "🏋️", "color": "#F97316", "difficulty": 3, "time_of_day": "morning"},
    {"title": "Meditate 5 minutes", "icon": "🧘", "color": "#34D399", "difficulty": 1, "time_of_day": "morning"},
    {"title": "No social media before 9am", "icon": "📵", "color": "#FB7185", "difficulty": 3, "time_of_day": "morning"},
    {"title": "Write 3 gratitudes", "icon": "✍️", "color": "#FBBF24", "difficulty": 1, "time_of_day": "evening"},
    {"title": "Walk 7,000 steps", "icon": "👟", "color": "#4ADE80", "difficulty": 2, "time_of_day": "flexible"},
    {"title": "Sleep by 11pm", "icon": "😴", "color": "#818CF8", "difficulty": 2, "time_of_day": "evening"},
    {"title": "Cold shower", "icon": "🚿", "color": "#22D3EE", "difficulty": 4, "time_of_day": "morning"},
    {"title": "Learn 5 new words", "icon": "🗣️", "color": "#F472B6", "difficulty": 2, "time_of_day": "afternoon"},
]


# ── Endpoints ─────────────────────────────────────────────────

@router.get("/templates")
async def get_templates():
    """Return pre-built habit templates for quick add."""
    return HABIT_TEMPLATES


@router.get("")
async def list_habits(user: dict = Depends(get_current_user)):
    """Get all active habits with their current streak info."""
    habits = (
        db.table("habits")
        .select("*, streaks(*)")
        .eq("user_id", user["id"])
        .eq("is_active", True)
        .order("order_index")
        .execute()
    )
    return habits.data


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_habit(
    body: HabitCreate,
    user: dict = Depends(get_current_user)
):
    """Create a new habit. XP per completion scales with difficulty."""
    # Check free tier limit (3 habits)
    profile = db.table("users").select("is_premium").eq("id", user["id"]).single().execute()
    if not profile.data["is_premium"]:
        count = db.table("habits").select("id", count="exact").eq("user_id", user["id"]).eq("is_active", True).execute()
        if count.count >= 3:
            raise HTTPException(
                status_code=403,
                detail="Free plan limited to 3 habits. Upgrade to premium for unlimited habits."
            )

    xp_map = {1: 5, 2: 10, 3: 15, 4: 20, 5: 30}
    habit_id = str(uuid.uuid4())

    habit = db.table("habits").insert({
        "id": habit_id,
        "user_id": user["id"],
        "title": body.title,
        "description": body.description,
        "icon": body.icon,
        "color": body.color,
        "frequency": body.frequency,
        "custom_days": body.custom_days,
        "time_of_day": body.time_of_day,
        "reminder_time": body.reminder_time,
        "difficulty": body.difficulty,
        "is_micro_habit": body.is_micro_habit,
        "xp_per_completion": xp_map.get(body.difficulty, 10),
    }).execute()

    # Create streak row
    await initialize_streak(habit_id)

    # Create reminder if time set
    if body.reminder_time:
        db.table("reminders").insert({
            "habit_id": habit_id,
            "user_id": user["id"],
            "scheduled_time": body.reminder_time,
        }).execute()

    # Track analytics event
    db.table("analytics_events").insert({
        "user_id": user["id"],
        "event_name": "habit_created",
        "properties": {"difficulty": body.difficulty, "frequency": body.frequency},
    }).execute()

    return habit.data[0]


@router.get("/{habit_id}")
async def get_habit(habit_id: str, user: dict = Depends(get_current_user)):
    habit = (
        db.table("habits")
        .select("*, streaks(*)")
        .eq("id", habit_id)
        .eq("user_id", user["id"])
        .single()
        .execute()
    )
    if not habit.data:
        raise HTTPException(404, "Habit not found")
    return habit.data


@router.patch("/{habit_id}")
async def update_habit(
    habit_id: str,
    body: HabitUpdate,
    user: dict = Depends(get_current_user)
):
    update_data = body.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(400, "No fields to update")

    result = (
        db.table("habits")
        .update(update_data)
        .eq("id", habit_id)
        .eq("user_id", user["id"])
        .execute()
    )
    return result.data[0] if result.data else {}


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_habit(habit_id: str, user: dict = Depends(get_current_user)):
    """Soft delete — mark inactive rather than destroying data."""
    db.table("habits").update({"is_active": False}).eq("id", habit_id).eq("user_id", user["id"]).execute()
