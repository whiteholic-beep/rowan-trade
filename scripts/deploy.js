// Deploy RowanTrade to HSK Chain testnet (chain 133) — TESTNET ONLY.
// The deployer key comes from .deployer.json (gitignored, mode 600).
// Aborts if the deployer holds less than 0.005 tHSK: claim testnet HSK at
// https://hskchain.net/faucet (wallet connect + reCAPTCHA, once per 24h)
// and send it to the deployer address first.
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const MIN_BALANCE = ethers.parseEther("0.005"); // ~3x a ~0.0016 tHSK deploy

async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);
  const network = await ethers.provider.getNetwork();
  console.log("network chainId:", network.chainId.toString());
  console.log("deployer:", deployer.address);
  console.log("balance:", ethers.formatEther(balance), "tHSK");
  if (network.chainId !== 133n) {
    throw new Error(`Refusing to deploy: chainId is ${network.chainId}, expected 133 (HSK testnet)`);
  }
  if (balance < MIN_BALANCE) {
    throw new Error(
      `Deployer holds only ${ethers.formatEther(balance)} tHSK (need >= 0.005). ` +
        `Claim testnet HSK at https://hskchain.net/faucet (wallet connect + reCAPTCHA, once per 24h) ` +
        `and send it to ${deployer.address}, then re-run.`
    );
  }

  const Trade = await ethers.getContractFactory("RowanTrade");
  const trade = await Trade.deploy();
  await trade.waitForDeployment();
  const address = await trade.getAddress();
  const receipt = await trade.deploymentTransaction().wait();
  console.log("RowanTrade deployed:", address);
  console.log("tx:", receipt.hash, "| gas used:", receipt.gasUsed.toString());

  const out = {
    network: "hskTestnet",
    chainId: 133,
    contract: "RowanTrade",
    address,
    deployer: deployer.address,
    txHash: receipt.hash,
    deployedAt: new Date().toISOString(),
  };
  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "hskTestnet.json"), JSON.stringify(out, null, 2) + "\n");
  console.log("wrote deployments/hskTestnet.json");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exitCode = 1;
});
