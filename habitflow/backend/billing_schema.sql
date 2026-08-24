-- ============================================================
-- HabitFlow — Billing Schema (Razorpay)
-- Run this AFTER schema.sql in Supabase SQL Editor
-- ============================================================

-- ── Plans ────────────────────────────────────────────────────
CREATE TABLE plans (
    id TEXT PRIMARY KEY,               -- 'free' | 'premium_monthly' | 'premium_yearly'
    name TEXT NOT NULL,                -- 'Free' | 'Premium Monthly' | 'Premium Yearly'
    price_inr INT NOT NULL DEFAULT 0,  -- in paise: 19900 = ₹199
    interval TEXT,                     -- 'monthly' | 'yearly' | NULL for free
    habit_limit INT DEFAULT 3,         -- 3 for free, -1 for unlimited
    razorpay_plan_id TEXT,             -- plan_xxx from Razorpay dashboard
    features JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO plans (id, name, price_inr, interval, habit_limit, features) VALUES
('free',             'Free',             0,     NULL,      3,  '["3 habits","Basic analytics","AI coach (5 msgs/day)"]'),
('premium_monthly',  'Premium Monthly',  19900, 'monthly', -1, '["Unlimited habits","Full AI coach","Deep analytics","Habit buddies","Streak freeze x3","Theme packs"]'),
('premium_yearly',   'Premium Yearly',   149900,'yearly',  -1, '["Everything in Monthly","2 months free","Priority support","Early features"]');

-- ── Subscriptions ─────────────────────────────────────────────
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    plan_id TEXT REFERENCES plans(id),
    status TEXT DEFAULT 'active',      -- active | cancelled | expired | paused
    razorpay_subscription_id TEXT UNIQUE,
    razorpay_customer_id TEXT,
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    cancelled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Payments ──────────────────────────────────────────────────
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id),
    razorpay_payment_id TEXT UNIQUE,
    razorpay_order_id TEXT,
    amount_inr INT NOT NULL,           -- in paise
    currency TEXT DEFAULT 'INR',
    status TEXT DEFAULT 'pending',     -- pending | captured | failed | refunded
    method TEXT,                       -- upi | card | netbanking | wallet
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Webhook events log ────────────────────────────────────────
CREATE TABLE webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,          -- subscription.activated | payment.captured | etc.
    razorpay_event_id TEXT UNIQUE,
    payload JSONB,
    processed BOOLEAN DEFAULT FALSE,
    error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_webhook_processed ON webhook_events(processed, created_at);

-- ── RLS ───────────────────────────────────────────────────────
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own subscription" ON subscriptions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users see own payments" ON payments
    FOR SELECT USING (auth.uid() = user_id);

-- ── Helper: check if user is premium ─────────────────────────
CREATE OR REPLACE FUNCTION is_premium(uid UUID) RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM subscriptions
        WHERE user_id = uid
          AND status = 'active'
          AND current_period_end > NOW()
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- ── Auto-downgrade expired subscriptions ─────────────────────
CREATE OR REPLACE FUNCTION downgrade_expired_subscriptions()
RETURNS void AS $$
BEGIN
    UPDATE subscriptions
    SET status = 'expired'
    WHERE status = 'active'
      AND current_period_end < NOW();

    UPDATE users SET is_premium = FALSE
    WHERE id IN (
        SELECT user_id FROM subscriptions WHERE status = 'expired'
    ) AND NOT is_premium(id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
