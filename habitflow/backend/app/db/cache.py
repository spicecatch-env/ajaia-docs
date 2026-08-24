"""
HabitFlow — Redis Cache (Upstash free tier)
Caches: streaks, daily tips, user plan status
Free tier: 10,000 requests/day on Upstash — enough for MVP

pip install redis
REDIS_URL=rediss://default:xxx@your.upstash.io:6379
"""
import json
from typing import Optional, Any
from app.core.config import settings

try:
    import redis.asyncio as aioredis
    _client = aioredis.from_url(
        settings.REDIS_URL,
        encoding="utf-8",
        decode_responses=True,
        socket_connect_timeout=3,
        socket_timeout=3,
    )
    REDIS_AVAILABLE = True
except Exception:
    _client = None
    REDIS_AVAILABLE = False


# ── TTL constants (seconds) ───────────────────────────────────
TTL_STREAK    = 300    # 5 min — streaks update frequently
TTL_PLAN      = 3600   # 1 hour — subscription status
TTL_DAILY_TIP = 86400  # 24 hours — one tip per day
TTL_HEATMAP   = 1800   # 30 min — analytics


async def cache_get(key: str) -> Optional[Any]:
    """Get a value from cache. Returns None if miss or Redis unavailable."""
    if not REDIS_AVAILABLE or not _client:
        return None
    try:
        val = await _client.get(key)
        return json.loads(val) if val else None
    except Exception:
        return None   # graceful degradation — never crash for cache miss


async def cache_set(key: str, value: Any, ttl: int = 300) -> bool:
    """Set a value in cache. Returns False if Redis unavailable."""
    if not REDIS_AVAILABLE or not _client:
        return False
    try:
        await _client.setex(key, ttl, json.dumps(value))
        return True
    except Exception:
        return False


async def cache_delete(key: str) -> None:
    """Delete a cache key (call after writes)."""
    if not REDIS_AVAILABLE or not _client:
        return
    try:
        await _client.delete(key)
    except Exception:
        pass


async def cache_delete_pattern(pattern: str) -> None:
    """Delete all keys matching a pattern — use sparingly."""
    if not REDIS_AVAILABLE or not _client:
        return
    try:
        keys = await _client.keys(pattern)
        if keys:
            await _client.delete(*keys)
    except Exception:
        pass


# ── Domain-specific helpers ───────────────────────────────────

def streak_key(habit_id: str) -> str:
    return f"streak:{habit_id}"

def plan_key(user_id: str) -> str:
    return f"plan:{user_id}"

def tip_key(user_id: str) -> str:
    return f"tip:{user_id}:{__import__('datetime').date.today()}"

def heatmap_key(user_id: str, days: int) -> str:
    return f"heatmap:{user_id}:{days}"

def today_key(user_id: str) -> str:
    return f"today:{user_id}:{__import__('datetime').date.today()}"


async def invalidate_user_cache(user_id: str) -> None:
    """Call after any habit completion / update to bust related caches."""
    await cache_delete(today_key(user_id))
    await cache_delete(plan_key(user_id))
    await cache_delete_pattern(f"heatmap:{user_id}:*")
