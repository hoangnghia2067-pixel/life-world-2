// =================================================================
// 🗺️ WORLDGEN.JS - SINH BẢN ĐỒ THẾ GIỚI MỞ (ĐƯỜNG + NHÀ + CÂY + NÚI)
// =================================================================
// Mã Ô (tile code):
// 1 cỏ | 2 nước | 3 núi/biên | 4 cây | 5 cửa | 6 tường nhà | 7 đường
// 8 đá | 9 bảng làng | 10 đất trồng | 12 chuồng trại | 13 NPC thương nhân

const FARM_ZONE = GAME_DATA.spots.farmZone;
const FISH_ZONE = GAME_DATA.spots.fishingSpot;
const HUNT_ZONE = GAME_DATA.spots.huntingZone;
const SHOP_NPC = GAME_DATA.spots.shopNPC;
const ANIMAL_PEN = GAME_DATA.spots.animalPen;
const VILLAGE_SIGN = GAME_DATA.spots.villageSign;

const HOUSES = GAME_DATA.houses;

let WORLD_MAP = [];

function generateWorld() {
  WORLD_MAP = Array.from({ length: MAP_ROWS }, (_, r) =>
    Array.from({ length: MAP_COLS }, (_, c) => {
      // Biên bản đồ - dãy núi bao quanh
      if (r === 0 || c === 0 || r === MAP_ROWS - 1 || c === MAP_COLS - 1) return 3;

      // Dãy núi lớn góc trên phải (tạo cảm giác thế giới có núi non)
      if (r > 1 && r < 12 && c > MAP_COLS - 14 && c < MAP_COLS - 1 && (r + c) % 3 !== 0) return 3;

      // Đường chính hình chữ thập nối các khu chức năng
      if (r === 20 || r === 21) return 7;
      if (c === 30 || c === 31) return 7;

      // Cây cối rải rác (né đường, tránh dày đặc)
      if ((r * 7 + c * 13) % 17 === 0 && r > 3 && c > 3) return 4;

      // Đá rải rác
      if ((r * 11 + c * 5) % 29 === 0) return 8;

      return 1;
    })
  );

  // Khu rừng săn bắt - cây dày hơn để tạo cảm giác rừng
  for (let r = HUNT_ZONE.y; r < HUNT_ZONE.y + HUNT_ZONE.h; r++) {
    for (let c = HUNT_ZONE.x; c < HUNT_ZONE.x + HUNT_ZONE.w; c++) {
      if (!WORLD_MAP[r] || WORLD_MAP[r][c] === undefined) continue;
      if (WORLD_MAP[r][c] === 7) continue;
      WORLD_MAP[r][c] = ((r * 5 + c * 3) % 4 === 0) ? 4 : 1;
    }
  }

  // Hồ câu cá
  for (let r = FISH_ZONE.y; r < FISH_ZONE.y + FISH_ZONE.h; r++) {
    for (let c = FISH_ZONE.x; c < FISH_ZONE.x + FISH_ZONE.w; c++) {
      if (WORLD_MAP[r] && WORLD_MAP[r][c] !== undefined) WORLD_MAP[r][c] = 2;
    }
  }

  // Nông trại - đất trồng trọt
  for (let r = FARM_ZONE.y; r < FARM_ZONE.y + FARM_ZONE.h; r++) {
    for (let c = FARM_ZONE.x; c < FARM_ZONE.x + FARM_ZONE.w; c++) {
      if (WORLD_MAP[r] && WORLD_MAP[r][c] !== undefined) WORLD_MAP[r][c] = 10;
    }
  }

  // Chuồng trại (đè lên 1 ô đất trồng ở rìa nông trại)
  if (WORLD_MAP[ANIMAL_PEN.y]) WORLD_MAP[ANIMAL_PEN.y][ANIMAL_PEN.x] = 12;

  // NPC thương nhân
  if (WORLD_MAP[SHOP_NPC.y]) WORLD_MAP[SHOP_NPC.y][SHOP_NPC.x] = 13;

  // Bảng chỉ dẫn làng
  if (WORLD_MAP[VILLAGE_SIGN.y]) WORLD_MAP[VILLAGE_SIGN.y][VILLAGE_SIGN.x] = 9;

  // Đặt nhà cửa + cửa ra vào
  HOUSES.forEach(h => {
    const startCol = Math.floor(h.x / TILE_SIZE);
    const startRow = Math.floor(h.y / TILE_SIZE);
    const houseCols = Math.floor(h.w / TILE_SIZE);
    const houseRows = Math.floor(h.h / TILE_SIZE);

    for (let r = startRow; r < startRow + houseRows; r++) {
      for (let c = startCol; c < startCol + houseCols; c++) {
        if (WORLD_MAP[r] && WORLD_MAP[r][c] !== undefined) {
          WORLD_MAP[r][c] = 6;
        }
      }
    }
    if (WORLD_MAP[h.doorY]) {
      WORLD_MAP[h.doorY][h.doorX] = 5;
      if (WORLD_MAP[h.doorY - 1]) WORLD_MAP[h.doorY - 1][h.doorX] = 5;
    }
  });
}

// Các mã ô CHẶN di chuyển
const BLOCKED_TILES = [2, 3, 4, 6, 8, 12, 13];
function isTileBlocked(tile) {
  return BLOCKED_TILES.includes(tile);
}

function getFarmPlotKey(col, row) { return `${row}_${col}`; }
