-- ============================================================
-- HabitFlow — Complete Database Schema
-- Compatible with Supabase (PostgreSQL)
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    avatar_url TEXT,
    level INT DEFAULT 1,
    xp INT DEFAULT 0,
    streak_freeze_tokens INT DEFAULT 1,
    is_premium BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- IDENTITY TAGS
-- ============================================================
CREATE TABLE identity_tags (
    id SERIAL PRIMARY KEY,
    tag_name TEXT NOT NULL,          -- Athlete, Reader, Builder, Mindful
    icon TEXT,                        -- emoji or icon key
    description TEXT
);

INSERT INTO identity_tags (tag_name, icon, description) VALUES
    ('Athlete', '🏋️', 'I build physical strength daily'),
    ('Reader', '📚', 'I grow through knowledge'),
    ('Builder', '🛠️', 'I create things that matter'),
    ('Mindful', '🧘', 'I cultivate inner peace'),
    ('Explorer', '🌍', 'I seek new experiences'),
    ('Creator', '🎨', 'I express myself through art');

CREATE TABLE user_identity (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    identity_id INT REFERENCES identity_tags(id),
    PRIMARY KEY (user_id, identity_id)
);

-- ============================================================
-- HABITS
-- ============================================================
CREATE TABLE habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT DEFAULT '⚡',
    color TEXT DEFAULT '#38BDF8',        -- hex color for card
    frequency TEXT NOT NULL DEFAULT 'daily', -- daily / weekly / custom
    custom_days TEXT[],                  -- ['mon','wed','fri'] for custom
    time_of_day TEXT DEFAULT 'flexible', -- morning/afternoon/evening/flexible
    reminder_time TIME,
    difficulty INT DEFAULT 2 CHECK (difficulty BETWEEN 1 AND 5),
    xp_per_completion INT DEFAULT 10,
    is_active BOOLEAN DEFAULT TRUE,
    is_micro_habit BOOLEAN DEFAULT FALSE,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- HABIT LOGS (one row per habit per day)
-- ============================================================
CREATE TABLE habit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID REFERENCES habits(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'pending', -- pending/completed/skipped/missed
    xp_earned INT DEFAULT 0,
    note TEXT,                               -- optional reflection
    completed_at TIMESTAMPTZ,
    UNIQUE (habit_id, log_date)
);

-- ============================================================
-- STREAKS
-- ============================================================
CREATE TABLE streaks (
    habit_id UUID PRIMARY KEY REFERENCES habits(id) ON DELETE CASCADE,
    current_streak INT DEFAULT 0,
    best_streak INT DEFAULT 0,
    last_completed DATE,
    freeze_used_on DATE                      -- track when freeze was used
);

-- ============================================================
-- USER OVERALL STREAK (cross-habit daily streak)
-- ============================================================
CREATE TABLE user_streaks (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    current_streak INT DEFAULT 0,
    best_streak INT DEFAULT 0,
    last_active_date DATE
);

-- ============================================================
-- ACHIEVEMENTS / BADGES
-- ============================================================
CREATE TABLE achievements (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    xp_reward INT DEFAULT 50,
    trigger_type TEXT,   -- streak_count / completion_count / level_up / etc.
    trigger_value INT    -- e.g. streak of 7, 30, 100
);

INSERT INTO achievements (name, description, icon, xp_reward, trigger_type, trigger_value) VALUES
    ('First Step', 'Completed your first habit', '🌱', 10, 'completion_count', 1),
    ('Week Warrior', '7-day streak on any habit', '🔥', 50, 'streak_count', 7),
    ('Month Master', '30-day streak on any habit', '💎', 200, 'streak_count', 30),
    ('Century Club', '100 total habit completions', '💯', 500, 'completion_count', 100),
    ('Early Bird', 'Completed morning habit 5 days', '🌅', 30, 'morning_streak', 5),
    ('Comeback Kid', 'Restarted after missing 3+ days', '🚀', 25, 'comeback', 1),
    ('Identity Locked', 'Reached Level 5', '🏆', 100, 'level_up', 5);

CREATE TABLE user_achievements (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    achievement_id INT REFERENCES achievements(id),
    achieved_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, achievement_id)
);

-- ============================================================
-- REMINDERS
-- ============================================================
CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    habit_id UUID REFERENCES habits(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    scheduled_time TIMETZ NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    fcm_token TEXT                           -- user device token
);

CREATE TABLE reminder_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reminder_id UUID REFERENCES reminders(id) ON DELETE CASCADE,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    was_opened BOOLEAN DEFAULT FALSE,
    habit_completed_after BOOLEAN DEFAULT FALSE,
    completion_delay_minutes INT            -- how long after reminder they completed
);

-- ============================================================
-- AI INSIGHTS
-- ============================================================
CREATE TABLE ai_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    habit_id UUID REFERENCES habits(id) ON DELETE SET NULL,
    insight_type TEXT,   -- suggestion / encouragement / warning / analysis
    content TEXT NOT NULL,
    was_accepted BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- AI CHAT HISTORY (for Groq LLM coach)
-- ============================================================
CREATE TABLE ai_chat_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,        -- user / assistant
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- FRIEND CONNECTIONS (social layer)
-- ============================================================
CREATE TABLE friend_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID REFERENCES users(id) ON DELETE CASCADE,
    addressee_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',   -- pending / accepted / blocked
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (requester_id, addressee_id)
);

-- ============================================================
-- WEEKLY CHALLENGES (community)
-- ============================================================
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    habit_category TEXT,
    starts_at DATE NOT NULL,
    ends_at DATE NOT NULL,
    xp_reward INT DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE challenge_participants (
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    completed_days INT DEFAULT 0,
    PRIMARY KEY (challenge_id, user_id)
);

-- ============================================================
-- ANALYTICS EVENTS (lightweight event tracking)
-- ============================================================
CREATE TABLE analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    event_name TEXT NOT NULL,    -- habit_created / reminder_snoozed / etc.
    properties JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_habit_logs_user_date ON habit_logs(user_id, log_date DESC);
CREATE INDEX idx_habit_logs_habit_date ON habit_logs(habit_id, log_date DESC);
CREATE INDEX idx_habits_user ON habits(user_id) WHERE is_active = TRUE;
CREATE INDEX idx_ai_chat_user ON ai_chat_history(user_id, created_at DESC);
CREATE INDEX idx_analytics_user ON analytics_events(user_id, created_at DESC);
CREATE INDEX idx_reminders_time ON reminders(scheduled_time) WHERE is_active = TRUE;

-- ============================================================
-- ROW LEVEL SECURITY (Supabase — users only see their data)
-- ============================================================
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_chat_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own habits" ON habits
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users see own logs" ON habit_logs
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users see own streaks" ON streaks
    FOR ALL USING (
        auth.uid() = (SELECT user_id FROM habits WHERE id = habit_id)
    );

CREATE POLICY "Users see own AI chat" ON ai_chat_history
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users see own reminders" ON reminders
    FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- FUNCTION: auto-update updated_at timestamp
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER habits_updated_at BEFORE UPDATE ON habits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
