// =================================================================
// ⚙️ CORE.JS - HẰNG SỐ ENGINE, CANVAS, CAMERA, ÂM THANH, JOYSTICK
// =================================================================

let isLogin = true;
let currentAccount = null;
let graphicQuality = "high";
let soundEnabled = true;
let masterVolume = 0.8; // 0..1, âm lượng tổng cho toàn bộ hệ thống âm thanh

const TILE_SIZE = 48;
const MAP_COLS = 95;
const MAP_ROWS = 95;
const camera = { x: 0, y: 0 };
const keys = {};

let canvas, ctx;

// ----------------- CAMERA: ĐỘ ZOOM -----------------
// 1 = mặc định. <1 = kéo camera ra xa (nhìn toàn cảnh), >1 = kéo camera lại gần nhân vật
let cameraZoom = 1;
function setCameraZoom(val) {
  cameraZoom = Math.max(0.7, Math.min(1.6, parseFloat(val) || 1));
}

// ----------------- ĐỘ DỊU MẮT / SƯƠNG MÙ (SETTING) -----------------
let comfortBrightness = 0.85; // 0.5 (dịu/tối hơn) .. 1 (sáng gắt mặc định)
let fogEnabled = true;
function setComfortBrightness(val) {
  comfortBrightness = Math.max(0.5, Math.min(1, parseFloat(val) || 1));
}

// ----------------- KHÓA THỜI TIẾT (SETTING) -----------------
// null = tự động đổi (dynamic). 0=Nắng,1=Mưa,2=Tuyết,3=Nhiều mây, "night" = khóa về đêm
let weatherLock = null;
// null = mùa tự động đổi (dynamic). 0=Xuân,1=Hạ,2=Thu,3=Đông
let seasonLock = null;

// ----------------- QUY ĐỔI TỌA ĐỘ MÀN HÌNH <-> THẾ GIỚI -----------------
// Trong nhà không dùng camera cuộn theo người chơi như ngoài trời, mà chỉ căn giữa
// căn phòng trong khung canvas. Hàm này dùng chung cho cả lúc VẼ (drawIndoorScene)
// và lúc TÍNH TOẠ ĐỘ BẤM DI CHUYỂN (setupClickToMove) để 2 bên luôn khớp nhau.
function getIndoorScreenOffset(house) {
  const roomPixelW = house.indoorW * TILE_SIZE;
  const roomPixelH = house.indoorH * TILE_SIZE;
  return {
    roomPixelW,
    roomPixelH,
    offsetX: (canvas.width - roomPixelW) / 2,
    offsetY: (canvas.height - roomPixelH) / 2,
  };
}

function screenToWorld(clientX, clientY) {
  if (!canvas) return { x: 0, y: 0, screenX: 0, screenY: 0 };

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  const sx = (clientX - rect.left) * scaleX;
  const sy = (clientY - rect.top) * scaleY;

  const zoom = typeof cameraZoom === "number" ? cameraZoom : 1;

  // Tọa độ tâm màn hình canvas
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;

  // Tính khoảng cách từ click đến tâm canvas theo hệ số Zoom
  const wx = camera.x + centerX + (sx - centerX) / zoom;
  const wy = camera.y + centerY + (sy - centerY) / zoom;

  return { x: wx, y: wy, screenX: sx, screenY: sy };
}

// ----------------- CHU KỲ NGÀY/ĐÊM -----------------
const DAY_CYCLE_TICKS = 60 * 60 * 6; // ~6 phút thực = 1 ngày đêm trọn vẹn, tạo cảm giác thời gian trôi thật
let dayCycleProgress = 0.32; // bắt đầu vào ban ngày dễ chịu
function updateDayCycle() {
  if (weatherLock === "night") {
    // Khóa về đêm: giữ nguyên khung giờ đêm sâu, không trôi tiếp
    dayCycleProgress = 0.02;
    return;
  }
  dayCycleProgress = (dayCycleProgress + 1 / DAY_CYCLE_TICKS) % 1;
}
// 0 = nửa đêm, 0.5 = giữa trưa. Trả về độ sáng 0..1
function getDayBrightness() {
  return Math.max(0, Math.sin(dayCycleProgress * Math.PI * 2 - Math.PI / 2)) * 0.85 + 0.15;
}
function isNightTime() { return getDayBrightness() < 0.35; }

// Giới hạn độ phân giải VẼ THẬT (canvas.width/height) tách rời khỏi kích thước HIỂN THỊ (CSS).
const MAX_CANVAS_RENDER_W = 1600; // trần tuyệt đối, phòng trường hợp screen.availWidth cũng bất thường
const MAX_CANVAS_RENDER_H = 1000;

function resizeCanvas() {
  if (!canvas || !canvas.parentElement) return;
  const cssW = canvas.parentElement.clientWidth;
  const cssH = canvas.parentElement.clientHeight;

  const screenCapW = (window.screen && window.screen.availWidth) ? window.screen.availWidth : cssW;
  const screenCapH = (window.screen && window.screen.availHeight) ? window.screen.availHeight : cssH;

  const renderW = Math.max(1, Math.round(Math.min(cssW, screenCapW, MAX_CANVAS_RENDER_W)));
  const renderH = Math.max(1, Math.round(Math.min(cssH, screenCapH, MAX_CANVAS_RENDER_H)));

  canvas.width = renderW;
  canvas.height = renderH;

  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
}

// ----------------- WEB AUDIO SYNTHESIZER -----------------
let audioCtx = null;
let masterGainNode = null; // node tổng, mọi âm thanh đều đi qua đây để chỉnh "Âm lượng tổng"
let rainGainNode = null;
let windGainNode = null;
let nextBirdAt = 0;
let nextCricketAt = 0;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGainNode = audioCtx.createGain();
    masterGainNode.gain.value = soundEnabled ? masterVolume : 0;
    masterGainNode.connect(audioCtx.destination);
    setupAmbientSound();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
}

// Đích đến chung cho mọi node âm thanh (thay cho audioCtx.destination trực tiếp)
function audioOut() {
  return masterGainNode || (audioCtx ? audioCtx.destination : null);
}

function setMasterVolume(val) {
  masterVolume = Math.max(0, Math.min(1, parseFloat(val)));
  if (masterGainNode && audioCtx) {
    masterGainNode.gain.setTargetAtTime(soundEnabled ? masterVolume : 0, audioCtx.currentTime, 0.05);
  }
}

function setSoundEnabled(val) {
  soundEnabled = val;
  if (masterGainNode && audioCtx) {
    masterGainNode.gain.setTargetAtTime(soundEnabled ? masterVolume : 0, audioCtx.currentTime, 0.05);
  }
}

function setupAmbientSound() {
  const bufferSize = audioCtx.sampleRate * 2;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);

  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    output[i] *= 0.05;
    b6 = white * 0.115926;
  }

  const rainNoiseNode = audioCtx.createBufferSource();
  rainNoiseNode.buffer = noiseBuffer;
  rainNoiseNode.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 800;

  rainGainNode = audioCtx.createGain();
  rainGainNode.gain.value = 0;

  rainNoiseNode.connect(filter);
  filter.connect(rainGainNode);
  rainGainNode.connect(audioOut());
  rainNoiseNode.start();

  // Lớp âm thanh gió/lá xào xạc dùng chung noise buffer, lọc cao hơn cho tiếng gió
  const windNoiseNode = audioCtx.createBufferSource();
  windNoiseNode.buffer = noiseBuffer;
  windNoiseNode.loop = true;

  const windFilter = audioCtx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 1400;
  windFilter.Q.value = 0.6;

  windGainNode = audioCtx.createGain();
  windGainNode.gain.value = 0;

  windNoiseNode.connect(windFilter);
  windFilter.connect(windGainNode);
  windGainNode.connect(audioOut());
  windNoiseNode.start();
}

function updateAmbientAudio() {
  if (!rainGainNode || !soundEnabled || !audioCtx) return;
  const outdoor = typeof player !== "undefined" && player.currentScene !== "indoor";

  if (!outdoor) {
    rainGainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.5);
    if (windGainNode) windGainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.5);
    return;
  }

  const currentWeatherIdx = typeof window.currentWeatherIdx !== "undefined" ? window.currentWeatherIdx : 0;
  rainGainNode.gain.setTargetAtTime(currentWeatherIdx === 1 ? 0.08 : 0.01, audioCtx.currentTime, 0.5);
  if (windGainNode) {
    const windTarget = currentWeatherIdx === 3 ? 0.05 : 0.012;
    windGainNode.gain.setTargetAtTime(windTarget, audioCtx.currentTime, 0.6);
  }

  // Chim hót ban ngày, dế kêu ban đêm - tạo cảm giác làng sống động thật
  const now = audioCtx.currentTime;
  const night = isNightTime();
  if (!night && currentWeatherIdx !== 1 && now > nextBirdAt) {
    playBirdChirp();
    nextBirdAt = now + 1.5 + Math.random() * 4;
  }
  if (night && now > nextCricketAt) {
    playCricketChirp();
    nextCricketAt = now + 0.4 + Math.random() * 1.2;
  }
}

function playBirdChirp() {
  if (!soundEnabled || !audioCtx) return;
  try {
    const notes = [1600, 1900, 1750, 2100];
    let t = audioCtx.currentTime;
    notes.slice(0, 2 + Math.floor(Math.random() * 2)).forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f + Math.random() * 100, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.08);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.05, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      osc.connect(gain);
      gain.connect(audioOut());
      osc.start(t);
      osc.stop(t + 0.12);
      t += 0.09;
    });
  } catch (e) {}
}

function playCricketChirp() {
  if (!soundEnabled || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(4200, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.012, audioCtx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(audioOut());
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  } catch (e) {}
}

const STEP_PROFILES = {
  grass: { type: "sine", freq: 140, end: 30, dur: 0.07, vol: 0.035, noisy: true },
  dirt: { type: "sine", freq: 120, end: 25, dur: 0.08, vol: 0.04, noisy: true },
  path: { type: "triangle", freq: 260, end: 90, dur: 0.05, vol: 0.045, noisy: false },
  wood: { type: "square", freq: 200, end: 70, dur: 0.06, vol: 0.03, noisy: false }
};

function playStepSound(surface) {
  if (!soundEnabled || !audioCtx) return;
  const p = STEP_PROFILES[surface] || STEP_PROFILES.grass;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = p.type;
    const jitter = 0.9 + Math.random() * 0.2;
    osc.frequency.setValueAtTime(p.freq * jitter, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(p.end, audioCtx.currentTime + p.dur);
    gain.gain.setValueAtTime(p.vol, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + p.dur);
    osc.connect(gain);
    gain.connect(audioOut());
    osc.start();
    osc.stop(audioCtx.currentTime + p.dur);

    if (p.noisy) {
      const rustle = audioCtx.createOscillator();
      const rGain = audioCtx.createGain();
      rustle.type = "sawtooth";
      rustle.frequency.setValueAtTime(900 + Math.random() * 300, audioCtx.currentTime);
      rGain.gain.setValueAtTime(0.008, audioCtx.currentTime);
      rGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
      rustle.connect(rGain);
      rGain.connect(audioOut());
      rustle.start();
      rustle.stop(audioCtx.currentTime + 0.04);
    }
  } catch (e) {}
}

function playChime(freq = 660, dur = 0.15, type = "sine") {
  if (!soundEnabled || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioOut());
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

// ----------------- HÀM TIỆN ÍCH -----------------
function tileToPx(t) { return t * TILE_SIZE; }
function inRectTile(col, row, rect) {
  return col >= rect.x && col < rect.x + rect.w && row >= rect.y && row < rect.y + rect.h;
}
function pxToTileCol(px) { return Math.floor(px / TILE_SIZE); }
function pxToTileRow(py) { return Math.floor(py / TILE_SIZE); }