-- This is an index of verified Stripe purchases, not a source of entitlement.
-- No raw email, license, webhook payload or card information is stored.
CREATE TABLE IF NOT EXISTS pro_purchases (
  session_id TEXT PRIMARY KEY NOT NULL,
  buyer_key TEXT NOT NULL,
  verified_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS pro_purchases_buyer_idx
  ON pro_purchases (buyer_key, verified_at DESC);
