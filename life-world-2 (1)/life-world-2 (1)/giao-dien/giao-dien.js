// =================================================================
// 🖼️ UI.JS - MODAL, HUD, BADGE THÔNG BÁO, TOAST
// =================================================================

function openModal(modalId) {
  const overlay = document.getElementById("modal-overlay");
  if (!overlay) return;
  overlay.classList.remove("hidden");
  document.querySelectorAll("#modal-overlay > div").forEach(el => el.classList.add("hidden"));
  const targetModal = document.getElementById(modalId);
  if (targetModal) targetModal.classList.remove("hidden");

  if (modalId === "modal-quests") renderQuestsModal();
  if (modalId === "modal-mail") renderMailModal();
  if (modalId === "modal-events") renderEventsModal();
  if (modalId === "modal-inventory") renderInventory();
}

function closeAllModals() {
  const overlay = document.getElementById("modal-overlay");
  if (overlay) overlay.classList.add("hidden");
}

function updateUI() {
  const goldEl = document.getElementById("player-gold");
  if (goldEl && playerData) goldEl.innerText = playerData.gold || 0;
  updateProgressionUI();
}

// ----------------- ACTION BUTTON (THAY THẾ POPUP/PROMPT CŨ) -----------------
// Nút tương tác duy nhất, tự đổi icon + nhãn tùy theo bối cảnh (đứng gần cây/hồ/NPC/nhà...)
const ACTION_ICON_MAP = [
  { match: /thu hoạch/i, icon: "🌾" },
  { match: /chọn giống|đất trống/i, icon: "🌱" },
  { match: /đang lớn/i, icon: "⏳" },
  { match: /câu cá/i, icon: "🎣" },
  { match: /săn/i, icon: "🏹" },
  { match: /nói chuyện/i, icon: "💬" },
  { match: /vào nhà|ra ngoài/i, icon: "🚪" },
  { match: /thuê\/mua/i, icon: "🏠" },
  { match: /chuồng trại/i, icon: "🐄" }
];

function guessActionIcon(text) {
  const found = ACTION_ICON_MAP.find(m => m.match.test(text));
  return found ? found.icon : "✨";
}

function setActionButton(labelText, iconOverride, disabled = false) {
  const wrapper = document.getElementById("action-btn-wrapper");
  const btn = document.getElementById("action-btn");
  const iconEl = document.getElementById("action-btn-icon");
  const labelEl = document.getElementById("action-btn-label");
  if (!wrapper || !btn || !iconEl || !labelEl) return;

  const cleanText = labelText.replace(/^\[E\]\s*/, "");
  iconEl.innerText = iconOverride || guessActionIcon(cleanText);
  labelEl.innerText = cleanText;
  wrapper.classList.remove("hidden");
  btn.classList.toggle("action-btn-disabled", disabled);
  btn.disabled = disabled;
}

function clearActionButton() {
  const wrapper = document.getElementById("action-btn-wrapper");
  if (!wrapper) return;
  // Đang ở chế độ chỉnh giao diện HUD -> giữ nút hiện để có thể kéo thả đổi vị trí,
  // dù người chơi không đứng gần vật thể tương tác nào.
  if (typeof customizeMode !== "undefined" && customizeMode) return;
  wrapper.classList.add("hidden");
}

function updateBadges() {
  const mailBadge = document.getElementById("mail-badge");
  const questBadge = document.getElementById("quest-badge");
  const globalBadge = document.getElementById("global-badge");

  const mailAlert = hasUnclaimedMail();
  const questAlert = hasClaimableQuest();

  if (mailBadge) mailBadge.classList.toggle("hidden", !mailAlert);
  if (questBadge) questBadge.classList.toggle("hidden", !questAlert);
  if (globalBadge) globalBadge.classList.toggle("hidden", !(mailAlert || questAlert));
}

// ----------------- TOAST NHỎ GÓC MÀN HÌNH -----------------
function toastMessage(text) {
  let box = document.getElementById("toast-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "toast-box";
    box.className = "fixed top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none";
    document.body.appendChild(box);
  }
  const el = document.createElement("div");
  el.className = "bg-black/85 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono px-4 py-2 rounded-2xl shadow-xl animate-bounce";
  el.style.animationIterationCount = "1";
  el.innerText = text;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
