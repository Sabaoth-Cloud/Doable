const DEFAULT_CREDITS_PER_USD = 100;

function creditsPerUsd(): number {
  const raw = process.env.CREDITS_PER_USD;
  if (raw === undefined || raw === "") return DEFAULT_CREDITS_PER_USD;
  const rate = Number(raw);
  if (!Number.isFinite(rate) || rate <= 0) {
    console.warn(`[credits] CREDITS_PER_USD=${raw} is not a positive number; using ${DEFAULT_CREDITS_PER_USD}`);
    return DEFAULT_CREDITS_PER_USD;
  }
  return rate;
}

/**
 * Credits to charge for an AI turn from its model cost (model_pricing, or the
 * cost the provider reported). Rounded up, never below 1, so an unpriced model
 * or a turn without token counts still costs one credit.
 */
export function creditsForCost(costUsd: number): number {
  if (!Number.isFinite(costUsd) || costUsd <= 0) return 1;
  // The epsilon keeps float noise (0.07 * 100 = 7.000000000000001) from adding a credit.
  return Math.max(1, Math.ceil(costUsd * creditsPerUsd() - 1e-9));
}
