// =================================================================
// 🌐 I18N.JS - GÓI NGÔN NGỮ TIẾNG VIỆT / TIẾNG ANH
// =================================================================
// Cách dùng trong HTML: thêm data-i18n="key" (đổi nội dung chữ) hoặc
// data-i18n-title="key" (đổi thuộc tính title) hoặc
// data-i18n-placeholder="key" (đổi placeholder input).
// Cách dùng trong JS: gọi t("key") để lấy chuỗi theo ngôn ngữ hiện tại.

const LWO_LANG_KEY = "lwo_language";
let currentLang = "vi";

const I18N_STRINGS = {
  vi: {
    settings_title: "⚙️ CÀI ĐẶT TRÒ CHƠI",
    settings_account_section: "👤 TÀI KHOẢN",
    settings_account_current: "Đang đăng nhập:",
    settings_account_export: "📤 Xuất file sao lưu tài khoản",
    settings_account_import: "📥 Nhập file sao lưu (Khôi phục)",
    settings_account_view_key: "🔑 Xem lại khoá khôi phục",
    settings_language: "🌐 Ngôn ngữ:",
    settings_graphics: "Đồ họa Game:",
    settings_graphics_high: "Cao (Mượt & Chi tiết)",
    settings_graphics_low: "Thấp (Tiết kiệm Pin)",
    settings_audio_section: "🔊 ÂM THANH",
    settings_sound_toggle: "Bật/Tắt âm thanh:",
    settings_volume: "🔉 Âm lượng tổng:",
    settings_world_section: "🌦️ THỜI TIẾT & MÙA",
    settings_weather_lock: "🌦️ Khóa thời tiết:",
    settings_season_lock: "🍂 Khóa mùa:",
    settings_dynamic: "Tự động (Dynamic)",
    settings_lock_night: "🌙 Khóa về Đêm",
    settings_fog: "🌫️ Sương mù nhẹ:",
    settings_brightness: "🕶️ Độ dịu mắt:",
    settings_camera_section: "🎥 CAMERA",
    settings_camera_zoom: "Khoảng cách camera:",
    settings_hud_section: "🎛️ TÙY CHỈNH GIAO DIỆN HUD",
    settings_hud_hint: "Bao gồm cả nút \"Câu cá / Tương tác\" nổi ở giữa màn hình — bấm nút bên dưới rồi kéo thả để đổi vị trí bất kỳ nút nào bạn muốn.",
    settings_hud_toggle: "🎛️ Tùy chỉnh giao diện HUD",
    settings_hud_opacity: "Độ mờ HUD:",
    settings_hud_scale: "Cỡ HUD:",
    settings_hud_reset: "♻️ Đặt lại vị trí HUD mặc định",
    hud_customize_on: "✅ Đang tùy chỉnh (bấm để xong)",
    hud_customize_off: "🎛️ Tùy chỉnh giao diện HUD",
    hud_customize_start_toast: "🎛️ Kéo các khung HUD để đổi vị trí!",
    hud_customize_saved_toast: "✅ Đã lưu vị trí HUD!",
    hud_customize_finish_btn: "Xong, Lưu lại",
    hud_reset_toast: "♻️ Đã đặt lại giao diện HUD mặc định!",
    btn_close: "Đóng",
    btn_great: "Tuyệt vời",
    auth_welcome: "✨ Chào mừng đến thế giới diệu kỳ ✨",
    auth_tab_login: "ĐĂNG NHẬP",
    auth_tab_register: "TẠO TÀI KHOẢN",
    auth_username_label: "TÊN ĐĂNG NHẬP",
    auth_username_placeholder: "Tên của bạn...",
    auth_password_label: "MẬT KHẨU",
    auth_email_label: "EMAIL",
    auth_email_optional: "(TÙY CHỌN)",
    auth_submit: "VÀO GAME NGAY 🐾",
    auth_submit_register: "TẠO TÀI KHOẢN ✨",
    auth_toggle_to_register: "Chưa có tài khoản? Đăng ký ngay 💕",
    auth_toggle_to_login: "Đã có tài khoản? Đăng nhập ngay 🔑",
    auth_remember_me: "Ghi nhớ đăng nhập trên máy này",
    auth_forgot_password: "🔑 Quên mật khẩu / Khôi phục tài khoản?",
    auth_restore_backup: "📥 Khôi phục từ file sao lưu (.json)",
    auth_quick_login_hello: "Chào mừng trở lại,",
    auth_quick_login_btn: "VÀO NGAY ⚡",
    auth_quick_login_not_you: "Không phải bạn?",
    recovery_title: "🔑 KHÔI PHỤC TÀI KHOẢN",
    recovery_username_label: "TÊN ĐĂNG NHẬP",
    recovery_key_label: "KHOÁ KHÔI PHỤC",
    recovery_new_password_label: "MẬT KHẨU MỚI",
    recovery_submit: "ĐẶT LẠI MẬT KHẨU",
    recovery_back: "⬅ Quay lại đăng nhập",
    recovery_key_modal_title: "🔑 KHOÁ KHÔI PHỤC TÀI KHOẢN CỦA BẠN",
    recovery_key_modal_desc: "Hãy lưu lại khoá này ở nơi an toàn! Bạn sẽ cần nó để lấy lại tài khoản nếu quên mật khẩu hoặc đổi thiết bị.",
    recovery_key_copy: "📋 Sao chép",
    recovery_key_confirm_checkbox: "Tôi đã lưu lại khoá khôi phục này",
    recovery_key_continue: "Tiếp tục vào game",
    hud_quest_label: "🎯 NHIỆM VỤ",
    hud_btn_inventory: "Túi đồ",
    hud_btn_settings: "Cài đặt",
    hud_btn_mail: "Hòm thư",
    hud_btn_quests: "Nhiệm vụ",
    hud_btn_events: "Sự kiện",
    hud_btn_code: "Nhập code",
    hud_btn_logout: "Đăng xuất",
    hud_btn_logout_label: "Thoát",
    hud_action_default: "Tương tác",
    modal_inventory_title: "🎒 TÚI ĐỒ & SỔ ĐỎ BẤT ĐỘNG SẢN",
    modal_quests_title: "📜 DANH SÁCH NHIỆM VỤ",
    modal_mail_title: "📬 HÒM THƯ ADMIN",
    modal_events_title: "🌸 SỰ KIỆN TRONG TUẦN",
    modal_code_title: "🎁 NHẬP CODE QUÀ TẶNG",
    modal_shop_title: "🛒 CỬA HÀNG LÀNG WIKI",
    modal_farm_title: "🐄 CHUỒNG TRẠI CHĂN NUÔI",
    modal_hunt_title: "🏹 CHẠM TRÁN THÚ RỪNG",
    shop_tab_buy: "MUA DỤNG CỤ",
    shop_tab_sell: "BÁN ĐỒ",
    shop_exit: "Thoát Cửa Hàng",
    hunt_attack: "TẤN CÔNG",
    hunt_flee: "BỎ CHẠY"
  },
  en: {
    settings_title: "⚙️ GAME SETTINGS",
    settings_account_section: "👤 ACCOUNT",
    settings_account_current: "Logged in as:",
    settings_account_export: "📤 Export account backup file",
    settings_account_import: "📥 Import backup file (Restore)",
    settings_account_view_key: "🔑 View recovery key",
    settings_language: "🌐 Language:",
    settings_graphics: "Graphics:",
    settings_graphics_high: "High (Smooth & Detailed)",
    settings_graphics_low: "Low (Battery Saver)",
    settings_audio_section: "🔊 AUDIO",
    settings_sound_toggle: "Sound On/Off:",
    settings_volume: "🔉 Master Volume:",
    settings_world_section: "🌦️ WEATHER & SEASON",
    settings_weather_lock: "🌦️ Lock Weather:",
    settings_season_lock: "🍂 Lock Season:",
    settings_dynamic: "Automatic (Dynamic)",
    settings_lock_night: "🌙 Lock to Night",
    settings_fog: "🌫️ Light Fog:",
    settings_brightness: "🕶️ Eye Comfort:",
    settings_camera_section: "🎥 CAMERA",
    settings_camera_zoom: "Camera Distance:",
    settings_hud_section: "🎛️ CUSTOMIZE HUD LAYOUT",
    settings_hud_hint: "Includes the floating \"Fish / Interact\" button in the center of the screen — press the button below, then drag any button to reposition it.",
    settings_hud_toggle: "🎛️ Customize HUD Layout",
    settings_hud_opacity: "HUD Opacity:",
    settings_hud_scale: "HUD Scale:",
    settings_hud_reset: "♻️ Reset HUD to Default",
    hud_customize_on: "✅ Customizing (tap when done)",
    hud_customize_off: "🎛️ Customize HUD Layout",
    hud_customize_start_toast: "🎛️ Drag the HUD panels to reposition them!",
    hud_customize_saved_toast: "✅ HUD layout saved!",
    hud_customize_finish_btn: "Done, Save",
    hud_reset_toast: "♻️ HUD layout reset to default!",
    btn_close: "Close",
    btn_great: "Great",
    auth_welcome: "✨ Welcome to a wonderful world ✨",
    auth_tab_login: "LOG IN",
    auth_tab_register: "CREATE ACCOUNT",
    auth_username_label: "USERNAME",
    auth_username_placeholder: "Your name...",
    auth_password_label: "PASSWORD",
    auth_email_label: "EMAIL",
    auth_email_optional: "(OPTIONAL)",
    auth_submit: "START PLAYING 🐾",
    auth_submit_register: "CREATE ACCOUNT ✨",
    auth_toggle_to_register: "No account yet? Register now 💕",
    auth_toggle_to_login: "Already have an account? Log in 🔑",
    auth_remember_me: "Remember me on this device",
    auth_forgot_password: "🔑 Forgot password / Recover account?",
    auth_restore_backup: "📥 Restore from backup file (.json)",
    auth_quick_login_hello: "Welcome back,",
    auth_quick_login_btn: "JUMP IN ⚡",
    auth_quick_login_not_you: "Not you?",
    recovery_title: "🔑 RECOVER ACCOUNT",
    recovery_username_label: "USERNAME",
    recovery_key_label: "RECOVERY KEY",
    recovery_new_password_label: "NEW PASSWORD",
    recovery_submit: "RESET PASSWORD",
    recovery_back: "⬅ Back to login",
    recovery_key_modal_title: "🔑 YOUR ACCOUNT RECOVERY KEY",
    recovery_key_modal_desc: "Save this key somewhere safe! You'll need it to recover your account if you forget your password or switch devices.",
    recovery_key_copy: "📋 Copy",
    recovery_key_confirm_checkbox: "I've saved this recovery key",
    recovery_key_continue: "Continue to game",
    hud_quest_label: "🎯 QUEST",
    hud_btn_inventory: "Inventory",
    hud_btn_settings: "Settings",
    hud_btn_mail: "Mailbox",
    hud_btn_quests: "Quests",
    hud_btn_events: "Events",
    hud_btn_code: "Redeem code",
    hud_btn_logout: "Log out",
    hud_btn_logout_label: "Exit",
    hud_action_default: "Interact",
    modal_inventory_title: "🎒 INVENTORY & PROPERTY DEEDS",
    modal_quests_title: "📜 QUEST LIST",
    modal_mail_title: "📬 ADMIN MAILBOX",
    modal_events_title: "🌸 WEEKLY EVENT",
    modal_code_title: "🎁 REDEEM GIFT CODE",
    modal_shop_title: "🛒 VILLAGE WIKI SHOP",
    modal_farm_title: "🐄 RANCH & LIVESTOCK",
    modal_hunt_title: "🏹 WILD ANIMAL ENCOUNTER",
    shop_tab_buy: "BUY TOOLS",
    shop_tab_sell: "SELL ITEMS",
    shop_exit: "Leave Shop",
    hunt_attack: "ATTACK",
    hunt_flee: "FLEE"
  }
};

// Lấy chuỗi dịch theo khóa, dùng trong JS (VD: toastMessage(t("some_key")))
function t(key) {
  const dict = I18N_STRINGS[currentLang] || I18N_STRINGS.vi;
  return dict[key] || I18N_STRINGS.vi[key] || key;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    const str = t(key);
    if (str) el.textContent = str;
  });

  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    const key = el.getAttribute("data-i18n-title");
    const str = t(key);
    if (str) el.setAttribute("title", str);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    const str = t(key);
    if (str) el.setAttribute("placeholder", str);
  });
}

function setLanguage(lang) {
  currentLang = (lang === "en") ? "en" : "vi";
  localStorage.setItem(LWO_LANG_KEY, currentLang);
  applyTranslations();
  const sel = document.getElementById("setting-language");
  if (sel) sel.value = currentLang;
}

function initI18n() {
  const saved = localStorage.getItem(LWO_LANG_KEY);
  currentLang = (saved === "en") ? "en" : "vi";
  applyTranslations();
  const sel = document.getElementById("setting-language");
  if (sel) {
    sel.value = currentLang;
    sel.addEventListener("change", (e) => setLanguage(e.target.value));
  }
}
