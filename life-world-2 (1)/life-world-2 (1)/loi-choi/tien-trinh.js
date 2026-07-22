// =================================================================
// ⭐ PROGRESSION.JS - CẤP ĐỘ (LEVEL) & THANH KINH NGHIỆM (XP) ĐƠN GIẢN
// Suy ra từ thành tựu của người chơi, không cần hệ thống riêng phức tạp
// =================================================================

const XP_PER_LEVEL = 200;

function calcTotalXP() {
  if (!playerData || !playerData.stats) return 0;
  const s = playerData.stats;
  return (s.cropsHarvested || 0) * 5
    + (s.fishCaught || 0) * 6
    + (s.animalsHunted || 0) * 8
    + (s.itemsSold || 0) * 4
    + (playerData.housesOwned ? playerData.housesOwned.length : 0) * 100;
}

function getLevelInfo() {
  const xp = calcTotalXP();
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = xp % XP_PER_LEVEL;
  return { level, xpIntoLevel, xpNeeded: XP_PER_LEVEL, percent: (xpIntoLevel / XP_PER_LEVEL) * 100 };
}

function updateProgressionUI() {
  const info = getLevelInfo();
  const levelEl = document.getElementById("player-level");
  const xpBarEl = document.getElementById("player-xp-bar");
  const xpTextEl = document.getElementById("player-xp-text");
  if (levelEl) levelEl.innerText = info.level;
  if (xpBarEl) xpBarEl.style.width = info.percent + "%";
  if (xpTextEl) xpTextEl.innerText = `${info.xpIntoLevel}/${info.xpNeeded}`;
}
