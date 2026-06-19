CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
  id           text PRIMARY KEY,  -- matches Clerk user ID string (e.g. user_2tW...)
  email        text NOT NULL,
  display_name text,
  drive_connected    boolean DEFAULT false,
  drive_email        text,
  drive_refresh_token text,        -- AES-256 encrypted
  monthly_cap_usd    numeric(10,4) DEFAULT 10.00,
  created_at   timestamptz DEFAULT now(),
  updated_at   timestamptz DEFAULT now()
);

CREATE TABLE api_keys (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      text REFERENCES users(id) ON DELETE CASCADE,
  provider     text NOT NULL CHECK (provider IN ('openai','anthropic','google','openrouter','nvidia','mistral','cohere')),
  key_encrypted text NOT NULL,
  key_hint     text,
  is_active    boolean DEFAULT true,
  created_at   timestamptz DEFAULT now()
);

CREATE TABLE usage_logs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           text REFERENCES users(id) ON DELETE CASCADE,
  provider          text NOT NULL,
  model             text NOT NULL,
  prompt_tokens     integer NOT NULL,
  completion_tokens integer NOT NULL,
  cost_usd          numeric(10,6) NOT NULL,
  created_at        timestamptz DEFAULT now()
);

CREATE TABLE user_settings (
  user_id            text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme              text DEFAULT 'space',
  font_size          text DEFAULT 'medium',
  monthly_cap_usd    numeric(10,4) DEFAULT 10.00,
  billing_alert_pct  integer DEFAULT 80
);

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies (users can only access their own rows)
CREATE POLICY "own rows" ON users FOR ALL USING (auth.uid()::text = id);
CREATE POLICY "own rows" ON api_keys FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "own rows" ON usage_logs FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "own rows" ON user_settings FOR ALL USING (auth.uid()::text = user_id);
