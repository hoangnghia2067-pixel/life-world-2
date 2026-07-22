// =================================================================
// 🧑‍🌾 NPC.JS - DÂN LÀNG (AI ĐI LẠI TỰ DO, TRÒ CHUYỆN [E])
// =================================================================

let npcRuntime = [];

function initVillagers() {
  npcRuntime = GAME_DATA.villagers.map(v => {
    const homeX = v.homeCol * TILE_SIZE;
    const homeY = v.homeRow * TILE_SIZE;
    return {
      ...v,
      x: homeX, y: homeY,
      targetX: homeX, targetY: homeY,
      state: "idle",
      stateTimer: 60 + Math.random() * 180,
      facing: 1,
      walkCycle: Math.random() * 10,
      bubbleTimer: 0,
      bubbleText: ""
    };
  });
}

function updateVillagers() {
  npcRuntime.forEach(n => {
    n.stateTimer--;

    if (n.stateTimer <= 0) {
      if (n.state === "walk") {
        n.state = "idle";
        n.stateTimer = 140 + Math.random() * 200;
      } else {
        const homeX = n.homeCol * TILE_SIZE;
        const homeY = n.homeRow * TILE_SIZE;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * n.roam * TILE_SIZE;
        n.targetX = Math.max(TILE_SIZE, homeX + Math.cos(angle) * dist);
        n.targetY = Math.max(TILE_SIZE, homeY + Math.sin(angle) * dist);
        n.state = "walk";
        n.stateTimer = 100 + Math.random() * 80;
      }
    }

    if (n.state === "walk") {
      const dx = n.targetX - n.x, dy = n.targetY - n.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const spd = 0.6;
        const nx = n.x + (dx / dist) * spd;
        const ny = n.y + (dy / dist) * spd;
        const col = Math.floor((nx + 16) / TILE_SIZE);
        const row = Math.floor((ny + 32) / TILE_SIZE);
        const tile = WORLD_MAP[row] ? WORLD_MAP[row][col] : 3;
        if (!isTileBlocked(tile)) {
          n.x = nx; n.y = ny;
          n.facing = dx >= 0 ? 1 : -1;
          n.walkCycle += 0.18;
        } else {
          n.state = "idle";
          n.stateTimer = 60;
        }
      } else {
        n.state = "idle";
        n.stateTimer = 140 + Math.random() * 200;
      }
    }

    if (n.bubbleTimer > 0) n.bubbleTimer--;
  });
}

function drawVillager(n) {
  const bob = n.state === "walk" ? Math.sin(n.walkCycle) * 2.2 : Math.sin(timeTick * 0.03) * 0.6;

  drawShadow(n.x + 16, n.y + 38, 13, 6);

  ctx.save();
  ctx.translate(n.x + 16, n.y + 20 + bob);
  ctx.scale(n.facing, 1);

  // Chân
  ctx.fillStyle = "#334155";
  ctx.fillRect(-7, 9, 5, 9);
  ctx.fillRect(2, 9, 5, 9);

  // Thân
  ctx.fillStyle = n.color;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-11, -6, 22, 18, 6); else ctx.rect(-11, -6, 22, 18);
  ctx.fill();

  // Đầu
  ctx.fillStyle = "#ffedd5";
  ctx.beginPath();
  ctx.arc(0, -14, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "16px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(n.icon, 0, -11);
  ctx.restore();

  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 10px Nunito";
  ctx.textAlign = "center";
  ctx.fillText(n.name, n.x + 16, n.y - 4);

  if (n.bubbleTimer > 0) {
    ctx.save();
    ctx.font = "11px Nunito";
    const w = Math.min(150, ctx.measureText(n.bubbleText).width + 18);
    const bx = n.x + 16 - w / 2, by = n.y - 42;
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, w, 24, 8); else ctx.rect(bx, by, w, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.stroke();
    ctx.fillStyle = "#1e293b";
    ctx.textAlign = "center";
    ctx.fillText(n.bubbleText, n.x + 16, by + 15);
    ctx.restore();
  }
  ctx.textAlign = "left";
}

function handleVillagerTalk(npc) {
  npc.bubbleText = npc.lines[Math.floor(Math.random() * npc.lines.length)];
  npc.bubbleTimer = 220;
  npc.state = "idle";
  npc.stateTimer = 160;
  playChime(720, 0.12, "triangle");
}

function findNearbyVillager(px, py) {
  return npcRuntime.find(n => Math.hypot(px - (n.x + 16), py - (n.y + 20)) <= TILE_SIZE * 1.6);
}
