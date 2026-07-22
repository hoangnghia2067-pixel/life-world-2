// =================================================================
// 🎒 INVENTORY.JS - TÚI ĐỒ DẠNG STACK & HỆ THỐNG TRANG BỊ CÔNG CỤ
// =================================================================

let selectedItemIndex = null;

/**
 * Thêm vật phẩm vào túi đồ (Gộp số lượng nếu không phải unique)
 */
function addInventoryItem(itemDef, qty = 1) {
  if (!playerData.inventory) playerData.inventory = [];

  if (itemDef.unique) {
    playerData.inventory.push({ ...itemDef, qty: 1 });
  } else {
    const existing = playerData.inventory.find(i => i.id === itemDef.id);
    if (existing) {
      existing.qty = (existing.qty || 1) + qty;
    } else {
      playerData.inventory.push({ ...itemDef, qty });
    }
  }

  if (typeof saveGameData === "function") saveGameData();
  if (typeof updateUI === "function") updateUI();
}

/**
 * Đếm số lượng vật phẩm trong túi đồ theo ID
 */
function countInventoryItem(id) {
  if (!playerData || !playerData.inventory) return 0;
  const item = playerData.inventory.find(i => i.id === id);
  return item ? (item.qty || 1) : 0;
}

/**
 * Xóa/Giảm số lượng vật phẩm khỏi túi đồ
 */
function removeInventoryItem(id, qty = 1) {
  if (!playerData || !playerData.inventory) return false;
  const idx = playerData.inventory.findIndex(i => i.id === id);
  if (idx === -1) return false;

  const item = playerData.inventory[idx];
  if ((item.qty || 1) <= qty) {
    // Nếu món đồ bị xóa là công cụ đang trang bị -> Tự động tháo ra
    if (playerData.equippedTool && playerData.equippedTool.id === item.id) {
      unequipTool();
    }
    playerData.inventory.splice(idx, 1);
  } else {
    item.qty -= qty;
  }

  if (typeof saveGameData === "function") saveGameData();
  if (typeof updateUI === "function") updateUI();
  return true;
}

/**
 * Kiểm tra người chơi có sở hữu công cụ (hoặc đang cầm công cụ) hay không
 */
function hasTool(toolName) {
  if (!playerData || !playerData.inventory) return false;
  return playerData.inventory.some(i => i.name === toolName);
}

/**
 * Trang bị / Cầm công cụ trên tay
 */
function equipTool(item) {
  if (!playerData) return;
  playerData.equippedTool = item;

  if (typeof toastMessage === "function") {
    toastMessage(`🎣 Đã trang bị thành công: ${item.icon || ""} ${item.name}`);
  }
  if (typeof playChime === "function") playChime(700, 0.15);

  if (typeof saveGameData === "function") saveGameData();
  renderInventory();
  if (selectedItemIndex !== null) selectInventoryItem(selectedItemIndex);
}

/**
 * Tháo công cụ đang cầm
 */
function unequipTool() {
  if (!playerData) return;
  const oldTool = playerData.equippedTool;
  playerData.equippedTool = null;

  if (oldTool && typeof toastMessage === "function") {
    toastMessage(`✋ Đã cất ${oldTool.name} vào túi đồ`);
  }

  if (typeof saveGameData === "function") saveGameData();
  renderInventory();
  if (selectedItemIndex !== null) selectInventoryItem(selectedItemIndex);
}

/**
 * Vẽ danh sách vật phẩm trong giao diện Modal Túi Đồ
 */
function renderInventory() {
  const container = document.getElementById("inventory-list");
  if (!container) return;

  if (!playerData.inventory || playerData.inventory.length === 0) {
    container.innerHTML = `<div class="col-span-3 text-center text-gray-400 py-6 text-xs font-mono">Túi đồ của bạn đang trống!</div>`;
    return;
  }

  container.innerHTML = playerData.inventory.map((item, idx) => {
    const isEquipped = playerData.equippedTool && playerData.equippedTool.id === item.id;
    const borderClass = isEquipped 
      ? "border-amber-400 bg-amber-500/20 shadow-[0_0_12px_rgba(251,191,36,0.4)]" 
      : "border-white/10 bg-black/40 hover:bg-yellow-500/20";

    return `
      <div onclick="selectInventoryItem(${idx})" class="${borderClass} p-2.5 rounded-2xl border cursor-pointer flex flex-col items-center justify-center text-center gap-1 relative transition-all duration-200">
        ${item.qty > 1 ? `<span class="absolute top-1.5 right-1.5 bg-amber-500 text-slate-900 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">x${item.qty}</span>` : ""}
        ${isEquipped ? `<span class="absolute top-1.5 left-1.5 bg-emerald-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">ĐANG CẦM</span>` : ""}
        <div class="text-3xl my-1">${item.icon || "📦"}</div>
        <div class="text-[10px] font-bold text-yellow-300 truncate w-full">${item.name}</div>
      </div>
    `;
  }).join('');
}

/**
 * Hiển thị chi tiết vật phẩm được chọn & các nút thao tác (Trang bị / Sử dụng / Bán)
 */
window.selectInventoryItem = function (idx) {
  selectedItemIndex = idx;
  const item = playerData.inventory[idx];
  if (!item) return;

  const detailView = document.getElementById("item-detail-view");
  if (detailView) detailView.classList.remove("hidden");

  const titleEl = document.getElementById("item-title");
  if (titleEl) titleEl.innerText = `${item.icon || ""} ${item.name}`;

  const descEl = document.getElementById("item-desc");
  if (descEl) descEl.innerText = item.desc || "Vật phẩm lưu trữ trong túi đồ của bạn.";

  // Xử lý container chứa nút hành động (Trang bị / Cầm cần câu)
  let actionContainer = document.getElementById("item-action-btns");
  if (!actionContainer) {
    actionContainer = document.createElement("div");
    actionContainer.id = "item-action-btns";
    actionContainer.className = "mt-3 flex gap-2 w-full";
    if (detailView) detailView.appendChild(actionContainer);
  }

  const isEquipped = playerData.equippedTool && playerData.equippedTool.id === item.id;
  const isTool = item.category === "tool" || item.name.includes("Cần Câu") || item.name.includes("Cung Săn");

  if (isTool) {
    if (isEquipped) {
      actionContainer.innerHTML = `
        <button onclick="unequipTool()" class="w-full py-2 bg-rose-500/80 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition-all">
          ✋ Cất Công Cụ
        </button>
      `;
    } else {
      actionContainer.innerHTML = `
        <button onclick="equipTool(playerData.inventory[${idx}])" class="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold rounded-xl text-xs transition-all shadow-md">
          🎣 Cầm Trên Tay
        </button>
      `;
    }
  } else {
    actionContainer.innerHTML = ""; // Không phải công cụ thì ẩn nút trang bị
  }
};