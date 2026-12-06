import type postgres from "postgres";
import { creditQueries } from "@doable/db/queries/credits";
import { sql } from "../db/index.js";

export type PaymentProvider = "stripe" | "paystack";
export type PaymentCurrency = "NGN" | "USD";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Records a checkout before the processor is called. Returns the reference to send it. */
export async function createPaymentIntent(intent: {
  provider: PaymentProvider;
  workspaceId: string;
  userId: string;
  credits: number;
  amountMinor: number;
  currency: PaymentCurrency;
}): Promise<string> {
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO payment_intents (provider, workspace_id, user_id, credits, amount_minor, currency)
    VALUES (${intent.provider}, ${intent.workspaceId}, ${intent.userId}, ${intent.credits},
            ${intent.amountMinor}, ${intent.currency})
    RETURNING id
  `;
  if (!row) throw new Error("payment intent insert returned no row");
  return row.id;
}

export type FulfilResult = "fulfilled" | "already_fulfilled" | "unknown" | "amount_mismatch";

/**
 * Grants an intent's credits at most once, and only when the processor's paid
 * amount and currency match what was recorded. Safe on every webhook redelivery:
 * the row lock serialises concurrent deliveries.
 */
export async function fulfilPaymentIntent(
  reference: string,
  provider: PaymentProvider,
  paid: { amountMinor: number | null | undefined; currency: string | null | undefined },
): Promise<FulfilResult> {
  if (!UUID_RE.test(reference)) return "unknown";
  return sql.begin(async (tx) => {
    const db = tx as unknown as postgres.Sql;
    const [intent] = await db<{
      workspace_id: string;
      credits: number;
      amount_minor: bigint | number;
      currency: string;
      status: string;
    }[]>`
      SELECT workspace_id, credits, amount_minor, currency, status
      FROM payment_intents
      WHERE id = ${reference} AND provider = ${provider}
      FOR UPDATE
    `;
    if (!intent) return "unknown";
    if (intent.status === "fulfilled") return "already_fulfilled";
    if (
      typeof paid.amountMinor !== "number" ||
      !Number.isSafeInteger(paid.amountMinor) ||
      BigInt(paid.amountMinor) !== BigInt(intent.amount_minor) ||
      paid.currency?.toUpperCase() !== intent.currency
    ) {
      return "amount_mismatch";
    }
    await db`UPDATE payment_intents SET status = 'fulfilled', fulfilled_at = now() WHERE id = ${reference}`;
    await creditQueries(db).addRolloverCredits(intent.workspace_id, intent.credits);
    return "fulfilled";
  }) as Promise<FulfilResult>;
}
