// Mainnet interaction tests for RowanTrade (HSK Chain mainnet, chain 177).
// Runs the checklist §2 tests from the deployer wallet:
//   1. checkIn() — daily streak
//   2. openPosition("NVDA", $157.50, 1000, 2000, 5000) — Haqi's -20% / +50% rules
//   3. closePosition(id, $160.00, Manual) — manual close
// Entry/exit prices are USD with 8 decimals (NVDA $157.50 live 2026-12-01,
// Finnhub). Writes tx hashes to deployments/hskMainnet-tests.json.
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const CONTRACT = "0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358";
const NVDA_ENTRY = 15750000000n; // $157.50 * 1e8
const NVDA_EXIT = 16000000000n; // $160.00 * 1e8

async function main() {
  const [deployer] = await ethers.getSigners();
  const trade = await ethers.getContractAt("RowanTrade", CONTRACT);
  const out = { contract: CONTRACT, deployer: deployer.address, network: "hskMainnet" };

  console.log("deployer:", deployer.address);

  // 1. checkIn
  const tx1 = await trade.checkIn();
  const r1 = await tx1.wait();
  console.log("checkIn tx:", r1.hash, "| status:", r1.status);
  out.checkInTx = r1.hash;
  out.streak = (await trade.checkInStreak(deployer.address)).toString();
  out.totalCheckIns = (await trade.totalCheckIns(deployer.address)).toString();
  console.log("streak:", out.streak, "| totalCheckIns:", out.totalCheckIns);

  // 2. openPosition NVDA, size 1000 bps (10%), SL 2000 (-20%), TP 5000 (+50%)
  const tx2 = await trade.openPosition("NVDA", NVDA_ENTRY, 1000, 2000, 5000);
  const r2 = await tx2.wait();
  console.log("openPosition tx:", r2.hash, "| status:", r2.status);
  out.openPositionTx = r2.hash;
  const count = await trade.positionCount();
  const id = count - 1n;
  out.positionId = id.toString();
  const pos = await trade.getPosition(id);
  console.log("position id:", id.toString(), "| symbol:", pos.symbol, "| open:", pos.open);
  out.openPosition = {
    id: id.toString(),
    symbol: pos.symbol,
    entryPrice: pos.entryPrice.toString(),
    sizeBps: pos.sizeBps.toString(),
    stopLossBps: pos.stopLossBps.toString(),
    takeProfitBps: pos.takeProfitBps.toString(),
    open: pos.open,
  };

  // 3. closePosition (Manual = 0) at $160.00
  const tx3 = await trade.closePosition(id, NVDA_EXIT, 0);
  const r3 = await tx3.wait();
  console.log("closePosition tx:", r3.hash, "| status:", r3.status);
  out.closePositionTx = r3.hash;
  const closed = await trade.getPosition(id);
  console.log("after close — open:", closed.open, "| pnlBps:", closed.pnlBps.toString(), "| closeReason:", closed.closeReason.toString());
  out.closedPosition = {
    open: closed.open,
    exitPrice: closed.exitPrice.toString(),
    closeReason: closed.closeReason.toString(),
    pnlBps: closed.pnlBps.toString(),
  };
  out.openPositionsAfter = (await trade.getOpenPositions(deployer.address)).map(String);

  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "hskMainnet-tests.json"), JSON.stringify(out, null, 2) + "\n");
  console.log("wrote deployments/hskMainnet-tests.json");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exitCode = 1;
});
