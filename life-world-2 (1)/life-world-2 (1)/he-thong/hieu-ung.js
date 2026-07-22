// =================================================================
// ✨ VFX.JS - HIỆU ỨNG CHẠM MÀN HÌNH & CHỈ ĐIỂM DI CHUYỂN
// =================================================================

let tapRipples = [];       // hiệu ứng chấm tròn trắng nháy tại điểm chạm (không gian màn hình)
let moveMarkers = [];      // hiệu ứng tia + mũi tên tại điểm đích di chuyển (không gian thế giới)

const TAP_RIPPLE_DURATION = 480;   // ms
const MOVE_MARKER_DURATION = 850;  // ms

function spawnTapRipple(screenX, screenY) {
  tapRipples.push({ x: screenX, y: screenY, start: performance.now() });
}

function spawnMoveMarker(worldX, worldY) {
  // chỉ giữ 1 marker gần nhất để tránh rối mắt khi bấm liên tục
  moveMarkers = [{ x: worldX, y: worldY, start: performance.now() }];
}

function updateVFX() {
  const now = performance.now();
  tapRipples = tapRipples.filter(r => now - r.start < TAP_RIPPLE_DURATION);
  moveMarkers = moveMarkers.filter(m => now - m.start < MOVE_MARKER_DURATION);
}

// Vẽ trong không gian THẾ GIỚI (đã translate theo camera) - gọi bên trong drawWorldScene
function drawMoveMarkers() {
  if (!ctx || moveMarkers.length === 0) return;
  const now = performance.now();
  moveMarkers.forEach(m => {
    const t = Math.min(1, (now - m.start) / MOVE_MARKER_DURATION);
    const ringRadius = 8 + t * 14;
    const alpha = 1 - t;

    ctx.save();
    ctx.translate(m.x, m.y);

    // Vòng tròn nền dưới chân đích
    ctx.strokeStyle = `rgba(255, 240, 180, ${alpha * 0.9})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, ringRadius, ringRadius * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Các tia nhỏ tỏa ra dưới chân (giống move-order kiểu MOBA), xoay + co dần
    const rayCount = 8;
    const spin = t * 1.2;
    ctx.strokeStyle = `rgba(255, 250, 210, ${alpha})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2 + spin;
      const rInner = ringRadius * 0.55 * (1 - t * 0.3);
      const rOuter = ringRadius * (1.05 - t * 0.4);
      const x1 = Math.cos(ang) * rInner, y1 = Math.sin(ang) * rInner * 0.45 + 4;
      const x2 = Math.cos(ang) * rOuter, y2 = Math.sin(ang) * rOuter * 0.45 + 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Mũi tên nhấp nháy phía trên điểm đích
    const bob = Math.sin(now / 140) * 4;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.moveTo(0, -22 + bob);
    ctx.lineTo(-7, -32 + bob);
    ctx.lineTo(7, -32 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120,80,10,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.restore();
  });
}

// Vẽ trong không gian MÀN HÌNH (không translate) - gọi sau khi ctx.restore() trong gameLoop
function drawTapRipples() {
  if (!ctx || tapRipples.length === 0) return;
  const now = performance.now();
  tapRipples.forEach(r => {
    const t = Math.min(1, (now - r.start) / TAP_RIPPLE_DURATION);
    const radius = 6 + t * 22;
    const alpha = 1 - t;
    ctx.save();
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.9})`;
    ctx.lineWidth = 2.5 * (1 - t * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.35})`;
    ctx.fill();
    ctx.restore();
  });
}
