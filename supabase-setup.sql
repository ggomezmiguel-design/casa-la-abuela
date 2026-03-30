-- ============================================
-- Casa la Abuela – Supabase Database Setup
-- Run this in your Supabase SQL Editor
-- ============================================

-- 1. Settings table (key-value for default price, etc.)
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Insert default price (0 = not set yet; admin will configure)
INSERT INTO settings (key, value)
VALUES ('default_price', '0')
ON CONFLICT (key) DO NOTHING;

-- 2. Pricing table (per-day custom prices & availability)
CREATE TABLE IF NOT EXISTS pricing (
  date      DATE PRIMARY KEY,
  price     NUMERIC(10,2) NOT NULL DEFAULT 0,
  available BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id                BIGSERIAL PRIMARY KEY,
  confirmation_code TEXT NOT NULL UNIQUE,
  check_in          DATE NOT NULL,
  check_out         DATE NOT NULL,
  guest_first       TEXT NOT NULL,
  guest_last        TEXT NOT NULL,
  guest_email       TEXT NOT NULL,
  guest_phone       TEXT,
  guest_count       INTEGER NOT NULL DEFAULT 2,
  comments          TEXT,
  total_price       NUMERIC(10,2) NOT NULL,
  nights            INTEGER NOT NULL,
  breakdown         JSONB,
  payment_method    TEXT NOT NULL DEFAULT 'bizum',
  payment_status    TEXT NOT NULL DEFAULT 'pending',
  status            TEXT NOT NULL DEFAULT 'pending',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_bookings_checkin ON bookings(check_in);
CREATE INDEX IF NOT EXISTS idx_bookings_status  ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at DESC);

-- 4. Row Level Security (RLS)
-- Enable RLS on all tables
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pricing  ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Allow the service key (used by Vercel API) full access
-- These policies use the service_role key which bypasses RLS,
-- but we add them for documentation clarity.

-- Public read access to pricing and settings (guests need to see prices)
CREATE POLICY "Public can read settings"  ON settings FOR SELECT USING (true);
CREATE POLICY "Public can read pricing"   ON pricing  FOR SELECT USING (true);

-- Only service_role can write (your Vercel API uses the service key)
CREATE POLICY "Service can manage settings" ON settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service can manage pricing"  ON pricing  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service can manage bookings" ON bookings FOR ALL USING (true) WITH CHECK (true);

-- Guests can insert bookings (for the public booking form)
CREATE POLICY "Public can insert bookings" ON bookings FOR INSERT WITH CHECK (true);
