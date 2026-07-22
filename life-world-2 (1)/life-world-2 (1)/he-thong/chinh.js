// =================================================================
// 🚀 MAIN.JS - GAME LOOP, KHỞI TẠO, GẮN SỰ KIỆN
// =================================================================

function gameLoop() {
  timeTick++;
  if (ctx && canvas) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (currentAccount) {
      updateDayCycle();
      updatePlayerPosition();
      updateVillagers();
      updateAmbientAudio();
      updateVFX();

      if (player.currentScene === "world") {
        drawWorldScene();
      } else {
        drawIndoorScene();
      }

      drawWeatherEffects();
      drawTapRipples(); // vẽ hiệu ứng chạm màn hình (không gian màn hình, luôn ở trên cùng)
    }
  }

  requestAnimationFrame(gameLoop);
}

document.addEventListener("DOMContentLoaded", () => {
  if (typeof initI18n === "function") initI18n();
  generateWorld();
  initVillagers();
  initParticles();
  setupEventListeners();
  setupClickToMove();
  initUICustomization();
  if (typeof initRememberedLogin === "function") initRememberedLogin();

  canvas = document.getElementById("gameCanvas");
  if (canvas) {
    ctx = canvas.getContext("2d");
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
  }

  requestAnimationFrame(gameLoop);

  // Mùa & thời tiết đổi khá lâu mới đổi 1 lần để tạo cảm giác thế giới sống động thật
  setInterval(() => {
    if (seasonLock !== null) return; // đã khóa mùa trong Cài đặt, không tự đổi
    currentSeasonIdx = (currentSeasonIdx + 1) % SEASONS.length;
    const seasonEl = document.getElementById("season-display");
    if (seasonEl) seasonEl.innerText = SEASONS[currentSeasonIdx];
  }, 8 * 60000);

  setInterval(() => {
    if (weatherLock !== null) return; // đã khóa thời tiết trong Cài đặt, không tự đổi
    currentWeatherIdx = (currentWeatherIdx + 1) % WEATHERS.length;
    const weatherEl = document.getElementById("weather-display");
    if (weatherEl) weatherEl.innerText = WEATHERS[currentWeatherIdx].name;
  }, 3 * 60000);

  // Tự động lưu game định kỳ
  setInterval(() => { if (currentAccount) saveGameData(); }, 20000);

  // Tự động lưu khi đóng tab/trình duyệt hoặc chuyển app (mobile) để KHÔNG mất tiến trình
  window.addEventListener("beforeunload", () => { if (currentAccount) saveGameData(); });
  window.addEventListener("pagehide", () => { if (currentAccount) saveGameData(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && currentAccount) saveGameData();
  });
});

// ----------------- CLICK / CHẠM ĐỂ DI CHUYỂN -----------------
function setupClickToMove() {
  const main = document.querySelector("#lobby-screen main");
  if (!main) return;

  const handlePointerDown = (clientX, clientY) => {
    if (!currentAccount || !canvas) return;
    initAudio();

    const world = screenToWorld(clientX, clientY);

    // Hiệu ứng chấm tròn trắng nháy tại điểm vừa chạm (không gian màn hình)
    spawnTapRipple(world.screenX, world.screenY);

    if (player.currentScene === "world") {
      const startX = player.x + player.w / 2;
      const startY = player.y + player.h;
      
      const path = findPixelPath(startX, startY, world.x, world.y);
      if (path.length > 0) {
        player.path = path;
        const dest = path[path.length - 1];
        spawnMoveMarker(dest.x, dest.y);
        playChime(480, 0.06, "sine");
      }
    } else {
      // Di chuyển trong nhà (indoor)
      // LƯU Ý: trong nhà KHÔNG cuộn theo camera như ngoài trời, nên KHÔNG được dùng world.x/world.y
      // (toạ độ đó đã cộng/trừ theo camera.x/camera.y của thế giới ngoài trời -> sai lệch, đây chính
      // là lý do trước đây bấm chuột/chạm trong nhà không di chuyển đúng hoặc không di chuyển được).
      // Ta dùng world.screenX/screenY (toạ độ thô trên canvas, chưa cộng camera) rồi tự trừ offset
      // căn giữa phòng, y hệt cách drawIndoorScene() đang vẽ.
      const house = HOUSES.find(h => h.id === player.insideHouseId);
      if (house) {
        const { offsetX, offsetY, roomPixelW, roomPixelH } = getIndoorScreenOffset(house);
        const localX = world.screenX - offsetX;
        const localY = world.screenY - offsetY;
        const tx = Math.max(20, Math.min(roomPixelW - 20, localX));
        const ty = Math.max(30, Math.min(roomPixelH - 20, localY));
        player.indoorTarget = { x: tx, y: ty };
        spawnMoveMarker(tx, ty);
        playChime(480, 0.06, "sine");
      }
    }
  };

  main.addEventListener("mousedown", (e) => {
    if (e.target.closest("#action-btn-wrapper") || e.target.closest(".modal") || e.target.closest("#farm-options-box")) return;
    handlePointerDown(e.clientX, e.clientY);
  });

  main.addEventListener("touchstart", (e) => {
    if (e.target.closest("#action-btn-wrapper") || e.target.closest(".modal") || e.target.closest("#farm-options-box")) return;
    const touch = e.touches[0];
    if (!touch) return;
    handlePointerDown(touch.clientX, touch.clientY);
  }, { passive: true });

  // Đổi con trỏ chuột khi rê qua vật thể có thể tương tác (PC)
  main.addEventListener("mousemove", (e) => {
    if (!currentAccount || !canvas || player.currentScene !== "world") return;
    const world = screenToWorld(e.clientX, e.clientY);
    canvas.style.cursor = isHoveringInteractable(world.x, world.y) ? "pointer" : "default";
  });
}

function isHoveringInteractable(wx, wy) {
  const col = pxToTileCol(wx), row = pxToTileRow(wy);

  for (const h of HOUSES) {
    if (wx >= h.x - 10 && wx <= h.x + h.w + 10 && wy >= h.y - 20 && wy <= h.y + h.h + 10) return true;
  }
  if (npcRuntime.some(n => Math.hypot(wx - (n.x + 16), wy - (n.y + 20)) <= TILE_SIZE)) return true;
  if (Math.hypot(wx - (SHOP_NPC.x + 0.5) * TILE_SIZE, wy - (SHOP_NPC.y + 0.5) * TILE_SIZE) <= TILE_SIZE) return true;
  if (Math.hypot(wx - (ANIMAL_PEN.x + 0.5) * TILE_SIZE, wy - (ANIMAL_PEN.y + 0.5) * TILE_SIZE) <= TILE_SIZE) return true;
  if (inRectTile(col, row, FARM_ZONE)) return true;
  if (inRectTile(col, row, FISH_ZONE)) return true;
  if (inRectTile(col, row, HUNT_ZONE)) return true;
  return false;
}

function setupEventListeners() {
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');
  const toggleBtn = document.getElementById('toggle-text-btn');
  const authForm = document.getElementById('auth-form');

  if (tabLogin) tabLogin.addEventListener('click', () => switchTab(true));
  if (tabReg) tabReg.addEventListener('click', () => switchTab(false));
  if (toggleBtn) toggleBtn.addEventListener('click', () => switchTab(!isLogin));
  if (authForm) authForm.addEventListener('submit', handleAuthSubmit);

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      saveGameData();
      currentAccount = null;
      document.getElementById('lobby-screen').classList.add('hidden');
      document.getElementById('auth-screen').classList.remove('hidden');
    });
  }

  // Âm thanh + hiệu ứng bấm nhẹ kiểu MOBA cho toàn bộ nút icon
  document.querySelectorAll(".moba-btn, .cute-btn-icon, .cute-btn").forEach(btn => {
    btn.addEventListener("click", () => { initAudio(); playChime(500, 0.05, "square"); });
  });

  const actionBtn = document.getElementById("action-btn");
  if (actionBtn) {
    actionBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (typeof currentInteractAction === "function") {
        initAudio();
        playChime(620, 0.08, "triangle");
        currentInteractAction();
      }
    });
  }

  const btnInventory = document.getElementById("btn-inventory");
  if (btnInventory) btnInventory.addEventListener("click", () => openModal("modal-inventory"));

  const btnSettings = document.getElementById("btn-settings");
  if (btnSettings) btnSettings.addEventListener("click", () => openModal("modal-settings"));

  const btnMail = document.getElementById("btn-mail");
  if (btnMail) btnMail.addEventListener("click", () => openModal("modal-mail"));

  const btnQuests = document.getElementById("btn-quests");
  if (btnQuests) btnQuests.addEventListener("click", () => openModal("modal-quests"));

  const btnEvents = document.getElementById("btn-events");
  if (btnEvents) btnEvents.addEventListener("click", () => openModal("modal-events"));

  const btnCode = document.getElementById("btn-code");
  if (btnCode) btnCode.addEventListener("click", () => openModal("modal-code"));

  const btnSubmitCode = document.getElementById("btn-submit-code");
  if (btnSubmitCode) btnSubmitCode.addEventListener("click", submitGiftCode);

  const shopTabBuy = document.getElementById("shop-tab-buy");
  const shopTabSell = document.getElementById("shop-tab-sell");
  if (shopTabBuy) shopTabBuy.addEventListener("click", () => switchShopTab("buy"));
  if (shopTabSell) shopTabSell.addEventListener("click", () => switchShopTab("sell"));

  const btnHuntAttack = document.getElementById("btn-hunt-attack");
  const btnHuntFlee = document.getElementById("btn-hunt-flee");
  if (btnHuntAttack) btnHuntAttack.addEventListener("click", doHuntAttack);
  if (btnHuntFlee) btnHuntFlee.addEventListener("click", doHuntFlee);

  document.querySelectorAll(".btn-close-modal").forEach(btn => {
    btn.addEventListener("click", closeAllModals);
  });

  const setGraphics = document.getElementById("setting-graphics");
  if (setGraphics) setGraphics.addEventListener("change", (e) => graphicQuality = e.target.value);

  const setSound = document.getElementById("setting-sound");
  if (setSound) setSound.addEventListener("change", (e) => {
    setSoundEnabled(e.target.checked);
    localStorage.setItem("lwo_sound_enabled", e.target.checked ? "1" : "0");
  });

  const setVolume = document.getElementById("setting-master-volume");
  if (setVolume) {
    setVolume.addEventListener("input", (e) => {
      setMasterVolume(e.target.value);
      localStorage.setItem("lwo_master_volume", e.target.value);
    });
    const savedVolume = localStorage.getItem("lwo_master_volume");
    if (savedVolume !== null) {
      setVolume.value = savedVolume;
      masterVolume = parseFloat(savedVolume);
    }
  }
  const savedSoundEnabled = localStorage.getItem("lwo_sound_enabled");
  if (savedSoundEnabled !== null && setSound) {
    setSound.checked = savedSoundEnabled === "1";
    soundEnabled = setSound.checked;
  }

  // ----------------- SETTING: CAMERA ZOOM -----------------
  const setZoom = document.getElementById("setting-camera-zoom");
  if (setZoom) {
    setZoom.addEventListener("input", (e) => {
      setCameraZoom(e.target.value);
      localStorage.setItem("lwo_camera_zoom", e.target.value);
    });
    const savedZoom = localStorage.getItem("lwo_camera_zoom");
    if (savedZoom !== null) {
      setZoom.value = savedZoom;
      setCameraZoom(savedZoom);
    }
  }

  // ----------------- SETTING: SƯƠNG MÙ & ĐỘ DỊU MẮT -----------------
  const setFog = document.getElementById("setting-fog");
  if (setFog) {
    setFog.addEventListener("change", (e) => {
      fogEnabled = e.target.checked;
      localStorage.setItem("lwo_fog_enabled", fogEnabled ? "1" : "0");
    });
    const savedFog = localStorage.getItem("lwo_fog_enabled");
    if (savedFog !== null) {
      setFog.checked = savedFog === "1";
      fogEnabled = setFog.checked;
    }
  }

  const setBrightness = document.getElementById("setting-brightness");
  if (setBrightness) {
    setBrightness.addEventListener("input", (e) => {
      setComfortBrightness(e.target.value);
      localStorage.setItem("lwo_comfort_brightness", e.target.value);
    });
    const savedBrightness = localStorage.getItem("lwo_comfort_brightness");
    if (savedBrightness !== null) {
      setBrightness.value = savedBrightness;
      setComfortBrightness(savedBrightness);
    }
  }

  // ----------------- SETTING: KHÓA MÙA -----------------
  const setSeason = document.getElementById("setting-season-lock");
  if (setSeason) {
    setSeason.addEventListener("change", (e) => {
      const val = e.target.value;
      if (val === "dynamic") {
        seasonLock = null;
      } else {
        seasonLock = parseInt(val, 10);
        currentSeasonIdx = seasonLock;
        const seasonEl = document.getElementById("season-display");
        if (seasonEl) seasonEl.innerText = SEASONS[currentSeasonIdx];
      }
      localStorage.setItem("lwo_season_lock", val);
    });
    const savedSeasonLock = localStorage.getItem("lwo_season_lock");
    if (savedSeasonLock) {
      setSeason.value = savedSeasonLock;
      setSeason.dispatchEvent(new Event("change"));
    }
  }

  // ----------------- SETTING: KHÓA THỜI TIẾT -----------------
  const setWeather = document.getElementById("setting-weather-lock");
  if (setWeather) {
    setWeather.addEventListener("change", (e) => {
      const val = e.target.value;
      if (val === "dynamic") {
        weatherLock = null;
      } else if (val === "night") {
        weatherLock = "night";
      } else {
        weatherLock = parseInt(val, 10);
        currentWeatherIdx = weatherLock;
        const weatherEl = document.getElementById("weather-display");
        if (weatherEl) weatherEl.innerText = WEATHERS[currentWeatherIdx].name;
      }
      localStorage.setItem("lwo_weather_lock", val);
    });

    const savedLock = localStorage.getItem("lwo_weather_lock");
    if (savedLock) {
      setWeather.value = savedLock;
      setWeather.dispatchEvent(new Event("change"));
    }
  }

  // ----------------- SETTING: TÙY CHỈNH GIAO DIỆN -----------------
  const btnCustomize = document.getElementById("btn-toggle-customize");
  if (btnCustomize) btnCustomize.addEventListener("click", toggleUICustomizeMode);

  const setHudOpacity = document.getElementById("setting-hud-opacity");
  if (setHudOpacity) setHudOpacity.addEventListener("input", (e) => setHudOpacityValue(e.target.value));

  const setHudScale = document.getElementById("setting-hud-scale");
  if (setHudScale) setHudScale.addEventListener("input", (e) => setHudScaleValue(e.target.value));

  const btnResetHud = document.getElementById("btn-reset-hud");
  if (btnResetHud) btnResetHud.addEventListener("click", resetHudLayout);

  // ----------------- TÀI KHOẢN: GHI NHỚ ĐĂNG NHẬP / ĐĂNG NHẬP NHANH -----------------
  const btnQuickLogin = document.getElementById("btn-quick-login");
  if (btnQuickLogin) btnQuickLogin.addEventListener("click", quickLogin);

  const btnQuickLoginClear = document.getElementById("btn-quick-login-clear");
  if (btnQuickLoginClear) btnQuickLoginClear.addEventListener("click", clearRememberedLogin);

  // ----------------- TÀI KHOẢN: QUÊN MẬT KHẨU / KHÔI PHỤC BẰNG KHOÁ -----------------
  const linkForgotPassword = document.getElementById("link-forgot-password");
  if (linkForgotPassword) linkForgotPassword.addEventListener("click", openRecoveryPanel);

  const btnRecoverySubmit = document.getElementById("btn-recovery-submit");
  if (btnRecoverySubmit) btnRecoverySubmit.addEventListener("click", handleRecoverySubmit);

  const btnRecoveryCancel = document.getElementById("btn-recovery-cancel");
  if (btnRecoveryCancel) btnRecoveryCancel.addEventListener("click", closeRecoveryPanel);

  // ----------------- TÀI KHOẢN: MODAL KHOÁ KHÔI PHỤC (SAU ĐĂNG KÝ / XEM LẠI) -----------------
  const btnCopyRecoveryKey = document.getElementById("btn-copy-recovery-key");
  if (btnCopyRecoveryKey) btnCopyRecoveryKey.addEventListener("click", copyRecoveryKeyToClipboard);

  const inputRecoveryKeyConfirm = document.getElementById("input-recovery-key-confirm");
  const btnRecoveryKeyContinue = document.getElementById("btn-recovery-key-continue");
  if (inputRecoveryKeyConfirm && btnRecoveryKeyContinue) {
    inputRecoveryKeyConfirm.addEventListener("change", (e) => {
      btnRecoveryKeyContinue.disabled = !e.target.checked;
      btnRecoveryKeyContinue.classList.toggle("opacity-50", !e.target.checked);
      btnRecoveryKeyContinue.classList.toggle("cursor-not-allowed", !e.target.checked);
    });
  }
  if (btnRecoveryKeyContinue) btnRecoveryKeyContinue.addEventListener("click", hideRecoveryKeyModal);

  // ----------------- TÀI KHOẢN: XUẤT/NHẬP FILE SAO LƯU (Ở MÀN HÌNH ĐĂNG NHẬP) -----------------
  const linkRestoreBackup = document.getElementById("link-restore-backup");
  const inputRestoreBackupFile = document.getElementById("input-restore-backup-file");
  if (linkRestoreBackup && inputRestoreBackupFile) {
    linkRestoreBackup.addEventListener("click", () => inputRestoreBackupFile.click());
    inputRestoreBackupFile.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) importAccountBackupFile(file);
      e.target.value = "";
    });
  }

  // ----------------- TÀI KHOẢN: XUẤT/NHẬP FILE SAO LƯU + XEM KHOÁ (Ở CÀI ĐẶT TRONG GAME) -----------------
  const btnExportAccount = document.getElementById("btn-export-account");
  if (btnExportAccount) btnExportAccount.addEventListener("click", exportAccountBackup);

  const btnImportAccount = document.getElementById("btn-import-account");
  const inputImportAccountFile = document.getElementById("input-import-account-file");
  if (btnImportAccount && inputImportAccountFile) {
    btnImportAccount.addEventListener("click", () => inputImportAccountFile.click());
    inputImportAccountFile.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) importAccountBackupFile(file);
      e.target.value = "";
    });
  }

  const btnViewRecoveryKey = document.getElementById("btn-view-recovery-key");
  if (btnViewRecoveryKey) {
    btnViewRecoveryKey.addEventListener("click", () => {
      if (!currentAccount) return;
      const savedUsers = readSavedAccounts();
      const acc = savedUsers[currentAccount];
      if (acc && acc.recoveryKey) {
        showRecoveryKeyModal(acc.recoveryKey, false);
      } else {
        toastMessage("⚠️ Tài khoản này chưa có khoá khôi phục (tài khoản cũ). Hãy xuất file sao lưu để an toàn hơn!");
      }
    });
  }
}