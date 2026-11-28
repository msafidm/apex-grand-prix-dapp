// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title ApexGrandPrix - On-Chain Formula 1 Racing & Prediction Hub
/// @author Safiullah Shakeel (24I-5517) & Sarmad Abdullah (24I-5658)
contract ApexGrandPrix {
    IERC20 public apexToken;
    address public owner;

    uint256 public minBet = 10 * 10 ** 18;
    uint256 public maxBet = 1000 * 10 ** 18;
    uint256 public constant VIP_PASS_PRICE = 250 * 10 ** 18;
    uint256 public constant STREAK_BONUS = 150 * 10 ** 18;

    struct RaceRecord {
        address player;
        uint8 chosenTeam;
        uint8 winningTeam;
        uint256 betAmount;
        uint256 payout;
        bool won;
        uint256 timestamp;
    }

    struct PlayerStats {
        uint256 racesPlayed;
        uint256 racesWon;
        uint256 totalApexWon;
        bool isVip;
        bool streakBonusClaimed;
    }

    RaceRecord[] public raceHistory;
    mapping(address => PlayerStats) public players;
    uint256 private nonce;

    event RaceFinished(
        uint256 indexed raceId,
        address indexed player,
        uint8 chosenTeam,
        uint8 winningTeam,
        uint256 betAmount,
        uint256 payout,
        bool won
    );
    event VipPassPurchased(address indexed player, uint256 price);
    event StreakBonusClaimed(address indexed player, uint256 bonusAmount);
    event BetLimitsUpdated(uint256 minBet, uint256 maxBet);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner allowed");
        _;
    }

    constructor(address _tokenAddress) {
        require(_tokenAddress != address(0), "Invalid token address");
        owner = msg.sender;
        apexToken = IERC20(_tokenAddress);
    }

    /// @notice 1. Place an APEX wager (requires standard ERC-20 approval) and simulate the race
    function raceGrandPrix(uint8 _teamId, uint256 _betAmount) external returns (uint8 winningTeam, uint256 payout) {
        require(_teamId <= 3, "Invalid team ID (0-3)");
        require(_betAmount >= minBet && _betAmount <= maxBet, "Bet outside allowed limits");
        require(apexToken.transferFrom(msg.sender, address(this), _betAmount), "Token transfer failed");

        nonce++;
        uint256 roll = uint256(
            keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender, nonce))
        ) % 100;

        if (roll < 40) {
            winningTeam = 0; // Red Bull (40% -> 2x)
        } else if (roll < 70) {
            winningTeam = 1; // Ferrari (30% -> 3x)
        } else if (roll < 90) {
            winningTeam = 2; // McLaren (20% -> 4x)
        } else {
            winningTeam = 3; // Mercedes (10% -> 8x)
        }

        PlayerStats storage stats = players[msg.sender];
        stats.racesPlayed += 1;

        bool won = (_teamId == winningTeam);
        if (won) {
            uint256 multiplier = _getBaseMultiplier(winningTeam);
            if (stats.isVip) {
                multiplier += 1;
            }
            payout = _betAmount * multiplier;
            require(apexToken.balanceOf(address(this)) >= payout, "Prize pool low - refill needed");

            stats.racesWon += 1;
            stats.totalApexWon += payout;
            require(apexToken.transfer(msg.sender, payout), "Payout transfer failed");
        }

        uint256 raceId = raceHistory.length;
        raceHistory.push(
            RaceRecord(msg.sender, _teamId, winningTeam, _betAmount, payout, won, block.timestamp)
        );

        emit RaceFinished(raceId, msg.sender, _teamId, winningTeam, _betAmount, payout, won);
    }

    /// @notice 2. Purchase permanent VIP Paddock Pass (250 APEX)
    function buyVipPass() external {
        PlayerStats storage stats = players[msg.sender];
        require(!stats.isVip, "Already a VIP Paddock member");
        require(apexToken.transferFrom(msg.sender, address(this), VIP_PASS_PRICE), "VIP payment failed");

        stats.isVip = true;
        emit VipPassPurchased(msg.sender, VIP_PASS_PRICE);
    }

    /// @notice 3. Claim 150 APEX Pit-Crew Loyalty Bonus after 3 races
    function claimDailyStreakBonus() external {
        PlayerStats storage stats = players[msg.sender];
        require(stats.racesPlayed >= 3, "Complete at least 3 races first");
        require(!stats.streakBonusClaimed, "Loyalty bonus already claimed");
        require(apexToken.balanceOf(address(this)) >= STREAK_BONUS, "Prize pool low");

        stats.streakBonusClaimed = true;
        require(apexToken.transfer(msg.sender, STREAK_BONUS), "Bonus transfer failed");
        emit StreakBonusClaimed(msg.sender, STREAK_BONUS);
    }

    /// @notice 4. Owner-only bet limit configuration
    function setBetLimits(uint256 _minBet, uint256 _maxBet) external onlyOwner {
        require(_minBet > 0 && _maxBet >= _minBet, "Invalid bet range");
        minBet = _minBet;
        maxBet = _maxBet;
        emit BetLimitsUpdated(_minBet, _maxBet);
    }

    /// @notice 5. Read team win chances and base multipliers
    function getTeamOdds() external pure returns (uint8[4] memory winChances, uint8[4] memory baseMultipliers) {
        winChances = [40, 30, 20, 10];
        baseMultipliers = [2, 3, 4, 8];
    }

    /// @notice 6. Read driver telemetry & VIP status
    function getPlayerStats(address _player)
        external
        view
        returns (uint256 racesPlayed, uint256 racesWon, uint256 totalApexWon, bool isVip, bool streakBonusClaimed)
    {
        PlayerStats memory s = players[_player];
        return (s.racesPlayed, s.racesWon, s.totalApexWon, s.isVip, s.streakBonusClaimed);
    }

    /// @notice 7. Read total simulated races
    function getRaceCount() external view returns (uint256) {
        return raceHistory.length;
    }

    /// @notice 8. Read race record by index
    function getRaceHistory(uint256 _index)
        external
        view
        returns (address player, uint8 chosenTeam, uint8 winningTeam, uint256 betAmount, uint256 payout, bool won, uint256 timestamp)
    {
        require(_index < raceHistory.length, "Invalid race index");
        RaceRecord memory r = raceHistory[_index];
        return (r.player, r.chosenTeam, r.winningTeam, r.betAmount, r.payout, r.won, r.timestamp);
    }

    function _getBaseMultiplier(uint8 _teamId) internal pure returns (uint256) {
        if (_teamId == 0) return 2;
        if (_teamId == 1) return 3;
        if (_teamId == 2) return 4;
        return 8;
    }
}
