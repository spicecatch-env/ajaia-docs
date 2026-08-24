-- ============================================================
-- HabitFlow — Supabase RPC Functions
-- Run these in Supabase SQL Editor AFTER schema.sql
-- ============================================================

-- ── 1. Increment user XP + handle level up ─────────────────
CREATE OR REPLACE FUNCTION increment_user_xp(uid UUID, amount INT)
RETURNS JSONB AS $$
DECLARE
    current_xp INT;
    current_level INT;
    new_xp INT;
    new_level INT;
    xp_for_next INT;
    leveled_up BOOLEAN := FALSE;
BEGIN
    SELECT xp, level INTO current_xp, current_level
    FROM users WHERE id = uid;

    new_xp := current_xp + amount;
    new_level := current_level;

    -- Level up formula: level N requires N*100 + (N-1)*50 cumulative XP
    -- Simple: check if new_xp crosses next level threshold
    LOOP
        xp_for_next := new_level * 100 + (new_level - 1) * 50;
        EXIT WHEN new_xp < xp_for_next;
        new_level := new_level + 1;
        leveled_up := TRUE;
    END LOOP;

    -- Award streak freeze token every 7 levels
    IF leveled_up AND new_level % 7 = 0 THEN
        UPDATE users
        SET xp = new_xp, level = new_level,
            streak_freeze_tokens = streak_freeze_tokens + 1
        WHERE id = uid;
    ELSE
        UPDATE users
        SET xp = new_xp, level = new_level
        WHERE id = uid;
    END IF;

    RETURN jsonb_build_object(
        'new_xp', new_xp,
        'new_level', new_level,
        'leveled_up', leveled_up
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ── 2. Get user dashboard summary (single RPC call) ────────
CREATE OR REPLACE FUNCTION get_dashboard_summary(uid UUID)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'name', u.name,
        'level', u.level,
        'xp', u.xp,
        'is_premium', u.is_premium,
        'freeze_tokens', u.streak_freeze_tokens,
        'total_habits', (
            SELECT COUNT(*) FROM habits
            WHERE user_id = uid AND is_active = TRUE
        ),
        'completed_today', (
            SELECT COUNT(*) FROM habit_logs
            WHERE user_id = uid
              AND log_date = CURRENT_DATE
              AND status = 'completed'
        ),
        'current_streak', COALESCE((
            SELECT MAX(s.current_streak)
            FROM streaks s
            JOIN habits h ON h.id = s.habit_id
            WHERE h.user_id = uid AND h.is_active = TRUE
        ), 0),
        'best_streak', COALESCE((
            SELECT MAX(s.best_streak)
            FROM streaks s
            JOIN habits h ON h.id = s.habit_id
            WHERE h.user_id = uid
        ), 0)
    ) INTO result
    FROM users u WHERE u.id = uid;

    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ── 3. Weekly completion stats for heatmap ──────────────────
CREATE OR REPLACE FUNCTION get_weekly_stats(uid UUID, since_date DATE)
RETURNS TABLE(log_date DATE, completed_count INT, total_count INT) AS $$
BEGIN
    RETURN QUERY
    SELECT
        hl.log_date,
        COUNT(*) FILTER (WHERE hl.status = 'completed')::INT AS completed_count,
        COUNT(*)::INT AS total_count
    FROM habit_logs hl
    WHERE hl.user_id = uid AND hl.log_date >= since_date
    GROUP BY hl.log_date
    ORDER BY hl.log_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ── 4. Habit completion rate for AI coach context ───────────
CREATE OR REPLACE FUNCTION get_habit_completion_rates(uid UUID, days INT)
RETURNS TABLE(habit_id UUID, title TEXT, completion_rate NUMERIC, total_days INT) AS $$
BEGIN
    RETURN QUERY
    SELECT
        h.id AS habit_id,
        h.title,
        ROUND(
            COUNT(*) FILTER (WHERE hl.status = 'completed')::NUMERIC
            / NULLIF(COUNT(*), 0) * 100, 1
        ) AS completion_rate,
        COUNT(*)::INT AS total_days
    FROM habits h
    LEFT JOIN habit_logs hl ON hl.habit_id = h.id
        AND hl.log_date >= CURRENT_DATE - days
    WHERE h.user_id = uid AND h.is_active = TRUE
    GROUP BY h.id, h.title;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
