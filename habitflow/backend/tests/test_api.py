"""
HabitFlow — API Test Suite
Run: pytest tests/ -v
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
from main import app

client = TestClient(app)

# ── Mock auth ─────────────────────────────────────────────────
MOCK_USER = {"id": "test-user-123", "email": "test@habitflow.app"}

def mock_auth(credentials=None):
    return MOCK_USER


# ── Health check ──────────────────────────────────────────────
def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


# ── Auth routes ───────────────────────────────────────────────
@patch("app.api.v1.auth.create_client")
def test_signup(mock_client):
    mock_supabase = MagicMock()
    mock_supabase.auth.sign_up.return_value = MagicMock(
        user=MagicMock(id="new-user-id"),
        session=MagicMock(access_token="tok", refresh_token="ref"),
    )
    mock_client.return_value = mock_supabase

    with patch("app.api.v1.auth.db") as mock_db:
        mock_db.table.return_value.insert.return_value.execute.return_value = MagicMock()
        res = client.post("/api/v1/auth/signup", json={
            "email": "test@example.com",
            "password": "password123",
            "name": "Test User",
        })
    assert res.status_code == 201
    assert "access_token" in res.json()


# ── Habits routes ─────────────────────────────────────────────
@patch("app.api.v1.habits.get_current_user", side_effect=mock_auth)
@patch("app.api.v1.habits.db")
def test_get_habit_templates(mock_db, mock_auth_fn):
    res = client.get("/api/v1/habits/templates")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "title" in data[0]
    assert "icon" in data[0]


@patch("app.api.v1.habits.get_current_user", side_effect=mock_auth)
@patch("app.api.v1.habits.db")
@patch("app.api.v1.habits.initialize_streak")
def test_create_habit(mock_streak, mock_db, mock_auth_fn):
    mock_db.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = MagicMock(
        data={"is_premium": True}
    )
    mock_db.table.return_value.insert.return_value.execute.return_value = MagicMock(
        data=[{"id": "habit-123", "title": "Test Habit", "user_id": "test-user-123"}]
    )
    res = client.post(
        "/api/v1/habits",
        json={"title": "Test Habit", "difficulty": 2},
        headers={"Authorization": "Bearer fake-token"},
    )
    assert res.status_code == 201


# ── Logs routes ───────────────────────────────────────────────
@patch("app.api.v1.logs.get_current_user", side_effect=mock_auth)
@patch("app.api.v1.logs.db")
def test_get_today(mock_db, mock_auth_fn):
    mock_db.table.return_value.select.return_value.eq.return_value.eq.return_value.order.return_value.execute.return_value = MagicMock(data=[
        {"id": "h1", "title": "Water", "icon": "💧", "color": "#38BDF8", "difficulty": 1,
         "time_of_day": "flexible", "xp_per_completion": 5,
         "streaks": {"current_streak": 5, "best_streak": 10}},
    ])
    mock_db.table.return_value.select.return_value.eq.return_value.eq.return_value.execute.return_value = MagicMock(data=[])
    res = client.get("/api/v1/logs/today", headers={"Authorization": "Bearer fake-token"})
    assert res.status_code == 200
    body = res.json()
    assert "habits" in body
    assert "summary" in body


# ── Analytics routes ──────────────────────────────────────────
@patch("app.api.v1.analytics.get_current_user", side_effect=mock_auth)
@patch("app.api.v1.analytics.db")
def test_heatmap(mock_db, mock_auth_fn):
    mock_db.table.return_value.select.return_value.eq.return_value.eq.return_value.gte.return_value.execute.return_value = MagicMock(data=[
        {"log_date": "2024-01-15", "status": "completed"},
        {"log_date": "2024-01-16", "status": "completed"},
    ])
    res = client.get("/api/v1/analytics/heatmap?days=7", headers={"Authorization": "Bearer fake-token"})
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert all("date" in d and "level" in d for d in data)


# ── Streak service unit tests ─────────────────────────────────
@pytest.mark.asyncio
@patch("app.services.streak_service.db")
async def test_update_streak_consecutive(mock_db):
    from app.services.streak_service import update_streak
    from datetime import date, timedelta

    yesterday = str(date.today() - timedelta(days=1))
    mock_db.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value = MagicMock(
        data={"current_streak": 5, "best_streak": 10, "last_completed": yesterday, "freeze_used_on": None}
    )
    mock_db.table.return_value.update.return_value.eq.return_value.execute.return_value = MagicMock(
        data=[{"current_streak": 6, "best_streak": 10, "last_completed": str(date.today())}]
    )

    result = await update_streak("habit-123", str(date.today()))
    assert result is not None
