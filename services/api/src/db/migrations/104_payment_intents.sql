-- 104_payment_intents.sql
-- One row per checkout, written before the processor is called. The row id is
-- the reference sent to the processor (Stripe client_reference_id, Paystack
-- reference); the webhook fulfils it at most once, and only when the paid
-- amount and currency match. Amounts are integer minor units, never converted.

CREATE TABLE IF NOT EXISTS payment_intents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider      TEXT NOT NULL CHECK (provider IN ('stripe', 'paystack')),
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  credits       INTEGER NOT NULL CHECK (credits > 0),
  amount_minor  BIGINT NOT NULL CHECK (amount_minor > 0),
  currency      TEXT NOT NULL CHECK (currency IN ('NGN', 'USD')),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'fulfilled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  fulfilled_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_payment_intents_workspace
  ON payment_intents (workspace_id, created_at DESC);

-- Same shape as project_ai_settings (095): system context (webhooks, no user)
-- or a member of the workspace.
ALTER TABLE payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_intents FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_intents_visibility ON payment_intents;
CREATE POLICY payment_intents_visibility ON payment_intents
  USING (
    doable_current_user_id() IS NULL
    OR EXISTS (
      SELECT 1 FROM workspace_members wm
      WHERE wm.workspace_id = payment_intents.workspace_id
        AND wm.user_id = doable_current_user_id()
    )
  )
  WITH CHECK (
    doable_current_user_id() IS NULL
    OR EXISTS (
      SELECT 1 FROM workspace_members wm
      WHERE wm.workspace_id = payment_intents.workspace_id
        AND wm.user_id = doable_current_user_id()
    )
  );
