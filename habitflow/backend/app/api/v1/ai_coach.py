"""
HabitFlow — AI Coach API (Powered by Groq — Free Tier)
POST /api/v1/ai/chat          → chat with AI coach
POST /api/v1/ai/analyze       → auto-analyze habits + generate insight
GET  /api/v1/ai/insights      → get stored AI insights
GET  /api/v1/ai/daily-tip     → get today's personalized tip
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import date, timedelta
import httpx
import uuid
import json

from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import db

router = APIRouter()

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

# ── System prompt for the AI coach ────────────────────────────
COACH_SYSTEM_PROMPT = """You are HabitFlow AI Coach — a warm, empathetic, and evidence-based behavioral psychology coach.

Your personality:
- Supportive like a best friend, not a corporate chatbot
- Brief but impactful responses (max 3 sentences unless analysis requested)
- Never shame or guilt. Failure is data, not defeat.
- Use behavioral psychology principles: identity reinforcement, micro-habits, loss aversion
- Celebrate small wins enthusiastically
- Speak in first person to the user ("You're doing amazing!")

Your capabilities:
- Analyze habit patterns from data given in [USER_CONTEXT]
- Suggest optimal timing for habits
- Recommend micro-habit simplifications
- Detect burnout risk signals
- Give personalized motivation based on user's identity

Rules:
- Never make up habit data — only reference what's in [USER_CONTEXT]
- Keep responses conversational, not bullet-point lists (unless analysis)
- Always end with one actionable suggestion
"""


class ChatRequest(BaseModel):
    message: str
    include_context: bool = True   # include habit data in prompt


class AnalyzeRequest(BaseModel):
    habit_id: Optional[str] = None   # None = analyze all habits


# ── Helper: fetch user habit context ──────────────────────────
async def _build_user_context(user_id: str) -> str:
    """Build a compact habit summary to inject into AI prompt."""
    try:
        # Recent logs (last 14 days)
        since = (date.today() - timedelta(days=14)).isoformat()
        habits = db.table("habits").select("id, title, difficulty, time_of_day").eq("user_id", user_id).eq("is_active", True).execute()
        logs = (
            db.table("habit_logs")
            .select("habit_id, log_date, status")
            .eq("user_id", user_id)
            .gte("log_date", since)
            .execute()
        )
        streaks = db.table("streaks").select("habit_id, current_streak, best_streak").execute()
        streak_map = {s["habit_id"]: s for s in streaks.data}

        profile = db.table("users").select("name, level, xp").eq("id", user_id).single().execute()

        lines = [f"User: {profile.data['name']} | Level {profile.data['level']} | {profile.data['xp']} XP"]
        lines.append("Active habits (last 14 days):")

        for habit in habits.data:
            h_logs = [l for l in logs.data if l["habit_id"] == habit["id"]]
            completed = sum(1 for l in h_logs if l["status"] == "completed")
            total = len(h_logs)
            rate = round(completed / total * 100) if total > 0 else 0
            streak = streak_map.get(habit["id"], {})
            lines.append(
                f"  - {habit['title']} | {rate}% completion | "
                f"streak: {streak.get('current_streak', 0)} days | "
                f"best: {streak.get('best_streak', 0)} | "
                f"time: {habit['time_of_day']}"
            )

        return "\n".join(lines)
    except Exception:
        return "No habit data available yet."


# ── Groq API call ──────────────────────────────────────────────
async def _call_groq(messages: list) -> str:
    """Call Groq API and return the assistant response text."""
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": settings.GROQ_MODEL,
                "messages": messages,
                "max_tokens": 500,
                "temperature": 0.7,
            },
        )
        if response.status_code != 200:
            raise HTTPException(500, f"AI service error: {response.text}")

        data = response.json()
        return data["choices"][0]["message"]["content"]


# ── Endpoints ─────────────────────────────────────────────────

@router.post("/chat")
async def chat(body: ChatRequest, user: dict = Depends(get_current_user)):
    """
    Chat with the AI habit coach.
    Maintains conversation history (last 10 messages).
    """
    user_id = user["id"]

    # Fetch recent chat history
    history = (
        db.table("ai_chat_history")
        .select("role, content")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .limit(10)
        .execute()
    )
    past_messages = list(reversed(history.data)) if history.data else []

    # Build context
    context = ""
    if body.include_context:
        context = await _build_user_context(user_id)

    system_with_context = COACH_SYSTEM_PROMPT
    if context:
        system_with_context += f"\n\n[USER_CONTEXT]\n{context}"

    # Build message list for Groq
    messages = [{"role": "system", "content": system_with_context}]
    for msg in past_messages:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": body.message})

    # Call Groq
    reply = await _call_groq(messages)

    # Save to history
    db.table("ai_chat_history").insert([
        {"id": str(uuid.uuid4()), "user_id": user_id, "role": "user", "content": body.message},
        {"id": str(uuid.uuid4()), "user_id": user_id, "role": "assistant", "content": reply},
    ]).execute()

    return {"reply": reply, "model": settings.GROQ_MODEL}


@router.post("/analyze")
async def analyze_habits(
    body: AnalyzeRequest,
    user: dict = Depends(get_current_user)
):
    """
    Deep habit analysis — called automatically or by user.
    Generates personalized insights and stores them.
    """
    user_id = user["id"]
    context = await _build_user_context(user_id)

    analysis_prompt = f"""
Analyze this user's habit data and provide:
1. Their strongest habit (highest completion rate)
2. The habit most at risk (lowest rate or broken streak)
3. One specific timing suggestion based on their patterns
4. A burnout risk assessment (low/medium/high) with brief reason
5. One micro-habit simplification for their hardest habit

Be specific, warm, and actionable. Reference actual habit names.

[USER DATA]
{context}
"""

    messages = [
        {"role": "system", "content": COACH_SYSTEM_PROMPT},
        {"role": "user", "content": analysis_prompt},
    ]

    analysis = await _call_groq(messages)

    # Store insight
    insight_id = str(uuid.uuid4())
    db.table("ai_insights").insert({
        "id": insight_id,
        "user_id": user_id,
        "habit_id": body.habit_id,
        "insight_type": "analysis",
        "content": analysis,
    }).execute()

    return {"insight": analysis, "insight_id": insight_id}


@router.get("/daily-tip")
async def get_daily_tip(user: dict = Depends(get_current_user)):
    """
    Quick personalized motivational tip for today.
    Cached per day — only one Groq call per user per day.
    """
    user_id = user["id"]
    today = date.today().isoformat()

    # Check if we already generated today's tip
    existing = (
        db.table("ai_insights")
        .select("content")
        .eq("user_id", user_id)
        .eq("insight_type", "daily_tip")
        .gte("created_at", f"{today}T00:00:00")
        .limit(1)
        .execute()
    )

    if existing.data:
        return {"tip": existing.data[0]["content"], "cached": True}

    context = await _build_user_context(user_id)
    tip_prompt = f"""
Give this user a short (2 sentences max), personalized motivational message for today.
Reference one specific habit from their data. Make it feel human and warm.

{context}
"""

    messages = [
        {"role": "system", "content": COACH_SYSTEM_PROMPT},
        {"role": "user", "content": tip_prompt},
    ]

    tip = await _call_groq(messages)

    db.table("ai_insights").insert({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "insight_type": "daily_tip",
        "content": tip,
    }).execute()

    return {"tip": tip, "cached": False}


@router.get("/insights")
async def get_insights(user: dict = Depends(get_current_user)):
    """Return stored AI insights for the user."""
    insights = (
        db.table("ai_insights")
        .select("*")
        .eq("user_id", user["id"])
        .order("created_at", desc=True)
        .limit(20)
        .execute()
    )
    return insights.data


@router.post("/insights/{insight_id}/accept")
async def accept_insight(insight_id: str, user: dict = Depends(get_current_user)):
    """Track if user accepted an AI suggestion (for model improvement)."""
    db.table("ai_insights").update({"was_accepted": True}).eq("id", insight_id).eq("user_id", user["id"]).execute()
    return {"message": "Insight accepted"}
