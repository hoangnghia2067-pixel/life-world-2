// =================================================================
// 🐄 RANCHING.JS - CHĂN NUÔI ĐỘNG VẬT TẠI CHUỒNG TRẠI
// =================================================================

function handlePenInteract() {
  renderPenModal();
  openModal("modal-farm");
}

function renderPenModal() {
  const ownedBox = document.getElementById("pen-owned-list");
  const buyBox = document.getElementById("pen-buy-list");
  if (!ownedBox || !buyBox) return;

  if (!playerData.animals || playerData.animals.length === 0) {
    ownedBox.innerHTML = `<div class="col-span-2 text-center text-gray-400 py-3 text-[11px] font-mono">Bạn chưa nuôi con vật nào</div>`;
  } else {
    ownedBox.innerHTML = playerData.animals.map((a, idx) => {
      const def = GAME_DATA.items.animals.find(x => x.id === a.animalId);
      const elapsed = Date.now() - a.lastCollected;
      const ready = elapsed >= def.produceTime * 60000;
      return `
        <div class="bg-black/40 p-2.5 rounded-xl border border-white/10 flex flex-col items-center gap-1 text-center">
          <div class="text-2xl">${def.icon}</div>
          <div class="text-[10px] font-bold text-amber-300">${def.name}</div>
          ${ready
            ? `<button onclick="collectAnimal(${idx})" class="mt-1 bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-[10px] font-extrabold px-2 py-1 rounded-lg cursor-pointer">${def.yieldIcon} Thu hoạch</button>`
            : `<div class="text-[9px] text-gray-400">Đang tạo ${def.yieldItem}...</div>`}
        </div>`;
    }).join('');
  }

  buyBox.innerHTML = GAME_DATA.items.animals.map(a => `
    <div class="bg-black/40 p-2.5 rounded-xl border border-white/10 flex flex-col items-center gap-1 text-center">
      <div class="text-2xl">${a.icon}</div>
      <div class="text-[10px] font-bold text-white">${a.name}</div>
      <div class="text-[9px] text-amber-300">${a.buyPrice} 💰</div>
      <button onclick="buyAnimal('${a.id}')" class="mt-1 bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-extrabold px-2 py-1 rounded-lg cursor-pointer">Mua</button>
    </div>
  `).join('');
}

window.buyAnimal = function (animalId) {
  const def = GAME_DATA.items.animals.find(a => a.id === animalId);
  if (!def) return;
  if (playerData.gold < def.buyPrice) {
    toastMessage("❌ Không đủ vàng mua con vật này!");
    return;
  }
  playerData.gold -= def.buyPrice;
  playerData.animals.push({ uid: `${animalId}_${Date.now()}`, animalId, lastCollected: Date.now() });
  saveGameData();
  updateUI();
  renderPenModal();
  playChime(600, 0.12);
  toastMessage(`🎉 Đã mua ${def.name}!`);
};

window.collectAnimal = function (idx) {
  const a = playerData.animals[idx];
  if (!a) return;
  const def = GAME_DATA.items.animals.find(x => x.id === a.animalId);
  addInventoryItem({ id: `yield_${def.id}`, name: def.yieldItem, icon: def.yieldIcon, desc: `Sản phẩm từ ${def.name}, có thể bán cho ${SHOP_NPC.name} với giá ${def.sellPrice} Vàng.`, sellPrice: def.sellPrice, category: "produce" });
  a.lastCollected = Date.now();
  saveGameData();
  updateUI();
  renderPenModal();
  playChime(760, 0.15);
  toastMessage(`${def.yieldIcon} Đã thu hoạch ${def.yieldItem}!`);
};
