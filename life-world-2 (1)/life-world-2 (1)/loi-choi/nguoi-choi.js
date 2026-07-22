// =================================================================
// 🚶 PLAYER.JS - NHÂN VẬT, DI CHUYỂN, VA CHẠM & HOẠT ẢNH CẦM CẦU
// =================================================================

const player = {
  x: (GAME_DATA.spots.villageSign.x - 3) * TILE_SIZE,
  y: (GAME_DATA.spots.villageSign.y + 3) * TILE_SIZE,
  w: 32, h: 40, speed: 3.5, walkCycle: 0,
  currentScene: "world", insideHouseId: null,
  path: [],         
  moving: false,     
  facing: 1,         
  indoorTarget: null 
};

const CAMERA_EASE = 0.1;

let castAnim = {
  timer: 0,
  maxFrames: 30,
  angle: 0
};

function defaultPlayerData() {
  return {
    gold: 100,
    hasClaimedStarterGift: false,
    housesOwned: [],
    housesRented: [],
    inventory: [],
    equippedTool: null,
    farmPlots: {},
    animals: [],
    quests: JSON.parse(JSON.stringify(GAME_DATA.quests)),
    mailClaimed: [],
    giftCodesClaimed: [],
    stats: { cropsHarvested: 0, fishCaught: 0, itemsSold: 0, animalsHunted: 0 },
    lastDailyReset: null,
    lastWeeklyReset: null,
    lastMonthlyReset: null
  };
}

let playerData = defaultPlayerData();

function getHeldItem() {
  if (typeof playerData !== "undefined" && playerData && playerData.equippedTool) {
    return playerData.equippedTool;
  }
  return null;
}

function isPlayerBusy() {
  if (typeof fishState !== "undefined" && fishState !== "IDLE") {
    return true;
  }
  if (player && player.isSleeping) {
    return true;
  }
  const modalHunt = document.getElementById("modal-hunt");
  if (modalHunt && !modalHunt.classList.contains("hidden")) {
    return true;
  }
  return false;
}

function updatePlayerPosition() {
  if (isPlayerBusy()) {
    player.moving = false;
    player.path = [];
    player.indoorTarget = null;
    return;
  }

  player.moving = false;

  if (player.currentScene === "world") {
    if (player.path && player.path.length > 0) {
      const target = player.path[0];
      const centerX = player.x + player.w / 2;
      const centerY = player.y + player.h;
      const dx = target.x - centerX;
      const dy = target.y - centerY;
      const dist = Math.hypot(dx, dy);

      // Nếu đã đến gần điểm waypoint hiện tại
      if (dist <= player.speed) {
        player.x = target.x - player.w / 2;
        player.y = target.y - player.h;
        player.path.shift(); // Chuyển sang waypoint tiếp theo
      } else {
        const stepX = (dx / dist) * player.speed;
        const stepY = (dy / dist) * player.speed;

        const nx = player.x + stepX;
        const ny = player.y + stepY;

        // Vị trí chân kiểm tra va chạm
        const col = Math.floor((nx + player.w / 2) / TILE_SIZE);
        const row = Math.floor((ny + player.h) / TILE_SIZE);
        const tile = WORLD_MAP[row] ? WORLD_MAP[row][col] : 3;

        if (!isTileBlocked(tile)) {
          player.x = nx;
          player.y = ny;
          if (dx !== 0) player.facing = dx >= 0 ? 1 : -1;
          player.walkCycle += 0.25;
          player.moving = true;

          if (Math.random() < 0.09 && typeof playStepSound === "function") {
            playStepSound(tile === 7 ? "path" : (tile === 10 ? "dirt" : "grass"));
          }
        } else {
          // FIX KHỰNG & TRÁNH LẶP TÌM ĐƯỜNG:
          // Nếu bị vật cản chặn lại, dừng ngay lập tức thay vì gọi lại findPixelPath liên tục
          player.path = [];
          player.moving = false;
        }
      }
    }
  } else {
    // Di chuyển trong nhà (Indoor)
    const house = HOUSES.find(h => h.id === player.insideHouseId);
    if (house && player.indoorTarget) {
      const centerX = player.x + player.w / 2;
      const centerY = player.y + player.h;
      const dx = player.indoorTarget.x - centerX;
      const dy = player.indoorTarget.y - centerY;
      const dist = Math.hypot(dx, dy);

      if (dist <= player.speed) {
        player.indoorTarget = null;
      } else {
        const roomPixelW = house.indoorW * TILE_SIZE;
        const roomPixelH = house.indoorH * TILE_SIZE;
        const nx = player.x + (dx / dist) * player.speed;
        const ny = player.y + (dy / dist) * player.speed;

        if (nx >= 10 && nx <= roomPixelW - player.w - 10) {
          player.x = nx;
          player.moving = true;
          if (dx !== 0) player.facing = dx >= 0 ? 1 : -1;
          player.walkCycle += 0.25;
          if (Math.random() < 0.1 && typeof playStepSound === "function") playStepSound("wood");
        }
        if (ny >= 10 && ny <= roomPixelH - player.h) player.y = ny;
      }
    }
  }

  // Cập nhật Camera mượt mà
  if (player.currentScene === "world" && typeof canvas !== "undefined" && canvas) {
    const targetCamX = player.x + player.w / 2 - canvas.width / 2;
    const targetCamY = player.y + player.h / 2 - canvas.height / 2;
    camera.x += (targetCamX - camera.x) * CAMERA_EASE;
    camera.y += (targetCamY - camera.y) * CAMERA_EASE;
  }

  checkInteractions();
}

/**
 * 🎯 Hàm thiết lập đường đi mới khi Click chuột (Gọi từ Event Click Canvas)
 */
function setPlayerDestination(worldTargetX, worldTargetY) {
  if (isPlayerBusy()) return;

  const currentFootX = player.x + player.w / 2;
  const currentFootY = player.y + player.h;

  // FIX KHỰNG KHI SPAWN / CLICK CỰC GẦN:
  // Nếu điểm click quá gần chân (dưới 5px), không cần tìm đường để tránh bị khựng animation
  if (Math.hypot(worldTargetX - currentFootX, worldTargetY - currentFootY) < 5) {
    return;
  }

  if (typeof findPixelPath === "function") {
    const newPath = findPixelPath(currentFootX, currentFootY, worldTargetX, worldTargetY);
    if (newPath && newPath.length > 0) {
      player.path = newPath;
    }
  } else {
    // Fallback nếu không dùng pathfinding
    player.path = [{ x: worldTargetX, y: worldTargetY }];
  }
}

function checkInteractions() {
  const promptEl = null;
  const promptText = null;

  if (player.currentScene !== "world") {
    if (typeof hideFishingButtonUI === "function") hideFishingButtonUI();
    if (typeof checkIndoorInteractions === "function") checkIndoorInteractions();
    return;
  }

  const playerCol = Math.floor((player.x + player.w / 2) / TILE_SIZE);
  const playerRow = Math.floor((player.y + player.h - 2) / TILE_SIZE);
  const playerCenterX = player.x + player.w / 2;
  const playerCenterY = player.y + player.h / 2;

  // 1. CÂU CÁ
  const nearWater = isNearFishWater(playerCol, playerRow);
  const heldItem = getHeldItem();
  const isHoldingRod = heldItem && heldItem.name && heldItem.name.includes("Cần Câu");

  if (nearWater && isHoldingRod) {
    hidePrompt(promptEl);
    if (typeof showFishingButtonUI === "function") showFishingButtonUI();
    return;
  } else {
    if (typeof fishState !== "undefined" && fishState === "IDLE" && typeof hideFishingButtonUI === "function") {
      hideFishingButtonUI();
    }
  }

  // 2. Nhà cửa
  if (typeof HOUSES !== "undefined") {
    const house = HOUSES.find(h => {
      const doorCenterX = (h.doorX + 0.5) * TILE_SIZE;
      const doorCenterY = (h.doorY + 0.5) * TILE_SIZE;
      const dist = Math.hypot(playerCenterX - doorCenterX, playerCenterY - doorCenterY);
      return dist <= TILE_SIZE * 1.8;
    });
    if (house) {
      showPrompt(promptEl, promptText,
        (playerData.housesOwned.includes(house.id) || playerData.housesRented.includes(house.id))
          ? `[E] Vào nhà: ${house.name}` : `[E] Thuê/Mua: ${house.name}`,
        () => handleHouseAction(house));
      return;
    }
  }

  // 3. Dân làng NPC
  if (typeof findNearbyVillager === "function") {
    const villager = findNearbyVillager(playerCenterX, playerCenterY);
    if (villager) {
      showPrompt(promptEl, promptText, `[E] Nói chuyện với ${villager.name} ${villager.icon}`, () => handleVillagerTalk(villager));
      return;
    }
  }

  // 4. Thương nhân
  if (typeof SHOP_NPC !== "undefined" && Math.hypot(playerCenterX - (SHOP_NPC.x + 0.5) * TILE_SIZE, playerCenterY - (SHOP_NPC.y + 0.5) * TILE_SIZE) <= TILE_SIZE * 1.8) {
    showPrompt(promptEl, promptText, `[E] Nói chuyện với ${SHOP_NPC.name} 🛒`, () => handleShopInteract());
    return;
  }

  // 5. Chuồng trại
  if (typeof ANIMAL_PEN !== "undefined" && Math.hypot(playerCenterX - (ANIMAL_PEN.x + 0.5) * TILE_SIZE, playerCenterY - (ANIMAL_PEN.y + 0.5) * TILE_SIZE) <= TILE_SIZE * 1.8) {
    showPrompt(promptEl, promptText, `[E] Quản lý Chuồng Trại 🐄`, () => handlePenInteract());
    return;
  }

  // 6. Nông trại
  if (typeof FARM_ZONE !== "undefined" && inRectTile(playerCol, playerRow, FARM_ZONE) && WORLD_MAP[playerRow] && WORLD_MAP[playerRow][playerCol] === 10) {
    if (typeof handleFarmPrompt === "function") handleFarmPrompt(promptEl, promptText, playerCol, playerRow);
    return;
  }

  // 7. Săn bắt
  if (typeof HUNT_ZONE !== "undefined" && inRectTile(playerCol, playerRow, HUNT_ZONE)) {
    showPrompt(promptEl, promptText, `[E] Đi săn tại ${HUNT_ZONE.name} 🏹`, () => handleHuntInteract());
    return;
  }

  hidePrompt(promptEl);
}

function isNearFishWater(col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = row + dr, c = col + dc;
      if (WORLD_MAP[r] && WORLD_MAP[r][c] === 2) return true;
      if (typeof FISH_ZONE !== "undefined" && inRectTile(c, r, FISH_ZONE)) return true;
    }
  }
  return false;
}

let currentInteractAction = null;
function showPrompt(promptEl, promptText, text, action) {
  currentInteractAction = action;
  if (typeof setActionButton === "function") setActionButton(text);
}

function hidePrompt(promptEl) {
  currentInteractAction = null;
  if (typeof clearActionButton === "function") clearActionButton();
  if (typeof hideFarmOptions === "function") hideFarmOptions();
}

/**
 * 🎨 VẼ CÔNG CỤ & HOẠT ẢNH NÉM DÂY CÂU
 */
function renderEquippedTool(ctx, px, py) {
  if (!playerData || !playerData.equippedTool) return;

  const tool = playerData.equippedTool;
  const isFishingRod = tool.name && tool.name.includes("Cần Câu");
  ctx.save();

  const handOffsetX = player.facing === 1 ? 18 : -18;
  const handOffsetY = -8;

  ctx.translate(px + handOffsetX, py + handOffsetY);
  
  if (player.facing === -1) {
    ctx.scale(-1, 1);
  }

  let rodRotation = 0;

  if (isFishingRod && typeof fishState !== "undefined" && fishState !== "IDLE") {
    if (fishState === "CASTING") {
      castAnim.timer = (castAnim.timer || 0) + 1;
      const progress = Math.min(1, castAnim.timer / castAnim.maxFrames);
      
      if (progress < 0.4) {
        rodRotation = (-Math.PI * 0.6) * (progress / 0.4);
      } else {
        const swingForward = (progress - 0.4) / 0.6;
        rodRotation = (-Math.PI * 0.6) + (Math.PI * 0.9) * Math.sin(swingForward * Math.PI / 2);
      }
    } else if (fishState === "WAITING" || fishState === "BITING") {
      castAnim.timer = 0;
      const idleBreathe = Math.sin(Date.now() / 250) * 0.08;
      const biteShake = (fishState === "BITING") ? (Math.random() - 0.5) * 0.25 : 0;
      rodRotation = Math.PI / 6 + idleBreathe + biteShake;
    } else if (fishState === "REELING") {
      castAnim.timer = 0;
      const reelTension = Math.sin(Date.now() / 40) * 0.2;
      rodRotation = -Math.PI / 3 + reelTension;
    }
  } else {
    castAnim.timer = 0;
    if (player.moving) {
      const swingAngle = Math.sin(player.walkCycle * 1.2) * 0.2;
      const bounceY = Math.sin(player.walkCycle * 2) * 2;
      ctx.translate(0, bounceY);
      rodRotation = swingAngle;
    }
  }

  ctx.rotate(rodRotation);

  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tool.icon || "🎣", 0, 0);

  ctx.restore();
}