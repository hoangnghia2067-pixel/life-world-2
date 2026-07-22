// =================================================================
// 🎣 FISHING.JS - HỆ THỐNG CÂU CÁ (FIX HOÀN TOÀN CLICK NÚT & GIAO DIỆN)
// =================================================================

var fishState = "IDLE";
var activeFishTarget = null; 
var biteTimer = null;        
var biteDuration = 2500;     
var showExclamation = false; 

var fishBobber = { x: 0, y: 0 };
var shadowFish = { x: -999, y: -999 };
var caughtFishAnim = null;
var reelAnim = null;   
var missAnim = null;   

const REEL_DURATION = 270;   
const STOW_DURATION = 35;    

function getHeldItem() {
  if (typeof playerData !== "undefined" && playerData && playerData.equippedTool) {
    return playerData.equippedTool;
  }
  return null;
}

/**
 * Kiểm tra điểm phao có nằm trên ô Nước hay FISH_ZONE không
 */
function isPositionInWater(px, py) {
  const col = Math.floor(px / TILE_SIZE);
  const row = Math.floor(py / TILE_SIZE);

  if (typeof WORLD_MAP !== "undefined" && WORLD_MAP[row] && WORLD_MAP[row][col] === 2) {
    return true;
  }

  if (typeof FISH_ZONE !== "undefined" && typeof inRectTile === "function" && inRectTile(col, row, FISH_ZONE)) {
    return true;
  }

  return false;
}

/**
 * Xử lý sự kiện bấm nút câu cá
 */
function handleFishInteract(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }

  const heldItem = getHeldItem();

  if (!heldItem || !heldItem.name || !heldItem.name.includes("Cần Câu")) {
    if (typeof toastMessage === "function") {
      toastMessage("⚠️ Bạn cần chọn 'Trang bị' Cần Câu trong túi đồ trước!");
    }
    return;
  }

  if (fishState === "IDLE") {
    startFishingProcess();
  } else if (fishState === "BITING") {
    pullFishHook();
  } else if (fishState === "WAITING") {
    cancelFishing("Bỏ câu cá.");
  }
}

/**
 * Quăng mồi & Tạo bóng cá
 */
function startFishingProcess() {
  if (typeof player !== "undefined") {
    player.moving = false;
    player.path = [];
  }

  const facingDir = (typeof player !== "undefined" && player.facing) ? player.facing : 1;
  const targetBobberX = player.x + facingDir * 65;
  const targetBobberY = player.y + 15;

  // Kiểm tra phao câu rơi xuống nước
  if (!isPositionInWater(targetBobberX, targetBobberY)) {
    if (typeof toastMessage === "function") {
      toastMessage("⚠️ Bạn cần quăng phao xuống nước!");
    }
    return;
  }

  fishState = "CASTING";
  showExclamation = false;
  reelAnim = null;
  missAnim = null;

  if (typeof castAnim !== "undefined") {
    castAnim.timer = 0;
  }

  fishBobber.x = targetBobberX;
  fishBobber.y = targetBobberY;

  const randomAngle = Math.random() * Math.PI * 2;
  shadowFish.x = fishBobber.x + Math.cos(randomAngle) * 90;
  shadowFish.y = fishBobber.y + Math.sin(randomAngle) * 90;

  const fishes = (typeof GAME_DATA !== "undefined" && GAME_DATA.items && GAME_DATA.items.fishes)
    ? GAME_DATA.items.fishes
    : [
        { id: "f1", name: "Cá Chép", sellPrice: 35, icon: "🐟", weight: 60 },
        { id: "f2", name: "Cá Hồi Gold", sellPrice: 110, icon: "🐠", weight: 25 },
        { id: "f3", name: "Ủng Rách", sellPrice: 2, icon: "👢", weight: 15 }
      ];

  const totalWeight = fishes.reduce((s, f) => s + (f.weight || 10), 0);
  let roll = Math.random() * totalWeight;
  activeFishTarget = fishes[0];

  for (const f of fishes) {
    if (roll < (f.weight || 10)) {
      activeFishTarget = f;
      break;
    }
    roll -= (f.weight || 10);
  }

  const price = activeFishTarget.sellPrice || 10;
  if (price > 70) {
    biteDuration = 1200 + Math.random() * 400;
  } else if (price > 35) {
    biteDuration = 1800 + Math.random() * 500;
  } else {
    biteDuration = 2500 + Math.random() * 700;
  }

  if (typeof playChime === "function") playChime(440, 0.1);
  showFishingButtonUI();

  // Ném dây (~500ms) rồi cá mới bắt đầu bơi lại
  setTimeout(() => {
    if (fishState === "CASTING") fishState = "WAITING";
  }, 500);
}

/**
 * Cập nhật bóng cá & Animation
 */
function updateFishingState() {
  if (fishState === "IDLE") return;

  if ((fishState === "WAITING" || fishState === "CASTING") && shadowFish.x !== -999) {
    const dx = fishBobber.x - shadowFish.x;
    const dy = fishBobber.y - shadowFish.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 5) {
      const wiggle = Math.sin(Date.now() / 120) * 0.8;
      shadowFish.x += (dx / dist) * 0.7 - (dy / dist) * wiggle * 0.2;
      shadowFish.y += (dy / dist) * 0.7 + (dx / dist) * wiggle * 0.2;
    } else if (fishState === "WAITING") {
      triggerFishBite();
    }
  }

  if (fishState === "REELING" && reelAnim) {
    reelAnim.tick++;
    const tension = Math.sin(reelAnim.tick * 0.25) * 10;
    const wildSwivel = Math.cos(reelAnim.tick * 0.15) * 12;

    reelAnim.shakeX = Math.sin(reelAnim.tick * 0.8) * tension + wildSwivel + (Math.random() - 0.5) * 4;
    reelAnim.shakeY = Math.cos(reelAnim.tick * 0.6) * (tension * 0.5) + (Math.random() - 0.5) * 3;

    if (reelAnim.tick >= REEL_DURATION) {
      beginFishFlyToHand();
    }
  }

  if (fishState === "FLYING" && caughtFishAnim) {
    caughtFishAnim.progress += 1 / 25;
    const t = Math.min(caughtFishAnim.progress, 1);

    caughtFishAnim.currentX = caughtFishAnim.startX + (caughtFishAnim.targetX - caughtFishAnim.startX) * t;
    caughtFishAnim.currentY = caughtFishAnim.startY + (caughtFishAnim.targetY - caughtFishAnim.startY) * t - Math.sin(t * Math.PI) * 50;
    caughtFishAnim.scale = 1;

    if (t >= 1) {
      beginStowFish();
    }
  }

  if (fishState === "STOWING" && caughtFishAnim) {
    caughtFishAnim.tick++;
    const t = caughtFishAnim.tick / STOW_DURATION;
    caughtFishAnim.bounce = Math.max(0, Math.sin(t * Math.PI * 3)) * (1 - t) * 6;
    caughtFishAnim.scale = Math.max(0, 1 - Math.max(0, t - 0.4) * 1.7);

    if (caughtFishAnim.tick >= STOW_DURATION) {
      finishCatchFish();
    }
  }

  if (fishState === "MISSED" && missAnim) {
    missAnim.tick++;
    const t = missAnim.tick / missAnim.duration;
    shadowFish.x += missAnim.dx;
    shadowFish.y += missAnim.dy;
    missAnim.opacity = Math.max(0, 1 - t);

    if (missAnim.tick >= missAnim.duration) {
      fishState = "IDLE";
      missAnim = null;
      hideFishingButtonUI();
    }
  }
}

function triggerFishBite() {
  fishState = "BITING";
  showExclamation = true;

  if (typeof playChime === "function") playChime(880, 0.15, "sawtooth");
  showFishingButtonUI();

  clearTimeout(biteTimer);
  biteTimer = setTimeout(() => {
    if (fishState === "BITING") {
      missFish();
    }
  }, biteDuration);
}

function pullFishHook() {
  clearTimeout(biteTimer);
  showExclamation = false;
  fishState = "REELING";
  showFishingButtonUI();

  reelAnim = { tick: 0, shakeX: 0, shakeY: 0 };
  if (typeof playChime === "function") playChime(750, 0.2);
}

function beginFishFlyToHand() {
  fishState = "FLYING";
  reelAnim = null;

  caughtFishAnim = {
    startX: fishBobber.x,
    startY: fishBobber.y,
    targetX: player.x + (player.facing || 1) * 10,
    targetY: player.y - 6,
    currentX: fishBobber.x,
    currentY: fishBobber.y,
    progress: 0,
    tick: 0,
    scale: 1,
    bounce: 0,
    icon: (activeFishTarget && activeFishTarget.icon) || "🐟"
  };

  if (typeof playChime === "function") playChime(920, 0.15);
}

function beginStowFish() {
  fishState = "STOWING";
  if (caughtFishAnim) caughtFishAnim.tick = 0;
  if (typeof playChime === "function") playChime(560, 0.12);
}

function finishCatchFish() {
  fishState = "IDLE";
  caughtFishAnim = null;

  const caught = activeFishTarget;
  if (!caught) return;

  if (typeof addInventoryItem === "function") {
    addInventoryItem({
      id: caught.id,
      name: caught.name,
      icon: caught.icon,
      desc: `Có thể bán với giá ${caught.sellPrice} Vàng.`,
      sellPrice: caught.sellPrice,
      category: "fish"
    });
  }

  if (typeof playerData !== "undefined" && playerData.stats) {
    playerData.stats.fishCaught = (playerData.stats.fishCaught || 0) + 1;
  }

  if (typeof incrementQuestProgress === "function") {
    incrementQuestProgress("fish", 1);
  }

  if (typeof saveGameData === "function") saveGameData();
  if (typeof updateUI === "function") updateUI();
  if (typeof toastMessage === "function") {
    toastMessage(`🎉 Thu hoạch thành công ${caught.icon} ${caught.name}!`);
  }

  showFishingButtonUI();
}

function missFish() {
  fishState = "MISSED";
  showExclamation = false;
  clearTimeout(biteTimer);

  const dx = shadowFish.x - fishBobber.x;
  const dy = shadowFish.y - fishBobber.y;
  const dist = Math.hypot(dx, dy) || 1;
  missAnim = {
    tick: 0,
    duration: 26,
    dx: (dx / dist) * 6 + (Math.random() - 0.5) * 2,
    dy: (dy / dist) * 6 + (Math.random() - 0.5) * 2,
    opacity: 1
  };

  if (typeof playChime === "function") playChime(220, 0.15, "sawtooth");
  if (typeof toastMessage === "function") {
    toastMessage("💨 Cá đã ăn mất mồi và bơi mất!");
  }

  showFishingButtonUI();
}

function cancelFishing(msg) {
  fishState = "IDLE";
  showExclamation = false;
  reelAnim = null;
  missAnim = null;
  clearTimeout(biteTimer);
  showFishingButtonUI();
  if (msg && typeof toastMessage === "function") toastMessage(msg);
}

// =================================================================
// 🎨 VẼ CÁC HIỆU ỨNG CÂU CÁ TRÊN CANVAS
// =================================================================

function drawFishing(ctx) {
  if (fishState === "IDLE") return;

  const facingDir = (typeof player !== "undefined" && player.facing) ? player.facing : 1;
  const handX = player.x + facingDir * 18;
  const handY = player.y - 8;

  let bobX = fishBobber.x;
  let bobY = fishBobber.y;

  if (fishState === "REELING" && reelAnim) {
    bobX += reelAnim.shakeX;
    bobY += reelAnim.shakeY;
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo((handX + bobX) / 2, Math.min(handY, bobY) - 15, bobX, bobY);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  if (fishState !== "FLYING" && fishState !== "STOWING") {
    ctx.save();
    const bobberYOffset = Math.sin(Date.now() / 250) * 2;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(bobX, bobY + bobberYOffset, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bobX, bobY + bobberYOffset + 2, 4, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  }

  if ((fishState === "WAITING" || fishState === "CASTING" || fishState === "BITING" || fishState === "MISSED") && shadowFish.x !== -999) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
    if (missAnim) ctx.globalAlpha = missAnim.opacity;
    ctx.beginPath();
    ctx.ellipse(shadowFish.x, shadowFish.y, 8, 4, Math.atan2(fishBobber.y - shadowFish.y, fishBobber.x - shadowFish.x), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (showExclamation && fishState === "BITING") {
    ctx.save();
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    const bounceY = Math.sin(Date.now() / 80) * 4;
    ctx.fillText("❗", bobX, bobY - 14 + bounceY);
    ctx.restore();
  }

  if ((fishState === "FLYING" || fishState === "STOWING") && caughtFishAnim) {
    ctx.save();
    ctx.translate(caughtFishAnim.currentX, caughtFishAnim.currentY - caughtFishAnim.bounce);
    ctx.scale(caughtFishAnim.scale, caughtFishAnim.scale);
    ctx.font = "22px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(caughtFishAnim.icon, 0, 0);
    ctx.restore();
  }
}

// =================================================================
// 🔘 NÚT BẤM TRẮNG XÁM BÁN TRONG SUỐT (OPACITY 0.5 & TỐI ƯU BẤM)
// =================================================================

function showFishingButtonUI() {
  let btn = document.getElementById("btn-quick-fish");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "btn-quick-fish";
    btn.className = `
      fixed bottom-12 right-6 z-50 w-20 h-20 rounded-full 
      bg-gray-100/50 backdrop-blur-md border-2 border-white/70 
      shadow-lg active:scale-90 transition-all duration-150 
      flex flex-col items-center justify-center text-gray-800 
      font-bold select-none cursor-pointer touch-none
    `;
    document.body.appendChild(btn);
  }

  // Khóa nhận diện sự kiện cho nút bấm
  btn.onpointerdown = handleFishInteract;
  btn.onclick = handleFishInteract;

  const busyStates = ["CASTING", "REELING", "FLYING", "STOWING", "MISSED"];
  
  if (fishState === "BITING") {
    btn.innerHTML = `
      <span class="text-2xl animate-bounce pointer-events-none">❗</span>
      <span class="text-[10px] font-black text-amber-600 pointer-events-none">GIẬT MỒI!</span>
    `;
    btn.className = `
      fixed bottom-12 right-6 z-50 w-20 h-20 rounded-full 
      bg-yellow-100/80 backdrop-blur-md border-4 border-yellow-400 
      shadow-xl active:scale-90 transition-all duration-150 
      flex flex-col items-center justify-center text-gray-900 
      font-bold select-none cursor-pointer animate-pulse touch-none
    `;
    btn.style.opacity = "1";
    btn.style.pointerEvents = "auto";
  } else if (busyStates.includes(fishState)) {
    btn.innerHTML = `
      <span class="text-2xl pointer-events-none">🎣</span>
      <span class="text-[10px] text-gray-600 pointer-events-none">Đang kéo...</span>
    `;
    btn.className = `
      fixed bottom-12 right-6 z-50 w-20 h-20 rounded-full 
      bg-gray-200/40 backdrop-blur-md border-2 border-white/40 
      shadow-md flex flex-col items-center justify-center 
      text-gray-700 font-bold select-none touch-none
    `;
    btn.style.opacity = "0.8";
    btn.style.pointerEvents = "none";
  } else {
    btn.innerHTML = `
      <span class="text-2xl pointer-events-none">🎣</span>
      <span class="text-[10px] text-gray-700 pointer-events-none">Câu cá</span>
    `;
    btn.className = `
      fixed bottom-12 right-6 z-50 w-20 h-20 rounded-full 
      bg-gray-100/50 backdrop-blur-md border-2 border-white/70 
      shadow-lg active:scale-90 transition-all duration-150 
      flex flex-col items-center justify-center text-gray-800 
      font-bold select-none cursor-pointer touch-none
    `;
    btn.style.opacity = "0.8";
    btn.style.pointerEvents = "auto";
  }

  btn.style.display = "flex";
}

function hideFishingButtonUI() {
  const btn = document.getElementById("btn-quick-fish");
  if (btn) btn.style.display = "none";
}