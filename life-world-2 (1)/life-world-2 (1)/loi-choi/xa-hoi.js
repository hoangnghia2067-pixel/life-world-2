// =================================================================
// 📬 SOCIAL.JS - HÒM THƯ ADMIN, SỰ KIỆN TUẦN, NHẬP CODE QUÀ TẶNG
// =================================================================

// ----------------- HÒM THƯ -----------------
function renderMailModal() {
  const container = document.getElementById("mail-list-container");
  if (!container) return;

  if (GAME_DATA.adminMails.length === 0) {
    container.innerHTML = `<div class="text-center text-gray-400 py-4 text-[11px] font-mono">Hòm thư trống</div>`;
    return;
  }

  container.innerHTML = GAME_DATA.adminMails.map(mail => {
    const claimed = playerData.mailClaimed.includes(mail.id);
    return `
      <div class="bg-black/40 p-3 rounded-xl border border-white/10">
        <div class="flex justify-between items-center mb-1">
          <span class="text-indigo-300 font-bold text-[11px]">${mail.sender}</span>
          ${claimed ? `<span class="text-[9px] text-emerald-400">✔ Đã nhận</span>` : `<span class="badge-dot" style="position:relative;top:0;left:0;"></span>`}
        </div>
        <div class="text-[11px] font-bold text-white mb-1">${mail.title}</div>
        <p class="text-[10px] text-gray-300 mb-2">${mail.content}</p>
        <div class="flex justify-between items-center">
          <span class="text-amber-300 font-bold text-[10px]">+${mail.rewardGold} 💰</span>
          ${claimed
            ? ""
            : `<button onclick="claimMail('${mail.id}')" class="text-[10px] bg-indigo-400 text-slate-900 font-extrabold px-2.5 py-1 rounded-lg cursor-pointer">Nhận quà</button>`}
        </div>
      </div>`;
  }).join('');
}

window.claimMail = function (mailId) {
  const mail = GAME_DATA.adminMails.find(m => m.id === mailId);
  if (!mail || playerData.mailClaimed.includes(mailId)) return;
  playerData.mailClaimed.push(mailId);
  playerData.gold += mail.rewardGold;
  saveGameData();
  updateUI();
  renderMailModal();
  updateBadges();
  playChime(880, 0.2);
  toastMessage(`📬 Nhận được ${mail.rewardGold} Vàng từ ${mail.sender}!`);
};

function hasUnclaimedMail() {
  return GAME_DATA.adminMails.some(m => !playerData.mailClaimed.includes(m.id));
}

// ----------------- SỰ KIỆN TUẦN -----------------
function renderEventsModal() {
  const titleEl = document.getElementById("event-title");
  const descEl = document.getElementById("event-desc");
  if (titleEl) titleEl.innerText = GAME_DATA.weeklyEvents.title;
  if (descEl) descEl.innerText = GAME_DATA.weeklyEvents.desc;
}

// ----------------- NHẬP CODE QUÀ TẶNG -----------------
window.submitGiftCode = function () {
  const input = document.getElementById("input-gift-code");
  if (!input) return;
  const code = input.value.trim().toUpperCase();
  if (!code) return;

  const giftDef = GAME_DATA.giftCodes[code];
  if (!giftDef) {
    toastMessage("❌ Mã code không tồn tại!");
    return;
  }
  if (playerData.giftCodesClaimed.includes(code)) {
    toastMessage("⚠️ Bạn đã sử dụng mã code này rồi!");
    return;
  }

  playerData.giftCodesClaimed.push(code);
  playerData.gold += giftDef.gold || 0;

  (giftDef.items || []).forEach(itemName => {
    const tool = GAME_DATA.items.tools.find(t => t.name === itemName);
    if (tool) {
      addInventoryItem({ id: tool.id, name: tool.name, icon: tool.icon, desc: tool.desc, unique: true });
    } else {
      addInventoryItem({ id: `gift_${itemName}`, name: itemName, icon: "🎁", desc: "Quà tặng từ mã code sự kiện.", unique: true });
    }
  });

  saveGameData();
  updateUI();
  input.value = "";
  playChime(900, 0.22);
  toastMessage(`🎁 Nhận thành công: ${giftDef.gold || 0} Vàng${(giftDef.items || []).length ? " + " + giftDef.items.join(", ") : ""}!`);
};
