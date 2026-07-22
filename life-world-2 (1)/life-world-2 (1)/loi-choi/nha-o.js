// =================================================================
// 🏠 HOUSING.JS - THUÊ / MUA NHÀ, RA VÀO NHÀ & TƯƠNG TÁC
// =================================================================

function handleHouseAction(house) {
  const isOwned = playerData.housesOwned.includes(house.id);
  const isRented = playerData.housesRented.includes(house.id);

  if (isOwned || isRented) {
    enterHouse(house);
  } else {
    const choice = prompt(`🏠 ${house.name}\n1. Thuê nhà (${house.rentPrice} Vàng)\n2. Mua Đứt + Nhận Sổ Đỏ (${house.buyPrice} Vàng)\n\nNhập số 1 hoặc 2 để chọn:`);

    if (choice === "1") {
      if (playerData.gold >= house.rentPrice) {
        playerData.gold -= house.rentPrice;
        playerData.housesRented.push(house.id);
        saveGameData();
        updateUI();
        toastMessage(`🎉 Bạn đã thuê thành công ${house.name}!`);
      } else toastMessage("❌ Bạn không đủ vàng!");
    } else if (choice === "2") {
      if (playerData.gold >= house.buyPrice) {
        playerData.gold -= house.buyPrice;
        playerData.housesOwned.push(house.id);

        addInventoryItem({
          id: `deed_${house.id}`,
          name: `📜 SỔ ĐỎ: ${house.name}`,
          desc: `Giấy chứng nhận quyền sở hữu vĩnh viễn căn nhà ${house.name}.`,
          icon: "📜",
          unique: true
        });

        incrementQuestProgress("house", playerData.housesOwned.length, true);
        saveGameData();
        updateUI();
        toastMessage(`📜 Chúc mừng! Bạn đã mua đứt ${house.name} và nhận SỔ ĐỎ!`);
      } else toastMessage("❌ Bạn không đủ vàng mua đứt nhà này!");
    }
  }
}

// Vào trong nhà
function enterHouse(house) {
  player.currentScene = "indoor";
  player.insideHouseId = house.id;
  player.path = [];
  
  // Xuất hiện ở phía trước cửa trong phòng
  player.x = (house.indoorW * TILE_SIZE) / 2 - 16;
  player.y = house.indoorH * TILE_SIZE - 64;
  player.indoorTarget = null;
  toastMessage(`🏠 Bạn đã vào trong ${house.name}`);
}

// Đi ra khỏi nhà (ĐÃ FIX LỖI KẸT VẬT CẢN CỬA)
function exitHouse() {
  const house = GAME_DATA.houses.find(h => h.id === player.insideHouseId) || HOUSES.find(h => h.id === player.insideHouseId);
  player.currentScene = "world";
  player.insideHouseId = null;
  player.indoorTarget = null;
  player.path = [];

  if (house) {
    // Đặt vị trí xuất hiện thoát hoàn toàn khỏi vùng va chạm của nhà (+36px an toàn)
    player.x = house.x + (house.w / 2) - 16;
    player.y = house.y + house.h + 36;
  }
  toastMessage("🌲 Bạn đã ra ngoài trời.");
}

// ----------------- TÍNH NĂNG TƯƠNG TÁC TRONG NHÀ (CHILL) -----------------

// 1. Giường ngủ: Phục hồi năng lượng (có animation ngủ Zzz + màn hình mờ dần cho chill)
const SLEEP_ANIMATION_DURATION = 2600;

function interactBed() {
  if (player.isSleeping) return;
  player.isSleeping = true;
  player.sleepStart = performance.now();
  currentInteractAction = null;
  if (typeof clearActionButton === "function") clearActionButton();
  if (typeof hidePrompt === "function") hidePrompt(null);
  if (typeof playChime === "function") playChime(320, 0.18, "sine");

  setTimeout(() => {
    player.isSleeping = false;
    if (playerData.energy !== undefined) playerData.energy = 100;
    timeTick += 2000;
    saveGameData();
    updateUI();
    toastMessage("😴 Bạn đã ngủ một giấc thật ngon... Năng lượng phục hồi tràn đầy! 🌟");
    if (typeof playChime === "function") playChime(660, 0.12, "sine");
  }, SLEEP_ANIMATION_DURATION);
}

// 2. Tivi: Giải trí & tin tức
function interactTV() {
  const shows = [
    "📺 TV đang chiếu: Chương trình dự báo thời tiết Làng Cute...",
    "📺 TV đang chiếu: Kênh thế giới động vật vui nhộn 🐶",
    "📺 TV đang chiếu: Nhạc Relaxing Lo-Fi Beats 🎵 Chill nhẹ nhàng...",
    "📺 TV đang chiếu: Mẹo Trồng trọt & Câu cá siêu cấp 🌾"
  ];
  const randomShow = shows[Math.floor(Math.random() * shows.length)];
  toastMessage(randomShow);
}

// 3. Cửa sổ: Nhìn rèm cửa xem thời tiết ngoài trời
function interactWindow() {
  const currentWeather = (typeof WEATHERS !== "undefined" && WEATHERS[currentWeatherIdx]) ? WEATHERS[currentWeatherIdx].name : "Bình thường";
  const currentSeason = (typeof SEASONS !== "undefined" && SEASONS[currentSeasonIdx]) ? SEASONS[currentSeasonIdx] : "Xuân";
  toastMessage(`🪟 Kéo rèm nhìn ra ngoài: Thời tiết hiện tại là [${currentWeather}] - Mùa: [${currentSeason}] 🍃`);
}

// Kiểm tra vị trí tương tác các vật dụng khi ở trong nhà
function checkIndoorInteractions() {
  if (player.currentScene !== "indoor") return;
  if (player.isSleeping) return; // đang chạy animation ngủ, không hiện prompt tương tác khác
  const house = (typeof GAME_DATA !== "undefined" && GAME_DATA.houses)
    ? GAME_DATA.houses.find(h => h.id === player.insideHouseId)
    : HOUSES.find(h => h.id === player.insideHouseId);

  if (!house) return;

  const layout = getIndoorLayout(house);

  const playerCenterX = player.x + 16;
  const playerCenterY = player.y + 16;

  const distExit = Math.hypot(playerCenterX - layout.exit.x, playerCenterY - layout.exit.y);
  const distBed = Math.hypot(playerCenterX - layout.bed.x, playerCenterY - layout.bed.y);
  const distTV = Math.hypot(playerCenterX - layout.tv.x, playerCenterY - layout.tv.y);
  const distWin = Math.hypot(playerCenterX - layout.window.x, playerCenterY - layout.window.y);

  if (distExit < 45) {
    showPrompt(null, null, "🚪 Đi Ra Ngoài", () => exitHouse());
  } else if (distBed < 50) {
    showPrompt(null, null, "🛏️ Đi Ngủ Sưởi Ấm", () => interactBed());
  } else if (distTV < 50) {
    showPrompt(null, null, "📺 Xem TV Chill", () => interactTV());
  } else if (distWin < 50) {
    showPrompt(null, null, "🪟 Xem Thời Tiết Qua Cửa Sổ", () => interactWindow());
  } else {
    hidePrompt(null);
  }
}

/**
 * Vị trí các nội thất/exit trong phòng - dùng chung giữa logic tương tác (housing.js)
 * và phần vẽ (render.js) để luôn khớp nhau, tránh vẽ 1 nơi mà bấm tương tác 1 nẻo.
 */
function getIndoorLayout(house) {
  const roomW = house.indoorW * TILE_SIZE;
  const roomH = house.indoorH * TILE_SIZE;

  return {
    exit: { x: roomW / 2, y: roomH - 32 },
    bed: { x: 60, y: 60 },
    tv: { x: roomW - 60, y: 60 },
    window: { x: roomW / 2, y: 30 },
  };
}