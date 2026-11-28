// ============================================================================
// APEX Grand Prix — 1-Leg Air Dancers, Grass Sponsors & 60FPS Stadium
// Authors: Safiullah Shakeel (24I-5517) & Sarmad Abdullah (24I-5658)
// ============================================================================

const TOKEN_ADDRESS = "0xe03aa245D6D9E22990f56174018abA661f98FBB5";
const GAME_ADDRESS  = "0x683466E675e16f199399ef4f88ddf7E373A229d6";
const SEPOLIA_CHAIN_ID = 11155111;

const TOKEN_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function claimFaucet()",
  "function transfer(address to, uint256 amount) returns (bool)"
];

const GAME_ABI = [
  "function raceGrandPrix(uint8 _teamId, uint256 _betAmount) returns (uint8 winningTeam, uint256 payout)",
  "function buyVipPass()",
  "function claimDailyStreakBonus()",
  "function getTeamOdds() pure returns (uint8[4] winChances, uint8[4] baseMultipliers)",
  "function getPlayerStats(address _player) view returns (uint256 racesPlayed, uint256 racesWon, uint256 totalApexWon, bool isVip, bool streakBonusClaimed)",
  "function getRaceCount() view returns (uint256)",
  "function getRaceHistory(uint256 _index) view returns (address player, uint8 chosenTeam, uint8 winningTeam, uint256 betAmount, uint256 payout, bool won, uint256 timestamp)",
  "event RaceFinished(uint256 indexed raceId, address indexed player, uint8 chosenTeam, uint8 winningTeam, uint256 betAmount, uint256 payout, bool won)"
];

const TEAMS = [
  { name: "Red Bull Racing", short: "RBR", cls: "rb", baseMult: 2, primary: 0x1e3a8a, secondary: 0xfacc15, accent: 0xef4444, halo: 0x0f172a },
  { name: "Scuderia Ferrari", short: "FER", cls: "fer", baseMult: 3, primary: 0xdc2626, secondary: 0xffffff, accent: 0xfacc15, halo: 0x111827 },
  { name: "McLaren F1 Team", short: "MCL", cls: "mcl", baseMult: 4, primary: 0xf97316, secondary: 0x0ea5e9, accent: 0x0f172a, halo: 0x090d16 },
  { name: "Mercedes-AMG", short: "MER", cls: "mer", baseMult: 8, primary: 0xe2e8f0, secondary: 0x14b8a6, accent: 0x0f172a, halo: 0x14b8a6 }
];

let provider, signer, tokenContract, gameContract, userAddress;
let selectedTeam = 0;
let isUserVip = false;
let currentApexBalance = 0;

document.getElementById("tokenExplorerLink").href = `https://sepolia.etherscan.io/address/${TOKEN_ADDRESS}`;
document.getElementById("gameExplorerLink").href  = `https://sepolia.etherscan.io/address/${GAME_ADDRESS}`;

// ============================================================================
// 0. SYNTHESIZED WEB AUDIO F1 SOUND ENGINE (FIA Lights, V6 Engine & Fanfare)
// ============================================================================
const F1Audio = (() => {
  let ctx = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let isEngineRunning = false;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playStartLightBeep(isLightsOut = false) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isLightsOut ? 880 : 440, now);
    if (isLightsOut) {
      osc.frequency.exponentialRampToValueAtTime(1174, now + 0.28);
    }
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isLightsOut ? 0.38 : 0.14));
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + (isLightsOut ? 0.4 : 0.15));
  }

  function startEngine() {
    const c = ensureContext();
    if (!c || isEngineRunning) return;
    isEngineRunning = true;

    engineOsc1 = c.createOscillator();
    engineOsc2 = c.createOscillator();
    engineFilter = c.createBiquadFilter();
    engineGain = c.createGain();

    engineOsc1.type = "sawtooth";
    engineOsc2.type = "triangle";
    engineOsc1.frequency.setValueAtTime(110, c.currentTime);
    engineOsc2.frequency.setValueAtTime(220, c.currentTime);

    engineFilter.type = "lowpass";
    engineFilter.frequency.setValueAtTime(620, c.currentTime);
    engineFilter.Q.setValueAtTime(3.2, c.currentTime);

    engineGain.gain.setValueAtTime(0.001, c.currentTime);
    engineGain.gain.linearRampToValueAtTime(0.055, c.currentTime + 0.35);

    engineOsc1.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(c.destination);

    engineOsc1.start();
    engineOsc2.start();
  }

  function updateEngineRPM(speedFactor) {
    if (!ctx || !isEngineRunning || !engineOsc1 || !engineOsc2) return;
    const now = ctx.currentTime;
    const baseFreq = 95 + speedFactor * 165;
    engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.08);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.08);
    if (engineFilter) {
      engineFilter.frequency.setTargetAtTime(480 + speedFactor * 950, now, 0.08);
    }
  }

  function stopEngine() {
    if (!ctx || !isEngineRunning) return;
    const now = ctx.currentTime;
    if (engineGain) {
      engineGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
    setTimeout(() => {
      try {
        if (engineOsc1) engineOsc1.stop();
        if (engineOsc2) engineOsc2.stop();
      } catch (_) {}
      engineOsc1 = null;
      engineOsc2 = null;
      isEngineRunning = false;
    }, 450);
  }

  function playVictoryFanfare() {
    const c = ensureContext();
    if (!c) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = c.currentTime + idx * 0.11;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  return { ensureContext, playStartLightBeep, startEngine, updateEngineRPM, stopEngine, playVictoryFanfare };
})();

window.addEventListener("pointerdown", () => F1Audio.ensureContext(), { once: true });

function parseError(err) {
  if (!err) return "Unknown error";
  if (err.reason) return err.reason;
  if (err.data && err.data.message) return err.data.message;
  if (err.error && err.error.message) return err.error.message;
  return err.message || String(err);
}

function showBanner(msg, type = "") {
  const banner = document.getElementById("statusBanner");
  banner.textContent = msg;
  banner.className = `status-banner ${type}`;
}

// ============================================================================
// 1. WALLET CONNECTION & SEPOLIA SWITCH
// ============================================================================
async function initWallet(requestAccess = false) {
  if (!window.ethereum) {
    if (requestAccess) alert("MetaMask not detected! Please install the MetaMask extension.");
    return;
  }

  try {
    provider = new ethers.providers.Web3Provider(window.ethereum);
    const accounts = requestAccess
      ? await provider.send("eth_requestAccounts", [])
      : await provider.send("eth_accounts", []);

    if (!accounts || accounts.length === 0) return;
    userAddress = accounts[0];

    let network = await provider.getNetwork();
    if (network.chainId !== SEPOLIA_CHAIN_ID) {
      if (!requestAccess) return;
      showBanner("Switching MetaMask to Ethereum Sepolia Testnet...", "");
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0xaa36a7" }]
      });
      provider = new ethers.providers.Web3Provider(window.ethereum);
    }

    signer = provider.getSigner();
    tokenContract = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer);
    gameContract  = new ethers.Contract(GAME_ADDRESS, GAME_ABI, signer);

    document.getElementById("netDot").className = "dot online";
    document.getElementById("networkText").textContent = "Sepolia Testnet";
    document.getElementById("connectBtn").textContent = `${userAddress.slice(0, 6)}...${userAddress.slice(-4)}`;
    document.getElementById("walletAddress").textContent = userAddress;

    if (requestAccess) {
      showBanner("✅ Wallet connected to Sepolia! Ready to race at Monza Stadium.", "success");
    }
    await refreshAll();
  } catch (err) {
    if (requestAccess) {
      showBanner(`❌ Connection failed: ${parseError(err)}`, "error");
    }
  }
}

function connectWallet() {
  F1Audio.ensureContext();
  return initWallet(true);
}

async function ensureAllowance(requiredWei) {
  const currentAllowance = await tokenContract.allowance(userAddress, GAME_ADDRESS);
  if (currentAllowance.lt(requiredWei)) {
    showBanner("🔓 Step 1/2: Approve APEX spending in MetaMask (one-time setup)...", "");
    const approveAmount = ethers.utils.parseEther("100000");
    const approveTx = await tokenContract.approve(GAME_ADDRESS, approveAmount);
    showBanner("⏳ Confirming APEX approval on Sepolia...", "");
    await approveTx.wait();
  }
}

// ============================================================================
// 2. FAUCET ANTI-ABUSE / COOLDOWN & LOW-BALANCE GUARD
// ============================================================================
const FAUCET_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const FAUCET_MIN_THRESHOLD = 100;

function updateFaucetButtonState() {
  const btn = document.getElementById("faucetBtn");
  if (!btn || !userAddress) return;

  const storageKey = `apex_faucet_claimed_${userAddress.toLowerCase()}`;
  const lastClaim = Number(localStorage.getItem(storageKey) || 0);
  const elapsed = Date.now() - lastClaim;

  if (currentApexBalance >= FAUCET_MIN_THRESHOLD && lastClaim > 0) {
    btn.disabled = true;
    btn.textContent = "✅ Starter Grant Claimed";
    btn.title = "Anti-cheat guard: You already claimed your 500 APEX starter grant (available again if balance drops below 100 APEX after 24h).";
  } else if (lastClaim > 0 && elapsed < FAUCET_COOLDOWN_MS) {
    const hrsLeft = Math.ceil((FAUCET_COOLDOWN_MS - elapsed) / (1000 * 60 * 60));
    btn.disabled = true;
    btn.textContent = `⏳ Faucet (${hrsLeft}h)`;
    btn.title = `Anti-cheat cooldown: Next 500 APEX rescue grant unlocks in ${hrsLeft} hour(s).`;
  } else {
    btn.disabled = false;
    btn.textContent = "🚰 Claim 500 APEX";
    btn.title = "Claim 500 APEX starter tokens";
  }
}

async function claimFaucet() {
  if (!tokenContract) {
    await connectWallet();
    if (!tokenContract) return;
  }

  const storageKey = `apex_faucet_claimed_${userAddress.toLowerCase()}`;
  const lastClaim = Number(localStorage.getItem(storageKey) || 0);
  if (lastClaim > 0 && (currentApexBalance >= FAUCET_MIN_THRESHOLD || Date.now() - lastClaim < FAUCET_COOLDOWN_MS)) {
    showBanner("🛡️ Faucet Guard: Starter 500 APEX already claimed! You can only re-claim if your balance drops below 100 APEX after 24 hours.", "error");
    updateFaucetButtonState();
    return;
  }

  const btn = document.getElementById("faucetBtn");
  try {
    btn.disabled = true;
    showBanner("🚰 Confirm the Faucet transaction in MetaMask to mint 500 APEX...", "");
    const tx = await tokenContract.claimFaucet();
    showBanner("⏳ Minting 500 APEX on Sepolia...", "");
    await tx.wait();
    localStorage.setItem(storageKey, String(Date.now()));
    showBanner("🎉 500 APEX starter grant minted to your wallet!", "success");
    await refreshAll();
  } catch (err) {
    showBanner(`❌ Faucet claim failed: ${parseError(err)}`, "error");
    btn.disabled = false;
  }
}

// ============================================================================
// 3. REFRESH ON-CHAIN DATA
// ============================================================================
async function refreshAll() {
  if (!tokenContract || !gameContract || !userAddress) return;

  try {
    const [rawBal, rawPool] = await Promise.all([
      tokenContract.balanceOf(userAddress),
      tokenContract.balanceOf(GAME_ADDRESS)
    ]);
    currentApexBalance = Number(ethers.utils.formatEther(rawBal));
    document.getElementById("apexBalance").textContent = currentApexBalance.toFixed(2);
    document.getElementById("prizePoolDisplay").textContent = `${Number(ethers.utils.formatEther(rawPool)).toLocaleString()} APEX`;
    updateFaucetButtonState();

    const stats = await gameContract.getPlayerStats(userAddress);
    const played = stats.racesPlayed.toNumber();
    const won = stats.racesWon.toNumber();
    const apexWon = Number(ethers.utils.formatEther(stats.totalApexWon)).toFixed(0);
    isUserVip = stats.isVip;
    const bonusClaimed = stats.streakBonusClaimed;

    document.getElementById("statPlayed").textContent = played;
    document.getElementById("statWon").textContent = won;
    document.getElementById("statApexWon").textContent = `${apexWon} APEX`;

    const vipBadge = document.getElementById("vipBadge");
    const multMode = document.getElementById("multiplierModeBadge");
    const vipBtn = document.getElementById("vipBtn");

    if (isUserVip) {
      vipBadge.textContent = "👑 VIP PADDOCK MEMBER";
      vipBadge.classList.add("active");
      multMode.textContent = "👑 VIP Odds (+1x)";
      multMode.classList.add("active");
      vipBtn.textContent = "VIP Active ✅";
      vipBtn.disabled = true;
    } else {
      vipBadge.textContent = "STANDARD PASS";
      vipBadge.classList.remove("active");
      multMode.textContent = "Standard Odds";
      multMode.classList.remove("active");
      vipBtn.textContent = "Upgrade VIP";
      vipBtn.disabled = false;
    }

    TEAMS.forEach((team, idx) => {
      const m = isUserVip ? team.baseMult + 1 : team.baseMult;
      document.getElementById(`mult-${idx}`).textContent = `${m}x`;
    });
    updatePotentialWin();

    const streakBtn = document.getElementById("streakBtn");
    const streakDesc = document.getElementById("streakDesc");
    if (bonusClaimed) {
      streakBtn.textContent = "Claimed ✅";
      streakBtn.disabled = true;
      streakDesc.textContent = "Already claimed 150 APEX loyalty reward.";
    } else if (played >= 3) {
      streakBtn.textContent = "Claim 150 APEX";
      streakBtn.disabled = false;
      streakDesc.textContent = "🎉 Unlocked! Claim your free 150 APEX reward.";
    } else {
      streakBtn.textContent = `${played}/3 Races`;
      streakBtn.disabled = true;
      streakDesc.textContent = `Complete ${3 - played} more race(s) to unlock 150 APEX.`;
    }

    const countBN = await gameContract.getRaceCount();
    const totalRaces = countBN.toNumber();
    document.getElementById("totalRaces").textContent = totalRaces;

    const tbody = document.getElementById("raceHistoryBody");
    if (totalRaces === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-row">No races simulated yet. Be the first on the grid at Monza!</td></tr>`;
      return;
    }

    let rowsHtml = "";
    const startIdx = Math.max(0, totalRaces - 7);
    for (let i = totalRaces - 1; i >= startIdx; i--) {
      const r = await gameContract.getRaceHistory(i);
      const driverShort = `${r.player.slice(0, 6)}...${r.player.slice(-4)}`;
      const pickedName = TEAMS[r.chosenTeam]?.name || `Team ${r.chosenTeam}`;
      const winnerName = TEAMS[r.winningTeam]?.name || `Team ${r.winningTeam}`;
      const betEth = Number(ethers.utils.formatEther(r.betAmount)).toFixed(0);
      const payoutEth = Number(ethers.utils.formatEther(r.payout)).toFixed(0);
      const timeStr = new Date(r.timestamp.toNumber() * 1000).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      });

      const payoutCell = r.won
        ? `<span class="pill-win">+${payoutEth} APEX</span>`
        : `<span class="pill-loss">0 APEX</span>`;

      rowsHtml += `
        <tr>
          <td><strong>#${i + 1}</strong></td>
          <td><code>${driverShort}</code></td>
          <td>${pickedName}</td>
          <td><strong>${winnerName}</strong></td>
          <td>${betEth} APEX</td>
          <td>${payoutCell}</td>
          <td>${timeStr}</td>
        </tr>
      `;
    }
    tbody.innerHTML = rowsHtml;
  } catch (err) {
    console.error("Refresh error:", err);
  }
}

function selectTeam(teamId) {
  selectedTeam = teamId;
  document.querySelectorAll(".team-card").forEach((card) => {
    card.classList.toggle("selected", Number(card.dataset.team) === teamId);
  });
  updatePotentialWin();
}

function setBet(amount) {
  document.getElementById("betAmount").value = amount;
  updatePotentialWin();
}

function updatePotentialWin() {
  const bet = Number(document.getElementById("betAmount").value) || 0;
  const base = TEAMS[selectedTeam].baseMult;
  const mult = isUserVip ? base + 1 : base;
  document.getElementById("potentialWin").textContent = `${(bet * mult).toLocaleString()} APEX (${mult}x)`;
}

// ============================================================================
// 4. 3D STADIUM, AIR DANCERS, GRASS SPONSORS, ROTATING SPHERE & F1 CARS
// ============================================================================
let scene3D, camera3D, renderer3D, monzaCurve3D;
let f1CarMeshes = [];
let carWheelGroups = [[], [], [], []];
let carFrontWheelSteer = [[], [], [], []];
let carDriverHelmets = [];
let jumpingSpectators = [];
let airDancers = [];
let cloudClusters = [];
let activeBubbleSprite = null;
let lastBubbleSwitchMs = -99999;
let lastBubbleFanIdx = -1;
let lastBubbleQuoteIdx = -1;

// Centerpiece Rotating Holographic Sphere
let centerSphereMesh = null;
let centerSphereRing1 = null;
let centerSphereRing2 = null;
let centerSphereCore = null;

// Tow-plane & banner state (flies left-to-right broadside every 10 seconds!)
let skyPlaneGroup = null;
let skyPlanePropeller = null;
let skyBannerMesh = null;

// Scrolling Finish Gantry LED Marquee state
let finishSignCanvas = null;
let finishSignCtx = null;
let finishSignTex = null;
let finishScrollX = 0;
let lastBannerTickMs = 0;

let curvatureSpeedTable = [];
const LUT_SAMPLES = 720;

let carProgress3D = [-0.014, -0.032, -0.050, -0.068];
let prevCarHeading = [0, 0, 0, 0];
let isRaceAnimating3D = false;
let isPostRaceFinishCam = false;
let cameraMode = "chase";

const FAN_SHOUTS = [
  "FORZA FERRARI! 🇮🇹",
  "VAMOS RED BULL! 🐂",
  "FULL SEND AT MONZA! 🔥",
  "HEAVY BRAKING ZONE!! ⚡",
  "WHAT A PASS! 🏎️",
  "MCLAREN ON FIRE! 🧡",
  "DRS ZONE ACTIVATED! 🚀",
  "MERCEDES PUSHING! 💎",
  "APEX TO THE MOON! 🌕",
  "CLEAN APEX HIT! 🏁"
];

function toggleCameraMode() {
  cameraMode = cameraMode === "chase" ? "stadium" : "chase";
  const btn = document.getElementById("camToggleBtn");
  btn.textContent = cameraMode === "chase" ? "🎥 Cam: Close Chase" : "🎥 Cam: Stadium Bowl";
}

function buildCurvatureSpeedLUT(curve) {
  const rawSteps = [];
  let totalWeightedTime = 0;

  for (let i = 0; i < LUT_SAMPLES; i++) {
    const u0 = i / LUT_SAMPLES;
    const u1 = ((i + 1) % LUT_SAMPLES) / LUT_SAMPLES;
    const t0 = curve.getTangentAt(u0).normalize();
    const t1 = curve.getTangentAt(u1).normalize();

    const dot = Math.max(-1, Math.min(1, t0.dot(t1)));
    const turnAngle = Math.acos(dot);

    let chicaneBrakingBoost = 0;
    if (u0 >= 0.11 && u0 <= 0.24) {
      const midDist = Math.abs(u0 - 0.175) / 0.065;
      chicaneBrakingBoost = Math.max(0, 1 - midDist) * 2.1;
    }

    const cornerDrag = 1.0 + Math.pow(turnAngle * 20.0, 1.45) + chicaneBrakingBoost;
    totalWeightedTime += cornerDrag;
    rawSteps.push(totalWeightedTime);
  }

  curvatureSpeedTable = [0];
  for (let i = 0; i < LUT_SAMPLES; i++) {
    curvatureSpeedTable.push(rawSteps[i] / totalWeightedTime);
  }
}

function mapTimeToRealisticTrackU(linearU) {
  const wholeLaps = Math.floor(linearU);
  let frac = linearU - wholeLaps;
  if (frac < 0) frac += 1;

  let lo = 0;
  let hi = LUT_SAMPLES;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (curvatureSpeedTable[mid] < frac) lo = mid + 1;
    else hi = mid;
  }
  const idx = Math.max(0, lo - 1);
  const t0 = curvatureSpeedTable[idx];
  const t1 = curvatureSpeedTable[idx + 1] || 1;
  const alpha = t1 > t0 ? (frac - t0) / (t1 - t0) : 0;
  return wholeLaps + (idx + alpha) / LUT_SAMPLES;
}

// ============================================================================
// REALISTIC FORMULA 1 CAR BUILDER WITH DRIVER, STEERING WHEEL & HANDS INSIDE
// ============================================================================
function buildOpenWheelF1Car(team, carIndex) {
  const carGroup = new THREE.Group();

  const bodyMat   = new THREE.MeshStandardMaterial({ color: team.primary, roughness: 0.2, metalness: 0.62 });
  const secMat    = new THREE.MeshStandardMaterial({ color: team.secondary, roughness: 0.28, metalness: 0.45 });
  const accMat    = new THREE.MeshStandardMaterial({ color: team.accent, roughness: 0.28, metalness: 0.4 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.5, metalness: 0.4 });
  const tireMat   = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.8 });
  const rimMat    = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.9 });
  const pirelliRingMat = new THREE.MeshBasicMaterial({ color: carIndex % 2 === 0 ? 0xef4444 : 0xfacc15 });

  // 1. Venturi Underbody Floor & Vortex Bargeboards
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 4.45), carbonMat);
  floor.position.set(0, 0.12, 0.15);
  floor.castShadow = true;
  carGroup.add(floor);

  [-1, 1].forEach((side) => {
    const floorEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 3.6), secMat);
    floorEdge.position.set(side * 0.96, 0.14, -0.05);
    carGroup.add(floorEdge);

    const barge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 1.15), accMat);
    barge.position.set(side * 0.84, 0.30, 0.92);
    barge.rotation.y = side * 0.18;
    carGroup.add(barge);
  });

  // 2. Sculpted Monocoque, Open Cockpit & Needle Nosecone
  const rearEngineCover = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.38, 1.65), bodyMat);
  rearEngineCover.position.set(0, 0.36, -0.75);
  rearEngineCover.castShadow = true;
  carGroup.add(rearEngineCover);

  const cockpitLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.35), bodyMat);
  cockpitLeft.position.set(0.32, 0.38, 0.65);
  const cockpitRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.35), bodyMat);
  cockpitRight.position.set(-0.32, 0.38, 0.65);
  const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 1.35), carbonMat);
  cockpitFloor.position.set(0, 0.24, 0.65);
  const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.26), accMat);
  headrest.position.set(0, 0.56, 0.08);
  carGroup.add(cockpitLeft, cockpitRight, cockpitFloor, headrest);

  const noseMid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 1.15), bodyMat);
  noseMid.position.set(0, 0.31, 1.85);
  noseMid.rotation.x = 0.06;
  const noseFront = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 1.05), bodyMat);
  noseFront.position.set(0, 0.22, 2.85);
  noseFront.rotation.x = 0.07;
  const noseTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.45), secMat);
  noseTip.position.set(0, 0.17, 3.45);
  carGroup.add(noseMid, noseFront, noseTip);

  const numCanvas = document.createElement("canvas");
  numCanvas.width = 64;
  numCanvas.height = 64;
  const nCtx = numCanvas.getContext("2d");
  nCtx.fillStyle = "#ffffff";
  nCtx.fillRect(0, 0, 64, 64);
  nCtx.fillStyle = "#090d16";
  nCtx.font = "bold 40px sans-serif";
  nCtx.textAlign = "center";
  nCtx.fillText(["1", "16", "4", "44"][carIndex], 32, 46);
  const numPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.24),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(numCanvas) })
  );
  numPlate.rotation.x = -Math.PI / 2 + 0.06;
  numPlate.position.set(0, 0.45, 1.95);
  carGroup.add(numPlate);

  // 3. Downwash Sidepods, Radiator Intakes & Mirrors
  [-1, 1].forEach((side) => {
    const podFront = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 1.15), bodyMat);
    podFront.position.set(side * 0.62, 0.34, 0.45);
    const podRear = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.24, 1.05), bodyMat);
    podRear.position.set(side * 0.54, 0.28, -0.58);
    podRear.rotation.y = -side * 0.12;
    const liveryStripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 1.75), secMat);
    liveryStripe.position.set(side * 0.60, 0.46, 0.05);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.10), carbonMat);
    intake.position.set(side * 0.62, 0.36, 1.03);
    const mirrorStalk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), carbonMat);
    mirrorStalk.position.set(side * 0.48, 0.54, 1.02);
    const mirrorPod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.10), secMat);
    mirrorPod.position.set(side * 0.60, 0.56, 1.02);
    carGroup.add(podFront, podRear, liveryStripe, intake, mirrorStalk, mirrorPod);
  });

  // 4. Airbox, T-Cam & Dorsal Shark Fin
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 1.05), accMat);
  airbox.position.set(0, 0.72, -0.22);
  const airIntakeHole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.08), carbonMat);
  airIntakeHole.position.set(0, 0.76, 0.31);
  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 1.45), secMat);
  sharkFin.position.set(0, 0.70, -1.15);
  const tCam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  tCam.position.set(0, 0.94, 0.02);
  carGroup.add(airbox, airIntakeHole, sharkFin, tCam);

  // 5. Front Wing + Endplates
  const frontWingMain = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.06, 0.44), carbonMat);
  frontWingMain.position.set(0, 0.13, 3.42);
  const frontWingFlap1 = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.05, 0.22), bodyMat);
  frontWingFlap1.position.set(0, 0.18, 3.26);
  frontWingFlap1.rotation.x = 0.22;
  const frontWingFlap2 = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.05, 0.18), secMat);
  frontWingFlap2.position.set(0, 0.23, 3.12);
  frontWingFlap2.rotation.x = 0.30;
  carGroup.add(frontWingMain, frontWingFlap1, frontWingFlap2);

  [-1, 1].forEach((side) => {
    const fEnd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.62), bodyMat);
    fEnd.position.set(side * 1.13, 0.25, 3.35);
    carGroup.add(fEnd);
  });

  // 6. Swan-Neck Rear DRS Wing + Endplates
  const drsPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.22), carbonMat);
  drsPillarL.position.set(0.20, 0.76, -1.92);
  const drsPillarR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.22), carbonMat);
  drsPillarR.position.set(-0.20, 0.76, -1.92);
  const beamWing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.24), carbonMat);
  beamWing.position.set(0, 0.48, -1.98);
  const rearWingMain = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.10, 0.42), bodyMat);
  rearWingMain.position.set(0, 1.02, -2.04);
  const drsFlap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.20), secMat);
  drsFlap.position.set(0, 1.11, -2.14);
  drsFlap.rotation.x = 0.26;
  carGroup.add(drsPillarL, drsPillarR, beamWing, rearWingMain, drsFlap);

  [-1, 1].forEach((side) => {
    const rEnd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.56), accMat);
    rEnd.position.set(side * 0.83, 0.76, -2.04);
    carGroup.add(rEnd);
  });

  // 7. Visible Driver Inside Cockpit (Suit, Shoulders, Arms, Gloves, Steering Wheel, Helmet & Halo)
  const driverGroup = new THREE.Group();
  const suitTorso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.32), bodyMat);
  suitTorso.position.set(0, 0.44, 0.44);
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), secMat);
  shoulderL.position.set(0.16, 0.50, 0.46);
  const shoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), secMat);
  shoulderR.position.set(-0.16, 0.50, 0.46);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.34), bodyMat);
  armL.position.set(0.14, 0.48, 0.68);
  armL.rotation.y = -0.18;
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.34), bodyMat);
  armR.position.set(-0.14, 0.48, 0.68);
  armR.rotation.y = 0.18;
  const gloveL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), secMat);
  gloveL.position.set(0.11, 0.49, 0.86);
  const gloveR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), secMat);
  gloveR.position.set(-0.11, 0.49, 0.86);
  const f1Wheel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.04), carbonMat);
  f1Wheel.position.set(0, 0.50, 0.89);
  const wheelScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.05, 0.045),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  wheelScreen.position.set(0, 0.52, 0.89);

  const helmetHead = new THREE.Group();
  helmetHead.position.set(0, 0.66, 0.46);
  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 14), secMat);
  const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.38), accMat);
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.08, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.95, roughness: 0.08 })
  );
  visor.position.set(0, 0.02, 0.15);
  helmetHead.add(helmetShell, helmetStripe, visor);
  carDriverHelmets[carIndex] = helmetHead;

  driverGroup.add(suitTorso, shoulderL, shoulderR, armL, armR, gloveL, gloveR, f1Wheel, wheelScreen, helmetHead);
  carGroup.add(driverGroup);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.036, 8, 16, Math.PI), carbonMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.set(0, 0.65, 0.58);
  const haloCenterPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.06), carbonMat);
  haloCenterPost.position.set(0, 0.57, 0.88);
  carGroup.add(haloRing, haloCenterPost);

  // 8. 4 Open-Wheel Pirelli Tires + Wishbones
  const wheelConfigs = [
    { x:  1.10, z:  2.02, radius: 0.40, width: 0.38, front: true },
    { x: -1.10, z:  2.02, radius: 0.40, width: 0.38, front: true },
    { x:  1.16, z: -1.48, radius: 0.44, width: 0.48, front: false },
    { x: -1.16, z: -1.48, radius: 0.44, width: 0.48, front: false }
  ];

  carWheelGroups[carIndex] = [];
  carFrontWheelSteer[carIndex] = [];
  wheelConfigs.forEach((w) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(w.x, w.radius, w.z);
    const spinGroup = new THREE.Group();

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(w.radius, w.radius, w.width, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    spinGroup.add(tire);

    const stripeRing = new THREE.Mesh(new THREE.TorusGeometry(w.radius * 0.74, 0.024, 6, 18), pirelliRingMat);
    stripeRing.rotation.y = Math.PI / 2;
    stripeRing.position.x = w.x > 0 ? w.width / 2 + 0.005 : -w.width / 2 - 0.005;
    spinGroup.add(stripeRing);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(w.radius * 0.54, w.radius * 0.54, w.width + 0.02, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    const brakeDuct = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.28), carbonMat);
    brakeDuct.position.x = w.x > 0 ? -w.width / 2 - 0.05 : w.width / 2 + 0.05;
    steerPivot.add(brakeDuct);

    steerPivot.add(spinGroup);
    carGroup.add(steerPivot);

    carWheelGroups[carIndex].push(spinGroup);
    if (w.front) carFrontWheelSteer[carIndex].push(steerPivot);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(w.x) * 0.85, 0.035, 0.09), carbonMat);
    upperArm.position.set(w.x * 0.52, w.radius + 0.08, w.z);
    const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(w.x) * 0.85, 0.035, 0.09), carbonMat);
    lowerArm.position.set(w.x * 0.52, w.radius - 0.08, w.z);
    carGroup.add(upperArm, lowerArm);
  });

  // 9. Rear Rain Light & Exhaust
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.34, 10), rimMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0, 0.48, -2.02);
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xff1e17 }));
  tailLight.position.set(0, 0.34, -2.08);
  carGroup.add(exhaust, tailLight);

  carGroup.scale.set(1.16, 1.16, 1.16);
  return carGroup;
}

// ============================================================================
// VOLUMETRIC 3D CLOUDS + BROADSIDE LEFT-TO-RIGHT TOW-PLANE & POSTER
// ============================================================================
function buildVolumetricClouds() {
  cloudClusters = [];
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.92
  });

  const puffGeos = [
    new THREE.SphereGeometry(7.5, 10, 8),
    new THREE.SphereGeometry(5.8, 10, 8),
    new THREE.SphereGeometry(4.6, 8, 8)
  ];

  for (let c = 0; c < 16; c++) {
    const cloud = new THREE.Group();
    const angle = (c / 16) * Math.PI * 2;
    const radius = 135 + (c % 4) * 38;
    const baseY = 58 + (c % 5) * 9;

    const puffs = [
      { x: 0,    y: 0,    z: 0,    g: 0, sx: 1.5, sy: 0.75, sz: 1.1 },
      { x: 6.5,  y: -0.8, z: 1.5,  g: 1, sx: 1.3, sy: 0.70, sz: 1.0 },
      { x: -6.2, y: -0.6, z: -1.2, g: 1, sx: 1.3, sy: 0.72, sz: 1.0 },
      { x: 2.8,  y: 2.2,  z: -1.5, g: 2, sx: 1.2, sy: 0.80, sz: 1.0 },
      { x: -3.0, y: 1.8,  z: 2.0,  g: 2, sx: 1.1, sy: 0.75, sz: 1.0 }
    ];

    puffs.forEach((p) => {
      const m = new THREE.Mesh(puffGeos[p.g], cloudMat);
      m.position.set(p.x, p.y, p.z);
      m.scale.set(p.sx, p.sy, p.sz);
      cloud.add(m);
    });

    cloud.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
    cloud.lookAt(0, baseY, 0);
    scene3D.add(cloud);

    cloudClusters.push({ mesh: cloud, angle, radius, baseY, orbitSpeed: 0.014 + (c % 3) * 0.004 });
  }
}

function buildSkyTowPlane() {
  skyPlaneGroup = new THREE.Group();

  const fuselageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.35 });
  const redTrimMat  = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.3 });
  const goldMat     = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
  const darkMat     = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.42, 6.8, 12), fuselageMat);
  body.rotation.z = Math.PI / 2;
  skyPlaneGroup.add(body);

  const noseSpinner = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 12), redTrimMat);
  noseSpinner.rotation.z = -Math.PI / 2;
  noseSpinner.position.set(4.1, 0, 0);
  skyPlaneGroup.add(noseSpinner);

  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 1.54), redTrimMat);
  skyPlaneGroup.add(sideStripe);

  const cockpitGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  cockpitGlass.scale.set(1.6, 0.85, 0.95);
  cockpitGlass.position.set(0.8, 0.55, 0);
  skyPlaneGroup.add(cockpitGlass);

  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 11.2), fuselageMat);
  mainWing.position.set(0.6, 0.25, 0);
  const wingTips = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.20, 11.8), redTrimMat);
  wingTips.position.set(0.6, 0.25, 0);
  skyPlaneGroup.add(wingTips, mainWing);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.1, 0.18), redTrimMat);
  tailFin.position.set(-2.9, 1.05, 0);
  const tailFinStripe = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.4, 0.20), goldMat);
  tailFinStripe.position.set(-2.9, 1.45, 0);
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.15, 3.8), fuselageMat);
  tailWing.position.set(-3.0, 0.32, 0);
  skyPlaneGroup.add(tailFin, tailFinStripe, tailWing);

  skyPlanePropeller = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 0.28), darkMat);
  skyPlanePropeller.position.set(4.85, 0, 0);
  skyPlaneGroup.add(skyPlanePropeller);

  const towCableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 5.2, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  towCableTop.rotation.z = Math.PI / 2 + 0.18;
  towCableTop.position.set(-6.0, 0.5, 0);

  const towCableBot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 5.2, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  towCableBot.rotation.z = Math.PI / 2 - 0.18;
  towCableBot.position.set(-6.0, -0.5, 0);

  const spreaderBar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 8), redTrimMat);
  spreaderBar.position.set(-8.5, 0, 0);
  skyPlaneGroup.add(towCableTop, towCableBot, spreaderBar);

  const bCanvas = document.createElement("canvas");
  bCanvas.width = 1024;
  bCanvas.height = 192;
  const bCtx = bCanvas.getContext("2d");

  bCtx.fillStyle = "#facc15";
  bCtx.fillRect(0, 0, 1024, 192);
  bCtx.fillStyle = "#e10600";
  bCtx.fillRect(0, 0, 1024, 24);
  bCtx.fillRect(0, 168, 1024, 24);
  bCtx.strokeStyle = "#090d16";
  bCtx.lineWidth = 10;
  bCtx.strokeRect(5, 5, 1014, 182);

  bCtx.fillStyle = "#090d16";
  bCtx.font = "bold 62px sans-serif";
  bCtx.textAlign = "center";
  bCtx.fillText("🏁 APEX GRAND PRIX · SEPOLIA 🏁", 512, 118);

  const bTex = new THREE.CanvasTexture(bCanvas);
  skyBannerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(25.0, 4.5),
    new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide })
  );
  skyBannerMesh.position.set(-21.2, 0, 0);
  skyPlaneGroup.add(skyBannerMesh);

  skyPlaneGroup.scale.set(1.35, 1.35, 1.35);
  skyPlaneGroup.visible = false;
  scene3D.add(skyPlaneGroup);
}

// ============================================================================
// 1-LEG INFLATABLE AIR DANCER TUBE MEN ON THE GRASS AROUND THE CIRCUIT
// ============================================================================
function buildAirDancers(curve) {
  airDancers = [];
  const placements = [
    { u: 0.030, side: -1, offset: 14.0, color: 0xe10600, stripe: 0xfacc15 }, // Main straight start
    { u: 0.095, side:  1, offset: 14.5, color: 0xf97316, stripe: 0xffffff }, // Before Turn 1 chicane
    { u: 0.175, side: -1, offset: 14.2, color: 0x1e3a8a, stripe: 0xfacc15 }, // Prima Variante inner grass
    { u: 0.270, side: -1, offset: 14.5, color: 0x14b8a6, stripe: 0xffffff }, // Curva Grande entry
    { u: 0.450, side: -1, offset: 14.5, color: 0xe10600, stripe: 0xffffff }, // Lesmo infield grass
    { u: 0.620, side: -1, offset: 14.5, color: 0xfacc15, stripe: 0x090d16 }, // Serraglio back straight
    { u: 0.780, side: -1, offset: 14.5, color: 0x2563eb, stripe: 0xfacc15 }, // Ascari exit grass
    { u: 0.920, side: -1, offset: 14.2, color: 0xf97316, stripe: 0xffffff }  // Parabolica final corner
  ];

  const baseMat  = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.6 });
  const grilleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Smiley face texture for the inflatable head
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 128;
  faceCanvas.height = 128;
  const fCtx = faceCanvas.getContext("2d");
  fCtx.clearRect(0, 0, 128, 128);
  // Eyes
  fCtx.fillStyle = "#090d16";
  fCtx.beginPath();
  fCtx.arc(44, 48, 9, 0, Math.PI * 2);
  fCtx.arc(84, 48, 9, 0, Math.PI * 2);
  fCtx.fill();
  fCtx.fillStyle = "#ffffff";
  fCtx.beginPath();
  fCtx.arc(41, 45, 3, 0, Math.PI * 2);
  fCtx.arc(81, 45, 3, 0, Math.PI * 2);
  fCtx.fill();
  // Big open laughing mouth
  fCtx.fillStyle = "#090d16";
  fCtx.beginPath();
  fCtx.arc(64, 72, 22, 0, Math.PI, false);
  fCtx.fill();
  fCtx.fillStyle = "#ef4444";
  fCtx.beginPath();
  fCtx.arc(64, 84, 11, 0, Math.PI, true);
  fCtx.fill();
  const faceTex = new THREE.CanvasTexture(faceCanvas);

  placements.forEach((p, idx) => {
    const pt = curve.getPointAt(p.u);
    const tan = curve.getTangentAt(p.u).normalize();
    const norm = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const root = new THREE.Group();
    root.position.copy(pt).addScaledVector(norm, p.side * p.offset);
    root.position.y = 0.05;

    const bodyMat   = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.45 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: p.stripe, roughness: 0.45 });

    // Air blower drum base
    const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.65, 14), baseMat);
    blower.position.y = 0.32;
    const blowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 6, 16), grilleMat);
    blowerRing.rotation.x = Math.PI / 2;
    blowerRing.position.y = 0.64;
    root.add(blower, blowerRing);

    // 4 articulated 1-leg tube segments stacked vertically so the whole body whips like real fabric!
    const seg1 = new THREE.Group(); // Lower leg
    seg1.position.y = 0.65;
    const legTube = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.85, 12), bodyMat);
    legTube.position.y = 0.92;
    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), stripeMat);
    band1.position.y = 1.65;
    seg1.add(legTube, band1);

    const seg2 = new THREE.Group(); // Mid torso
    seg2.position.y = 1.80;
    const torsoTube = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.42, 1.75, 12), bodyMat);
    torsoTube.position.y = 0.87;
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.25, 12), stripeMat);
    band2.position.y = 1.55;
    seg2.add(torsoTube, band2);

    const seg3 = new THREE.Group(); // Shoulders + Head + Flailing Arms
    seg3.position.y = 1.70;
    const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.40, 1.35, 12), bodyMat);
    upperTorso.position.y = 0.67;

    // Head + happy face
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 12), bodyMat);
    headMesh.position.y = 1.55;
    const faceDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })
    );
    faceDecal.position.set(0, 1.55, 0.42);
    const faceDecalBack = faceDecal.clone();
    faceDecalBack.position.set(0, 1.55, -0.42);
    faceDecalBack.rotation.y = Math.PI;

    // 3 fluttering hair ribbons on top of the head
    const hairGroup = new THREE.Group();
    hairGroup.position.y = 1.95;
    [-0.18, 0, 0.18].forEach((hx, hi) => {
      const strand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.06, 0.75, 6),
        hi === 1 ? stripeMat : bodyMat
      );
      strand.position.set(hx, 0.35, 0);
      strand.rotation.z = hx * 1.4;
      hairGroup.add(strand);
    });

    // Left & Right 2-segment floppy tube arms
    const leftArm = new THREE.Group();
    leftArm.position.set(0.38, 1.15, 0);
    const lArmUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.35, 8), stripeMat);
    lArmUpper.position.set(0.55, 0.35, 0);
    lArmUpper.rotation.z = -1.05;
    const leftForearm = new THREE.Group();
    leftForearm.position.set(1.08, 0.68, 0);
    const lArmLower = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 1.15, 8), bodyMat);
    lArmLower.position.set(0.45, 0.32, 0);
    lArmLower.rotation.z = -0.85;
    leftForearm.add(lArmLower);
    leftArm.add(lArmUpper, leftForearm);

    const rightArm = new THREE.Group();
    rightArm.position.set(-0.38, 1.15, 0);
    const rArmUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.35, 8), stripeMat);
    rArmUpper.position.set(-0.55, 0.35, 0);
    rArmUpper.rotation.z = 1.05;
    const rightForearm = new THREE.Group();
    rightForearm.position.set(-1.08, 0.68, 0);
    const rArmLower = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 1.15, 8), bodyMat);
    rArmLower.position.set(-0.45, 0.32, 0);
    rArmLower.rotation.z = 0.85;
    rightForearm.add(rArmLower);
    rightArm.add(rArmUpper, rightForearm);

    seg3.add(upperTorso, headMesh, faceDecal, faceDecalBack, hairGroup, leftArm, rightArm);
    seg2.add(seg3);
    seg1.add(seg2);
    root.add(seg1);

    // Face toward the track
    root.lookAt(pt.x, 0.05, pt.z);
    root.scale.set(1.22, 1.22, 1.22);
    scene3D.add(root);

    airDancers.push({
      seg1,
      seg2,
      seg3,
      leftArm,
      leftForearm,
      rightArm,
      rightForearm,
      hairGroup,
      phase: idx * 1.37
    });
  });
}

// ============================================================================
// REAL F1 PAINTED GRASS & RUNOFF APRON ADVERTISEMENTS
// ============================================================================
function buildPaintedGrassAdvertisements(curve) {
  const ads = [
    { u: 0.045, side: -1, offset: 12.2, w: 28, h: 9.2, bg: "#009e49", stripe: "#0055a5", label: "APEX · ERC20" },
    { u: 0.145, side:  1, offset: 12.6, w: 26, h: 9.2, bg: "#0055a5", stripe: "#e10600", label: "SEPOLIA · 0.0" },
    { u: 0.185, side: -1, offset: 12.4, w: 26, h: 9.2, bg: "#009e49", stripe: "#e10600", label: "MONZA · APEX" },
    { u: 0.285, side: -1, offset: 12.6, w: 28, h: 9.5, bg: "#0055a5", stripe: "#009e49", label: "MG3012 · WEB3" },
    { u: 0.420, side: -1, offset: 12.6, w: 28, h: 9.5, bg: "#009e49", stripe: "#0055a5", label: "APEX · TOKEN" },
    { u: 0.560, side: -1, offset: 12.6, w: 28, h: 9.5, bg: "#0055a5", stripe: "#e10600", label: "F1 · STADIUM" },
    { u: 0.710, side: -1, offset: 12.6, w: 28, h: 9.5, bg: "#009e49", stripe: "#e10600", label: "APEX · ERC20" },
    { u: 0.880, side: -1, offset: 12.6, w: 28, h: 9.5, bg: "#0055a5", stripe: "#009e49", label: "SEPOLIA · 0.0" },
    { u: 0.945, side: -1, offset: 12.2, w: 28, h: 9.2, bg: "#009e49", stripe: "#0055a5", label: "MONZA · APEX" }
  ];

  ads.forEach((ad) => {
    const pt = curve.getPointAt(ad.u);
    const tan = curve.getTangentAt(ad.u).normalize();
    const norm = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = ad.bg;
    ctx.fillRect(0, 0, 512, 192);

    ctx.fillStyle = ad.stripe;
    ctx.beginPath();
    ctx.moveTo(0, 132);
    ctx.lineTo(512, 162);
    ctx.lineTo(512, 192);
    ctx.lineTo(0, 192);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 182);

    const cx = 74, cy = 90, spikes = 5, outerR = 34, innerR = 14;
    ctx.beginPath();
    for (let s = 0; s < spikes * 2; s++) {
      const r = s % 2 === 0 ? outerR : innerR;
      const a = (s * Math.PI) / spikes - Math.PI / 2;
      const sx = cx + Math.cos(a) * r;
      const sy = cy + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = "#e10600";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "italic bold 52px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(ad.label, 126, 108);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(ad.w, ad.h), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(pt).addScaledVector(norm, ad.side * ad.offset);
    mesh.position.y = 0.09;
    mesh.rotation.z = -Math.atan2(tan.z, tan.x);
    scene3D.add(mesh);
  });
}

// ============================================================================
// CENTERPIECE ROTATING HOLOGRAPHIC CHAMPIONSHIP SPHERE (IN THE MIDDLE!)
// ============================================================================
function buildCenterRotatingSphere() {
  const centerGroup = new THREE.Group();
  centerGroup.position.set(4, 0, -4);

  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 19.5, 0.35, 32),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.4 })
  );
  plaza.position.y = 0.18;
  centerGroup.add(plaza);

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(6.5, 8.2, 2.2, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 })
  );
  plinth.position.y = 1.25;
  centerGroup.add(plinth);

  const plinthGlow = new THREE.Mesh(
    new THREE.TorusGeometry(7.4, 0.22, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  plinthGlow.rotation.x = Math.PI / 2;
  plinthGlow.position.y = 2.35;
  centerGroup.add(plinthGlow);

  const sCanvas = document.createElement("canvas");
  sCanvas.width = 1024;
  sCanvas.height = 512;
  const ctx = sCanvas.getContext("2d");

  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 512);
  bgGrad.addColorStop(0.0, "#090d16");
  bgGrad.addColorStop(0.25, "#1e3a8a");
  bgGrad.addColorStop(0.50, "#e10600");
  bgGrad.addColorStop(0.75, "#f97316");
  bgGrad.addColorStop(1.0, "#090d16");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 3;
  for (let gx = 0; gx <= 1024; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 512);
    ctx.stroke();
  }
  for (let gy = 0; gy <= 512; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(1024, gy);
    ctx.stroke();
  }

  for (let cx = 0; cx < 32; cx++) {
    for (let cy = 0; cy < 2; cy++) {
      ctx.fillStyle = (cx + cy) % 2 === 0 ? "#ffffff" : "#090d16";
      ctx.fillRect(cx * 32, 128 + cy * 20, 32, 20);
      ctx.fillRect(cx * 32, 344 + cy * 20, 32, 20);
    }
  }

  ctx.fillStyle = "rgba(9, 13, 24, 0.88)";
  ctx.fillRect(0, 188, 1024, 136);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 188, 1024, 8);
  ctx.fillRect(0, 316, 1024, 8);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("★ APEX GRAND PRIX ★   SEPOLIA ARENA", 512, 270);

  const sphereTex = new THREE.CanvasTexture(sCanvas);
  sphereTex.wrapS = THREE.RepeatWrapping;
  sphereTex.wrapT = THREE.ClampToEdgeWrapping;

  centerSphereMesh = new THREE.Mesh(
    new THREE.SphereGeometry(9.2, 32, 24),
    new THREE.MeshBasicMaterial({ map: sphereTex })
  );
  centerSphereMesh.position.y = 12.6;
  centerGroup.add(centerSphereMesh);

  centerSphereCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(3.2, 0),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true })
  );
  centerSphereCore.position.y = 24.2;
  centerGroup.add(centerSphereCore);

  centerSphereRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(11.6, 0.24, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  centerSphereRing1.position.y = 12.6;
  centerSphereRing1.rotation.x = 1.15;
  centerGroup.add(centerSphereRing1);

  centerSphereRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(12.8, 0.20, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  centerSphereRing2.position.y = 12.6;
  centerSphereRing2.rotation.x = -1.15;
  centerSphereRing2.rotation.y = 0.5;
  centerGroup.add(centerSphereRing2);

  scene3D.add(centerGroup);
}

// ============================================================================
// TRACK RIBBON, F1 CIRCUIT FURNITURE & TALL STADIUM WITH RAILINGS
// ============================================================================
function createMonzaTrackRibbon(curve, width, yHeight, material) {
  const divisions = 440;
  const points = curve.getSpacedPoints(divisions);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= divisions; i++) {
    const u = i / divisions;
    const pt = points[i];
    const tangent = curve.getTangentAt(u).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

    const leftPt = pt.clone().addScaledVector(normal, width / 2);
    const rightPt = pt.clone().addScaledVector(normal, -width / 2);

    positions.push(leftPt.x, yHeight, leftPt.z);
    positions.push(rightPt.x, yHeight, rightPt.z);

    uvs.push(0, u * 68);
    uvs.push(1, u * 68);

    if (i < divisions) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function buildRealF1CircuitFeatures(curve) {
  const circuitCenter = new THREE.Vector3(0, 0, -4);

  function getOutward(u) {
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    const out = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    if (pt.clone().add(out).distanceTo(circuitCenter) < pt.distanceTo(circuitCenter)) {
      out.negate();
    }
    return { pt, tan, out };
  }

  // Gravel Traps + Stacked Red/White Tyre Barriers at Heavy Corners
  const cornerUs = [0.16, 0.19, 0.39, 0.51, 0.71, 0.91];
  const tyreRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  const tyreWhtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const gravelMat  = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 });
  const sharedTyreGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.25, 8);

  cornerUs.forEach((cu) => {
    const { pt, tan, out } = getOutward(cu);

    const gravel = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.5), gravelMat);
    gravel.rotation.x = -Math.PI / 2;
    gravel.position.copy(pt).addScaledVector(out, 17.5);
    gravel.position.y = 0.05;
    gravel.rotation.z = -Math.atan2(tan.z, tan.x);
    scene3D.add(gravel);

    for (let k = -3; k <= 4; k++) {
      const stack = new THREE.Mesh(sharedTyreGeo, k % 2 === 0 ? tyreRedMat : tyreWhtMat);
      const pos = pt.clone().addScaledVector(out, 18.2).addScaledVector(tan, k * 1.35);
      pos.y = 0.63;
      stack.position.copy(pos);
      scene3D.add(stack);
    }
  });

  // Orange Apex Bollards at Chicanes
  const apexUs = [0.155, 0.195, 0.395, 0.705];
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  apexUs.forEach((au) => {
    const { pt, out } = getOutward(au);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.95, 8), bollardMat);
    bollard.position.copy(pt).addScaledVector(out, -7.6);
    bollard.position.y = 0.48;
    scene3D.add(bollard);
  });

  // Overhead DRS Zone Bridges
  const drsUs = [0.05, 0.58];
  drsUs.forEach((du) => {
    const { pt, tan } = getOutward(du);
    const bridge = new THREE.Group();

    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.8, 0.55), legMat);
    legL.position.set(8.6, 3.4, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.8, 0.55), legMat);
    legR.position.set(-8.6, 3.4, 0);

    const drsCanvas = document.createElement("canvas");
    drsCanvas.width = 512;
    drsCanvas.height = 64;
    const dCtx = drsCanvas.getContext("2d");
    dCtx.fillStyle = "#060a14";
    dCtx.fillRect(0, 0, 512, 64);
    dCtx.fillStyle = "#22c55e";
    dCtx.font = "bold 30px sans-serif";
    dCtx.textAlign = "center";
    dCtx.fillText("◀  DRS ACTIVATION ZONE  ▶", 256, 43);

    const header = new THREE.Mesh(
      new THREE.BoxGeometry(17.8, 1.05, 0.65),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drsCanvas) })
    );
    header.position.set(0, 6.5, 0);

    bridge.add(legL, legR, header);
    bridge.position.copy(pt);
    bridge.rotation.y = Math.atan2(tan.x, tan.z);
    scene3D.add(bridge);
  });

  // FIA Pit Lane Wall & Team Garages
  const pitWall = new THREE.Mesh(
    new THREE.BoxGeometry(62, 1.15, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
  );
  pitWall.position.set(-4, 0.58, 34.8);
  scene3D.add(pitWall);

  const garageBlock = new THREE.Mesh(
    new THREE.BoxGeometry(58, 4.4, 7.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
  );
  garageBlock.position.set(-4, 2.2, 27.5);
  scene3D.add(garageBlock);

  const pitSignCanvas = document.createElement("canvas");
  pitSignCanvas.width = 512;
  pitSignCanvas.height = 64;
  const pCtx = pitSignCanvas.getContext("2d");
  pCtx.fillStyle = "#e10600";
  pCtx.fillRect(0, 0, 512, 64);
  pCtx.fillStyle = "#ffffff";
  pCtx.font = "bold 30px sans-serif";
  pCtx.textAlign = "center";
  pCtx.fillText("FIA FORMULA 1 PADDOCK & PIT LANE", 256, 43);

  const pitSign = new THREE.Mesh(
    new THREE.BoxGeometry(56, 1.1, 0.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pitSignCanvas) })
  );
  pitSign.position.set(-4, 4.6, 31.3);
  scene3D.add(pitSign);
}

function drawSpeechBubbleTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(14, 10, 292, 66, 20);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(146, 76);
  ctx.lineTo(160, 102);
  ctx.lineTo(174, 76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#090d16";
  ctx.font = "bold 25px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 160, 52);

  return new THREE.CanvasTexture(canvas);
}

function buildPerimeterStadiumRing(curve) {
  const segments = 32;
  const shirtPalette = [
    0xe10600, 0xf97316, 0x14b8a6, 0x2563eb, 0xfacc15, 0x10b981,
    0xa855f7, 0xec4899, 0x38bdf8, 0xf43f5e, 0x84cc16, 0xffffff,
    0xf59e0b, 0x6366f1
  ];
  const skinPalette = [0xffe0bd, 0xfcd34d, 0xe0ac69, 0xc68642, 0x8d5524, 0x5c3818];

  const shirtMaterials = shirtPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  const skinMaterials  = skinPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
  const shadesMat      = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  const poleMat        = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const railMat        = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const steelMat    = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
  const roofDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 });
  const roofRedMat  = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.3 });
  const barrierMat  = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.4, metalness: 0.4 });

  const ribbonCanvas = document.createElement("canvas");
  ribbonCanvas.width = 512;
  ribbonCanvas.height = 64;
  const rCtx = ribbonCanvas.getContext("2d");
  rCtx.fillStyle = "#090d16";
  rCtx.fillRect(0, 0, 512, 64);
  rCtx.fillStyle = "#38bdf8";
  rCtx.font = "bold 26px sans-serif";
  rCtx.textAlign = "center";
  rCtx.fillText("☁ APEX TOKEN   ·   ☁ SEPOLIA   ·   ☁ MONZA", 256, 41);
  const upperRibbonMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ribbonCanvas) });

  const sharedTorsoGeo   = new THREE.CylinderGeometry(0.24, 0.28, 0.75, 6);
  const sharedHeadGeo    = new THREE.SphereGeometry(0.20, 6, 6);
  const sharedCapGeo     = new THREE.CylinderGeometry(0.18, 0.21, 0.11, 6);
  const sharedBrimGeo    = new THREE.BoxGeometry(0.26, 0.04, 0.18);
  const sharedShadesGeo  = new THREE.BoxGeometry(0.26, 0.06, 0.08);
  const sharedScarfGeo   = new THREE.TorusGeometry(0.22, 0.055, 6, 10);
  const sharedArmGeo     = new THREE.BoxGeometry(0.11, 0.55, 0.11);
  const sharedFlagPole   = new THREE.CylinderGeometry(0.02, 0.02, 0.95, 5);
  const sharedFlagCloth  = new THREE.BoxGeometry(0.46, 0.30, 0.03);
  const sharedFoamFinger = new THREE.BoxGeometry(0.16, 0.36, 0.08);

  const circuitCenter = new THREE.Vector3(0, 0, -4);

  for (let i = 0; i < segments; i++) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    let outward = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

    if (pt.clone().add(outward).distanceTo(circuitCenter) < pt.distanceTo(circuitCenter)) {
      outward.negate();
    }

    const standPos = pt.clone().addScaledVector(outward, 26.5);
    const angleY = Math.atan2(outward.x, outward.z);

    const bayGroup = new THREE.Group();
    const bayWidth = 23.5;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 1.5, 0.8), barrierMat);
    wall.position.set(0, 0.75, -6.4);
    bayGroup.add(wall);

    const topFrontRail = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 0.10, 0.10), railMat);
    topFrontRail.position.set(0, 3.25, -6.4);
    const midFrontRail = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 0.08, 0.08), railMat);
    midFrontRail.position.set(0, 2.55, -6.4);
    const lowFrontRail = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 0.08, 0.08), railMat);
    lowFrontRail.position.set(0, 1.95, -6.4);
    bayGroup.add(topFrontRail, midFrontRail, lowFrontRail);

    for (let p = -2; p <= 2; p++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), railMat);
      post.position.set(p * (bayWidth / 5), 2.4, -6.4);
      bayGroup.add(post);
    }

    for (let tier = 0; tier < 6; tier++) {
      const tierY = 1.15 + tier * 1.75;
      const tierZ = -4.2 + tier * 2.05;

      const step = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 1.75, 2.3), concreteMat);
      step.position.set(0, tierY, tierZ);
      bayGroup.add(step);

      if (tier === 2 || tier === 4) {
        const tierRail = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 0.08, 0.08), railMat);
        tierRail.position.set(0, tierY + 1.45, tierZ - 1.05);
        bayGroup.add(tierRail);
        for (let rp = -2; rp <= 2; rp++) {
          const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 5), railMat);
          rPost.position.set(rp * (bayWidth / 5), tierY + 1.05, tierZ - 1.05);
          bayGroup.add(rPost);
        }
      }

      const fansPerRow = 5;
      for (let f = 0; f < fansPerRow; f++) {
        const fanGroup = new THREE.Group();
        const seed = i * 7 + tier * 13 + f * 19;
        const shirtMat = shirtMaterials[seed % shirtMaterials.length];
        const accMat   = shirtMaterials[(seed + 4) % shirtMaterials.length];
        const skinMat  = skinMaterials[(i + tier + f) % skinMaterials.length];

        const torso = new THREE.Mesh(sharedTorsoGeo, shirtMat);
        torso.position.y = 0.38;

        const head = new THREE.Mesh(sharedHeadGeo, skinMat);
        head.position.y = 0.92;

        const cap = new THREE.Mesh(sharedCapGeo, accMat);
        cap.position.y = 1.07;
        const brim = new THREE.Mesh(sharedBrimGeo, accMat);
        brim.position.set(0, 1.03, -0.16);

        const shades = new THREE.Mesh(sharedShadesGeo, shadesMat);
        shades.position.set(0, 0.94, -0.17);

        const scarf = new THREE.Mesh(sharedScarfGeo, accMat);
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 0.72;

        const armL = new THREE.Mesh(sharedArmGeo, shirtMat);
        armL.position.set(0.30, 0.78, 0);
        armL.rotation.z = -0.45;

        const armR = new THREE.Mesh(sharedArmGeo, shirtMat);
        armR.position.set(-0.30, 0.78, 0);
        armR.rotation.z = 0.45;

        fanGroup.add(torso, head, cap, brim, shades, scarf, armL, armR);

        if (seed % 3 === 0) {
          const pole = new THREE.Mesh(sharedFlagPole, poleMat);
          pole.position.set(0.42, 1.25, -0.05);
          const flag = new THREE.Mesh(sharedFlagCloth, accMat);
          flag.position.set(0.64, 1.54, -0.05);
          fanGroup.add(pole, flag);
        } else if (seed % 3 === 1) {
          const foam = new THREE.Mesh(sharedFoamFinger, accMat);
          foam.position.set(-0.42, 1.15, -0.04);
          fanGroup.add(foam);
        }

        const fx = -bayWidth / 2 + 2.2 + f * 4.4 + (tier % 2) * 0.8;
        const fy = tierY + 0.88;
        const fz = tierZ;
        fanGroup.position.set(fx, fy, fz);

        bayGroup.add(fanGroup);

        const worldX = standPos.x + Math.cos(angleY) * fx + Math.sin(angleY) * fz;
        const worldZ = standPos.z - Math.sin(angleY) * fx + Math.cos(angleY) * fz;

        jumpingSpectators.push({
          mesh: fanGroup,
          baseY: fy,
          worldX,
          worldZ,
          phase: (i * 0.9) + (tier * 1.3) + (f * 2.1),
          speed: 5.2 + (f % 3) * 1.3
        });
      }
    }

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 14.5, 1.0), steelMat);
    backWall.position.set(0, 7.25, 7.2);
    bayGroup.add(backWall);

    const upperRibbon = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 1.35, 0.45), upperRibbonMat);
    upperRibbon.position.set(0, 12.6, 5.2);
    bayGroup.add(upperRibbon);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(bayWidth + 0.6, 0.55, 14.5),
      i % 4 === 0 ? roofRedMat : roofDarkMat
    );
    roof.position.set(0, 14.6, 0.5);
    roof.rotation.x = -0.11;
    bayGroup.add(roof);

    if (i % 4 === 0) {
      const lightBar = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.7, 0.5),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      lightBar.position.set(0, 15.2, -6.2);
      bayGroup.add(lightBar);
    }

    bayGroup.position.copy(standPos);
    bayGroup.rotation.y = angleY;
    scene3D.add(bayGroup);
  }

  const initialTex = drawSpeechBubbleTexture(FAN_SHOUTS[0]);
  const bubbleMat = new THREE.SpriteMaterial({ map: initialTex, transparent: true, opacity: 1.0 });
  activeBubbleSprite = new THREE.Sprite(bubbleMat);
  activeBubbleSprite.scale.set(5.4, 1.9, 1);
  scene3D.add(activeBubbleSprite);
}

function buildSkyDome() {
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 512;
  skyCanvas.height = 256;
  const ctx = skyCanvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.00, "#0b1938");
  grad.addColorStop(0.32, "#1e40af");
  grad.addColorStop(0.60, "#38bdf8");
  grad.addColorStop(0.82, "#fdba74");
  grad.addColorStop(1.00, "#fef08a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene3D.add(skyDome);
}

function renderScrollingFinishBanner(dtSec) {
  if (!finishSignCtx || !finishSignTex) return;

  const w = finishSignCanvas.width;
  const h = finishSignCanvas.height;
  const tickerText = "🏁  APEX GRAND PRIX  ·  FINISH  ·  MONZA STADIUM  ·  ";

  finishSignCtx.fillStyle = "#090d16";
  finishSignCtx.fillRect(0, 0, w, h);

  finishSignCtx.fillStyle = "#e10600";
  finishSignCtx.fillRect(0, 0, w, 12);
  finishSignCtx.fillRect(0, h - 12, w, 12);

  finishSignCtx.font = "bold 36px sans-serif";
  finishSignCtx.fillStyle = "#ffffff";
  const textWidth = finishSignCtx.measureText(tickerText).width;

  finishScrollX = (finishScrollX + dtSec * 145) % textWidth;

  for (let x = -finishScrollX; x < w + textWidth; x += textWidth) {
    finishSignCtx.fillText(tickerText, x, 61);
  }

  finishSignTex.needsUpdate = true;
}

function initMonza3D() {
  const container = document.getElementById("monza3dContainer");
  if (!container) return;
  if (typeof THREE === "undefined") {
    container.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:#f87171;padding:1rem;text-align:center;">⚠️ 3D engine (Three.js) failed to load from CDN. Check your internet connection and refresh.</div>';
    return;
  }

  const width = container.clientWidth || 1100;
  const height = container.clientHeight || 540;

  scene3D = new THREE.Scene();
  scene3D.background = new THREE.Color(0x38bdf8);

  camera3D = new THREE.PerspectiveCamera(48, width / height, 0.5, 1000);
  camera3D.position.set(-64, 10, 55);

  renderer3D = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer3D.setSize(width, height);
  renderer3D.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer3D.shadowMap.enabled = true;
  renderer3D.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer3D.domElement);

  buildSkyDome();
  buildVolumetricClouds();
  buildSkyTowPlane();

  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x1e293b, 1.3);
  scene3D.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sunLight.position.set(70, 125, 80);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  const d = 135;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene3D.add(sunLight);

  // Stadium Turf Ground
  const groundCanvas = document.createElement("canvas");
  groundCanvas.width = 256;
  groundCanvas.height = 256;
  const gCtx = groundCanvas.getContext("2d");
  gCtx.fillStyle = "#163026";
  gCtx.fillRect(0, 0, 256, 256);
  gCtx.fillStyle = "#1b3b2f";
  gCtx.fillRect(0, 0, 128, 256);
  const groundTex = new THREE.CanvasTexture(groundCanvas);
  groundTex.wrapS = THREE.RepeatWrapping;
  groundTex.wrapT = THREE.RepeatWrapping;
  groundTex.repeat.set(40, 40);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 800),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene3D.add(ground);

  // Monza Circuit Spline
  const monzaWaypoints = [
    new THREE.Vector3(-42, 0,  46),
    new THREE.Vector3( 28, 0,  46),
    new THREE.Vector3( 44, 0,  44),
    new THREE.Vector3( 52, 0,  37),
    new THREE.Vector3( 62, 0,  39),
    new THREE.Vector3( 86, 0,  22),
    new THREE.Vector3( 94, 0, -14),
    new THREE.Vector3( 85, 0, -26),
    new THREE.Vector3( 75, 0, -35),
    new THREE.Vector3( 52, 0, -56),
    new THREE.Vector3( 22, 0, -58),
    new THREE.Vector3(-18, 0, -34),
    new THREE.Vector3(-56, 0, -44),
    new THREE.Vector3(-76, 0, -32),
    new THREE.Vector3(-96, 0,   4),
    new THREE.Vector3(-92, 0,  36),
    new THREE.Vector3(-70, 0,  46)
  ];
  monzaCurve3D = new THREE.CatmullRomCurve3(monzaWaypoints, true, "centripetal", 0.5);

  buildCurvatureSpeedLUT(monzaCurve3D);

  // Asphalt Road Texture
  const roadCanvas = document.createElement("canvas");
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rCtx = roadCanvas.getContext("2d");
  rCtx.fillStyle = "#262f3d";
  rCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = "#19202b";
  rCtx.fillRect(36, 0, 52, 256);
  rCtx.fillRect(168, 0, 52, 256);
  rCtx.fillStyle = "#ffffff";
  rCtx.fillRect(4, 0, 8, 256);
  rCtx.fillRect(244, 0, 8, 256);
  rCtx.fillStyle = "rgba(255, 255, 255, 0.55)";
  rCtx.fillRect(125, 16, 6, 96);
  rCtx.fillRect(125, 144, 6, 96);
  const roadTex = new THREE.CanvasTexture(roadCanvas);
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;

  const kerbCanvas = document.createElement("canvas");
  kerbCanvas.width = 64;
  kerbCanvas.height = 64;
  const kCtx = kerbCanvas.getContext("2d");
  kCtx.fillStyle = "#e10600";
  kCtx.fillRect(0, 0, 64, 32);
  kCtx.fillStyle = "#ffffff";
  kCtx.fillRect(0, 32, 64, 32);
  const kerbTex = new THREE.CanvasTexture(kerbCanvas);
  kerbTex.wrapS = THREE.RepeatWrapping;
  kerbTex.wrapT = THREE.RepeatWrapping;

  const runoffMat  = new THREE.MeshStandardMaterial({ color: 0x3b485e, roughness: 0.85, side: THREE.DoubleSide });
  const kerbMat    = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.55, side: THREE.DoubleSide });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.65, metalness: 0.1, side: THREE.DoubleSide });

  scene3D.add(createMonzaTrackRibbon(monzaCurve3D, 23.0, 0.06, runoffMat));
  scene3D.add(createMonzaTrackRibbon(monzaCurve3D, 16.4, 0.12, kerbMat));
  scene3D.add(createMonzaTrackRibbon(monzaCurve3D, 13.8, 0.18, asphaltMat));

  // Painted Grass Sponsor Aprons + 1-Leg Air Dancers + Real F1 Track Furniture
  buildPaintedGrassAdvertisements(monzaCurve3D);
  buildAirDancers(monzaCurve3D);
  buildRealF1CircuitFeatures(monzaCurve3D);

  // Start / Finish Overpass Gantry with Dynamic Scrolling LED Banner
  const startPt = monzaCurve3D.getPointAt(0);
  const startTan = monzaCurve3D.getTangentAt(0).normalize();
  const gantryAngle = Math.atan2(startTan.x, startTan.z);

  const gantryGroup = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe10600, metalness: 0.5, roughness: 0.25 });
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 8.6, 0.95), pillarMat);
  pLeft.position.set(8.4, 4.3, 0);
  const pRight = new THREE.Mesh(new THREE.BoxGeometry(0.95, 8.6, 0.95), pillarMat);
  pRight.position.set(-8.4, 4.3, 0);

  finishSignCanvas = document.createElement("canvas");
  finishSignCanvas.width = 512;
  finishSignCanvas.height = 96;
  finishSignCtx = finishSignCanvas.getContext("2d");
  finishSignTex = new THREE.CanvasTexture(finishSignCanvas);
  renderScrollingFinishBanner(0);

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(17.6, 1.5, 1.0),
    new THREE.MeshBasicMaterial({ map: finishSignTex })
  );
  banner.position.set(0, 8.2, 0);

  const chkCanvas = document.createElement("canvas");
  chkCanvas.width = 128;
  chkCanvas.height = 32;
  const cCtx = chkCanvas.getContext("2d");
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 4; y++) {
      cCtx.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#090d16";
      cCtx.fillRect(x * 8, y * 8, 8, 8);
    }
  }
  const chkTex = new THREE.CanvasTexture(chkCanvas);
  const chkStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(13.8, 2.8),
    new THREE.MeshStandardMaterial({ map: chkTex, roughness: 0.5, side: THREE.DoubleSide })
  );
  chkStrip.rotation.x = -Math.PI / 2;
  chkStrip.position.y = 0.21;

  gantryGroup.add(pLeft, pRight, banner, chkStrip);
  gantryGroup.position.copy(startPt);
  gantryGroup.rotation.y = gantryAngle;
  scene3D.add(gantryGroup);

  // Tall 6-Tier Perimeter Stadium with Railings
  jumpingSpectators = [];
  buildPerimeterStadiumRing(monzaCurve3D);

  // Rotating Holographic Centerpiece Sphere in the Middle of the Track
  buildCenterRotatingSphere();

  // Build & Add the 4 Detailed Open-Wheel F1 Cars
  f1CarMeshes = [];
  TEAMS.forEach((team, idx) => {
    const car = buildOpenWheelF1Car(team, idx);
    scene3D.add(car);
    f1CarMeshes.push(car);
  });

  resetTrackCars();

  window.addEventListener("resize", () => {
    if (!container || !renderer3D || !camera3D) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera3D.aspect = w / h;
    camera3D.updateProjectionMatrix();
    renderer3D.setSize(w, h);
  });

  let lastFrameMs = performance.now();
  function renderLoop3D(now) {
    requestAnimationFrame(renderLoop3D);
    const currentMs = now || performance.now();
    const dtSec = Math.min(0.05, (currentMs - lastFrameMs) * 0.001);
    lastFrameMs = currentMs;

    updateCarsCrowdAndCamera3D(currentMs, dtSec);
    renderer3D.render(scene3D, camera3D);
  }
  renderLoop3D(lastFrameMs);
}

const LANE_SHIFTS_3D = [-2.5, 2.5, -2.5, 2.5];

function updateCarsCrowdAndCamera3D(nowMs, dtSec = 0.016) {
  const tSec = nowMs * 0.001;

  // 0A. Rotate the Giant Centerpiece Sphere & Orbital Rings continuously
  if (centerSphereMesh) {
    centerSphereMesh.rotation.y += dtSec * 0.55;
  }
  if (centerSphereRing1) {
    centerSphereRing1.rotation.z += dtSec * 0.85;
  }
  if (centerSphereRing2) {
    centerSphereRing2.rotation.z -= dtSec * 0.65;
  }
  if (centerSphereCore) {
    centerSphereCore.rotation.y -= dtSec * 1.4;
    centerSphereCore.rotation.x += dtSec * 0.9;
  }

  // 0B. Throttle Finish Gantry LED Marquee to ~12 FPS
  if (nowMs - lastBannerTickMs >= 80) {
    const bannerDt = (nowMs - lastBannerTickMs) * 0.001;
    lastBannerTickMs = nowMs;
    renderScrollingFinishBanner(Math.min(0.2, bannerDt));
  }

  // 0C. Drift 3D Volumetric Clouds gently across the sky
  for (let c = 0; c < cloudClusters.length; c++) {
    const cl = cloudClusters[c];
    cl.angle += cl.orbitSpeed * dtSec;
    cl.mesh.position.x = Math.cos(cl.angle) * cl.radius;
    cl.mesh.position.z = Math.sin(cl.angle) * cl.radius;
    cl.mesh.position.y = cl.baseY + Math.sin(tSec * 0.6 + c) * 1.1;
  }

  // 0D. Tow-Plane with Poster flying LEFT-TO-RIGHT broadside across the sky every 10 seconds!
  if (skyPlaneGroup) {
    const cycle10s = tSec % 10.0;
    if (cycle10s < 7.5) {
      skyPlaneGroup.visible = true;
      const frac = cycle10s / 7.5;
      const px = -165 + frac * 350;
      const pz = -12;
      const py = 27 + Math.sin(tSec * 2.0) * 1.1;

      skyPlaneGroup.position.set(px, py, pz);
      skyPlaneGroup.rotation.set(0.06, 0, Math.sin(tSec * 2.0) * 0.03);
      if (skyPlanePropeller) skyPlanePropeller.rotation.x += dtSec * 36;
      if (skyBannerMesh) skyBannerMesh.rotation.y = Math.sin(tSec * 5.5) * 0.05;
    } else {
      skyPlaneGroup.visible = false;
    }
  }

  // 0E. Animate the 1-Leg Inflatable Air Dancers whipping & waving in the wind!
  for (let d = 0; d < airDancers.length; d++) {
    const ad = airDancers[d];
    const p = ad.phase;
    ad.seg1.rotation.z = Math.sin(tSec * 4.2 + p) * 0.22;
    ad.seg1.rotation.x = Math.cos(tSec * 3.1 + p) * 0.14;

    ad.seg2.rotation.z = Math.sin(tSec * 5.4 + p + 0.9) * 0.30;
    ad.seg2.rotation.x = Math.cos(tSec * 4.0 + p + 0.7) * 0.18;

    ad.seg3.rotation.z = Math.sin(tSec * 6.5 + p + 1.8) * 0.34;
    ad.seg3.rotation.x = Math.cos(tSec * 5.2 + p + 1.4) * 0.22;

    ad.leftArm.rotation.z = Math.sin(tSec * 9.5 + p) * 0.65;
    ad.leftForearm.rotation.z = Math.cos(tSec * 12.0 + p) * 0.75;

    ad.rightArm.rotation.z = Math.cos(tSec * 9.2 + p + 1.1) * 0.65;
    ad.rightForearm.rotation.z = Math.sin(tSec * 11.8 + p + 1.1) * 0.75;

    ad.hairGroup.rotation.z = Math.sin(tSec * 11.0 + p) * 0.35;
  }

  // 1. Animate jumping stadium spectators
  const jumpBoost = isRaceAnimating3D ? 0.50 : 0.28;
  for (let i = 0; i < jumpingSpectators.length; i++) {
    const fan = jumpingSpectators[i];
    fan.mesh.position.y = fan.baseY + Math.abs(Math.sin(tSec * fan.speed + fan.phase)) * jumpBoost;
  }

  // 2. Dynamic 4-second rotating Speech Bubble directly above a cheering spectator
  if (activeBubbleSprite && jumpingSpectators.length > 0) {
    const bubblePeriod = 4000;
    const elapsedSinceSwitch = nowMs - lastBubbleSwitchMs;

    if (elapsedSinceSwitch >= bubblePeriod || lastBubbleFanIdx < 0) {
      lastBubbleSwitchMs = nowMs;
      let candidateIndices = [];
      for (let i = 0; i < jumpingSpectators.length; i += 4) {
        const fan = jumpingSpectators[i];
        if (camera3D) {
          const dx = fan.worldX - camera3D.position.x;
          const dz = fan.worldZ - camera3D.position.z;
          if (dx * dx + dz * dz < 95 * 95) {
            candidateIndices.push(i);
          }
        }
      }
      if (candidateIndices.length === 0) {
        candidateIndices = [Math.floor(Math.random() * jumpingSpectators.length)];
      }
      lastBubbleFanIdx = candidateIndices[Math.floor(Math.random() * candidateIndices.length)];

      let nextQuote = Math.floor(Math.random() * FAN_SHOUTS.length);
      if (nextQuote === lastBubbleQuoteIdx) nextQuote = (nextQuote + 1) % FAN_SHOUTS.length;
      lastBubbleQuoteIdx = nextQuote;

      if (activeBubbleSprite.material.map) activeBubbleSprite.material.map.dispose();
      activeBubbleSprite.material.map = drawSpeechBubbleTexture(FAN_SHOUTS[nextQuote]);
      activeBubbleSprite.material.needsUpdate = true;
    }

    const cycleFrac = (nowMs - lastBubbleSwitchMs) / bubblePeriod;
    let alpha = 1.0;
    if (cycleFrac < 0.08) alpha = cycleFrac / 0.08;
    else if (cycleFrac > 0.87) alpha = Math.max(0, (1.0 - cycleFrac) / 0.13);
    activeBubbleSprite.material.opacity = alpha;

    const chosenFan = jumpingSpectators[lastBubbleFanIdx];
    activeBubbleSprite.position.set(chosenFan.worldX, chosenFan.mesh.position.y + 2.45, chosenFan.worldZ);
  }

  if (!monzaCurve3D || f1CarMeshes.length < 4) return;

  let leaderProgress = -999;
  let leaderIdx = 0;
  let leaderCornerSharpness = 0;

  for (let i = 0; i < 4; i++) {
    const curvedProg = mapTimeToRealisticTrackU(carProgress3D[i]);
    const rawU = curvedProg % 1;
    const u = rawU < 0 ? rawU + 1 : rawU;

    const pt = monzaCurve3D.getPointAt(u);
    const tangent = monzaCurve3D.getTangentAt(u).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

    const uAhead = (u + 0.012) % 1;
    const tanAhead = monzaCurve3D.getTangentAt(uAhead).normalize();
    const cornerSharpness = Math.acos(Math.max(-1, Math.min(1, tangent.dot(tanAhead))));
    const apexPull = Math.max(0.45, 1.0 - cornerSharpness * 3.2);

    const carPos = pt.clone().addScaledVector(normal, LANE_SHIFTS_3D[i] * apexPull);
    carPos.y = 0.19;

    f1CarMeshes[i].position.copy(carPos);

    const targetHeading = Math.atan2(tangent.x, tangent.z);
    let deltaHeading = targetHeading - prevCarHeading[i];
    while (deltaHeading > Math.PI) deltaHeading -= Math.PI * 2;
    while (deltaHeading < -Math.PI) deltaHeading += Math.PI * 2;
    prevCarHeading[i] += deltaHeading * 0.25;

    f1CarMeshes[i].rotation.set(0, prevCarHeading[i], 0);

    const steerAngle = Math.max(-0.34, Math.min(0.34, deltaHeading * 3.2));
    if (carFrontWheelSteer[i]) {
      carFrontWheelSteer[i].forEach((pivot) => {
        pivot.rotation.y = steerAngle;
      });
    }
    if (carDriverHelmets[i]) {
      carDriverHelmets[i].rotation.y = steerAngle * 0.75;
    }

    if (isRaceAnimating3D && carWheelGroups[i]) {
      const wheelSpeed = Math.max(0.14, 0.36 - cornerSharpness * 1.1);
      carWheelGroups[i].forEach((wg) => {
        wg.rotation.x += wheelSpeed;
      });
    }

    if (curvedProg > leaderProgress) {
      leaderProgress = curvedProg;
      leaderIdx = i;
      leaderCornerSharpness = cornerSharpness;
    }
  }

  if (isRaceAnimating3D) {
    const speedFactor = Math.max(0.25, Math.min(1.0, 1.0 - leaderCornerSharpness * 2.2));
    F1Audio.updateEngineRPM(speedFactor);
  }

  const sectorEl = document.getElementById("sectorOverlay");
  if (sectorEl) {
    const uLead = ((leaderProgress % 1) + 1) % 1;
    if (!isRaceAnimating3D && !isPostRaceFinishCam && leaderProgress <= 0) {
      sectorEl.textContent = "MONZA GRANDSTAND STADIUM · STARTING GRID";
    } else if (isPostRaceFinishCam) {
      sectorEl.textContent = "CHECKERED FLAG · VICTORY CELEBRATION AT MONZA";
    } else if (uLead < 0.24) {
      sectorEl.textContent = "SECTOR 1 · DRS STRAIGHT & PRIMA VARIANTE CHICANE";
    } else if (uLead < 0.56) {
      sectorEl.textContent = "SECTOR 2 · CURVA GRANDE BOWL & LESMO";
    } else if (uLead < 0.84) {
      sectorEl.textContent = "SECTOR 3 · SERRAGLIO DRS & VARIANTE ASCARI";
    } else {
      sectorEl.textContent = "FINAL TURN · PARABOLICA STADIUM TO FINISH";
    }
  }

  // SMOOTH CAMERA CONTROLLER
  if (cameraMode === "stadium") {
    const targetCam = new THREE.Vector3(-12, 74, 106);
    const targetLook = new THREE.Vector3(0, 4, 4);
    camera3D.position.lerp(targetCam, 0.08);
    camera3D.lookAt(targetLook);
  } else if (isPostRaceFinishCam) {
    const leaderCar = f1CarMeshes[leaderIdx];
    const targetCam = new THREE.Vector3(24, 11.5, 62);
    camera3D.position.lerp(targetCam, 0.07);
    camera3D.lookAt(leaderCar.position.clone().add(new THREE.Vector3(0, 1.4, 0)));
  } else if (!isRaceAnimating3D && leaderProgress <= 0) {
    const targetCam = new THREE.Vector3(-64, 9.8, 56);
    const targetLook = new THREE.Vector3(-22, 2.4, 46);
    camera3D.position.lerp(targetCam, 0.08);
    camera3D.lookAt(targetLook);
  } else {
    const leaderCar = f1CarMeshes[leaderIdx];
    const uLead = ((leaderProgress % 1) + 1) % 1;
    const leadTan = monzaCurve3D.getTangentAt(uLead).normalize();

    const camOffset = leadTan.clone().multiplyScalar(-15.5).add(new THREE.Vector3(0, 6.8, 0));
    const desiredCamPos = leaderCar.position.clone().add(camOffset);
    camera3D.position.lerp(desiredCamPos, 0.14);
    camera3D.lookAt(leaderCar.position.clone().add(leadTan.clone().multiplyScalar(12)).add(new THREE.Vector3(0, 1.3, 0)));
  }
}

function updateLiveTower(progressArr) {
  const tower = document.getElementById("liveStandings");
  if (!tower) return;

  const ranked = progressArr
    .map((prog, idx) => ({ idx, prog }))
    .sort((a, b) => b.prog - a.prog);

  tower.innerHTML = ranked
    .map(
      (item, pos) =>
        `<span class="tower-pill ${TEAMS[item.idx].cls}"><i class="team-dot ${TEAMS[item.idx].cls}"></i> P${pos + 1} ${TEAMS[item.idx].short}</span>`
    )
    .join("");
}

function resetTrackCars() {
  isRaceAnimating3D = false;
  isPostRaceFinishCam = false;
  F1Audio.stopEngine();
  carProgress3D = [-0.014, -0.032, -0.050, -0.068];
  const initTan = monzaCurve3D ? monzaCurve3D.getTangentAt(0).normalize() : new THREE.Vector3(1, 0, 0);
  const initYaw = Math.atan2(initTan.x, initTan.z);
  prevCarHeading = [initYaw, initYaw, initYaw, initYaw];

  document.querySelectorAll(".light").forEach((l) => (l.className = "light"));
  const lapBox = document.getElementById("lapDisplay");
  if (lapBox) lapBox.textContent = "STARTING GRID · 2 LAPS";
  updateLiveTower([4, 3, 2, 1]);
}

function animateGrandPrix(winningTeam) {
  return new Promise((resolve) => {
    resetTrackCars();

    const lapDisplay = document.getElementById("lapDisplay");
    const outcomeBanner = document.getElementById("raceOutcomeBanner");

    const lights = document.querySelectorAll(".light");
    lights.forEach((light, idx) => {
      setTimeout(() => {
        light.classList.add("on");
        lapDisplay.textContent = `FORMATION · LIGHT ${idx + 1}/5`;
        F1Audio.playStartLightBeep(false);
      }, idx * 200);
    });

    setTimeout(() => {
      lights.forEach((light) => {
        light.classList.remove("on");
        light.classList.add("go");
      });
      F1Audio.playStartLightBeep(true);
      F1Audio.startEngine();

      isRaceAnimating3D = true;
      isPostRaceFinishCam = false;
      const RACE_DURATION_MS = 10000;
      const startTime = performance.now();

      const loserTargets = [2.060, 2.040, 2.020];
      let loserIdx = 0;
      const targetLaps = [0, 0, 0, 0];
      const wavePhases = [0.5, 2.1, 3.7, 5.1];

      for (let i = 0; i < 4; i++) {
        targetLaps[i] = i === winningTeam ? 2.088 : loserTargets[loserIdx++];
      }

      const gridSlots = [-0.014, -0.032, -0.050, -0.068];
      let lastHudStage = "";

      function step(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / RACE_DURATION_MS);

        const baseEase = t < 0.12
          ? (t / 0.12) * (t / 0.12) * 0.08
          : 0.08 + ((t - 0.12) / 0.88) * 0.92;

        const battleEnvelope = Math.sin(Math.PI * t) * Math.max(0, 1 - t * 1.15);

        for (let i = 0; i < 4; i++) {
          const surge = Math.sin(t * Math.PI * 2.5 + wavePhases[i]) * 0.024 * battleEnvelope;
          const startPos = gridSlots[i];
          carProgress3D[i] = startPos + (targetLaps[i] - startPos) * baseEase + surge;
        }

        const leaderCurved = Math.max(...carProgress3D.map(mapTimeToRealisticTrackU));
        let hudStage = "LAP1";
        if (leaderCurved >= 1.0 && t < 0.88) hudStage = "LAP2";
        else if (t >= 0.88) hudStage = "FINISH";

        if (hudStage !== lastHudStage) {
          lastHudStage = hudStage;
          if (hudStage === "LAP1") {
            lapDisplay.textContent = "LAP 1 / 2 · MONZA BATTLE";
          } else if (hudStage === "LAP2") {
            lapDisplay.textContent = "LAP 2 / 2 · FINAL LAP";
            outcomeBanner.innerHTML = "🔥 <strong>FINAL LAP AT MONZA!</strong> Slipstream battle through Parabolica onto the main straight!";
          } else {
            lapDisplay.textContent = "CHECKERED FLAG · P1 FINISH";
          }
        }

        updateLiveTower(carProgress3D);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          isRaceAnimating3D = false;
          isPostRaceFinishCam = true;
          F1Audio.stopEngine();
          F1Audio.playVictoryFanfare();
          resolve();
        }
      }

      requestAnimationFrame(step);
    }, 1100);
  });
}

async function startGrandPrix() {
  F1Audio.ensureContext();
  if (!gameContract) {
    await connectWallet();
    if (!gameContract) return;
  }

  const betVal = document.getElementById("betAmount").value;
  if (!betVal || Number(betVal) < 10 || Number(betVal) > 1000) {
    showBanner("⚠️ Enter a valid wager between 10 and 1,000 APEX.", "error");
    return;
  }

  const raceBtn = document.getElementById("raceBtn");
  const outcomeBanner = document.getElementById("raceOutcomeBanner");
  const txLinkBox = document.getElementById("txLinkBox");

  try {
    raceBtn.disabled = true;
    resetTrackCars();
    outcomeBanner.className = "outcome-banner";

    const weiBet = ethers.utils.parseEther(String(betVal));
    await ensureAllowance(weiBet);

    outcomeBanner.innerHTML = `⏳ Confirm your <strong>${betVal} APEX</strong> race entry on <strong>${TEAMS[selectedTeam].name}</strong> in MetaMask...`;
    showBanner("🏁 Confirm the Grand Prix race transaction in MetaMask...", "");
    const tx = await gameContract.raceGrandPrix(selectedTeam, weiBet);

    const etherscanUrl = `https://sepolia.etherscan.io/tx/${tx.hash}`;
    txLinkBox.innerHTML = `Tx Hash: <a href="${etherscanUrl}" target="_blank" rel="noopener">${tx.hash.slice(0, 18)}...</a> (Mining on Sepolia...)`;
    outcomeBanner.innerHTML = "🏎️ Cars lined up on the Monza starting grid! Waiting for Sepolia confirmation...";

    const receipt = await tx.wait();
    txLinkBox.innerHTML = `Confirmed in Block #${receipt.blockNumber} · <a href="${etherscanUrl}" target="_blank" rel="noopener">View on Etherscan ↗</a>`;

    const event = receipt.events?.find((e) => e.event === "RaceFinished");
    const winningTeam = event ? Number(event.args.winningTeam) : 0;
    const won = event ? Boolean(event.args.won) : false;
    const payoutFormatted = event ? Number(ethers.utils.formatEther(event.args.payout)).toFixed(0) : "0";

    outcomeBanner.innerHTML = "🚦 LIGHTS OUT AND AWAY WE GO — 2 LAPS OF MONZA!";
    await animateGrandPrix(winningTeam);

    const winnerName = TEAMS[winningTeam].name;
    if (won) {
      outcomeBanner.className = "outcome-banner win";
      outcomeBanner.innerHTML = `🏆 <strong>${winnerName.toUpperCase()} WINS AT MONZA!</strong> You won <strong>+${payoutFormatted} APEX</strong> — sent straight to your MetaMask wallet!`;
      showBanner(`🏆 Victory! +${payoutFormatted} APEX credited to your wallet.`, "success");
    } else {
      outcomeBanner.className = "outcome-banner lose";
      outcomeBanner.innerHTML = `🏁 <strong>${winnerName}</strong> took P1 at the checkered flag! Your pick (${TEAMS[selectedTeam].name}) missed P1. Try another Grand Prix!`;
      showBanner(`Race finished: ${winnerName} won P1 at Monza. Better luck next lap!`, "");
    }

    await refreshAll();
  } catch (err) {
    outcomeBanner.className = "outcome-banner lose";
    outcomeBanner.textContent = `❌ Race cancelled or failed: ${parseError(err)}`;
    showBanner(`❌ Transaction error: ${parseError(err)}`, "error");
  } finally {
    raceBtn.disabled = false;
  }
}

async function buyVipPass() {
  if (!gameContract) {
    await connectWallet();
    if (!gameContract) return;
  }

  const vipBtn = document.getElementById("vipBtn");
  try {
    vipBtn.disabled = true;
    const vipPriceWei = ethers.utils.parseEther("250");
    await ensureAllowance(vipPriceWei);

    showBanner("👑 Confirm VIP Paddock Pass purchase (250 APEX) in MetaMask...", "");
    const tx = await gameContract.buyVipPass();
    await tx.wait();
    showBanner("👑 Welcome to the VIP Paddock! All team multipliers boosted by +1x.", "success");
    await refreshAll();
  } catch (err) {
    showBanner(`❌ VIP upgrade failed: ${parseError(err)}`, "error");
    vipBtn.disabled = false;
  }
}

async function claimStreakBonus() {
  if (!gameContract) return;

  const btn = document.getElementById("streakBtn");
  try {
    btn.disabled = true;
    showBanner("🎁 Confirm your 150 APEX Loyalty Bonus claim in MetaMask...", "");
    const tx = await gameContract.claimDailyStreakBonus();
    await tx.wait();
    showBanner("🎉 150 APEX Pit-Crew Loyalty Bonus added to your wallet!", "success");
    await refreshAll();
  } catch (err) {
    showBanner(`❌ Bonus claim failed: ${parseError(err)}`, "error");
    btn.disabled = false;
  }
}

async function transferApex() {
  if (!tokenContract) {
    await connectWallet();
    if (!tokenContract) return;
  }

  const toAddr = document.getElementById("transferTo").value.trim();
  const amount = document.getElementById("transferAmount").value;
  const statusEl = document.getElementById("transferStatus");

  if (!ethers.utils.isAddress(toAddr)) {
    statusEl.textContent = "❌ Please enter a valid Ethereum 0x wallet address.";
    return;
  }
  if (!amount || Number(amount) <= 0) {
    statusEl.textContent = "❌ Please enter an APEX amount greater than 0.";
    return;
  }

  const btn = document.getElementById("transferBtn");
  try {
    btn.disabled = true;
    statusEl.textContent = "⏳ Confirm APEX transfer in MetaMask...";
    const weiAmount = ethers.utils.parseEther(String(amount));
    const tx = await tokenContract.transfer(toAddr, weiAmount);
    statusEl.innerHTML = `Sending... <a href="https://sepolia.etherscan.io/tx/${tx.hash}" target="_blank" rel="noopener">View Tx ↗</a>`;
    await tx.wait();
    statusEl.innerHTML = `✅ Sent ${amount} APEX! <a href="https://sepolia.etherscan.io/tx/${tx.hash}" target="_blank" rel="noopener">Confirmed on Etherscan ↗</a>`;
    document.getElementById("transferAmount").value = "";
    await refreshAll();
  } catch (err) {
    statusEl.textContent = `❌ Transfer failed: ${parseError(err)}`;
  } finally {
    btn.disabled = false;
  }
}

window.addEventListener("load", () => {
  initMonza3D();
  initWallet(false);
});

if (window.ethereum) {
  window.ethereum.on("accountsChanged", () => location.reload());
  window.ethereum.on("chainChanged", () => location.reload());
}