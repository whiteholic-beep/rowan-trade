// Live HSKSwap pool prices on HSK Chain testnet (chain 133).
// Reads Uniswap V3 slot0() straight from the public RPC — no API key, no
// fabricated numbers. If the RPC or a pool fails, this exits non-zero with
// a clear error instead of inventing a price.
import { ethers } from "ethers";

export const HSK_TESTNET_RPC = "https://testnet.hsk.xyz";

// Pool addresses verified 2026-11-23:
// - Factory/quoter/router from @hskswap/sdk-core@1.0.3 (HASHKEY_TESTNET_ADDRESSES),
//   cross-checked on-chain with eth_getCode.
// - Pool ids from the live testnet subgraph
//   (graphnode-testnet.hashkeychain.net/subgraphs/name/uniswap-v3/hsk-test),
//   cross-checked on-chain with token0()/token1()/slot0().
export const POOLS = [
  {
    pair: "WHSK/USDT",
    pool: "0xff2b7e501c870980bf5641b4a70d0f9fb0f6f6ab",
    token0: { symbol: "USDT", address: "0x98b6173a8b7dfc52ce8bc88f1184a918a1ccaa4f", decimals: 18 },
    token1: { symbol: "WHSK", address: "0xCA8aAceEC5Db1e91B9Ed3a344bA026c4a2B3ebF6", decimals: 18 },
    feeTier: 500,
    reliable: true,
  },
  {
    // Thin test pool (liquidity ~1.8e13 vs 4.4e21 on the USDT pool): its tick
    // implies ~$0 per WHSK, i.e. no real market. Kept for reference only;
    // the board quotes WHSK/USDT.
    pair: "WHSK/USDC",
    pool: "0xfa887000c2d191aa5103a847b514ab0037eaea26",
    token0: { symbol: "USDC", address: "0x93f960a8dab5a541e93e6ddacd54f49a1750de81", decimals: 18 },
    token1: { symbol: "WHSK", address: "0xCA8aAceEC5Db1e91B9Ed3a344bA026c4a2B3ebF6", decimals: 18 },
    feeTier: 10000,
    reliable: false,
  },
];

const POOL_ABI = [
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)",
  "function liquidity() view returns (uint128)",
];

const Q96 = 2n ** 96n;
const Q192 = 2n ** 192n;

/**
 * WHSK price in token0 units, from sqrtPriceX96.
 * Both tokens are 18 decimals, so price = 2^192 / sqrtPriceX96^2
 * (token0 per token1), scaled to 8 decimals for the registry.
 */
export function priceFromSqrtPriceX96(sqrtPriceX96) {
  const x = BigInt(sqrtPriceX96);
  if (x === 0n) throw new Error("sqrtPriceX96 is zero");
  const priceUsd8 = (Q192 * 100000000n) / (x * x);
  return { priceUsd8, priceUsd: Number(priceUsd8) / 1e8 };
}

export async function fetchPoolPrices(rpcUrl = HSK_TESTNET_RPC) {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const blockNumber = await provider.getBlockNumber();
  const out = [];
  for (const p of POOLS) {
    const pool = new ethers.Contract(p.pool, POOL_ABI, provider);
    const [slot0, liquidity] = await Promise.all([pool.slot0(), pool.liquidity()]);
    const { priceUsd8, priceUsd } = priceFromSqrtPriceX96(slot0.sqrtPriceX96);
    out.push({
      pair: p.pair,
      pool: p.pool,
      feeTier: p.feeTier,
      reliable: p.reliable,
      priceUsd,
      priceUsd8: priceUsd8.toString(),
      tick: Number(slot0.tick),
      liquidity: liquidity.toString(),
      unlocked: slot0.unlocked,
      blockNumber,
    });
  }
  return out;
}

/** The board quotes the reliable pool only (WHSK/USDT). */
export async function fetchBoardPrice(rpcUrl = HSK_TESTNET_RPC) {
  const prices = await fetchPoolPrices(rpcUrl);
  const primary = prices.find((p) => p.reliable);
  if (!primary) throw new Error("no reliable pool price available");
  return primary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const prices = await fetchPoolPrices();
    console.log(JSON.stringify({ rpc: HSK_TESTNET_RPC, prices }, null, 2));
  } catch (err) {
    console.error("LIVE PRICE FEED FAILED:", err.message);
    console.error("No prices are shown — the feed is down, not zero.");
    process.exit(1);
  }
}
