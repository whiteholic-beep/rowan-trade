import test from "node:test";
import assert from "node:assert/strict";
import {
  HAQI_RULES,
  pnlBps,
  evaluatePosition,
  checkOpenRules,
  priceToUsd8,
  usd8ToPrice,
} from "../scripts/paper-engine.mjs";

test("pnlBps: stop-loss -20% is -2000, take-profit +50% is +5000", () => {
  assert.equal(pnlBps(priceToUsd8(1.0), priceToUsd8(0.8)), -2000);
  assert.equal(pnlBps(priceToUsd8(1.0), priceToUsd8(1.5)), 5000);
  assert.equal(pnlBps(priceToUsd8(2.0), priceToUsd8(2.0)), 0);
  assert.equal(pnlBps(priceToUsd8(0.08), priceToUsd8(0.064)), -2000);
});

test("pnlBps throws on zero prices", () => {
  assert.throws(() => pnlBps(0n, 100n), /prices must be > 0/);
  assert.throws(() => pnlBps(100n, 0n), /prices must be > 0/);
});

test("evaluatePosition: hold between the rules, stop-loss at -20%, take-profit at +50%", () => {
  const pos = {
    entryPrice: priceToUsd8(1.0),
    stopLossBps: HAQI_RULES.STOP_LOSS_BPS,
    takeProfitBps: HAQI_RULES.TAKE_PROFIT_BPS,
  };
  assert.deepEqual(evaluatePosition(pos, priceToUsd8(1.1)), { action: "hold", pnlBps: 1000 });
  assert.deepEqual(evaluatePosition(pos, priceToUsd8(0.9)), { action: "hold", pnlBps: -1000 });
  assert.deepEqual(evaluatePosition(pos, priceToUsd8(0.8)), { action: "stop-loss", pnlBps: -2000 });
  assert.deepEqual(evaluatePosition(pos, priceToUsd8(0.7)), { action: "stop-loss", pnlBps: -3000 });
  assert.deepEqual(evaluatePosition(pos, priceToUsd8(1.5)), { action: "take-profit", pnlBps: 5000 });
  assert.deepEqual(evaluatePosition(pos, priceToUsd8(2.0)), { action: "take-profit", pnlBps: 10000 });
});

test("checkOpenRules: Haqi's defaults pass, violations are named", () => {
  const ok = { sizeBps: 2500, stopLossBps: 2000, takeProfitBps: 5000, openCount: 0 };
  assert.deepEqual(checkOpenRules(ok), []);
  const bad = checkOpenRules({ sizeBps: 2501, stopLossBps: 0, takeProfitBps: 99999, openCount: 10 });
  assert.equal(bad.length, 4);
  assert.match(bad.join(" "), /size 2501/);
  assert.match(bad.join(" "), /stop-loss 0/);
  assert.match(bad.join(" "), /take-profit 99999/);
  assert.match(bad.join(" "), /10 open positions/);
});

test("price helpers round-trip", () => {
  assert.equal(priceToUsd8(0.08), 8000000n);
  assert.equal(usd8ToPrice(8000000n), 0.08);
});
