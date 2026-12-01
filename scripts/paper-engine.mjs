// Rowan Trade paper-trade engine (pure logic, no network, no wallet).
// Mirrors contracts/RowanTrade.sol exactly, so the off-chain agent and the
// on-chain registry can never disagree about P&L or risk rules.
// Prices are USD with 8 decimals as BigInt (e.g. $0.08 -> 8_000_000n).
// Long-only paper trades.

export const HAQI_RULES = {
  STOP_LOSS_BPS: 2000, // -20%
  TAKE_PROFIT_BPS: 5000, // +50%
  MAX_POSITION_BPS: 2500, // 25% of paper capital per position
  MIN_POSITION_BPS: 100, // 1%
  MAX_OPEN_POSITIONS: 10,
  MAX_STOP_LOSS_BPS: 5000,
  MAX_TAKE_PROFIT_BPS: 20000,
};

export const CLOSE_REASON = { Manual: 0, StopLoss: 1, TakeProfit: 2 };

/** Long-only P&L in basis points: (exit - entry) / entry * 10000. */
export function pnlBps(entryPrice, exitPrice) {
  const entry = BigInt(entryPrice);
  const exit = BigInt(exitPrice);
  if (entry <= 0n || exit <= 0n) throw new Error("prices must be > 0");
  return Number(((exit - entry) * 10000n) / entry);
}

/**
 * Evaluate one open position against the live price.
 * @param {{entryPrice: bigint|number, stopLossBps: number, takeProfitBps: number}} pos
 * @param {bigint|number} livePrice USD, 8 decimals
 * @returns {{action: 'hold'|'stop-loss'|'take-profit', pnlBps: number}}
 */
export function evaluatePosition(pos, livePrice) {
  const pnl = pnlBps(pos.entryPrice, livePrice);
  if (pnl <= -pos.stopLossBps) return { action: "stop-loss", pnlBps: pnl };
  if (pnl >= pos.takeProfitBps) return { action: "take-profit", pnlBps: pnl };
  return { action: "hold", pnlBps: pnl };
}

/**
 * Validate the rules before opening a position. Returns a list of
 * violations (empty = allowed).
 */
export function checkOpenRules({ sizeBps, stopLossBps, takeProfitBps, openCount }) {
  const v = [];
  if (sizeBps < HAQI_RULES.MIN_POSITION_BPS || sizeBps > HAQI_RULES.MAX_POSITION_BPS)
    v.push(`size ${sizeBps} bps outside ${HAQI_RULES.MIN_POSITION_BPS}-${HAQI_RULES.MAX_POSITION_BPS} bps (1-25% of paper capital)`);
  if (stopLossBps <= 0 || stopLossBps > HAQI_RULES.MAX_STOP_LOSS_BPS)
    v.push(`stop-loss ${stopLossBps} bps outside 1-${HAQI_RULES.MAX_STOP_LOSS_BPS} bps`);
  if (takeProfitBps <= 0 || takeProfitBps > HAQI_RULES.MAX_TAKE_PROFIT_BPS)
    v.push(`take-profit ${takeProfitBps} bps outside 1-${HAQI_RULES.MAX_TAKE_PROFIT_BPS} bps`);
  if (openCount >= HAQI_RULES.MAX_OPEN_POSITIONS)
    v.push(`already ${openCount} open positions (max ${HAQI_RULES.MAX_OPEN_POSITIONS})`);
  return v;
}

/** USD float -> 8-decimal BigInt, e.g. 0.08 -> 8_000_000n. */
export function priceToUsd8(usd) {
  return BigInt(Math.round(usd * 1e8));
}

/** 8-decimal BigInt -> USD float. */
export function usd8ToPrice(usd8) {
  return Number(usd8) / 1e8;
}

// Demo: evaluate a sample WHSK/USDT position against the live pool price.
if (import.meta.url === `file://${process.argv[1]}`) {
  const { fetchPoolPrices } = await import("./price-feed.mjs");
  const prices = await fetchPoolPrices();
  const whsk = prices.find((p) => p.pair === "WHSK/USDT");
  if (!whsk) throw new Error("WHSK/USDT pool price unavailable");
  const entry = priceToUsd8(whsk.priceUsd);
  // A sample position opened 10% below the live price, Haqi's rules.
  const sample = {
    entryPrice: (entry * 90n) / 100n,
    stopLossBps: HAQI_RULES.STOP_LOSS_BPS,
    takeProfitBps: HAQI_RULES.TAKE_PROFIT_BPS,
  };
  const verdict = evaluatePosition(sample, entry);
  console.log(
    JSON.stringify(
      {
        livePriceUsd: whsk.priceUsd,
        sampleEntryUsd: usd8ToPrice(sample.entryPrice),
        ...verdict,
        rules: HAQI_RULES,
      },
      null,
      2
    )
  );
}
