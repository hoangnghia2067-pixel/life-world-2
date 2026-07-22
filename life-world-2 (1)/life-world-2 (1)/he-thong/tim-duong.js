// =================================================================
// 🧭 PATHFINDING.JS - TÌM ĐƯỜNG ĐI TRÊN LƯỚI Ô (ĐÃ FIX KHỰNG & LỆCH DÍCH)
// =================================================================

let dynamicBlockedTiles = new Set();

// Chụp lại vị trí hiện tại của dân làng (NPC)
function refreshDynamicBlockers(ignoreCol, ignoreRow) {
  dynamicBlockedTiles.clear();
  if (typeof npcRuntime === "undefined") return;

  const pCol = typeof player !== "undefined" ? Math.floor((player.x + player.w / 2) / TILE_SIZE) : -1;
  const pRow = typeof player !== "undefined" ? Math.floor((player.y + player.h) / TILE_SIZE) : -1;

  npcRuntime.forEach(n => {
    const c = Math.floor((n.x + 16) / TILE_SIZE);
    const r = Math.floor((n.y + 20) / TILE_SIZE);

    // Không đánh dấu ô NPC là vật cản nếu điểm bấm hoặc vị trí hiện tại sát cạnh NPC
    if ((Math.abs(c - ignoreCol) <= 1 && Math.abs(r - ignoreRow) <= 1) ||
        (Math.abs(c - pCol) <= 1 && Math.abs(r - pRow) <= 1)) {
      return;
    }
    dynamicBlockedTiles.add(`${c}_${r}`);
  });
}

function isWalkableTile(col, row) {
  if (row < 0 || col < 0 || row >= MAP_ROWS || col >= MAP_COLS) return false;
  const tile = WORLD_MAP[row] ? WORLD_MAP[row][col] : undefined;
  if (tile === undefined) return false;
  if (isTileBlocked(tile)) return false;
  if (dynamicBlockedTiles.has(`${col}_${row}`)) return false;
  return true;
}

// Tìm ô có thể đi được gần nhất quanh 1 điểm đích
function findNearestWalkable(col, row, maxRadius = 6) {
  if (isWalkableTile(col, row)) return { col, row };
  for (let radius = 1; radius <= maxRadius; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== radius) continue;
        const c = col + dc, r = row + dr;
        if (isWalkableTile(c, r)) return { col: c, row: r };
      }
    }
  }
  return null;
}

// BFS 8 hướng tìm đường
function findPathTiles(startCol, startRow, goalCol, goalRow) {
  if (!isWalkableTile(startCol, startRow)) {
    // Nếu chân người chơi đang chèn nhẹ vào ô blocked, tìm ô trống gần nhất để cứu
    const safeStart = findNearestWalkable(startCol, startRow, 2);
    if (!safeStart) return [];
    startCol = safeStart.col;
    startRow = safeStart.row;
  }

  const goal = isWalkableTile(goalCol, goalRow) ? { col: goalCol, row: goalRow } : findNearestWalkable(goalCol, goalRow);
  if (!goal) return [];

  if (startCol === goal.col && startRow === goal.row) return [];

  const MAX_NODES = 4000;
  const key = (c, r) => r * MAP_COLS + c;
  const visited = new Set([key(startCol, startRow)]);
  const cameFrom = new Map();
  const queue = [{ col: startCol, row: startRow }];
  let qHead = 0;
  let found = false;
  let steps = 0;

  const dirs = [
    { dc: 1, dr: 0 }, { dc: -1, dr: 0 }, { dc: 0, dr: 1 }, { dc: 0, dr: -1 },
    { dc: 1, dr: 1 }, { dc: -1, dr: 1 }, { dc: 1, dr: -1 }, { dc: -1, dr: -1 }
  ];

  while (qHead < queue.length && steps < MAX_NODES) {
    const cur = queue[qHead++];
    steps++;
    if (cur.col === goal.col && cur.row === goal.row) { found = true; break; }

    for (const d of dirs) {
      const nc = cur.col + d.dc, nr = cur.row + d.dr;
      const k = key(nc, nr);
      if (visited.has(k)) continue;
      if (!isWalkableTile(nc, nr)) continue;

      // Tránh đi cắt góc vật cản
      if (d.dc !== 0 && d.dr !== 0) {
        if (!isWalkableTile(cur.col + d.dc, cur.row) || !isWalkableTile(cur.col, cur.row + d.dr)) continue;
      }

      visited.add(k);
      cameFrom.set(k, cur);
      queue.push({ col: nc, row: nr });
    }
  }

  if (!found) return [];

  const tiles = [];
  let node = goal;
  tiles.push(node);
  while (!(node.col === startCol && node.row === startRow)) {
    node = cameFrom.get(key(node.col, node.row));
    if (!node) break;
    tiles.push(node);
  }
  tiles.reverse();
  return tiles;
}

// FIX: Kiểm tra đường thẳng an toàn (Safety Raycast)
// Không chỉ kiểm tra ô nằm trên đường đi mà kiểm tra cả các ô xung quanh để tránh va quệt mép tường
function hasLineOfSight(c0, r0, c1, r1) {
  let dc = Math.abs(c1 - c0), dr = Math.abs(r1 - r0);
  let sc = c0 < c1 ? 1 : -1, sr = r0 < r1 ? 1 : -1;
  let err = dc - dr;
  let c = c0, r = r0;

  while (true) {
    if (!isWalkableTile(c, r)) return false;

    // Kiểm tra an toàn bán kính 1 ô xung quanh để tránh nhân vật đâm vào góc vuông
    if (c !== c0 || r !== r0) {
      if (sc !== 0 && !isWalkableTile(c, r - sr)) return false;
      if (sr !== 0 && !isWalkableTile(c - sc, r)) return false;
    }

    if (c === c1 && r === r1) break;
    const e2 = err * 2;
    if (e2 > -dr) { err -= dr; c += sc; }
    if (e2 < dc) { err += dc; r += sr; }
  }
  return true;
}

// Làm mượt đường đi
function smoothPathTiles(tiles) {
  if (tiles.length <= 2) return tiles;
  const result = [tiles[0]];
  let anchor = 0;

  for (let i = 2; i < tiles.length; i++) {
    if (!hasLineOfSight(tiles[anchor].col, tiles[anchor].row, tiles[i].col, tiles[i].row)) {
      anchor = i - 1;
      result.push(tiles[anchor]);
    }
  }
  result.push(tiles[tiles.length - 1]);
  return result;
}

// Trả về danh sách waypoint dạng pixel chính xác
function findPixelPath(startX, startY, goalX, goalY) {
  const startCol = Math.floor(startX / TILE_SIZE);
  const startRow = Math.floor(startY / TILE_SIZE);
  const goalCol = Math.floor(goalX / TILE_SIZE);
  const goalRow = Math.floor(goalY / TILE_SIZE);

  refreshDynamicBlockers(goalCol, goalRow);

  const tiles = findPathTiles(startCol, startRow, goalCol, goalRow);
  if (tiles.length === 0) return [];

  const smoothed = smoothPathTiles(tiles);

  // Chuyển danh sách ô thành tọa độ Pixel
  const pixelPath = smoothed.map(t => ({
    x: t.col * TILE_SIZE + TILE_SIZE / 2,
    y: t.row * TILE_SIZE + TILE_SIZE / 2
  }));

  // Gán điểm cuối cùng là ĐÍCH CHÍNH XÁC người chơi vừa CLICK (thay vì tâm ô)
  // Giúp di chuyển mượt mà và dừng đúng điểm click
  if (pixelPath.length > 0) {
    const lastTile = smoothed[smoothed.length - 1];
    if (lastTile.col === goalCol && lastTile.row === goalRow) {
      pixelPath[pixelPath.length - 1] = { x: goalX, y: goalY };
    }
  }

  return pixelPath;
}