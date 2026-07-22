// =================================================================
// 📜 QUESTS.JS - NHIỆM VỤ NGÀY / TUẦN / THÁNG
// =================================================================

function incrementQuestProgress(type, amount = 1, setAbsolute = false) {
  ["daily", "weekly", "monthly"].forEach(period => {
    playerData.quests[period].forEach(q => {
      if (q.type !== type || q.completed) return;
      q.current = setAbsolute ? Math.min(q.target, amount) : Math.min(q.target, q.current + amount);
    });
  });
  updateMiniQuestWidget();
  updateBadges();
}

function claimQuest(period, id) {
  const quest = playerData.quests[period].find(q => q.id === id);
  if (!quest || quest.completed || quest.current < quest.target) return;
  quest.completed = true;
  playerData.gold += quest.rewardGold;
  saveGameData();
  updateUI();
  renderQuestsModal();
  updateMiniQuestWidget();
  updateBadges();
  playChime(880, 0.2);
  toastMessage(`🏆 Hoàn thành nhiệm vụ! +${quest.rewardGold} Vàng`);
}
window.claimQuest = claimQuest;

function renderQuestsModal() {
  const container = document.getElementById("quest-list-container");
  if (!container) return;

  const sections = [["daily", "🌅 NHIỆM VỤ NGÀY"], ["weekly", "📅 NHIỆM VỤ TUẦN"], ["monthly", "🗓️ NHIỆM VỤ THÁNG"]];
  container.innerHTML = sections.map(([period, label]) => `
    <div class="mb-2">
      <div class="text-pink-300 font-bold text-[11px] mb-1">${label}</div>
      ${playerData.quests[period].map(q => `
        <div class="bg-black/40 p-2.5 rounded-xl border border-white/10 mb-1.5">
          <div class="flex justify-between items-center mb-1">
            <span class="${q.completed ? 'text-emerald-400 line-through' : 'text-white'}">${q.title}</span>
            <span class="text-amber-300 font-bold">+${q.rewardGold}💰</span>
          </div>
          <div class="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r from-pink-400 to-purple-400" style="width:${Math.min(100, (q.current / q.target) * 100)}%"></div>
          </div>
          <div class="flex justify-between items-center mt-1">
            <span class="text-[10px] text-gray-400">${q.current}/${q.target}</span>
            ${q.completed
              ? `<span class="text-[10px] text-emerald-400">✔ Đã nhận</span>`
              : (q.current >= q.target
                ? `<button onclick="claimQuest('${period}','${q.id}')" class="text-[10px] bg-amber-400 text-slate-900 font-extrabold px-2 py-0.5 rounded-lg cursor-pointer">Nhận thưởng</button>`
                : "")}
          </div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

function updateMiniQuestWidget() {
  const textEl = document.getElementById("mini-quest-text");
  if (!textEl) return;
  const active = playerData.quests.daily.find(q => !q.completed) || playerData.quests.weekly.find(q => !q.completed);
  if (!active) {
    textEl.innerText = "🎉 Đã hoàn thành hết nhiệm vụ hiện có!";
    return;
  }
  textEl.innerText = `${active.title} (${active.current}/${active.target})`;
}

function hasClaimableQuest() {
  return ["daily", "weekly", "monthly"].some(p => playerData.quests[p].some(q => !q.completed && q.current >= q.target));
}

// ----------------- RESET NHIỆM VỤ THEO CHU KỲ -----------------
function getISOWeekKey(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${weekNo}`;
}

function refreshQuestCycles() {
  const now = new Date();
  const dayKey = now.toDateString();
  const weekKey = getISOWeekKey(now);
  const monthKey = `${now.getFullYear()}-${now.getMonth()}`;

  if (playerData.lastDailyReset !== dayKey) {
    playerData.quests.daily = JSON.parse(JSON.stringify(GAME_DATA.quests.daily));
    playerData.lastDailyReset = dayKey;
  }
  if (playerData.lastWeeklyReset !== weekKey) {
    playerData.quests.weekly = JSON.parse(JSON.stringify(GAME_DATA.quests.weekly));
    playerData.lastWeeklyReset = weekKey;
  }
  if (playerData.lastMonthlyReset !== monthKey) {
    playerData.quests.monthly = JSON.parse(JSON.stringify(GAME_DATA.quests.monthly));
    playerData.lastMonthlyReset = monthKey;
    if (playerData.housesOwned.length > 0) {
      incrementQuestProgress("house", playerData.housesOwned.length, true);
    }
  }
}
