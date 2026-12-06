import { creditQueries, type ConsumeCreditsMetadata, type CreditBuckets } from "@doable/db/queries/credits";
import { sql } from "../db/index.js";

// ponytail: fixed hold size ($0.10 at the default rate); the hold grows as cost
// comes in, so a turn overruns by at most one model call. Size it per model if
// recent turn cost in credit_usage_log shows the top-ups are frequent.
export const TURN_RESERVATION_CREDITS = 10;

export interface TurnReservation {
  userId: string;
  workspaceId: string;
  reserved: number;
  buckets: CreditBuckets;
}

export const NO_RESERVATION_BUCKETS: CreditBuckets = { daily: 0, monthly: 0, rollover: 0 };

/**
 * Holds credits before a turn starts, under the balance row lock, so parallel
 * turns cannot all pass a check against the same balance. `reserved` is 0 when
 * the balance is empty.
 */
export async function reserveTurnCredits(userId: string, workspaceId: string): Promise<TurnReservation> {
  const result = await creditQueries(sql).consumeCredits(userId, workspaceId, TURN_RESERVATION_CREDITS, {
    actionType: "chat_message",
    skipLog: true,
  });
  return { userId, workspaceId, reserved: result.charged, buckets: result.buckets };
}

/**
 * Grows the hold to cover `neededCredits` (plus one more hold as headroom), taking
 * what is left. Returns false when the balance cannot cover `neededCredits`.
 */
export async function extendTurnHold(reservation: TurnReservation, neededCredits: number): Promise<boolean> {
  if (neededCredits <= reservation.reserved) return true;
  const result = await creditQueries(sql).consumeCredits(
    reservation.userId,
    reservation.workspaceId,
    neededCredits - reservation.reserved + TURN_RESERVATION_CREDITS,
    { actionType: "chat_message", skipLog: true },
  );
  reservation.reserved += result.charged;
  reservation.buckets = {
    daily: reservation.buckets.daily + result.buckets.daily,
    monthly: reservation.buckets.monthly + result.buckets.monthly,
    rollover: reservation.buckets.rollover + result.buckets.rollover,
  };
  return reservation.reserved >= neededCredits;
}

/** Which buckets to return `amount` credits to: rollover first, as it never expires. */
export function splitRefund(buckets: CreditBuckets, amount: number): CreditBuckets {
  const rollover = Math.min(buckets.rollover, amount);
  const monthly = Math.min(buckets.monthly, amount - rollover);
  const daily = Math.min(buckets.daily, amount - rollover - monthly);
  return { daily, monthly, rollover };
}

/**
 * Settles a turn at its final cost: charges the part above the hold (taking
 * what is left) or refunds the unused part, then logs the total once.
 * Returns the credits charged.
 */
export async function settleTurnCredits(
  reservation: TurnReservation,
  finalCredits: number,
  metadata: ConsumeCreditsMetadata,
): Promise<number> {
  const credits = creditQueries(sql);
  const { userId, workspaceId, reserved } = reservation;
  let charged = reserved;
  if (finalCredits > reserved) {
    const extra = await credits.consumeCredits(userId, workspaceId, finalCredits - reserved, {
      ...metadata,
      skipLog: true,
    });
    charged += extra.charged;
  } else if (finalCredits < reserved) {
    await credits.refundCredits(userId, workspaceId, splitRefund(reservation.buckets, reserved - finalCredits));
    charged = finalCredits;
  }
  if (charged > 0) await credits.logCreditUsage(userId, workspaceId, charged, metadata);
  return charged;
}
