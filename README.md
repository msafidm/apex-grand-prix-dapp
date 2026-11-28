# 🏎️ APEX GRAND PRIX — Decentralized Motorsport & Token Arena (MG3012 Final Project)

A full-stack Web3 decentralized application (dApp) built around a **Formula 1 Pit-Wall & Championship Prediction** theme, powered by a custom ERC-20 utility token (**`APEX`**) and an on-chain race simulation smart contract deployed on the **Ethereum Sepolia Testnet**.

---

## 🎬 Live Demo & Video Walkthrough

* **🌐 Live Playable dApp (GitHub Pages):** https://msafidm.github.io/apex-grand-prix-dapp/
* **🎥 6 Minute Video Walkthrough:** https://drive.google.com/file/d/10Ik9JpTLgKrCNsMOMTp_t7FQTFv_LX_y/view?usp=sharing

---

## 👥 Group Members

| Name | Roll Number | Role & Contributions |
| :--- | :--- | :--- |
| **Safiullah Shakeel** | `24I-5517` | Smart Contract Architecture (`ApexToken.sol`, `ApexGrandPrix.sol`), Sepolia Deployment & Testing |
| **Sarmad Abdullah** | `24I-5658` | Frontend UI/UX, 3D Monza Stadium Engine (Three.js), `ethers.js` Web3 Integration & Documentation |

* **Course:** MG3012 — Blockchain Technology for Business (BSFT 5th Semester, Fall 2026)
* **Instructor:** Dr. Usama Arshad

---

## 🔗 Deployed Smart Contracts (Ethereum Sepolia Testnet)

* **Network:** Ethereum Sepolia Testnet (`Chain ID: 11155111`)
* **Custom ERC-20 Token (`ApexToken` / `APEX`):** [`0xe03aa245D6D9E22990f56174018abA661f98FBB5`](https://sepolia.etherscan.io/address/0xe03aa245D6D9E22990f56174018abA661f98FBB5)
* **Core Game Contract (`ApexGrandPrix`):** [`0x683466E675e16f199399ef4f88ddf7E373A229d6`](https://sepolia.etherscan.io/address/0x683466E675e16f199399ef4f88ddf7E373A229d6)
* **Initial Prize Pool Funded:** `50,000 APEX` transferred from deployer treasury to `ApexGrandPrix`

---

## ✨ Theme, Tokenomics & Smart Contract Features

### 1. `ApexToken.sol` (Custom ERC-20 Utility Currency — `APEX`)
* Built on OpenZeppelin's standard `ERC20` implementation with 18 decimals.
* **Self-Service Fan Faucet (`claimFaucet`):** Allows any connected player or evaluator to mint `500 APEX` directly to their wallet (paired with frontend starter-grant guardrails) so anyone can test the dApp immediately.
* **Peer-to-Peer Transfers (`transfer`):** Supports direct `APEX` transfers between wallets from the dApp interface or MetaMask.

### 2. `ApexGrandPrix.sol` (8 On-Chain Functions)
1. **`raceGrandPrix(uint8 _teamId, uint256 _betAmount)`** — Uses standard ERC-20 `approve()` + `transferFrom()` to lock the wager into the prize pool and simulates a 4-constructor Grand Prix with weighted probabilities:
   * **Red Bull Racing (`0`):** `40%` win chance → **`2x`** base payout
   * **Scuderia Ferrari (`1`):** `30%` win chance → **`3x`** base payout
   * **McLaren F1 Team (`2`):** `20%` win chance → **`4x`** base payout
   * **Mercedes-AMG (`3`):** `10%` win chance → **`8x`** base payout
2. **`buyVipPass()`** — Locks `250 APEX` to grant permanent **VIP Paddock Member** status (`+1x` multiplier boost on every winning race: `3x / 4x / 5x / 9x`).
3. **`claimDailyStreakBonus()`** — Rewards loyal drivers with a `150 APEX` pit-crew bonus once they complete at least `3` on-chain races.
4. **`setBetLimits(uint256 _minBet, uint256 _maxBet)`** — `onlyOwner` governance control to adjust minimum (`10 APEX`) and maximum (`1,000 APEX`) wager limits.
5. **`getTeamOdds()`** — View function returning constructor win probabilities and base multipliers.
6. **`getPlayerStats(address _player)`** — View function returning races played, races won, total `APEX` won, VIP status, and loyalty bonus claim state.
7. **`getRaceCount()`** — View function returning the total number of simulated races recorded on-chain.
8. **`getRaceHistory(uint256 _index)`** — View function powering the immutable **Live Grand Prix Race Log** audit table.

---

## 🛠️ Tech Stack & Tools Used

* **Smart Contracts:** Solidity `^0.8.20`, OpenZeppelin Contracts (`ERC20.sol`, `IERC20.sol`)
* **Development & Deployment:** Remix IDE (`cancun` EVM), Ethereum Sepolia Testnet, Sepolia Etherscan
* **Frontend & 3D Graphics:** Semantic HTML5, Custom Pit-Wall CSS3, Vanilla JavaScript (ES6+), **Three.js** (3D Monza Grandstand Stadium, animated F1 cars, cheering crowd, painted grass sponsors, inflatable air dancers & sky banner), and **Web Audio API** (synthesized FIA start lights, V6 engine telemetry & victory fanfare)
* **Web3 Integration:** `ethers.js v5.7.2`, MetaMask Browser Extension
* **Hosting:** Local `http-server` & GitHub Pages

---

## 📁 Project Folder Structure

```text
MG3012_FinalProject_24I-5517_24I-5658/
├── index.html                                # GitHub Pages root redirect to frontend/
├── README.md                                 # Project documentation, demo video & execution proof
├── contracts/
│   ├── ApexToken.sol                         # Custom ERC-20 token & fan faucet contract
│   └── ApexGrandPrix.sol                     # 8-function F1 simulation, VIP & loyalty contract
├── frontend/
│   ├── index.html                            # Pit-wall dashboard & 3D Monza Stadium viewport
│   ├── style.css                             # High-contrast motorsport theme & responsive layout
│   └── script.js                             # ethers.js integration, 3D stadium engine & audio
└── screenshots/
    ├── 1_deployed_contracts.png              # Remix IDE & Sepolia deployment confirmation
    ├── 2_wallet_connected.png                # MetaMask Sepolia connection & 50,000 APEX prize pool
    ├── 3_faucet_claim.jpg                    # 500 APEX fan faucet mint & balance update
    ├── 4_token_transfer.png                  # Peer-to-peer ERC-20 APEX token transfer
    ├── 5_grand_prix_race_standard_a.png      # On-chain 3D Grand Prix simulation & finish banner
    ├── 5_grand_prix_race_standard_b.png      # Etherscan block receipt & Live Grand Prix Race Log
    └── 6_vip_pass_and_streak_bonus.png       # VIP Paddock Pass (3x/4x/5x/9x) & 3-Race Loyalty Bonus
```

---

## 🚀 How to Run & Test the dApp

### Option A: Live Hosted Demo (GitHub Pages)
1. Open the GitHub Pages URL in Google Chrome with **MetaMask** installed.
2. Click **Connect MetaMask** (the app automatically prompts to switch to **Sepolia Testnet**).
3. Click **Claim 500 APEX** in the top navigation bar to mint free test tokens.
4. Select any constructor team, enter a wager (`10`–`1000 APEX`), and click **START GRAND PRIX**.

> **Important MetaMask Note:** If you have MetaMask's experimental **Smart Account** feature toggled ON for Sepolia, turn it **OFF** (`MetaMask → Account Details → Smart Account → Sepolia Off`) so your wallet executes standard EOA transactions without `ERC20BalanceChangeEnforcer` simulation blocks.

### Option B: Run Locally via VS Code
1. Open the `MG3012_FinalProject_24I-5517_24I-5658` folder in VS Code and open the integrated terminal.
2. Start a local static server:
   ```bash
   npx.cmd http-server frontend -p 3000 -c-1
   ```
3. Visit `http://127.0.0.1:3000` in Chrome and connect MetaMask on Sepolia.

---

## 📸 Execution & Testing Screenshots

### 1. Smart Contract Deployment in Remix IDE (Sepolia Testnet)
Both `ApexToken` (`0xe03aa245...`) and `ApexGrandPrix` (`0x683466E6...`) deployed on Sepolia, with `50,000 APEX` transferred into the Grand Prix prize pool.

![Deployed Contracts in Remix](screenshots/1_deployed_contracts.png)

---

### 2. Wallet Connection & 3D Monza Starting Grid
MetaMask connected to Sepolia Testnet showing live `APEX` balance, `50,000 APEX` prize pool readout, and the 4 Formula 1 cars lined up at the Monza stadium starting grid.

![Wallet Connected and Starting Grid](screenshots/2_wallet_connected.png)

---

### 3. Fan Faucet Mint (`claimFaucet`)
Minting `500 APEX` directly to the player's wallet via the on-chain faucet button (`0.00 APEX` → `500.00 APEX`).

![Faucet Claim 500 APEX](screenshots/3_faucet_claim.png)

---

### 4. Peer-to-Peer ERC-20 Token Transfer (`transfer`)
Transferring `150 APEX` directly from the dApp's **Send APEX Tokens** panel to an external wallet with live Etherscan confirmation (`500.00 APEX` → `350.00 APEX`).

![Peer-to-Peer APEX Transfer](screenshots/4_token_transfer.png)

---

### 5. On-Chain Grand Prix Race Simulation & Immutable Race Log
#### Part A: Race Finish & Payout Banner
Animated 3D Monza circuit simulation resolving on-chain with instant payout calculation and block confirmation.

![Grand Prix Race Simulation Finish](screenshots/5_grand_prix_race_standard_a.png)

#### Part B: Etherscan Block Receipt & Live On-Chain Race Log
Completed races permanently recorded in `raceHistory` on Sepolia and rendered in the live audit table.

![Live Grand Prix Race Log](screenshots/5_grand_prix_race_standard_b.png)

---

### 6. VIP Paddock Pass Upgrade (`buyVipPass`) & 3-Race Loyalty Bonus (`claimDailyStreakBonus`)
Upgrading to **VIP Paddock Member** permanently boosts constructor multipliers by `+1x` (`3x / 4x / 5x / 9x`), and completing 3 races unlocks the `150 APEX` loyalty bonus.

![VIP Paddock Pass and Loyalty Streak Bonus](screenshots/6_vip_pass_and_streak_bonus.png)
