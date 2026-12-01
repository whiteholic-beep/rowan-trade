// Sources flattened with hardhat v2.26.3 https://hardhat.org

// SPDX-License-Identifier: MIT

// File contracts/RowanTrade.sol

// Original license: SPDX_License_Identifier: MIT
pragma solidity 0.8.24;

/// @title RowanTrade — paper-trade registry for the Rowan Trade on HSK agent
/// @notice Built for the HSK Chain Horizon Seoul hackathon, Track 1: AI Agent Trading.
///         PAPER TRADES ONLY. No real funds ever move through this contract:
///         positions are logged with the live HSKSwap pool price at open/close
///         time, and the agent enforces stop-loss (-20%) / take-profit (+50%)
///         and position caps off-chain against live pool prices, then records
///         the close on-chain with its reason. Prices are USD with 8 decimals
///         (e.g. $0.08 -> 8_000_000), long-only.
///         No owner, no admin, no pause, no upgrade, no withdraw, no fees.
///         Deployed on HSK Chain testnet only (chain 133) for the demo.
contract RowanTrade {
    enum CloseReason {
        Manual,
        StopLoss,
        TakeProfit
    }

    struct Position {
        uint256 id;
        address trader;
        string symbol;
        uint256 entryPrice; // USD, 8 decimals
        uint256 sizeBps; // share of paper capital, 100..2500 (1%..25%)
        uint256 stopLossBps; // e.g. 2000 = -20%
        uint256 takeProfitBps; // e.g. 5000 = +50%
        uint256 openedAt;
        bool open;
        uint256 exitPrice; // USD, 8 decimals
        CloseReason closeReason;
        uint256 closedAt;
        int256 pnlBps; // signed, basis points of the position
    }

    uint256 public constant MAX_OPEN_POSITIONS = 10;
    uint256 public constant MAX_POSITION_BPS = 2500; // 25% of paper capital
    uint256 public constant MIN_POSITION_BPS = 100; // 1%
    uint256 public constant MAX_STOP_LOSS_BPS = 5000; // 50%
    uint256 public constant MAX_TAKE_PROFIT_BPS = 20000; // 200%

    uint256 public positionCount;
    // Private: the public getter for a 14-field struct would not compile
    // (stack too deep). Use getPosition() instead.
    mapping(uint256 => Position) private _positions;
    mapping(address => uint256[]) public openPositionIds;

    /// @notice Daily check-in streak per wallet (UTC day based).
    mapping(address => uint256) public checkInStreak;
    /// @notice Total check-ins per wallet.
    mapping(address => uint256) public totalCheckIns;
    /// @notice Last UTC day (unix / 1 days) a wallet checked in.
    mapping(address => uint256) public lastCheckInDay;

    event PositionOpened(
        uint256 indexed id,
        address indexed trader,
        string symbol,
        uint256 entryPrice,
        uint256 sizeBps,
        uint256 stopLossBps,
        uint256 takeProfitBps
    );
    event PositionClosed(
        uint256 indexed id,
        address indexed trader,
        uint256 exitPrice,
        CloseReason reason,
        int256 pnlBps
    );
    event CheckedIn(address indexed trader, uint256 streak, uint256 total);

    error AlreadyCheckedInToday();
    error NotYourPosition();
    error PositionNotOpen();
    error BadPrice();
    error BadSize();
    error BadStopLoss();
    error BadTakeProfit();
    error TooManyOpenPositions();
    error EmptySymbol();

    /// @notice Open a paper position at the live HSKSwap pool price.
    /// @param symbol e.g. "WHSK/USDT"
    /// @param entryPrice USD price with 8 decimals, read from the pool just now
    /// @param sizeBps share of paper capital, 1%..25%
    /// @param stopLossBps loss that closes the trade, 1..5000 bps (Haqi: 2000 = -20%)
    /// @param takeProfitBps gain that closes the trade, 1..20000 bps (Haqi: 5000 = +50%)
    function openPosition(
        string calldata symbol,
        uint256 entryPrice,
        uint256 sizeBps,
        uint256 stopLossBps,
        uint256 takeProfitBps
    ) external returns (uint256 id) {
        if (bytes(symbol).length == 0) revert EmptySymbol();
        if (entryPrice == 0) revert BadPrice();
        if (sizeBps < MIN_POSITION_BPS || sizeBps > MAX_POSITION_BPS) revert BadSize();
        if (stopLossBps == 0 || stopLossBps > MAX_STOP_LOSS_BPS) revert BadStopLoss();
        if (takeProfitBps == 0 || takeProfitBps > MAX_TAKE_PROFIT_BPS) revert BadTakeProfit();
        if (openPositionIds[msg.sender].length >= MAX_OPEN_POSITIONS) revert TooManyOpenPositions();

        id = positionCount++;
        Position storage p = _positions[id];
        p.id = id;
        p.trader = msg.sender;
        p.symbol = symbol;
        p.entryPrice = entryPrice;
        p.sizeBps = sizeBps;
        p.stopLossBps = stopLossBps;
        p.takeProfitBps = takeProfitBps;
        p.openedAt = block.timestamp;
        p.open = true;
        openPositionIds[msg.sender].push(id);
        emit PositionOpened(id, msg.sender, symbol, entryPrice, sizeBps, stopLossBps, takeProfitBps);
    }

    /// @notice Close one of your paper positions at the live pool price.
    /// @param reason Manual (you closed it) or StopLoss / TakeProfit (the
    ///        agent's risk engine hit Haqi's rule against the live price).
    function closePosition(uint256 id, uint256 exitPrice, CloseReason reason) external {
        Position storage p = _positions[id];
        if (!p.open) revert PositionNotOpen();
        if (p.trader != msg.sender) revert NotYourPosition();
        if (exitPrice == 0) revert BadPrice();

        p.open = false;
        p.exitPrice = exitPrice;
        p.closeReason = reason;
        p.closedAt = block.timestamp;
        p.pnlBps = _pnlBps(p.entryPrice, exitPrice);

        // Remove from the trader's open list (swap-and-pop).
        uint256[] storage ids = openPositionIds[msg.sender];
        for (uint256 i = 0; i < ids.length; i++) {
            if (ids[i] == id) {
                ids[i] = ids[ids.length - 1];
                ids.pop();
                break;
            }
        }
        emit PositionClosed(id, msg.sender, exitPrice, reason, p.pnlBps);
    }

    /// @notice Free daily check-in (once per UTC day). Builds a streak.
    function checkIn() external {
        uint256 today = block.timestamp / 1 days;
        if (lastCheckInDay[msg.sender] == today) revert AlreadyCheckedInToday();
        if (lastCheckInDay[msg.sender] == today - 1) {
            checkInStreak[msg.sender] += 1;
        } else {
            checkInStreak[msg.sender] = 1;
        }
        lastCheckInDay[msg.sender] = today;
        totalCheckIns[msg.sender] += 1;
        emit CheckedIn(msg.sender, checkInStreak[msg.sender], totalCheckIns[msg.sender]);
    }

    /// @notice Open position ids for a trader.
    function getOpenPositions(address trader) external view returns (uint256[] memory) {
        return openPositionIds[trader];
    }

    /// @notice Full position record by id.
    function getPosition(uint256 id) external view returns (Position memory) {
        return _positions[id];
    }

    /// @notice Long-only P&L in basis points: (exit - entry) / entry * 10000.
    function pnlBpsFor(uint256 entryPrice, uint256 exitPrice) external pure returns (int256) {
        if (entryPrice == 0 || exitPrice == 0) revert BadPrice();
        return _pnlBps(entryPrice, exitPrice);
    }

    function _pnlBps(uint256 entryPrice, uint256 exitPrice) internal pure returns (int256) {
        return ((int256(exitPrice) - int256(entryPrice)) * 10000) / int256(entryPrice);
    }
}
