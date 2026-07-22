// =================================================================
// 🏹 HUNTING.JS - SĂN BẮT TRONG KHU RỪNG
// =================================================================

let currentHuntTarget = null;

function handleHuntInteract() {
  if (!hasTool("Cung Săn Tre")) {
    toastMessage(`❌ Bạn cần mua "Cung Săn Tre" từ ${SHOP_NPC.name} trước khi đi săn!`);
    return;
  }

  const hunts = GAME_DATA.items.hunts;
  const totalChance = hunts.reduce((s, h) => s + h.chance, 0);
  let roll = Math.random() * totalChance;
  let target = hunts[0];
  for (const h of hunts) {
    if (roll < h.chance) { target = h; break; }
    roll -= h.chance;
  }
  currentHuntTarget = target;

  const iconEl = document.getElementById("hunt-icon");
  const nameEl = document.getElementById("hunt-name");
  const resultEl = document.getElementById("hunt-result");
  if (iconEl) iconEl.innerText = target.icon;
  if (nameEl) nameEl.innerText = `Bạn chạm trán một ${target.name}!`;
  if (resultEl) resultEl.innerHTML = "";

  openModal("modal-hunt");
}

window.doHuntAttack = function () {
  if (!currentHuntTarget) return;
  const resultEl = document.getElementById("hunt-result");
  const success = Math.random() < 0.68;

  if (success) {
    addInventoryItem({ id: currentHuntTarget.id, name: currentHuntTarget.name, icon: currentHuntTarget.icon, desc: `Chiến lợi phẩm săn bắt, có thể bán cho ${SHOP_NPC.name} với giá ${currentHuntTarget.sellPrice} Vàng.`, sellPrice: currentHuntTarget.sellPrice, category: "hunt" });
    playerData.stats.animalsHunted++;
    incrementQuestProgress("hunt", 1);
    saveGameData();
    updateUI();
    playChime(820, 0.18);
    if (resultEl) resultEl.innerHTML = `<span class="text-emerald-400">🎉 Săn thành công ${currentHuntTarget.name}!</span>`;
  } else {
    if (resultEl) resultEl.innerHTML = `<span class="text-rose-400">😰 ${currentHuntTarget.name} đã chạy mất rồi!</span>`;
  }
  currentHuntTarget = null;
};

window.doHuntFlee = function () {
  currentHuntTarget = null;
  const overlay = document.getElementById("modal-overlay");
  if (overlay) overlay.classList.add("hidden");
};
