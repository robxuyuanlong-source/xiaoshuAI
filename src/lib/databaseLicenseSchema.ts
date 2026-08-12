export const LICENSE_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS license_plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    duration_days INTEGER NOT NULL,
    features_json TEXT NOT NULL,
    daily_chat_limit INTEGER,
    monthly_chat_limit INTEGER,
    is_active INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_license_plans_active
  ON license_plans(is_active, updated_at DESC);

  CREATE TABLE IF NOT EXISTS license_batches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    card_count INTEGER NOT NULL,
    created_by TEXT,
    created_at INTEGER NOT NULL,
    note TEXT,
    FOREIGN KEY (plan_id) REFERENCES license_plans(id),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
  );
  CREATE INDEX IF NOT EXISTS idx_license_batches_created_at
  ON license_batches(created_at DESC);

  CREATE TABLE IF NOT EXISTS license_cards (
    id TEXT PRIMARY KEY,
    batch_id TEXT,
    plan_id TEXT NOT NULL,
    code_hash TEXT NOT NULL UNIQUE,
    code_suffix TEXT NOT NULL,
    status TEXT NOT NULL,
    max_redemptions INTEGER NOT NULL,
    redeemed_count INTEGER NOT NULL,
    valid_from INTEGER,
    valid_until INTEGER,
    redeemed_by_user_id TEXT,
    redeemed_at INTEGER,
    created_at INTEGER NOT NULL,
    revoked_at INTEGER,
    note TEXT,
    FOREIGN KEY (batch_id) REFERENCES license_batches(id) ON DELETE SET NULL,
    FOREIGN KEY (plan_id) REFERENCES license_plans(id),
    FOREIGN KEY (redeemed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
  );
  CREATE INDEX IF NOT EXISTS idx_license_cards_plan_status
  ON license_cards(plan_id, status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_license_cards_batch
  ON license_cards(batch_id);

  CREATE TABLE IF NOT EXISTS user_entitlements (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    source_card_id TEXT,
    status TEXT NOT NULL,
    features_json TEXT NOT NULL,
    starts_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES license_plans(id),
    FOREIGN KEY (source_card_id) REFERENCES license_cards(id) ON DELETE SET NULL
  );
  CREATE INDEX IF NOT EXISTS idx_user_entitlements_user_status
  ON user_entitlements(user_id, status, expires_at DESC);

  CREATE TABLE IF NOT EXISTS usage_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    feature TEXT NOT NULL,
    amount INTEGER NOT NULL,
    model TEXT,
    created_at INTEGER NOT NULL,
    metadata_json TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_usage_events_user_feature_created
  ON usage_events(user_id, feature, created_at DESC);

  INSERT OR IGNORE INTO license_plans (
    id, name, duration_days, features_json, daily_chat_limit, monthly_chat_limit,
    is_active, created_at, updated_at
  ) VALUES
    (
      'trial-7-days',
      '体验卡',
      7,
      '{"chat":true,"studio":false,"plan_generate":true,"assessment_generate":true}',
      20,
      NULL,
      1,
      CAST(strftime('%s', 'now') AS INTEGER) * 1000,
      CAST(strftime('%s', 'now') AS INTEGER) * 1000
    ),
    (
      'monthly-30-days',
      '月卡',
      30,
      '{"chat":true,"studio":true,"plan_generate":true,"assessment_generate":true}',
      200,
      NULL,
      1,
      CAST(strftime('%s', 'now') AS INTEGER) * 1000,
      CAST(strftime('%s', 'now') AS INTEGER) * 1000
    ),
    (
      'yearly-365-days',
      '年卡',
      365,
      '{"chat":true,"studio":true,"plan_generate":true,"assessment_generate":true}',
      500,
      NULL,
      1,
      CAST(strftime('%s', 'now') AS INTEGER) * 1000,
      CAST(strftime('%s', 'now') AS INTEGER) * 1000
    );
`;
