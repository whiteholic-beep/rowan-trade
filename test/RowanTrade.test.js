const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

// Prices are USD with 8 decimals: $1.00 -> 100_000_000n.
const price = (usd) => BigInt(Math.round(usd * 1e8));

describe("RowanTrade", function () {
  let trade, owner, other;

  // Haqi's rules: stop-loss -20% (2000 bps), take-profit +50% (5000 bps),
  // max 25% of paper capital per position (2500 bps).
  const ENTRY = price(1.0);
  const SIZE = 2500;
  const SL = 2000;
  const TP = 5000;

  async function open(owner_, entry = ENTRY) {
    const tx = await trade.connect(owner_).openPosition("WHSK/USDT", entry, SIZE, SL, TP);
    const receipt = await tx.wait();
    const ev = receipt.logs.find((l) => {
      try {
        return trade.interface.parseLog(l).name === "PositionOpened";
      } catch {
        return false;
      }
    });
    return trade.interface.parseLog(ev).args.id;
  }

  beforeEach(async function () {
    [owner, other] = await ethers.getSigners();
    trade = await ethers.deployContract("RowanTrade");
  });

  describe("openPosition", function () {
    it("opens a position with Haqi's rules and emits PositionOpened", async function () {
      await expect(trade.openPosition("WHSK/USDT", ENTRY, SIZE, SL, TP))
        .to.emit(trade, "PositionOpened")
        .withArgs(0, owner.address, "WHSK/USDT", ENTRY, SIZE, SL, TP);
      const p = await trade.getPosition(0);
      expect(p.open).to.equal(true);
      expect(p.trader).to.equal(owner.address);
      expect(p.sizeBps).to.equal(SIZE);
      expect(await trade.positionCount()).to.equal(1);
      expect(await trade.getOpenPositions(owner.address)).to.deep.equal([0n]);
    });

    it("rejects a zero entry price", async function () {
      await expect(
        trade.openPosition("WHSK/USDT", 0, SIZE, SL, TP)
      ).to.be.revertedWithCustomError(trade, "BadPrice");
    });

    it("rejects an empty symbol", async function () {
      await expect(
        trade.openPosition("", ENTRY, SIZE, SL, TP)
      ).to.be.revertedWithCustomError(trade, "EmptySymbol");
    });

    it("rejects size above the 25% position cap", async function () {
      await expect(
        trade.openPosition("WHSK/USDT", ENTRY, 2501, SL, TP)
      ).to.be.revertedWithCustomError(trade, "BadSize");
      await expect(
        trade.openPosition("WHSK/USDT", ENTRY, 99, SL, TP)
      ).to.be.revertedWithCustomError(trade, "BadSize");
    });

    it("rejects stop-loss above 50%", async function () {
      await expect(
        trade.openPosition("WHSK/USDT", ENTRY, SIZE, 5001, TP)
      ).to.be.revertedWithCustomError(trade, "BadStopLoss");
    });

    it("rejects take-profit above 200%", async function () {
      await expect(
        trade.openPosition("WHSK/USDT", ENTRY, SIZE, SL, 20001)
      ).to.be.revertedWithCustomError(trade, "BadTakeProfit");
    });

    it("rejects an 11th open position", async function () {
      for (let i = 0; i < 10; i++) await open(owner);
      await expect(
        trade.openPosition("WHSK/USDT", ENTRY, SIZE, SL, TP)
      ).to.be.revertedWithCustomError(trade, "TooManyOpenPositions");
    });
  });

  describe("closePosition + P&L math", function () {
    it("stop-loss at -20% records -2000 bps", async function () {
      const id = await open(owner);
      await expect(trade.closePosition(id, price(0.8), 1)) // StopLoss
        .to.emit(trade, "PositionClosed")
        .withArgs(id, owner.address, price(0.8), 1, -2000);
      const p = await trade.getPosition(id);
      expect(p.open).to.equal(false);
      expect(p.pnlBps).to.equal(-2000);
      expect(p.closeReason).to.equal(1);
      expect(await trade.getOpenPositions(owner.address)).to.deep.equal([]);
    });

    it("take-profit at +50% records +5000 bps", async function () {
      const id = await open(owner);
      await trade.closePosition(id, price(1.5), 2); // TakeProfit
      expect((await trade.getPosition(id)).pnlBps).to.equal(5000);
    });

    it("manual close at a loss records negative P&L", async function () {
      const id = await open(owner);
      await trade.closePosition(id, price(0.9), 0); // Manual
      expect((await trade.getPosition(id)).pnlBps).to.equal(-1000);
    });

    it("rejects closing someone else's position", async function () {
      const id = await open(owner);
      await expect(
        trade.connect(other).closePosition(id, price(1.0), 0)
      ).to.be.revertedWithCustomError(trade, "NotYourPosition");
    });

    it("rejects closing twice", async function () {
      const id = await open(owner);
      await trade.closePosition(id, price(1.0), 0);
      await expect(
        trade.closePosition(id, price(1.0), 0)
      ).to.be.revertedWithCustomError(trade, "PositionNotOpen");
    });

    it("pnlBpsFor matches the close math", async function () {
      expect(await trade.pnlBpsFor(price(1.0), price(0.8))).to.equal(-2000);
      expect(await trade.pnlBpsFor(price(1.0), price(1.5))).to.equal(5000);
      expect(await trade.pnlBpsFor(price(2.0), price(2.0))).to.equal(0);
    });
  });

  describe("checkIn", function () {
    it("builds a streak across consecutive UTC days", async function () {
      await trade.checkIn();
      expect(await trade.checkInStreak(owner.address)).to.equal(1);
      await expect(trade.checkIn()).to.be.revertedWithCustomError(
        trade,
        "AlreadyCheckedInToday"
      );
      await time.increase(1 * 24 * 3600);
      await trade.checkIn();
      expect(await trade.checkInStreak(owner.address)).to.equal(2);
      expect(await trade.totalCheckIns(owner.address)).to.equal(2);
    });

    it("resets the streak after a missed day", async function () {
      await trade.checkIn();
      await time.increase(3 * 24 * 3600);
      await trade.checkIn();
      expect(await trade.checkInStreak(owner.address)).to.equal(1);
    });
  });
});
