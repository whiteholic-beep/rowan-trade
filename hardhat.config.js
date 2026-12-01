require("@nomicfoundation/hardhat-ethers");
require("@nomicfoundation/hardhat-chai-matchers");

const fs = require("fs");
const path = require("path");

// Testnet-only deployer key, same pattern as the Hire Rowan / Rowan Stocks
// builds: a fresh key in .deployer.json (mode 600, gitignored). Never print it.
let PRIVATE_KEY = process.env.PRIVATE_KEY || "";
try {
  const f = path.join(__dirname, ".deployer.json");
  if (fs.existsSync(f)) {
    PRIVATE_KEY = JSON.parse(fs.readFileSync(f, "utf8")).privateKey || "";
  }
} catch (e) {
  // no deployer file yet — local network only
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "cancun",
    },
  },
  networks: {
    hardhat: {},
    // HSK Chain testnet (chain 133). RPC verified live 2026-11-23:
    // eth_chainId -> 0x85, eth_blockNumber advancing.
    hskTestnet: {
      url: "https://testnet.hsk.xyz",
      chainId: 133,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
    // HSK Chain mainnet (chain 177). Config only — mainnet deploy happens
    // at demo stage only, with Haqi's HSK, per the kickoff brief. NEVER
    // deploy to mainnet from this session.
    hskMainnet: {
      url: "https://mainnet.hsk.xyz",
      chainId: 177,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
};
