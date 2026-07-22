// =================================================================
// 🌾 FARMING.JS - TRỒNG TRỌT TRÊN ĐẤT NÔNG TRẠI
// =================================================================

function handleFarmPrompt(promptEl, promptText, col, row) {
  const key = getFarmPlotKey(col, row);
  const plot = playerData.farmPlots[key];

  if (!plot) {
    setActionButton("🌱 Đất trống - chọn giống", null, true);
    showFarmOptions(col, row);
    return;
  }

  const crop = GAME_DATA.items.crops.find(c => c.id === plot.cropId);
  const elapsed = Date.now() - plot.plantedAt;
  const growMs = crop.growTime * 60000;

  hideFarmOptions();
  if (elapsed >= growMs) {
    currentInteractAction = () => harvestCrop(col, row);
    setActionButton(`Thu hoạch ${crop.icon} ${crop.name}`);
  } else {
    const remainSec = Math.ceil((growMs - elapsed) / 1000);
    currentInteractAction = null;
    setActionButton(`🌱 ${crop.name} còn ${remainSec}s`, null, true);
  }
}

function showFarmOptions(col, row) {
  let box = document.getElementById("farm-options-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "farm-options-box";
    box.className = "absolute bottom-36 left-1/2 -translate-x-1/2 flex gap-2 z-30";
    document.getElementById("lobby-screen").appendChild(box);
  }
  
  box.dataset.col = col;
  box.dataset.row = row;

  // Luôn cập nhật lại HTML với tọa độ (col, row) mới nhất của ô đất đang đứng
  box.innerHTML = GAME_DATA.items.crops.map(c => `
    <button onclick="plantCropAt(${col}, ${row}, '${c.id}')" class="cute-btn bg-emerald-600 hover:bg-emerald-500 px-3 py-2 rounded-2xl text-[11px] font-mono font-bold border-emerald-400/40 shadow-lg cursor-pointer">
      ${c.icon} ${c.name} (${c.buyPrice}💰)
    </button>
  `).join('');

  box.classList.remove("hidden");
}

function hideFarmOptions() {
  const box = document.getElementById("farm-options-box");
  if (box) box.classList.add("hidden");
}

window.plantCropAt = function (col, row, cropId) {
  const crop = GAME_DATA.items.crops.find(c => c.id === cropId);
  if (!crop) return;
  if (playerData.gold < crop.buyPrice) {
    toastMessage("❌ Không đủ vàng mua hạt giống!");
    return;
  }
  playerData.gold -= crop.buyPrice;
  playerData.farmPlots[getFarmPlotKey(col, row)] = { cropId, plantedAt: Date.now() };
  saveGameData();
  updateUI();
  hideFarmOptions();
  playChime(520, 0.12);
  toastMessage(`🌱 Đã trồng ${crop.name}!`);
};

function harvestCrop(col, row) {
  const key = getFarmPlotKey(col, row);
  const plot = playerData.farmPlots[key];
  if (!plot) return;
  const crop = GAME_DATA.items.crops.find(c => c.id === plot.cropId);
  if (!crop) return;

  addInventoryItem({ 
    id: crop.id, 
    name: crop.name, 
    icon: crop.icon, 
    desc: `Nông sản có thể bán cho ${SHOP_NPC.name} với giá ${crop.sellPrice} Vàng.`, 
    sellPrice: crop.sellPrice, 
    category: "crop" 
  });
  delete playerData.farmPlots[key];
  playerData.stats.cropsHarvested++;
  incrementQuestProgress("crop", 1);

  saveGameData();
  updateUI();
  playChime(760, 0.15);
  toastMessage(`🥕 Thu hoạch thành công ${crop.name}!`);
}