// Deploy RowanTrade to HSK Chain MAINNET (chain 177) — MAINNET ONLY.
// Same contract, same compiler settings as the testnet deploy (which used
// 932,995 gas). The deployer key comes from .deployer.json (gitignored,
// mode 600). NEVER run this without Haqi's go-ahead AND mainnet HSK in the
// deployer wallet: send 1.5 HSK to the deployer address first (see
// MAINNET_DEPLOY_CHECKLIST.md for the exact gas math — deploy is ~0.47 HSK
// at the 500 gwei gas price measured 2026-11-26, 1.5 HSK covers a 3x gas
// spike plus test interactions).
// Aborts unless chainId is 177 and balance is >= 1.5 HSK.
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const MIN_BALANCE = ethers.parseEther("1.5"); // deploy (~0.47) + 3x spike margin + test txs

async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);
  const network = await ethers.provider.getNetwork();
  const feeData = await ethers.provider.getFeeData();
  const gasPrice = feeData.gasPrice;
  console.log("network chainId:", network.chainId.toString());
  console.log("deployer:", deployer.address);
  console.log("balance:", ethers.formatEther(balance), "HSK");
  console.log("gasPrice:", gasPrice ? (Number(gasPrice) / 1e9).toFixed(3) + " gwei" : "n/a");
  if (network.chainId !== 177n) {
    throw new Error(`Refusing to deploy: chainId is ${network.chainId}, expected 177 (HSK mainnet)`);
  }
  if (balance < MIN_BALANCE) {
    throw new Error(
      `Deployer holds only ${ethers.formatEther(balance)} HSK (need >= 1.5). ` +
        `Send 1.5 HSK on HSK Chain mainnet to ${deployer.address} first, then re-run.`
    );
  }

  const Trade = await ethers.getContractFactory("RowanTrade");
  const trade = await Trade.deploy();
  await trade.waitForDeployment();
  const address = await trade.getAddress();
  const receipt = await trade.deploymentTransaction().wait();
  console.log("RowanTrade deployed (mainnet):", address);
  console.log("tx:", receipt.hash, "| gas used:", receipt.gasUsed.toString());
  console.log("explorer: https://hsk.blockscout.com/address/" + address);

  const out = {
    network: "hskMainnet",
    chainId: 177,
    contract: "RowanTrade",
    address,
    deployer: deployer.address,
    txHash: receipt.hash,
    gasUsed: receipt.gasUsed.toString(),
    deployedAt: new Date().toISOString(),
  };
  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "hskMainnet.json"), JSON.stringify(out, null, 2) + "\n");
  console.log("wrote deployments/hskMainnet.json");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exitCode = 1;
});
