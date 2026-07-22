// =================================================================
// 🎛️ UICUSTOMIZE.JS - KÉO THẢ ĐỔI VỊ TRÍ / ĐỘ MỜ / CỠ HUD, LƯU LOCALSTORAGE
// =================================================================

const HUD_POS_KEY = "lwo_hud_positions";
const HUD_OPACITY_KEY = "lwo_hud_opacity";
const HUD_SCALE_KEY = "lwo_hud_scale";
const DRAGGABLE_IDS = ["left-hud", "moba-cluster", "mini-quest-widget", "action-btn-wrapper"];

let customizeMode = false;

function initUICustomization() {
  // Áp lại độ mờ / cỡ đã lưu
  const savedOpacity = localStorage.getItem(HUD_OPACITY_KEY);
  const savedScale = localStorage.getItem(HUD_SCALE_KEY);
  if (savedOpacity) {
    document.documentElement.style.setProperty("--hud-opacity", savedOpacity);
    const el = document.getElementById("setting-hud-opacity");
    if (el) el.value = savedOpacity;
  }
  if (savedScale) {
    document.documentElement.style.setProperty("--hud-scale", savedScale);
    const el = document.getElementById("setting-hud-scale");
    if (el) el.value = savedScale;
  }

  // Áp lại vị trí đã lưu
  let positions = {};
  try { positions = JSON.parse(localStorage.getItem(HUD_POS_KEY)) || {}; } catch (e) { positions = {}; }
  DRAGGABLE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("ui-draggable");
    if (positions[id]) {
      el.style.left = positions[id].left;
      el.style.top = positions[id].top;
      el.style.right = "auto";
      el.style.bottom = "auto";
      el.style.position = "fixed";
    }
    attachDragHandlers(el, id);
  });
}

function attachDragHandlers(el, id) {
  let dragging = false, offsetX = 0, offsetY = 0;

  el.addEventListener("pointerdown", (e) => {
    if (!customizeMode) return;
    e.preventDefault();
    dragging = true;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    el.style.transition = "none";
  });

  el.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const left = Math.max(4, Math.min(window.innerWidth - 40, e.clientX - offsetX));
    const top = Math.max(4, Math.min(window.innerHeight - 40, e.clientY - offsetY));
    el.style.position = "fixed";
    el.style.left = left + "px";
    el.style.top = top + "px";
    el.style.right = "auto";
    el.style.bottom = "auto";
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    el.style.transition = "";
    let positions = {};
    try { positions = JSON.parse(localStorage.getItem(HUD_POS_KEY)) || {}; } catch (e) { positions = {}; }
    positions[id] = { left: el.style.left, top: el.style.top };
    localStorage.setItem(HUD_POS_KEY, JSON.stringify(positions));
  };

  el.addEventListener("pointerup", endDrag);
  el.addEventListener("pointercancel", endDrag);
}

function toggleUICustomizeMode() {
  if (customizeMode) {
    finishUICustomize();
  } else {
    startUICustomize();
  }
}

/**
 * Bắt đầu chế độ chỉnh giao diện: ĐÓNG modal Cài đặt lại (nếu không đóng thì modal sẽ
 * đè lên toàn màn hình và chặn hết thao tác kéo thả HUD phía sau - đây là lỗi gốc khiến
 * trước đây không thể kéo/chỉnh được gì), đồng thời ép hiện nút Câu cá/Tương tác dù
 * không đứng gần vật gì để có thể kéo nó tới vị trí mới.
 */
function startUICustomize() {
  customizeMode = true;
  document.body.classList.add("customize-mode-active");
  if (typeof closeAllModals === "function") closeAllModals();

  // Ép hiện nút hành động (câu cá / tương tác) để có thể kéo dù không đứng gần vật thể nào
  if (typeof setActionButton === "function") {
    setActionButton(typeof t === "function" ? t("hud_action_default") : "Câu cá / Tương tác", "🎯", false);
  }

  showCustomizeBanner();

  const btn = document.getElementById("btn-toggle-customize");
  const tr = typeof t === "function" ? t : (k) => k;
  if (btn) btn.innerText = tr("hud_customize_on");
  toastMessage(tr("hud_customize_start_toast"));
}

/**
 * Kết thúc chỉnh giao diện: vị trí đã tự lưu ngay khi thả chuột/tay (xem attachDragHandlers),
 * nên ở đây chỉ cần tắt chế độ, ẩn lại banner, và mở lại Cài đặt để người chơi quay lại luôn.
 */
function finishUICustomize() {
  customizeMode = false;
  document.body.classList.remove("customize-mode-active");
  hideCustomizeBanner();

  if (typeof clearActionButton === "function") clearActionButton();
  if (typeof currentInteractAction !== "undefined") currentInteractAction = null;

  const btn = document.getElementById("btn-toggle-customize");
  const tr = typeof t === "function" ? t : (k) => k;
  if (btn) btn.innerText = tr("hud_customize_off");

  if (typeof openModal === "function") openModal("modal-settings");
  toastMessage(tr("hud_customize_saved_toast"));
}

let customizeBannerEl = null;

/**
 * Thanh nổi hiện khi đang ở chế độ chỉnh giao diện, có nút "Xong, Lưu lại" để
 * người chơi thoát chế độ này một cách rõ ràng - trước đây không có lối ra nào cả.
 */
function showCustomizeBanner() {
  if (!customizeBannerEl) {
    customizeBannerEl = document.createElement("div");
    customizeBannerEl.id = "customize-mode-banner";
    customizeBannerEl.className =
      "fixed top-3 left-1/2 -translate-x-1/2 z-[9997] bg-indigo-500/90 backdrop-blur-md text-white text-[11px] font-mono px-4 py-2 rounded-2xl shadow-xl flex items-center gap-3 max-w-[92vw]";
    const tr = typeof t === "function" ? t : (k) => k;
    customizeBannerEl.innerHTML = `
      <span>🎛️ ${tr("hud_customize_start_toast")}</span>
      <button id="btn-finish-customize" type="button" class="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-xl font-bold cursor-pointer shrink-0">✅ ${tr("hud_customize_finish_btn")}</button>
    `;
    document.body.appendChild(customizeBannerEl);
    document.getElementById("btn-finish-customize").addEventListener("click", finishUICustomize);
  }
  customizeBannerEl.classList.remove("hidden");
}

function hideCustomizeBanner() {
  if (customizeBannerEl) customizeBannerEl.classList.add("hidden");
}

function setHudOpacityValue(val) {
  document.documentElement.style.setProperty("--hud-opacity", val);
  localStorage.setItem(HUD_OPACITY_KEY, val);
}

function setHudScaleValue(val) {
  document.documentElement.style.setProperty("--hud-scale", val);
  localStorage.setItem(HUD_SCALE_KEY, val);
}

function resetHudLayout() {
  localStorage.removeItem(HUD_POS_KEY);
  localStorage.removeItem(HUD_OPACITY_KEY);
  localStorage.removeItem(HUD_SCALE_KEY);
  document.documentElement.style.setProperty("--hud-opacity", 1);
  document.documentElement.style.setProperty("--hud-scale", 1);
  DRAGGABLE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.left = "";
    el.style.top = "";
    el.style.right = "";
    el.style.bottom = "";
    el.style.position = "";
  });
  const opEl = document.getElementById("setting-hud-opacity");
  const scEl = document.getElementById("setting-hud-scale");
  if (opEl) opEl.value = 1;
  if (scEl) scEl.value = 1;
  toastMessage(typeof t === "function" ? t("hud_reset_toast") : "♻️ Đã đặt lại giao diện HUD mặc định!");
}
