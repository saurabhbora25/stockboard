-- Migration: Add Market Data + Price Alerts
-- Run this in Supabase SQL Editor to upgrade existing database

-- Step 1: Add market data columns to boards
ALTER TABLE boards ADD COLUMN IF NOT EXISTS ticker TEXT NOT NULL DEFAULT '';
ALTER TABLE boards ADD COLUMN IF NOT EXISTS base_price NUMERIC;
ALTER TABLE boards ADD COLUMN IF NOT EXISTS base_price_ts TIMESTAMPTZ;
ALTER TABLE boards ADD COLUMN IF NOT EXISTS currency TEXT;

-- Step 2: Create price_alerts table
CREATE TABLE IF NOT EXISTS price_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  board_id UUID REFERENCES boards(id) ON DELETE CASCADE NOT NULL,
  ticker TEXT NOT NULL,
  condition TEXT NOT NULL CHECK (condition IN ('above', 'below')),
  target_price NUMERIC NOT NULL CHECK (target_price > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_triggered_at TIMESTAMPTZ,
  cooldown_minutes INT NOT NULL DEFAULT 720,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 3: Create price_cache table (server-only)
CREATE TABLE IF NOT EXISTS price_cache (
  ticker TEXT PRIMARY KEY,
  price NUMERIC,
  currency TEXT,
  source_ts TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 4: Enable RLS on price_alerts
ALTER TABLE price_alerts ENABLE ROW LEVEL SECURITY;

-- Step 5: RLS Policies for price_alerts
CREATE POLICY "Users can view their own alerts"
  ON price_alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own alerts"
  ON price_alerts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own alerts"
  ON price_alerts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own alerts"
  ON price_alerts FOR DELETE
  USING (auth.uid() = user_id);

-- Step 6: Trigger for price_cache updated_at
CREATE OR REPLACE TRIGGER update_price_cache_updated_at
  BEFORE UPDATE ON price_cache
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Step 7: Add indexes
CREATE INDEX IF NOT EXISTS boards_ticker_idx ON boards(ticker);
CREATE INDEX IF NOT EXISTS price_alerts_user_id_idx ON price_alerts(user_id);
CREATE INDEX IF NOT EXISTS price_alerts_board_id_idx ON price_alerts(board_id);
CREATE INDEX IF NOT EXISTS price_alerts_ticker_idx ON price_alerts(ticker);
CREATE INDEX IF NOT EXISTS price_alerts_active_idx ON price_alerts(is_active) WHERE is_active = true;
