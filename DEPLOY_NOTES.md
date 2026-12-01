# Rowan Trade on HSK — deploy & verification notes

Built 2026-11-23. Everything below was verified live on that date; re-check
before the Dec 3 deadline, especially the DoraHacks entry count and the
faucet (both can change).

## 1. Chain — verified live

| Item | Value | How verified |
|---|---|---|
| Testnet RPC | `https://testnet.hsk.xyz` | `eth_chainId` → `0x85` (133), `eth_blockNumber` advancing (block 36,108,031 at last check) |
| Mainnet RPC | `https://mainnet.hsk.xyz` | `eth_chainId` → `0xb1` (177) |
| Testnet gas price | 1 gwei | `eth_gasPrice` → `0x3baa0c40` |
| Testnet explorer | https://testnet-explorer.hskchain.net | Blockscout; its `/api` answers (see §5) |
| Testnet deploy cost | ~1.6M gas ≈ 0.0016 tHSK | Hardhat estimate at 1 gwei |

## 2. Faucet — BLOCKED for headless claiming

- Official faucet: https://hsk.xyz/faucet → redirects to
  https://hskchain.net/faucet.
- Drip API: `POST https://faucet-api.hashkeychain.net/api/faucet/drip`.
  Requires (a) a **reCAPTCHA v2 token** and (b) an **`X-Signature` HMAC
  header**. A no-captcha POST returns 401 "Missing X-Signature header".
  The faucet page says once per 24h.
- The build session did **not** extract or use the HMAC secret visible in
  the faucet's public envs.js, and cannot solve reCAPTCHA headlessly.
- Thirdweb universal faucet (https://thirdweb.com/hashkey-chain-testnet,
  0.01 tHSK per its guide) needs a connected wallet in a browser.
  Chainlink faucet has no HSK testnet page (404).
- **Haqi must claim in his browser** (see README) and send ≥0.005 tHSK to
  the deployer. A parent-agent browser task could also do the claim if
  Haqi prefers.

## 3. HSKSwap testnet addresses — verified live

Source: official `@hskswap/sdk-core@1.0.3` (`HASHKEY_TESTNET_ADDRESSES`),
cross-checked on-chain with `eth_getCode` (every address below has code)
and with `token0()` / `token1()` / `slot0()` on the pools.

| Contract | Address |
|---|---|
| V3 Factory | `0x2dC2c21D1049F786C535bF9d45F999dB5474f3A0` |
| QuoterV2 | `0x73820d9eE5Bf1BfcD429580320FC7A374E8fa1cC` |
| SwapRouter02 | `0xa6914E66690c6794244B5f66a09eAEbf66254237` |
| NonfungiblePositionManager | `0x73dEc6bfa6751509b08480bd97f54b874E3b20e8` |
| Multicall | `0x47F625Ec29637445AA1570d7008Cf78692CdA096` |
| TickLens | `0x73942976823088508a2C6c8055DF71107DB1d8db` |
| V3Migrator | `0x59fF56C0c051C281d56524bf39FC737f6b566258` |
| WHSK (testnet) | `0xCA8aAceEC5Db1e91B9Ed3a344bA026c4a2B3ebF6` (18 decimals) |

Mainnet addresses from the same SDK source match the earlier sentinel
research exactly (factory 0x972cA9…, quoter 0x603f70…, router 0x2c16f7…,
WHSK 0xB210D2…) — which is why the testnet map is trusted.

### Pools — verified live via the testnet subgraph
(`https://graphnode-testnet.hashkeychain.net/subgraphs/name/uniswap-v3/hsk-test`)
+ on-chain `token0()`/`token1()`/`slot0()`:

| Pool | Address | Fee | Token0 | Token1 | Liquidity | Price |
|---|---|---|---|---|---|---|
| WHSK/USDT | `0xff2b7e501c870980bf5641b4a70d0f9fb0f6f6ab` | 500 (0.05%) | testnet USDT `0x98b6173a8b7dfc52ce8bc88f1184a918a1ccaa4f` (18 dec, symbol "USDT") | WHSK | ~4.36e21 | **$78.24** (tick −43,600, block 36,108,031) |
| WHSK/USDC | `0xfa887000c2d191aa5103a847b514ab0037eaea26` | 10000 (1%) | `0x93f960a8dab5a541e93e6ddacd54f49a1750de81` | WHSK | ~1.78e13 | ~$0 (tick 335,943) — **thin test pool, never quoted** |

- The subgraph reports TVL $0 for all pools (stale/unreliable) — never quote TVL.
- **The $78.24 testnet price is real for that pool but is NOT the mainnet
  HSK price** (~$0.08 on mainnet). Testnet pools are seeded with arbitrary
  ratios and play tokens. The board labels it as the testnet pool price.
- Tick math cross-check: tick −43,600 → 1.0001^−43600 = 0.01278 WHSK per
  USDT → 1 WHSK = 78.24 USDT. Matches the `sqrtPriceX96` decode exactly.
- **QuoterV2 is broken on testnet from here**: `quoteExactInputSingle`
  (both directions, 1 USDT / 1 WHSK) reverts with "execution reverted" and
  no revert data. The price feed therefore reads `slot0()` directly, which
  is verified — no swap simulation is needed for paper trades.

## 4. Deployer (testnet-only)

- Address: `0x2c4739cf4EFad9f356f85426eEDE0Ae1170996FF`
- Key: `~/workspace/hackathon/hsk-chain-horizon/.deployer.json` (mode 600,
  gitignored — **never print**).
- Balance: **0 tHSK** (checked 2026-11-23 via `eth_getBalance` and the
  deploy script). Deploy needs ≥0.005 tHSK.
- Deploy script (`scripts/deploy.js`) refuses any chainId ≠ 133 and aborts
  below 0.005 tHSK — verified by running it (clean abort, correct message).

## 5. Source verification — Etherscan v2 NOT supported; Blockscout IS

- Etherscan v2 API (`api.etherscan.io/v2/api`, chainid 133) returns:
  `"Missing or unsupported chainid parameter … see
  https://api.etherscan.io/v2/chainlist"`. **HSK is not on Etherscan v2.**
- The testnet explorer is **Blockscout** and its API works: `GET
  https://testnet-explorer.hskchain.net/api?module=contract&action=getsourcecode&address=<addr>`
  returned the verified HSKSwap factory source (HTTP 200).
- After deploy, verify via the Blockscout API:
  `POST /api?module=contract&action=verify` with `sourceCode` (flattened),
  `contractName`, `compilerVersion` (v0.8.24+commit.e11b9ed9), `optimizationUsed`
  (1), `runs` (200), `evmVersion` (cancun), `licenseType` (3 = MIT).
  Flatten with `npx hardhat flatten` (no constructor args — the contract
  has no constructor parameters). Fallback: the explorer's web verify form.

## 6. Contract

`contracts/RowanTrade.sol` — paper-trade registry + daily check-in streak.
`openPosition(symbol, entryPrice, sizeBps, stopLossBps, takeProfitBps)`
(entry USD 8 decimals; size 100–2500 bps; SL 1–5000 bps; TP 1–20000 bps;
max 10 open/trader); `closePosition(id, exitPrice, reason)` with
Manual/StopLoss/TakeProfit; `checkIn()` once per UTC day with streak.
No owner/admin/withdraw/pause/upgrade/fees; no real funds. Long-only P&L
in bps computed on-chain.

Two compile fixes (both "Stack too deep" without via-IR): struct-literal
assignment → field-by-field storage assignment; public struct-mapping
getter → private mapping + `getPosition()` returning the struct.

Tests: 15 Hardhat (`test/RowanTrade.test.js`) + 5 node:test
(`test/paper-engine.test.mjs`) — all passing 2026-11-23.

## 7. Remaining before submission

1. **Haqi: faucet claim + send ≥0.005 tHSK** to
   `0x2c4739cf4EFad9f356f85426eEDE0Ae1170996FF`.
2. `npm run deploy:testnet` → record address in `deployments/hskTestnet.json`,
   fill `CONFIG.contractAddress` in `frontend/config.js`.
3. Verify source via the Blockscout API (§5); confirm on the explorer page.
4. Publish the frontend as a public artifact link (needs Haqi's go-ahead,
   same as Rowan Stocks) and record a short demo walkthrough.
5. **Haqi: DoraHacks registration** (his own login) + submit by
   Dec 3, 2026 11:00 WIB. Mainnet deploy only at demo stage (~$1–2 HSK gas,
   Haqi sends HSK then) — winners must deploy on mainnet to claim.
