// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title ApexToken (APEX) - Custom ERC-20 Currency for APEX Grand Prix
/// @author Safiullah Shakeel (24I-5517) & Sarmad Abdullah (24I-5658)
contract ApexToken is ERC20 {
    uint256 public constant FAUCET_AMOUNT = 500 * 10 ** 18; // 500 APEX per claim
    uint256 public constant FAUCET_COOLDOWN = 1 minutes;

    mapping(address => uint256) public lastFaucetClaim;

    event FaucetClaimed(address indexed player, uint256 amount);

    constructor() ERC20("ApexToken", "APEX") {
        // Mint 100,000 APEX to deployer to fund the Grand Prix prize pool & P2P transfers
        _mint(msg.sender, 100_000 * 10 ** decimals());
    }

    /// @notice Free fan faucet: lets any user or evaluator mint 500 APEX to play
    function claimFaucet() external {
        require(
            block.timestamp >= lastFaucetClaim[msg.sender] + FAUCET_COOLDOWN,
            "Wait 1 minute before next faucet claim"
        );
        lastFaucetClaim[msg.sender] = block.timestamp;
        _mint(msg.sender, FAUCET_AMOUNT);
        emit FaucetClaimed(msg.sender, FAUCET_AMOUNT);
    }
}
