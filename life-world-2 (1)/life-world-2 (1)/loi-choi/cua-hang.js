// =================================================================
// 🛒 SHOP.JS - CỬA HÀNG THƯƠNG NHÂN BOBO (MUA / BÁN)
// =================================================================

let shopTab = "buy";

function handleShopInteract() {
  shopTab = "buy";
  renderShopModal();
  openModal("modal-shop");
}

function renderShopModal() {
  const container = document.getElementById("shop-items-container");
  const tabBuyBtn = document.getElementById("shop-tab-buy");
  const tabSellBtn = document.getElementById("shop-tab-sell");
  if (!container) return;

  if (tabBuyBtn && tabSellBtn) {
    tabBuyBtn.className = shopTab === "buy"
      ? "flex-1 py-2 text-[11px] font-mono rounded-xl bg-emerald-400 text-slate-900 font-extrabold cursor-pointer"
      : "flex-1 py-2 text-[11px] font-mono rounded-xl text-emerald-300 cursor-pointer";
    tabSellBtn.className = shopTab === "sell"
      ? "flex-1 py-2 text-[11px] font-mono rounded-xl bg-emerald-400 text-slate-900 font-extrabold cursor-pointer"
      : "flex-1 py-2 text-[11px] font-mono rounded-xl text-emerald-300 cursor-pointer";
  }

  if (shopTab === "buy") {
    const buyables = GAME_DATA.items.tools.map(t => ({ ...t, kind: "tool" }));
    container.innerHTML = buyables.map(item => `
      <div class="bg-black/40 p-2.5 rounded-xl border border-white/10 flex flex-col items-center gap-1 text-center">
        <div class="text-2xl">${item.icon}</div>
        <div class="text-[10px] font-bold text-white">${item.name}</div>
        <div class="text-[9px] text-amber-300">${item.buyPrice} 💰</div>
        <button onclick="buyShopItem('${item.kind}','${item.id}')" class="mt-1 bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-[10px] font-extrabold px-2 py-1 rounded-lg cursor-pointer">Mua</button>
      </div>
    `).join('');
  } else {
    const sellable = playerData.inventory.filter(i => i.sellPrice);
    if (sellable.length === 0) {
      container.innerHTML = `<div class="col-span-2 text-center text-gray-400 py-4 text-[11px] font-mono">Bạn chưa có gì để bán</div>`;
      return;
    }
    container.innerHTML = sellable.map((item, idx) => `
      <div class="bg-black/40 p-2.5 rounded-xl border border-white/10 flex flex-col items-center gap-1 text-center">
        <div class="text-2xl">${item.icon}</div>
        <div class="text-[10px] font-bold text-white">${item.name} ${item.qty > 1 ? `x${item.qty}` : ""}</div>
        <div class="text-[9px] text-amber-300">${item.sellPrice} 💰 / cái</div>
        <button onclick="sellShopItem('${item.id}')" class="mt-1 bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-extrabold px-2 py-1 rounded-lg cursor-pointer">Bán 1</button>
      </div>
    `).join('');
  }
}

window.switchShopTab = function (tab) {
  shopTab = tab;
  renderShopModal();
};

window.buyShopItem = function (kind, id) {
  const item = GAME_DATA.items.tools.find(i => i.id === id);
  if (!item) return;

  if (hasTool(item.name)) {
    toastMessage("⚠️ Bạn đã sở hữu dụng cụ này rồi!");
    return;
  }
  if (playerData.gold < item.buyPrice) {
    toastMessage("❌ Không đủ vàng!");
    return;
  }
  playerData.gold -= item.buyPrice;
  addInventoryItem({ id: item.id, name: item.name, icon: item.icon, desc: item.desc, unique: true });
  toastMessage(`🎉 Đã mua ${item.name}!`);

  saveGameData();
  updateUI();
  renderShopModal();
  playChime(600, 0.12);
};

window.sellShopItem = function (id) {
  const item = playerData.inventory.find(i => i.id === id);
  if (!item || !item.sellPrice) return;
  removeInventoryItem(id, 1);
  playerData.gold += item.sellPrice;
  playerData.stats.itemsSold++;
  incrementQuestProgress("sell", 1);
  saveGameData();
  updateUI();
  renderShopModal();
  playChime(700, 0.14);
  toastMessage(`💰 Đã bán ${item.name} +${item.sellPrice} Vàng!`);
};
