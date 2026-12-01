# Rowan Trade on HSK

**HSK Chain Horizon Seoul hackathon — Track 1: AI Agent Trading.**
An AI agent that paper-trades on HSKSwap inside strict risk rules —
stop-loss −20%, take-profit +50%, max 25% of paper capital per position,
max 10 open positions — with a live price board, positions + P&L board,
daily briefing, Ask Rowan Q&A, and a daily check-in streak.

- **Live demo:** https://whiteholic-beep.github.io/rowan-trade/
- **Hackathon:** HSK Chain Horizon Seoul on DoraHacks — submit by
  **Dec 3, 2026 11:00 WIB**, Demo Day Dec 5 in Seoul
- **Built:** Nov 23, 2026, during the hackathon period (Nov 20 – Dec 3, 2026),
  by Haqi (`whiteholic`) together with his AI agent Rowan. The builder has
  no IT background — the agent did the building, which is the point: an AI
  agent does the work, not just answers.
- **Spend:** paper trades only. No real funds ever move through the
  contract; the only real money spent was ~$0.04 of HSK gas for the
  mainnet deploy.

## Contracts (deployed + source-verified)

The same contract address on both chains (same deployer, same nonce).

| Network | Address | Explorer | Deploy tx |
|---|---|---|---|
| **HSK mainnet** (chain 177) | `0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358` | [Blockscout](https://hsk.blockscout.com/address/0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358) | [`0x7f4dc48b…`](https://hsk.blockscout.com/tx/0x7f4dc48b0b2f869d22b3ec05e1d1645b18a61d77083d5f305e8c8ab2706c07b1) |
| HSK testnet (chain 133) | `0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358` | [Blockscout](https://testnet-explorer.hskchain.net/address/0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358) | [`0xd952acb2…`](https://testnet-explorer.hskchain.net/tx/0xd952acb223943d01db0164ab2aca55a8fa5fe4e3dec9c60326d0d4dffeb6da9d) |

**Mainnet deploy (Dec 1, 2026):** block 30896284, 932,995 gas,
0.4671 HSK @ 500.001 gwei. Source verified on Blockscout (partial match —
normal for flattened source). The contract is required to be on mainnet
for demo eligibility and prize claims.

**Mainnet interaction tests (Dec 1, 2026, all confirmed on-chain):**

| Test | Result | Tx |
|---|---|---|
| `checkIn()` | streak 1, total 1 | [`0x409c6fcf…`](https://hsk.blockscout.com/tx/0x409c6fcfa99eb05d77c27fd11229a74c391b5f7955af4f2a42e1dd677182927d) |
| `openPosition("NVDA", $157.50, 1000, 2000, 5000)` | position id 0, open | [`0xb6f44be6…`](https://hsk.blockscout.com/tx/0xb6f44be626363cdf69dcc89627831f1eee6ba1c25aba9fa811ace9b26eba1132) |
| `closePosition(0, $160.00, Manual)` | closed, P&L +158 bps | [`0xb6fd84c1…`](https://hsk.blockscout.com/tx/0xb6fd84c149ad9bfddebeead7f04d4e1b5fefc0eb42783c2824b4d033559ee7cc) |

## What it does

Retail traders can't watch the market 24/7 and often trade without
disciplined risk rules. Rowan Trade is an agent that watches the live
HSKSwap price, writes a plain-language daily briefing, answers questions
from live market data, and paper-trades with hard rules: stop-loss −20%,
take-profit +50%, max 25% per position, max 10 open positions. Every
position, close reason (manual / stop-loss / take-profit) and P&L is
recorded on-chain, and a daily check-in builds a streak.

## How it works

- **Price:** the frontend and `scripts/price-feed.mjs` read `slot0()` from
  the WHSK/USDT HSKSwap pool (fee 0.05%) and decode `sqrtPriceX96` into a
  USD price. HSKSwap's QuoterV2 reverts on testnet, so the feed reads
  `slot0()` directly — verified on-chain. The testnet pool price ($78.24)
  is real for that pool but is **not** the mainnet HSK price (~$0.08);
  testnet pools are seeded with arbitrary ratios and play tokens, and the
  board says so.
- **Paper trades:** `openPosition(symbol, entryPrice, sizeBps, stopLossBps,
  takeProfitBps)` logs a position with the live price as entry. Caps are
  enforced on-chain (size 1–25%, SL 1–50%, TP 1–200%, max 10 open).
  `closePosition(id, exitPrice, reason)` records P&L in basis points
  (long-only). The frontend's **Run agent check** evaluates every open
  position against the live price and closes stop-loss / take-profit hits,
  recording the reason on-chain.
- **Check-in:** `checkIn()` once per UTC day, streak + total, free except gas.
- **Ask Rowan:** fetches live data on demand; shows a loading state, then an
  answer from real numbers — or an honest error with a Retry button. It
  never invents a price.
- **Briefing:** computed only from fetched numbers (price, tick, block).
  If the feed is down, the briefing says it is paused.

## Contract

`contracts/RowanTrade.sol` (Solidity 0.8.24, optimizer 200, EVM cancun,
MIT). No owner, no admin, no withdraw, no pause, no upgrade, no fees,
no real funds. Events: `PositionOpened`, `PositionClosed`, `CheckedIn`.
Functions: `openPosition`, `closePosition`, `checkIn`, `getPosition`,
`getOpenPositions`, `pnlBpsFor`. Prices are USD with 8 decimals.
`RowanTrade.flattened.sol` is the exact flattened source that was
verified on Blockscout.

## Layout

```
index.html / app.js / config.js   frontend served by GitHub Pages
contracts/RowanTrade.sol          paper-trade registry + daily check-in streak
test/RowanTrade.test.js           15 Hardhat tests
test/paper-engine.test.mjs        5 node:test engine tests
scripts/price-feed.mjs            live WHSK price from HSKSwap pool slot0
scripts/paper-engine.mjs          rules engine (pnlBps, evaluatePosition, --demo)
scripts/deploy.js                 testnet deploy (refuses chainId != 133,
                                  aborts below 0.005 tHSK)
scripts/deploy-mainnet.js         mainnet deploy (refuses chainId != 177,
                                  aborts below 1.5 HSK)
scripts/test-mainnet.js           mainnet interaction tests (checkIn, open, close)
deployments/                      deploy records (testnet + mainnet + mainnet tests)
hardhat.config.js                 hskTestnet (133) + hskMainnet (177)
demo-walkthrough.mp4              85-second demo walkthrough
DEPLOY_NOTES.md                   chain, faucet, HSKSwap addresses, verification
MAINNET_DEPLOY_CHECKLIST.md       mainnet deploy checklist + results
SUBMIT_PACKAGE.md                 DoraHacks submission fields (copy-paste ready)
```

## Run

```bash
npm install
npm test            # 15 Hardhat contract tests
npm run engine:test # 5 paper-engine tests
npm run prices      # live WHSK/USDT price from the testnet pool
npm run deploy:testnet   # deploys RowanTrade on HSK testnet (needs >= 0.005 tHSK)
npm run deploy:mainnet   # deploys RowanTrade on HSK mainnet (needs >= 1.5 HSK)
```

Tests: 15 Hardhat + 5 node:test, all passing (Nov 23, 2026).

## Docs

- `DEPLOY_NOTES.md` — chain details, faucet notes, verified HSKSwap
  addresses and pools, source-verification method, contract reference.
- `MAINNET_DEPLOY_CHECKLIST.md` — mainnet gas math (measured from the
  official RPC), deploy checklist, and the recorded results.
- `SUBMIT_PACKAGE.md` — the DoraHacks submission fields, copy-paste ready.
