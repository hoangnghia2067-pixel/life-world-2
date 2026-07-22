// =================================================================
// 🔑 AUTH.JS - LIFE WORLD 2 - TỐI ƯU HIỆU ỨNG 2D & CUSTOM LOGS
// =================================================================

const LWO_ACCOUNTS_KEY = "life_world_accounts";
const LWO_REMEMBER_KEY = "life_world_remember_v1";

/**
 * Tạo Khoá khôi phục ngẫu nhiên dạng XXXX-XXXX-XXXX-XXXX
 * (Bỏ các ký tự dễ nhầm lẫn như 0/O, 1/I/L)
 */
function generateRecoveryKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let key = "";
  for (let i = 0; i < 16; i++) {
    if (i > 0 && i % 4 === 0) key += "-";
    key += chars[Math.floor(Math.random() * chars.length)];
  }
  return key;
}

function readSavedAccounts() {
  try {
    return JSON.parse(localStorage.getItem(LWO_ACCOUNTS_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function writeSavedAccounts(accounts) {
  try {
    localStorage.setItem(LWO_ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch (e) {
    lw2Log("SAVE", `Lỗi khi ghi dữ liệu tài khoản: ${e.message}`, "error");
    return false;
  }
}

/**
 * Khởi tạo hiệu ứng hạt (particles) trang trí giao diện
 */
function initParticles() {
  const container = document.getElementById("particles-container");
  if (!container) return;

  container.innerHTML = "";
  const icons = ["✨", "🌸", "⭐", "🍃", "💖", "🐾", "🌟", "🎈", "🧸", "🍄", "🧁", "💫"];

  // Tối ưu 1: Dùng DocumentFragment để tối ưu hiệu năng render DOM
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < 22; i++) {
    const particle = document.createElement("div");
    particle.className = "particle-item";
    particle.innerText = icons[Math.floor(Math.random() * icons.length)];
    particle.style.left = `${Math.random() * 100}vw`;
    particle.style.fontSize = `${14 + Math.random() * 12}px`;
    particle.style.animationDuration = `${5 + Math.random() * 6}s`;
    particle.style.animationDelay = `${Math.random() * 4}s`;

    fragment.appendChild(particle);
  }

  container.appendChild(fragment);

  // Khởi tạo Canvas 2D trang trí nền
  init2DBackgroundDecoration();
  lw2Log("SYSTEM", "Đã khởi tạo xong hiệu ứng hạt & Canvas 2D!", "success");
}

/**
 * Chuyển đổi qua lại giữa Tab Đăng nhập và Đăng ký
 */
function switchTab(toLogin) {
  isLogin = toLogin;

  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const emailField = document.getElementById("email-field");
  const submitBtn = document.getElementById("submit-btn");
  const toggleTextBtn = document.getElementById("toggle-text-btn");

  const activeTabClass = "flex-1 py-2 text-[11px] font-mono rounded-xl transition-all font-extrabold shadow-md scale-105";
  const inactiveTabClass = "flex-1 py-2 text-[11px] font-mono rounded-xl transition-all text-[#a1c4fd] hover:text-white opacity-70";

  if (isLogin) {
    if (tabLogin) tabLogin.className = `${activeTabClass} bg-[#ff9a9e] text-[#2d142c]`;
    if (tabRegister) tabRegister.className = inactiveTabClass;
    if (emailField) emailField.classList.add("hidden");
    if (submitBtn) submitBtn.innerText = typeof t === "function" ? t("auth_submit") : "VÀO LIFE WORLD 2 🐾";
    if (toggleTextBtn) toggleTextBtn.innerText = typeof t === "function" ? t("auth_toggle_to_register") : "Chưa có tài khoản? Đăng ký ngay 💕";

    lw2Log("UI", "Chuyển sang Giao diện Đăng Nhập", "info");
  } else {
    if (tabRegister) tabRegister.className = `${activeTabClass} bg-[#a1c4fd] text-[#1e293b]`;
    if (tabLogin) tabLogin.className = inactiveTabClass;
    if (emailField) emailField.classList.remove("hidden");
    if (submitBtn) submitBtn.innerText = typeof t === "function" ? t("auth_submit_register") : "TẠO TÀI KHOẢN ✨";
    if (toggleTextBtn) toggleTextBtn.innerText = typeof t === "function" ? t("auth_toggle_to_login") : "Đã có tài khoản? Đăng nhập ngay 🔑";

    lw2Log("UI", "Chuyển sang Giao diện Đăng Ký", "info");
  }
}

/**
 * Gộp dữ liệu người chơi từ LocalStorage với dữ liệu mặc định
 */
function mergePlayerData(saved) {
  const base = defaultPlayerData();
  if (!saved) return base;

  return {
    ...base,
    ...saved,
    inventory: saved.inventory ?? [],
    housesOwned: saved.housesOwned ?? [],
    housesRented: saved.housesRented ?? [],
    farmPlots: saved.farmPlots ?? {},
    animals: saved.animals ?? [],
    quests: saved.quests ?? base.quests,
    mailClaimed: saved.mailClaimed ?? [],
    giftCodesClaimed: saved.giftCodesClaimed ?? [],
    stats: saved.stats ?? base.stats,
  };
}

/**
 * Xử lý khi người dùng nhấn nút submit biểu mẫu Đăng nhập / Đăng ký
 */
function handleAuthSubmit(e) {
  if (e) e.preventDefault();
  initAudio();

  const uEl = document.getElementById("input-username");
  const pEl = document.getElementById("input-password");
  const eEl = document.getElementById("input-email");

  const usernameInput = uEl ? uEl.value.trim() : "";
  const passwordInput = pEl ? pEl.value.trim() : "";
  const emailInput = eEl ? eEl.value.trim() : "";

  if (!usernameInput || !passwordInput) {
    toastMessage("❌ Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu!");
    lw2Log("AUTH", "Cảnh báo: Nhập thiếu Tài khoản hoặc Mật khẩu", "warn");
    return;
  }

  let savedUsers = readSavedAccounts();

  if (isLogin) {
    // ---- LOGIC ĐĂNG NHẬP ----
    if (savedUsers[usernameInput]) {
      if (savedUsers[usernameInput].password === passwordInput) {
        currentAccount = usernameInput;
        playerData = mergePlayerData(savedUsers[usernameInput].gameData);
        rememberLoginIfChecked(usernameInput, passwordInput);
        lw2Log("AUTH", `Đăng nhập thành công! Người chơi: [${usernameInput}]`, "success");
        enterLobby();
      } else {
        toastMessage("❌ Sai mật khẩu rồi bạn ơi!");
        lw2Log("AUTH", `Mật khẩu không khớp cho tài khoản: [${usernameInput}]`, "error");
      }
    } else {
      toastMessage("❌ Tài khoản không tồn tại trên máy này!");
      lw2Log("AUTH", `Tài khoản [${usernameInput}] chưa đăng ký trên thiết bị này`, "warn");
    }
  } else {
    // ---- LOGIC ĐĂNG KÝ ----
    if (savedUsers[usernameInput]) {
      toastMessage("⚠️ Tên đăng nhập này đã có người đăng ký!");
      lw2Log("AUTH", `Đăng ký thất bại: Tên [${usernameInput}] đã bị trùng`, "warn");
    } else {
      const recoveryKey = generateRecoveryKey();
      savedUsers[usernameInput] = {
        password: passwordInput,
        email: emailInput || "",
        recoveryKey: recoveryKey,
        gameData: defaultPlayerData(),
      };

      writeSavedAccounts(savedUsers);
      rememberLoginIfChecked(usernameInput, passwordInput);
      toastMessage("✨ Tạo tài khoản Life World 2 thành công! Hãy lưu khoá khôi phục nhé.");
      lw2Log("AUTH", `Tạo tài khoản mới thành công: [${usernameInput}]`, "success");

      switchTab(true);
      if (uEl) uEl.value = usernameInput;
      if (pEl) pEl.value = passwordInput;

      showRecoveryKeyModal(recoveryKey);
    }
  }
}

/**
 * Nếu người dùng tick "Ghi nhớ đăng nhập", lưu thông tin để tự điền lần sau.
 * Nếu bỏ tick, xoá thông tin đã ghi nhớ trước đó trên máy này.
 */
function rememberLoginIfChecked(username, password) {
  const rememberEl = document.getElementById("input-remember-me");
  const shouldRemember = !rememberEl || rememberEl.checked;
  if (shouldRemember) {
    try {
      localStorage.setItem(LWO_REMEMBER_KEY, JSON.stringify({ username, password }));
    } catch (e) {
      lw2Log("AUTH", `Không thể lưu thông tin ghi nhớ: ${e.message}`, "warn");
    }
  } else {
    localStorage.removeItem(LWO_REMEMBER_KEY);
  }
}

/**
 * Tự động điền lại tên đăng nhập/mật khẩu nếu máy này đã từng đăng nhập & chọn Ghi nhớ.
 * Hiện thêm thanh "Đăng nhập nhanh" để vào game chỉ với 1 chạm, không cần gõ lại thủ công.
 */
function initRememberedLogin() {
  let remembered = null;
  try {
    remembered = JSON.parse(localStorage.getItem(LWO_REMEMBER_KEY));
  } catch (e) {
    remembered = null;
  }
  if (!remembered || !remembered.username) return;

  const uEl = document.getElementById("input-username");
  const pEl = document.getElementById("input-password");
  const rememberEl = document.getElementById("input-remember-me");
  if (uEl) uEl.value = remembered.username;
  if (pEl) pEl.value = remembered.password || "";
  if (rememberEl) rememberEl.checked = true;

  const quickBar = document.getElementById("quick-login-bar");
  const quickName = document.getElementById("quick-login-name");
  if (quickBar && quickName) {
    quickName.innerText = remembered.username;
    quickBar.classList.remove("hidden");
  }

  lw2Log("AUTH", `Đã tự động điền thông tin đăng nhập cho: [${remembered.username}]`, "info");
}

/**
 * Bấm "VÀO NGAY" ở thanh đăng nhập nhanh: đăng nhập thẳng, khỏi cần gõ lại gì cả.
 */
function quickLogin() {
  if (typeof handleAuthSubmit === "function") handleAuthSubmit();
}

/**
 * Xoá thông tin đã ghi nhớ trên máy này (phòng khi không phải chính chủ dùng máy này).
 */
function clearRememberedLogin() {
  localStorage.removeItem(LWO_REMEMBER_KEY);
  const quickBar = document.getElementById("quick-login-bar");
  if (quickBar) quickBar.classList.add("hidden");
  const uEl = document.getElementById("input-username");
  const pEl = document.getElementById("input-password");
  const rememberEl = document.getElementById("input-remember-me");
  if (uEl) uEl.value = "";
  if (pEl) pEl.value = "";
  if (rememberEl) rememberEl.checked = false;
  toastMessage("🧹 Đã xoá thông tin đăng nhập đã ghi nhớ trên máy này!");
}

/**
 * Lưu tiến trình chơi hiện tại vào LocalStorage
 */
function saveGameData() {
  if (!currentAccount) return;

  let savedUsers = readSavedAccounts();

  if (!savedUsers[currentAccount]) {
    // Phòng trường hợp record tài khoản bị mất khỏi LocalStorage giữa chừng (ví dụ đổi trình duyệt/tab khác
    // đã ghi đè dữ liệu) - tự tạo lại record rỗng để KHÔNG làm mất tiến trình playerData đang có trong bộ nhớ.
    lw2Log("SAVE", `Không tìm thấy record tài khoản [${currentAccount}] - đang tự khôi phục để tránh mất dữ liệu!`, "warn");
    savedUsers[currentAccount] = { password: "", gameData: playerData };
  }

  savedUsers[currentAccount].gameData = playerData;
  const ok = writeSavedAccounts(savedUsers);
  if (ok) {
    lw2Log("SAVE", `Đã lưu thành công dữ liệu cho: [${currentAccount}]`, "info");
  } else {
    toastMessage("⚠️ Lỗi lưu game! Bộ nhớ trình duyệt có thể đã đầy hoặc bị chặn.");
  }
}

/**
 * Chuyển giao diện từ Auth sang Lobby Game
 */
function enterLobby() {
  const authEl = document.getElementById("auth-screen");
  const lobbyEl = document.getElementById("lobby-screen");
  const pName = document.getElementById("player-name");

  if (authEl) authEl.classList.add("hidden");
  if (lobbyEl) lobbyEl.classList.remove("hidden");
  if (pName) pName.innerText = currentAccount.toUpperCase();

  const settingsUsernameEl = document.getElementById("settings-current-username");
  if (settingsUsernameEl) settingsUsernameEl.innerText = currentAccount;

  refreshQuestCycles();
  resizeCanvas();
  updateUI();
  updateBadges();
  updateMiniQuestWidget();
  saveGameData();

  lw2Log("LOBBY", `Chào mừng [${currentAccount}] bước vào thế giới Life World 2!`, "success");
}

// =================================================================
// 🔑 KHOÁ KHÔI PHỤC TÀI KHOẢN - HIỆN SAU KHI ĐĂNG KÝ
// =================================================================
let pendingRecoveryKey = null;

function showRecoveryKeyModal(recoveryKey, requireConfirm = true) {
  pendingRecoveryKey = recoveryKey;
  const modal = document.getElementById("recovery-key-modal");
  const display = document.getElementById("recovery-key-display");
  const confirmBox = document.getElementById("input-recovery-key-confirm");
  const confirmRow = confirmBox ? confirmBox.closest("label") : null;
  const continueBtn = document.getElementById("btn-recovery-key-continue");
  if (display) display.innerText = recoveryKey;

  if (requireConfirm) {
    if (confirmRow) confirmRow.classList.remove("hidden");
    if (confirmBox) confirmBox.checked = false;
    if (continueBtn) {
      continueBtn.disabled = true;
      continueBtn.classList.add("opacity-50", "cursor-not-allowed");
    }
  } else {
    if (confirmRow) confirmRow.classList.add("hidden");
    if (continueBtn) {
      continueBtn.disabled = false;
      continueBtn.classList.remove("opacity-50", "cursor-not-allowed");
    }
  }

  if (modal) modal.classList.remove("hidden");
}

function hideRecoveryKeyModal() {
  const modal = document.getElementById("recovery-key-modal");
  if (modal) modal.classList.add("hidden");
  pendingRecoveryKey = null;
}

function copyRecoveryKeyToClipboard() {
  if (!pendingRecoveryKey) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(pendingRecoveryKey)
      .then(() => toastMessage("📋 Đã sao chép khoá khôi phục!"))
      .catch(() => toastMessage("⚠️ Không thể sao chép, hãy tự chép tay nhé!"));
  } else {
    toastMessage("⚠️ Trình duyệt không hỗ trợ sao chép tự động, hãy tự chép tay nhé!");
  }
}

// =================================================================
// 🆘 KHÔI PHỤC TÀI KHOẢN BẰNG KHOÁ KHÔI PHỤC (QUÊN MẬT KHẨU)
// =================================================================
function openRecoveryPanel() {
  const normalView = document.getElementById("auth-normal-view");
  const quickBar = document.getElementById("quick-login-bar");
  const panel = document.getElementById("recovery-panel");
  if (normalView) normalView.classList.add("hidden");
  if (quickBar) quickBar.classList.add("hidden");
  if (panel) panel.classList.remove("hidden");
}

function closeRecoveryPanel() {
  const normalView = document.getElementById("auth-normal-view");
  const panel = document.getElementById("recovery-panel");
  if (panel) panel.classList.add("hidden");
  if (normalView) normalView.classList.remove("hidden");
  if (typeof initRememberedLogin === "function") initRememberedLogin();
}

function handleRecoverySubmit() {
  const uEl = document.getElementById("recovery-username");
  const kEl = document.getElementById("recovery-key-input");
  const npEl = document.getElementById("recovery-new-password");

  const username = uEl ? uEl.value.trim() : "";
  const key = kEl ? kEl.value.trim().toUpperCase() : "";
  const newPassword = npEl ? npEl.value.trim() : "";

  if (!username || !key || !newPassword) {
    toastMessage("❌ Vui lòng nhập đầy đủ thông tin khôi phục!");
    return;
  }
  if (newPassword.length < 6) {
    toastMessage("❌ Mật khẩu mới phải từ 6 ký tự trở lên!");
    return;
  }

  const savedUsers = readSavedAccounts();
  const acc = savedUsers[username];

  if (!acc) {
    toastMessage("❌ Không tìm thấy tài khoản này trên máy!");
    return;
  }
  if (!acc.recoveryKey) {
    toastMessage("⚠️ Tài khoản này chưa có khoá khôi phục (tài khoản cũ). Hãy thử khôi phục bằng file sao lưu!");
    return;
  }
  if (acc.recoveryKey.toUpperCase() !== key) {
    toastMessage("❌ Khoá khôi phục không đúng!");
    lw2Log("AUTH", `Khôi phục thất bại cho [${username}]: sai khoá`, "warn");
    return;
  }

  acc.password = newPassword;
  writeSavedAccounts(savedUsers);
  toastMessage("✅ Đặt lại mật khẩu thành công! Hãy đăng nhập lại nhé.");
  lw2Log("AUTH", `Đặt lại mật khẩu thành công cho: [${username}]`, "success");

  closeRecoveryPanel();
  switchTab(true);
  const loginUEl = document.getElementById("input-username");
  const loginPEl = document.getElementById("input-password");
  if (loginUEl) loginUEl.value = username;
  if (loginPEl) loginPEl.value = "";
}

// =================================================================
// 📤📥 SAO LƯU / KHÔI PHỤC TÀI KHOẢN QUA FILE (KHI MẤT DỮ LIỆU MÁY/ĐỔI THIẾT BỊ)
// =================================================================
function exportAccountBackup() {
  if (!currentAccount) {
    toastMessage("❌ Bạn cần đăng nhập trước khi xuất file sao lưu!");
    return;
  }
  const savedUsers = readSavedAccounts();
  const acc = savedUsers[currentAccount];
  if (!acc) {
    toastMessage("❌ Không tìm thấy dữ liệu tài khoản để xuất!");
    return;
  }

  const backup = {
    lifeWorld2Backup: true,
    version: 1,
    username: currentAccount,
    account: acc,
    exportedAt: new Date().toISOString(),
  };

  try {
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `life-world-2-backup-${currentAccount}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toastMessage("📤 Đã xuất file sao lưu! Hãy cất giữ file này cẩn thận.");
    lw2Log("BACKUP", `Đã xuất file sao lưu cho: [${currentAccount}]`, "success");
  } catch (e) {
    toastMessage("⚠️ Có lỗi khi xuất file sao lưu!");
    lw2Log("BACKUP", `Lỗi xuất file: ${e.message}`, "error");
  }
}

function importAccountBackupFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data || !data.username || !data.account) {
        toastMessage("❌ File sao lưu không hợp lệ!");
        return;
      }
      const savedUsers = readSavedAccounts();
      const alreadyExists = !!savedUsers[data.username];
      savedUsers[data.username] = data.account;
      writeSavedAccounts(savedUsers);

      toastMessage(
        alreadyExists
          ? `📥 Đã ghi đè & khôi phục tài khoản [${data.username}] từ file sao lưu!`
          : `📥 Đã khôi phục tài khoản [${data.username}] thành công! Hãy đăng nhập lại.`
      );
      lw2Log("BACKUP", `Đã nhập file sao lưu cho: [${data.username}]`, "success");

      // Nếu đang ở màn hình đăng nhập, tự điền sẵn tên tài khoản vừa khôi phục
      const uEl = document.getElementById("input-username");
      if (uEl && !currentAccount) {
        switchTab(true);
        uEl.value = data.username;
      }
    } catch (err) {
      toastMessage("❌ Không đọc được file sao lưu, file có thể bị hỏng!");
      lw2Log("BACKUP", `Lỗi đọc file sao lưu: ${err.message}`, "error");
    }
  };
  reader.readAsText(file);
}

// =================================================================
// 🎨 BỘ LOGCONSOLE SIÊU XỊN ĐỊNH DẠNG GAME 2D
// =================================================================
function lw2Log(tag, message, type = "info") {
  const time = new Date().toLocaleTimeString();
  const styles = {
    info: { bg: "#3b82f6", text: "#ffffff", icon: "💎" },
    success: { bg: "#10b981", text: "#ffffff", icon: "🎉" },
    warn: { bg: "#f59e0b", text: "#ffffff", icon: "⚠️" },
    error: { bg: "#ef4444", text: "#ffffff", icon: "💥" }
  };
  const cfg = styles[type] || styles.info;

  console.log(
    `%c LW2 %c ${cfg.icon} [${time}] %c ${tag} %c ${message} `,
    "background: #1e1b4b; color: #a5b4fc; font-weight: bold; padding: 3px 6px; border-radius: 4px 0 0 4px;",
    "background: #2e1065; color: #f472b6; padding: 3px 6px;",
    `background: ${cfg.bg}; color: ${cfg.text}; font-weight: bold; padding: 3px 6px;`,
    "background: #0f172a; color: #e2e8f0; padding: 3px 8px; border-radius: 0 4px 4px 0;"
  );
}

// =================================================================
// ✨ HIỆU ỨNG CHẠM MÀN HÌNH 2D VÀ CANVAS DECORATION
// =================================================================

let lw2CanvasAnimId = null; // Quản lý vòng lặp canvas mượt mà

function init2DBackgroundDecoration() {
  let canvas = document.getElementById("auth-2d-canvas");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "auth-2d-canvas";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:1;";
    document.body.appendChild(canvas);
  }

  // Tối ưu 2: Bật thuộc tính alpha để canvas xử lý đồ họa mượt hơn
  const ctx = canvas.getContext("2d", { alpha: true });
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const bubbles = Array.from({ length: 25 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 3 + Math.random() * 8,
    speedY: 0.2 + Math.random() * 0.5,
    speedX: (Math.random() - 0.5) * 0.4,
    alpha: 0.2 + Math.random() * 0.5,
    color: ["#ff9a9e", "#a1c4fd", "#fecfef", "#c2e9fb", "#fef08a"][Math.floor(Math.random() * 5)],
  }));

  function render2D() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      b.y -= b.speedY;
      b.x += b.speedX;

      if (b.y < -20) {
        b.y = height + 20;
        b.x = Math.random() * width;
      }

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.globalAlpha = b.alpha;
      ctx.fill();
    }

    ctx.globalAlpha = 1.0;
    lw2CanvasAnimId = requestAnimationFrame(render2D);
  }

  // Hủy animation cũ nếu re-init để tránh bị giật do trùng lặp loop
  if (lw2CanvasAnimId) cancelAnimationFrame(lw2CanvasAnimId);
  render2D();
}

/**
 * Hiệu ứng Chạm/Click nổ đốm sáng + Vòng sóng 2D (Đã tối ưu Throttle chống lag)
 */
(function initRichPointerEffects() {
  const icons = ["🌸", "✨", "⭐", "🍃", "💖", "🐾", "💫", "🎈"];
  let lastTouch = 0; // Tối ưu 3: Throttle hạn chế spam sự kiện gây đơ

  const handlePointer = (e) => {
    const now = Date.now();
    if (now - lastTouch < 35) return; // Khoảng cách chạm tối thiểu 35ms
    lastTouch = now;

    const x = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const y = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    if (!x && !y) return;

    // In Log Chạm ra Console
    lw2Log("TOUCH", `Chạm màn hình tại vị trí (X: ${Math.round(x)}, Y: ${Math.round(y)})`, "info");

    // 1. Tạo vòng sóng loang 2D (Ripple Wave)
    const ring = document.createElement("div");
    ring.className = "lw2-touch-ring";
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    document.body.appendChild(ring);
    setTimeout(() => {
      if (ring.parentNode) ring.remove();
    }, 500);

    // 2. Bắn các Icon 2D xung quanh (Sử dụng DocumentFragment)
    const fragment = document.createDocumentFragment();
    const count = 4; // Giảm xuống 4 hạt cho mượt nhẹ tuyệt đối

    for (let i = 0; i < count; i++) {
      const spark = document.createElement("div");
      spark.className = "lw2-click-sparkle";
      spark.innerText = icons[Math.floor(Math.random() * icons.length)];
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;

      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const distance = 35 + Math.random() * 40;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance - 15;

      spark.style.setProperty("--dx", `${dx}px`);
      spark.style.setProperty("--dy", `${dy}px`);

      fragment.appendChild(spark);

      setTimeout(() => {
        if (spark.parentNode) spark.remove();
      }, 650);
    }

    document.body.appendChild(fragment);
  };

  window.addEventListener("mousedown", handlePointer, { passive: true });
  window.addEventListener("touchstart", handlePointer, { passive: true });
})();