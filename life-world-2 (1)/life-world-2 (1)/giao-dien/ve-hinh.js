// =================================================================
// 🎨 RENDER.JS - VẼ THẾ GIỚI, NHÂN VẬT, ĐỒ HỌA MỘC MẠC & CÂU CÁ (BẢN KHỬ Ô VUÔNG)
// =================================================================

const SEASONS = ["🌱 XUÂN", "☀️ HẠ", "🍂 THU", "❄️ ĐÔNG"];
const WEATHERS = [{ name: "☀️ NẮNG" }, { name: "🌧️ MƯA" }, { name: "❄️ TUYẾT" }, { name: "☁️ NHIỀU MÂY" }];
let currentSeasonIdx = 0, currentWeatherIdx = 0, timeTick = 0;

let raindrops = Array.from({ length: 120 }, () => ({
    x: Math.random() * 1000, y: Math.random() * 600, speed: 7 + Math.random() * 4, length: 12 + Math.random() * 8, splash: 0
}));
let snowflakes = Array.from({ length: 80 }, () => ({
    x: Math.random() * 1000, y: Math.random() * 600, speed: 0.6 + Math.random() * 1.2, drift: Math.random() * 2 - 1, size: 2 + Math.random() * 3
}));
let leaves = Array.from({ length: 18 }, () => ({
    x: Math.random() * 1000, y: Math.random() * 600, speed: 0.5 + Math.random() * 0.8, drift: Math.random() * 2 - 1,
    size: 4 + Math.random() * 3, spin: Math.random() * Math.PI * 2, spinSpeed: (Math.random() - 0.5) * 0.1
}));

// Biến quản lý thời gian nước chảy nội bộ và ripples chống crash
let waterAnimationTime = 0;
let waterRipples = [];

function tileHash(a, b) {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * Noise mượt (value noise nội suy smoothstep) theo toạ độ ô (col, row).
 * Trả về giá trị 0..1 biến thiên DẦN DẦN giữa các ô lân cận - dùng để tô
 * mặt đất/đường đi thành từng mảng loang tự nhiên, THAY vì kiểu bàn cờ
 * (r+c)%2 cứng nhắc đổi màu ngay mỗi ô kế bên.
 */
function smoothTileNoise(c, r, scale) {
    scale = scale || 0.16;
    const xf = c * scale, yf = r * scale;
    const x0 = Math.floor(xf), y0 = Math.floor(yf);
    const tx = xf - x0, ty = yf - y0;
    const h00 = tileHash(x0, y0);
    const h10 = tileHash(x0 + 1, y0);
    const h01 = tileHash(x0, y0 + 1);
    const h11 = tileHash(x0 + 1, y0 + 1);
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const top = h00 + (h10 - h00) * sx;
    const bottom = h01 + (h11 - h01) * sx;
    return top + (bottom - top) * sy;
}

/** Trộn tuyến tính giữa 2 màu hex theo hệ số t (0..1). */
function lerpHexColor(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    const rr = Math.round(ar + (br - ar) * t);
    const rg = Math.round(ag + (bg - ag) * t);
    const rb = Math.round(ab + (bb - ab) * t);
    return `#${((1 << 24) + (rr << 16) + (rg << 8) + rb).toString(16).slice(1)}`;
}

/** Trả về màu nền cỏ tự nhiên (loang mảng mượt) theo mùa hiện tại - dùng chung cho cỏ/đường/mép nước. */
function getGroundGrassColor(c, r) {
    let darkC = "#2c4a3e", lightC = "#4d7a5c";
    if (currentSeasonIdx === 2) { darkC = "#7a4a1e"; lightC = "#b5793a"; }
    else if (currentSeasonIdx === 3) { darkC = "#7c8a97"; lightC = "#b8c4cc"; }
    return lerpHexColor(darkC, lightC, smoothTileNoise(c, r));
}

// Hàm lấy loại ô gạch an toàn không gây lỗi Reference/TypeError khi quét ngoài biên
function getTileType(c, r) {
    if (typeof WORLD_MAP === "undefined") return 1;
    const cols = (typeof MAP_COLS !== "undefined") ? MAP_COLS : (WORLD_MAP[0] ? WORLD_MAP[0].length : 40);
    const rows = (typeof MAP_ROWS !== "undefined") ? MAP_ROWS : WORLD_MAP.length;
    if (c < 0 || c >= cols || r < 0 || r >= rows) return 3;
    return WORLD_MAP[r][c];
}

// ----------------- BÓNG ĐỔ DỊU MẮT (RETRO SOFT SHADOW) -----------------
function drawShadow(x, y, radiusX, radiusY) {
    if ((typeof graphicQuality !== "undefined" && graphicQuality === "low") || !ctx) return;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(x, y, radiusX * 0.1, x, y, radiusX);
    grad.addColorStop(0, "rgba(28, 25, 23, 0.4)");
    grad.addColorStop(1, "rgba(28, 25, 23, 0)");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
}

/**
 * 🎣 VẼ CÔNG CỤ CẦM TRÊN TAY & HOẠT ẢNH CÂU CÁ MỚI
 */
function drawPlayerHeldItem(ctx, playerX, playerY, facing) {
    if (typeof getHeldItem !== "function") return;
    const heldItem = getHeldItem();
    if (!heldItem) return;

    // TRƯỜNG HỢP ĐANG CÂU CÁ
    if (typeof fishState !== "undefined" && fishState !== "IDLE" && heldItem.name && heldItem.name.includes("Cần Câu")) {
        drawFishingAction(ctx, playerX, playerY, facing);
        return;
    }

    // TRANG BỊ CẦN CÂU NHƯNG KHÔNG CÂU -> CẤT SAU LƯNG
    if (heldItem.name && heldItem.name.includes("Cần Câu")) {
        drawRodOnBack(ctx, playerX, playerY, facing);
        return;
    }

    // CẦM VẬT PHẨM BÌNH THƯỜNG
    ctx.save();
    const plyWalkCycle = (typeof player !== "undefined" && player.walkCycle) ? player.walkCycle : 0;
    const handX = playerX + 16 + (facing * 18);
    const handY = playerY + 18 + Math.sin(plyWalkCycle) * 2;

    ctx.translate(handX, handY);
    ctx.rotate((facing === 1 ? 30 : -30) * Math.PI / 180);
    ctx.scale(facing, 1);

    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(heldItem.icon || "📦", 0, 0);
    ctx.restore();
}

/**
 * 🎒 VẼ CẦN CÂU ĐEO CHÉO SAU LƯNG
 */
function drawRodOnBack(ctx, playerX, playerY, facing) {
    ctx.save();
    const backX = playerX + 16 - facing * 6;
    const backY = playerY + 12;
    ctx.translate(backX, backY);
    ctx.rotate((facing === 1 ? -35 : 35) * Math.PI / 180);

    ctx.strokeStyle = "#5c3d2e";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 22);
    ctx.stroke();

    ctx.fillStyle = "#3f3f46";
    ctx.beginPath();
    ctx.arc(0, 16, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

/**
 * 🎣 VẼ HỆ THỐNG CÂU CÁ: CẦN CÂU UỐN CONG, DÂY CƯỚC MỀM, BÓNG CÁ
 */
function drawFishingAction(ctx, playerX, playerY, facing) {
    const fState = (typeof fishState !== "undefined") ? fishState : "IDLE";
    const fBobber = (typeof fishBobber !== "undefined") ? fishBobber : null;
    const sFish = (typeof shadowFish !== "undefined") ? shadowFish : null;
    const cAnim = (typeof castAnim !== "undefined") ? castAnim : { timer: 0, maxFrames: 45 };
    const rAnim = (typeof reelAnim !== "undefined") ? reelAnim : { shakeX: 0, shakeY: 0 };
    const mAnim = (typeof missAnim !== "undefined") ? missAnim : null;
    const caughtAnim = (typeof caughtFishAnim !== "undefined") ? caughtFishAnim : null;
    const showExcl = (typeof showExclamation !== "undefined") ? showExclamation : false;

    const handX = playerX + 16 + (facing * 12);
    const handY = playerY + 16;
    
    let rodAngle = facing === 1 ? -Math.PI / 4 : -Math.PI * 0.75;
    let bendAmt = 0; // Độ cong của cần

    if (fState === "CASTING") {
        const progress = Math.min(1, (cAnim.timer || 0) / cAnim.maxFrames);
        if (progress < 0.4) {
            rodAngle = facing === 1 ? -Math.PI * 0.75 : -Math.PI * 0.25;
        } else {
            const swing = (progress - 0.4) / 0.6;
            rodAngle = facing === 1 ? (-Math.PI * 0.75 + Math.PI * 0.8 * Math.sin(swing * Math.PI / 2)) 
                            : (-Math.PI * 0.25 - Math.PI * 0.8 * Math.sin(swing * Math.PI / 2));
        }
    } else if (fState === "REELING") {
        rodAngle = facing === 1 ? -Math.PI * 0.6 : -Math.PI * 0.4;
        bendAmt = (facing === 1 ? 0.32 : -0.32) + Math.sin(Date.now() / 35) * 0.08; // Cong nặng khi kéo
    } else if (fState === "BITING") {
        rodAngle = facing === 1 ? -Math.PI * 0.15 : -Math.PI * 0.85;
        bendAmt = (facing === 1 ? 0.12 : -0.12) + Math.sin(Date.now() / 20) * 0.05; // Cong nhấp nhô rung
    } else if (fState === "WAITING") {
        rodAngle = facing === 1 ? -Math.PI / 6 : -Math.PI * 0.83;
    }

    const rodLength = 36;
    const ctrlX = handX + Math.cos(rodAngle) * (rodLength * 0.5);
    const ctrlY = handY + Math.sin(rodAngle) * (rodLength * 0.5);
    const tipX = handX + Math.cos(rodAngle + bendAmt) * rodLength;
    const tipY = handY + Math.sin(rodAngle + bendAmt) * rodLength;

    const reelShakeX = rAnim ? rAnim.shakeX : 0;
    const reelShakeY = rAnim ? rAnim.shakeY : 0;

    // Vẽ cần tre
    ctx.save();
    ctx.strokeStyle = "#5c3d2e";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ctrlX, ctrlY);
    ctx.quadraticCurveTo((ctrlX + tipX)/2, (ctrlY + tipY)/2, tipX, tipY);
    ctx.stroke();
    ctx.restore();

    // Dây câu vật lý võng xuống
    if (fBobber && (fState === "WAITING" || fState === "BITING" || fState === "REELING" || fState === "CASTING")) {
        const bobberX = fBobber.x + reelShakeX;
        const bobberY = fBobber.y + reelShakeY;

        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);

        const lineMidX = (tipX + bobberX) / 2;
        let lineMidY = (tipY + bobberY) / 2 + 10;
        if (fState === "REELING") {
            lineMidY = (tipY + bobberY) / 2 - 8;
        }
        ctx.quadraticCurveTo(lineMidX + Math.sin(Date.now() / 400) * 3, lineMidY, bobberX, bobberY);
        ctx.stroke();

        const waveOffset = Math.sin(Date.now() / 200) * 2;
        const bX = bobberX;
        const bY = bobberY + (fState === "BITING" ? 0 : waveOffset);

        // Ripples around bobber
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
        ctx.beginPath();
        ctx.ellipse(bX, bY + 2, 6 + Math.sin(Date.now()/150)*3, 2.5 + Math.sin(Date.now()/150)*1.2, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(bX, bY, 3.5, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(bX, bY, 3.5, 0, Math.PI);
        ctx.fill();

        ctx.restore();
    }

    // Bóng cá vẫy đuôi chủ động
    if (sFish && (fState === "WAITING" || fState === "CASTING" || fState === "BITING" || fState === "REELING")) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
        const wobbleX = fState === "REELING" ? reelShakeX * 0.8 : 0;
        const wobbleY = fState === "REELING" ? reelShakeY * 0.8 : 0;
        const angleToBobber = fBobber ? Math.atan2((fBobber.y + reelShakeY) - sFish.y, (fBobber.x + reelShakeX) - sFish.x) : 0;
        
        ctx.translate(sFish.x + wobbleX, sFish.y + wobbleY);
        ctx.rotate(angleToBobber);
        
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();

        const tailWiggle = Math.sin(Date.now() / 120) * 0.35;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(-12, -3.5 + tailWiggle * 5);
        ctx.lineTo(-12, 3.5 + tailWiggle * 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    if (mAnim && fState === "MISSED") {
        ctx.save();
        ctx.globalAlpha = Math.max(0, mAnim.opacity);
        ctx.fillStyle = "rgba(15, 23, 42, 0.5)";
        if (sFish) {
            ctx.beginPath();
            ctx.ellipse(sFish.x, sFish.y, 7, 3, Math.atan2(mAnim.dy, mAnim.dx), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.font = "16px sans-serif";
        ctx.textAlign = "center";
        if (fBobber) {
            ctx.fillText("💨", fBobber.x, fBobber.y - 10);
        }
        ctx.restore();
    }

    if (showExcl) {
        ctx.save();
        ctx.font = "bold 22px sans-serif";
        ctx.textAlign = "center";
        const bounce = Math.abs(Math.sin(Date.now() / 100)) * 6;
        ctx.fillText("❗", playerX + 16, playerY - 32 - bounce);
        ctx.restore();
    }

    if (caughtAnim) {
        ctx.save();
        const bounce = caughtAnim.bounce || 0;
        const scale = caughtAnim.scale !== undefined ? caughtAnim.scale : 1;
        ctx.translate(caughtAnim.currentX, caughtAnim.currentY - bounce);
        ctx.scale(scale, scale);
        ctx.font = "24px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.globalAlpha = Math.max(0, scale);
        ctx.fillText(caughtAnim.icon || "🐟", 0, 0);
        ctx.restore();
    }
}

// ----------------- VẼ NHÂN VẬT TÔNG TRẦM NỔI BẬT -----------------
function drawPlayer() {
    if (typeof player === "undefined") return;
    const ply = player;
    const swing = Math.sin(ply.walkCycle || 0) * 3.5;
    const isMoving = !!ply.moving;

    drawShadow(ply.x + (ply.w || 32) / 2, ply.y + (ply.h || 36) - 2, 14, 6);
    ctx.save();
    ctx.translate(ply.x + (ply.w || 32) / 2, ply.y + (ply.h || 36) / 2);
    ctx.scale(ply.facing || 1, 1);

    // Chân
    ctx.fillStyle = "#27272a";
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(-8, 10, 5, 10 + (isMoving ? swing : 0), 2);
        ctx.roundRect(3, 10, 5, 10 - (isMoving ? swing : 0), 2);
    } else {
        ctx.rect(-8, 10, 5, 10 + (isMoving ? swing : 0));
        ctx.rect(3, 10, 5, 10 - (isMoving ? swing : 0));
    }
    ctx.fill();

    // Áo / Thân (Màu xanh Teal hoài cổ)
    ctx.fillStyle = "#0d9488";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-12, -8, 24, 20, 6); else ctx.rect(-12, -8, 24, 20);
    ctx.fill();
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(-12, 8, 24, 4);

    // Đầu / Mặt
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -17, 14, 0, Math.PI * 2);
    ctx.fill();

    // Tóc (Màu nâu gạch ấm)
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.arc(-5, -24, 8, 0, Math.PI * 2);
    ctx.arc(4, -25, 9, 0, Math.PI * 2);
    ctx.arc(10, -22, 6, 0, Math.PI * 2);
    ctx.arc(-10, -20, 6, 0, Math.PI * 2);
    ctx.fill();

    // Mắt
    ctx.fillStyle = "#18181b";
    ctx.fillRect(-5, -18, 3, 4);
    ctx.fillRect(2, -18, 3, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-5, -18, 1, 1.5);
    ctx.fillRect(2, -18, 1, 1.5);

    // Má hồng nhẹ
    ctx.fillStyle = "rgba(244, 63, 94, 0.45)";
    ctx.beginPath();
    ctx.arc(-7, -12, 2.5, 0, Math.PI * 2);
    ctx.arc(7, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    drawPlayerHeldItem(ctx, ply.x, ply.y, ply.facing || 1);
}

// ----------------- HỆ THỐNG CÂY CỐI MỘC MẠC -----------------
function drawTree(x, y) {
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE;
    const treeType = Math.floor(tileHash(x, y) * 3); // 0: Cây Sồi, 1: Cây Thông, 2: Cây Táo

    drawShadow(cx, cy - 2, 26, 10);
    const wind = Math.sin(Date.now() / 600 + cx * 0.05) * 2.2;

    // Thân cây gồ ghề
    ctx.save();
    ctx.fillStyle = "#3a2312";
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 2);
    ctx.quadraticCurveTo(cx - 4, cy - 22, cx - 6, cy - 38);
    ctx.lineTo(cx + 6, cy - 38);
    ctx.quadraticCurveTo(cx + 4, cy - 22, cx + 8, cy - 2);
    ctx.fill();

    // Vỏ cây nứt
    ctx.strokeStyle = "#241408";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 30); ctx.lineTo(cx - 4, cy - 8);
    ctx.moveTo(cx + 2, cy - 22); ctx.lineTo(cx + 3, cy - 5);
    ctx.stroke();

    // Lá theo mùa
    let leafDark = "#1e3a1e", leafMid = "#2d5a27", leafLight = "#3d7a34";
    if (currentSeasonIdx === 2) { // Thu
        leafDark = "#78350f"; leafMid = "#b45309"; leafLight = "#d97706";
    } else if (currentSeasonIdx === 3) { // Đông
        leafDark = "#334155"; leafMid = "#475569"; leafLight = "#94a3b8";
    }

    ctx.translate(wind, 0);

    if (treeType === 1) {
        // Cây thông
        for (let i = 0; i < 3; i++) {
            const layerY = cy - 40 - i * 16;
            const w = 26 - i * 5;
            ctx.fillStyle = leafDark;
            ctx.beginPath(); ctx.moveTo(cx - w, layerY); ctx.lineTo(cx, layerY - 22); ctx.lineTo(cx + w, layerY); ctx.fill();
            ctx.fillStyle = leafMid;
            ctx.beginPath(); ctx.moveTo(cx - w + 3, layerY - 2); ctx.lineTo(cx, layerY - 20); ctx.lineTo(cx + w - 3, layerY - 2); ctx.fill();
        }
    } else {
        // Cây tròn
        ctx.fillStyle = leafDark;
        ctx.beginPath();
        ctx.arc(cx - 16, cy - 52, 22, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 52, 22, 0, Math.PI * 2);
        ctx.arc(cx, cy - 70, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = leafMid;
        ctx.beginPath();
        ctx.arc(cx - 12, cy - 55, 19, 0, Math.PI * 2);
        ctx.arc(cx + 12, cy - 55, 19, 0, Math.PI * 2);
        ctx.arc(cx, cy - 72, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = leafLight;
        ctx.beginPath();
        ctx.arc(cx - 6, cy - 62, 14, 0, Math.PI * 2);
        ctx.arc(cx + 6, cy - 78, 15, 0, Math.PI * 2);
        ctx.fill();

        if (treeType === 2 && (currentSeasonIdx === 0 || currentSeasonIdx === 1)) {
            const fruits = [
                { rx: -12, ry: -48 }, { rx: 14, ry: -58 }, { rx: -2, ry: -72 }, { rx: 10, ry: -42 }
            ];
            fruits.forEach(f => {
                ctx.fillStyle = "#9f1239";
                ctx.beginPath();
                ctx.arc(cx + f.rx, cy + f.ry, 3.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#fecdd3";
                ctx.fillRect(cx + f.rx - 1, cy + f.ry - 2, 1.2, 1.2);
            });
        }
    }

    if (currentSeasonIdx === 3) {
        ctx.fillStyle = "#f1f5f9";
        ctx.beginPath();
        ctx.arc(cx, cy - 88, 12, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

// ----------------- HỆ THỐNG CỤC ĐÁ CỔ PHONG -----------------
function drawRock(x, y) {
    const cx = x + TILE_SIZE / 2;
    const cy = y + TILE_SIZE / 2 + 6;
    const rockType = Math.floor(tileHash(y, x) * 3);

    drawShadow(cx, cy + 10, 20, 7);

    if (rockType === 0) {
        ctx.fillStyle = "#27272a";
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 12);
        ctx.lineTo(cx - 22, cy - 4);
        ctx.lineTo(cx - 8, cy - 18);
        ctx.lineTo(cx + 12, cy - 14);
        ctx.lineTo(cx + 22, cy + 6);
        ctx.lineTo(cx + 8, cy + 14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#4a4a52";
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 4);
        ctx.lineTo(cx - 8, cy - 18);
        ctx.lineTo(cx + 2, cy - 4);
        ctx.lineTo(cx - 6, cy + 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#6b6b76";
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 18);
        ctx.lineTo(cx + 12, cy - 14);
        ctx.lineTo(cx + 2, cy - 4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#18181b";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 2, cy - 10); ctx.lineTo(cx + 4, cy + 2); ctx.lineTo(cx + 10, cy + 4);
        ctx.stroke();
    } else if (rockType === 1) {
        ctx.fillStyle = "#3f3f46";
        ctx.beginPath(); ctx.ellipse(cx - 4, cy + 2, 12, 8, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#71717a";
        ctx.beginPath(); ctx.ellipse(cx - 6, cy - 1, 8, 5, -0.2, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = "#27272a";
        ctx.beginPath(); ctx.ellipse(cx + 10, cy + 5, 7, 5, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#52525b";
        ctx.beginPath(); ctx.ellipse(cx + 9, cy + 3, 4, 3, 0.3, 0, Math.PI * 2); ctx.fill();
    } else {
        ctx.fillStyle = "#1c1917";
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy + 10); ctx.lineTo(cx - 14, cy - 12); ctx.lineTo(cx, cy - 20);
        ctx.lineTo(cx + 18, cy - 8); ctx.lineTo(cx + 14, cy + 12); ctx.closePath(); ctx.fill();

        ctx.fillStyle = "#44403c";
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy - 12); ctx.lineTo(cx, cy - 20); ctx.lineTo(cx + 2, cy - 2); ctx.closePath(); ctx.fill();

        ctx.fillStyle = "#78716c";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 20); ctx.lineTo(cx + 18, cy - 8); ctx.lineTo(cx + 2, cy - 2); ctx.closePath(); ctx.fill();
    }

    if (currentSeasonIdx !== 3 && rockType !== 1) {
        ctx.fillStyle = "#2d5a27";
        ctx.beginPath();
        ctx.arc(cx - 10, cy + 6, 3.5, 0, Math.PI * 2);
        ctx.arc(cx - 5, cy + 9, 2.5, 0, Math.PI * 2);
        ctx.arc(cx + 8, cy + 7, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawMountainTile(x, y) {
    ctx.fillStyle = "#27272a";
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    ctx.fillStyle = "#3f3f46";
    ctx.beginPath();
    ctx.moveTo(x, y + TILE_SIZE);
    ctx.lineTo(x + TILE_SIZE / 2, y + 4);
    ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE);
    ctx.fill();

    ctx.fillStyle = "#e4e4e7";
    ctx.beginPath();
    ctx.moveTo(x + TILE_SIZE / 2, y + 4);
    ctx.lineTo(x + TILE_SIZE / 2 - 9, y + 20);
    ctx.lineTo(x + TILE_SIZE / 2 + 9, y + 20);
    ctx.fill();
}

function drawSignBoard(x, y) {
    drawShadow(x + TILE_SIZE / 2, y + TILE_SIZE - 2, 14, 5);
    ctx.fillStyle = "#451a03";
    ctx.fillRect(x + 22, y + 18, 4, 26);

    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(x + 4, y + 4, 40, 22);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, 40, 22);

    ctx.fillStyle = "#451a03";
    ctx.font = "bold 9px 'Nunito', sans-serif";
    ctx.fillText("LÀNG WIKI", x + 6, y + 18);
}

function drawShopNPC(x, y) {
    drawShadow(x + TILE_SIZE / 2, y + TILE_SIZE - 2, 16, 6);
    ctx.save();
    ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
    ctx.font = "34px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🦊", 0, -4);
    ctx.restore();

    ctx.fillStyle = "#facc15";
    ctx.font = "bold 16px 'Nunito', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💰", x + TILE_SIZE / 2, y - 6);
    ctx.textAlign = "left";
}

function drawAnimalPen(x, y) {
    drawShadow(x + TILE_SIZE / 2, y + TILE_SIZE - 2, 18, 7);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x + 2, y + 14, TILE_SIZE - 4, 4);
    ctx.fillRect(x + 2, y + 34, TILE_SIZE - 4, 4);
    ctx.fillRect(x + 2, y + 10, 5, 30);
    ctx.fillRect(x + TILE_SIZE - 7, y + 10, 5, 30);

    ctx.font = "20px serif";
    ctx.fillText("🐄", x + 12, y + 32);
}

// ----------------- HOÀNG CUNG & NHÀ CỬA -----------------
const HOUSE_THEMES = {
    cozy_wood: { roof: "#9f1239", roofDark: "#881337", wall: "#fef3c7", trim: "#451a03" },
    modern_luxury: { roof: "#1e3a8a", roofDark: "#172554", wall: "#e2e8f0", trim: "#0f172a" },
    royal_crystal: { roof: "#581c87", roofDark: "#3b0764", wall: "#f3e8ff", trim: "#3b0764" },
    garden_green: { roof: "#14532d", roofDark: "#052e16", wall: "#fefcbf", trim: "#14532d" },
    sky_blue: { roof: "#0369a1", roofDark: "#0c4a6e", wall: "#e0f2fe", trim: "#075985" },
    sun_yellow: { roof: "#b45309", roofDark: "#78350f", wall: "#fef3c7", trim: "#451a03" }
};

function drawHouse(h) {
    const theme = HOUSE_THEMES[h.theme] || HOUSE_THEMES.cozy_wood;
    const night = typeof isNightTime === "function" ? isNightTime() : false;

    drawShadow(h.x + h.w / 2, h.y + h.h + 2, h.w / 1.8, 14);

    const wallY = h.y + TILE_SIZE;
    const wallH = h.h - TILE_SIZE;
    ctx.fillStyle = theme.wall;
    ctx.fillRect(h.x, wallY, h.w, wallH);
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.strokeRect(h.x, wallY, h.w, wallH);

    ctx.fillStyle = theme.roofDark;
    ctx.beginPath();
    ctx.moveTo(h.x - 12, wallY + 4);
    ctx.lineTo(h.x + h.w / 2, h.y - 14);
    ctx.lineTo(h.x + h.w + 12, wallY + 4);
    ctx.fill();

    ctx.fillStyle = theme.roof;
    ctx.beginPath();
    ctx.moveTo(h.x - 10, wallY);
    ctx.lineTo(h.x + h.w / 2, h.y - 10);
    ctx.lineTo(h.x + h.w + 10, wallY);
    ctx.fill();

    const chimX = h.x + h.w * 0.75;
    const chimY = h.y + TILE_SIZE * 0.1;
    ctx.fillStyle = theme.trim;
    ctx.fillRect(chimX, chimY, 12, 18);
    const smokeStrength = currentSeasonIdx === 3 ? 1 : (night ? 0.6 : 0.3);
    ctx.globalAlpha = 0.5 * smokeStrength;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 3; i++) {
        const t = (timeTick * 0.6 + i * 30) % 90;
        ctx.beginPath();
        ctx.arc(chimX + 6 + Math.sin((timeTick + i * 20) * 0.03) * 4, chimY - t, 3 + t / 18, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    const doorWidth = TILE_SIZE * 0.8;
    const doorHeight = TILE_SIZE * 1.1;
    const doorX = h.x + (h.w - doorWidth) / 2;
    const doorY = h.y + h.h - doorHeight;

    ctx.fillStyle = "#71717a";
    ctx.fillRect(doorX - 4, h.y + h.h - 3, doorWidth + 8, 5);

    // Bậc thềm nhỏ trước cửa cho có chiều sâu
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(doorX - 10, h.y + h.h + 2, doorWidth + 20, 4);

    ctx.fillStyle = theme.trim;
    ctx.fillRect(doorX, doorY, doorWidth, doorHeight);
    ctx.fillStyle = "#27272a";
    ctx.fillRect(doorX + 2, doorY + 2, doorWidth - 4, doorHeight - 2);

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(doorX + doorWidth - 6, doorY + doorHeight / 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const winW = 22, winH = 20;
    const winY = wallY + 12;
    const leftWinX = h.x + (h.w / 2 - doorWidth / 2) / 2 - winW / 2;
    const rightWinX = h.x + h.w - (h.w / 2 - doorWidth / 2) / 2 - winW / 2;

    [leftWinX, rightWinX].forEach(winX => {
        if (night) {
            ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
            ctx.fillRect(winX - 3, winY - 3, winW + 6, winH + 6);
        }
        ctx.fillStyle = night ? "#fef08a" : "#bae6fd";
        ctx.fillRect(winX, winY, winW, winH);
        ctx.strokeStyle = theme.trim;
        ctx.lineWidth = 2;
        ctx.strokeRect(winX, winY, winW, winH);

        ctx.beginPath();
        ctx.moveTo(winX + winW / 2, winY);
        ctx.lineTo(winX + winW / 2, winY + winH);
        ctx.moveTo(winX, winY + winH / 2);
        ctx.lineTo(winX + winW, winY + winH / 2);
        ctx.stroke();

        // Chậu hoa nhỏ dưới cửa sổ cho ngôi nhà ấm cúng, sinh động hơn
        ctx.fillStyle = "#7c2d12";
        ctx.fillRect(winX - 2, winY + winH + 2, winW + 4, 5);
        ctx.font = "10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🌷🌷🌷", winX + winW / 2, winY + winH - 1);
    });

    const label = h.name;
    ctx.font = "bold 11px 'Nunito', sans-serif";
    const lw = ctx.measureText(label).width + 14;
    ctx.fillStyle = "rgba(24, 24, 27, 0.85)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(h.x + h.w / 2 - lw / 2, h.y + h.h + 8, lw, 18, 6); else ctx.rect(h.x + h.w / 2 - lw / 2, h.y + h.h + 8, lw, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(label, h.x + h.w / 2, h.y + h.h + 21);
    ctx.textAlign = "left";
}

// ----------------- ĐẤT NÔNG TRẠI SIÊU CHÂN THỰC -----------------
function drawFarmPlotDirt(x, y, col, row, isWatered, half) {
    const T = 10;
    const soilBaseColor = isWatered ? "#271206" : "#452815";
    const soilLightColor = isWatered ? "#3d1f0f" : "#573a24";

    const subplots = [
        { ox: 0, oy: 0, hc: col - 1, hr: row, vc: col, vr: row - 1, dc: col - 1, dr: row - 1, sx: -1, sy: -1 }, // TL
        { ox: half, oy: 0, hc: col + 1, hr: row, vc: col, vr: row - 1, dc: col + 1, dr: row - 1, sx: 1, sy: -1 }, // TR
        { ox: 0, oy: half, hc: col - 1, hr: row, vc: col, vr: row + 1, dc: col - 1, dr: row + 1, sx: -1, sy: 1 }, // BL
        { ox: half, oy: half, hc: col + 1, hr: row, vc: col, vr: row + 1, dc: col + 1, dr: row + 1, sx: 1, sy: 1 }  // BR
    ];

    subplots.forEach(sub => {
        const hasH = getTileType(sub.hc, sub.hr) === T;
        const hasV = getTileType(sub.vc, sub.vr) === T;
        const hasD = getTileType(sub.dc, sub.dr) === T;

        const qx = x + sub.ox;
        const qy = y + sub.oy;

        ctx.save();
        ctx.beginPath();
        ctx.rect(qx, qy, half, half);
        ctx.clip();

        const grad = ctx.createRadialGradient(x + half, y + half, 2, x + half, y + half, TILE_SIZE);
        grad.addColorStop(0, soilLightColor);
        grad.addColorStop(1, soilBaseColor);
        ctx.fillStyle = grad;

        if (hasH && hasV) {
            ctx.fillRect(qx, qy, half, half);
            if (!hasD) {
                ctx.fillStyle = soilBaseColor;
                ctx.beginPath();
                ctx.arc(qx + (sub.sx === -1 ? 0 : half), qy + (sub.sy === -1 ? 0 : half), 6, 0, Math.PI*2);
                ctx.fill();
            }
        } else if (hasH && !hasV) {
            ctx.fillRect(qx, qy, half, half);
        } else if (!hasH && hasV) {
            ctx.fillRect(qx, qy, half, half);
        } else {
            ctx.beginPath();
            const arcX = qx + (sub.sx === -1 ? half : 0);
            const arcY = qy + (sub.sy === -1 ? half : 0);
            ctx.moveTo(arcX, arcY);
            ctx.arc(arcX, arcY, half - 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Khung viền gỗ tối bọc xung quanh bờ ngoài để tăng độ khối chân thực 3D
        const isOuterEdgeV = !hasH;
        const isOuterEdgeH = !hasV;
        ctx.strokeStyle = isWatered ? "#190802" : "#321607";
        ctx.lineWidth = 2.8;

        if (isOuterEdgeV) {
            ctx.beginPath();
            ctx.moveTo(qx + (sub.sx === -1 ? 2 : half - 2), qy);
            ctx.lineTo(qx + (sub.sx === -1 ? 2 : half - 2), qy + half);
            ctx.stroke();
        }
        if (isOuterEdgeH) {
            ctx.beginPath();
            ctx.moveTo(qx, qy + (sub.sy === -1 ? 2 : half - 2));
            ctx.lineTo(qx + half, qy + (sub.sy === -1 ? 2 : half - 2));
            ctx.stroke();
        }
        ctx.restore();
    });
}

function drawFarmTile(x, y, col, row) {
    const pData = (typeof playerData !== "undefined") ? playerData : null;
    const gData = (typeof GAME_DATA !== "undefined") ? GAME_DATA : null;
    const quality = (typeof graphicQuality !== "undefined") ? graphicQuality : "high";

    const plotKey = typeof getFarmPlotKey === "function" ? getFarmPlotKey(col, row) : `${col}_${row}`;
    const plot = pData && pData.farmPlots ? pData.farmPlots[plotKey] : null;
    const isWatered = plot && plot.watered;
    const half = TILE_SIZE / 2;

    ctx.save();
    
    // Đổ bóng luống đất
    drawShadow(x + TILE_SIZE/2, y + TILE_SIZE/2 + 2, TILE_SIZE/1.9, TILE_SIZE/1.9);

    // Vẽ nền đất autotile bo góc mịn màng
    drawFarmPlotDirt(x, y, col, row, isWatered, half);

    // Điểm đá sỏi mùn hữu cơ nhỏ tăng chân thực
    if (quality !== "low") {
        ctx.fillStyle = isWatered ? "#3d1f0f" : "#573a24";
        for (let i = 0; i < 3; i++) {
            const hx = x + 6 + tileHash(col * 3 + i, row) * (TILE_SIZE - 12);
            const hy = y + 6 + tileHash(row * 4 + i, col) * (TILE_SIZE - 12);
            ctx.fillRect(hx, hy, 1.8, 1.8);
        }

        if (isWatered) {
            ctx.fillStyle = "rgba(224, 242, 254, 0.35)";
            const glintX = x + 8 + tileHash(col, row) * (TILE_SIZE - 16);
            const glintY = y + 8 + tileHash(row, col) * (TILE_SIZE - 16);
            ctx.fillRect(glintX, glintY, 2.2, 1.2);
        }
    }

    // Vẽ cây giống đung đưa sinh động
    if (plot && plot.cropId && gData && gData.items && gData.items.crops) {
        const crop = gData.items.crops.find(c => c.id === plot.cropId);
        if (crop) {
            const elapsed = Date.now() - plot.plantedAt;
            const growMs = crop.growTime * 60000;
            const progress = Math.min(1, elapsed / growMs);

            const cx = x + TILE_SIZE / 2;
            const cy = y + TILE_SIZE - 6;
            const cropWind = Math.sin(Date.now() / 250 + cx) * 1.5 * progress;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1 + progress * 0.2, 1 + progress * 0.2);

            if (progress < 0.35) {
                // Mầm hạt non 🌱
                ctx.fillStyle = "#a3e635";
                ctx.beginPath();
                ctx.arc(-2 + cropWind, -4, 2, 0, Math.PI*2);
                ctx.arc(2 + cropWind, -3, 1.8, 0, Math.PI*2);
                ctx.fill();
                ctx.strokeStyle = "#65a30d";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(cropWind, -3, cropWind, -5);
                ctx.stroke();
            } else if (progress < 0.75) {
                // Nhánh lá
                ctx.strokeStyle = "#16a34a";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(cropWind, -7, cropWind * 1.2, -14);
                ctx.stroke();

                ctx.fillStyle = "#15803d";
                ctx.beginPath();
                ctx.ellipse(cropWind - 3, -8, 4, 2, -Math.PI/6, 0, Math.PI*2);
                ctx.ellipse(cropWind + 3, -11, 4.5, 2.2, Math.PI/6, 0, Math.PI*2);
                ctx.fill();
            } else {
                // Cây chín quả
                if (crop.id === "carrot") {
                    ctx.fillStyle = "#f97316";
                    ctx.beginPath();
                    ctx.ellipse(0, 2, 5, 7, 0.1, 0, Math.PI * 2);
                    ctx.fill();
                } else if (crop.id === "pumpkin") {
                    ctx.fillStyle = "#ea580c";
                    ctx.beginPath();
                    ctx.arc(0, 0, 9, 0, Math.PI*2);
                    ctx.fill();
                    ctx.strokeStyle = "#7c2d12";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(0, 0, 9, -Math.PI/3, Math.PI/3);
                    ctx.stroke();
                }

                ctx.fillStyle = "#166534";
                ctx.font = "20px serif";
                ctx.textAlign = "center";
                ctx.fillText(crop.icon, cropWind, -6);
            }
            ctx.restore();
        }
    }

    ctx.restore();
}

// ----------------- NỀN CỎ MỘC MẠC DỊU MẮT -----------------
function drawGrassTile(x, y, c, r, tile) {
    const pSize = (typeof TILE_SIZE !== "undefined") ? TILE_SIZE : 48;
    const quality = (typeof graphicQuality !== "undefined") ? graphicQuality : "high";

    const base = getGroundGrassColor(c, r);
    let dark = "#27443F";
    if (currentSeasonIdx === 2) dark = "#5C3317";
    if (currentSeasonIdx === 3) dark = "#64748B";

    ctx.fillStyle = base;
    ctx.fillRect(x, y, pSize, pSize);

    // Đốm loang nhẹ tần số cao hơn 1 chút để có kết cấu tự nhiên (không phải caro)
    if (quality !== "low") {
        const patch = smoothTileNoise(c + 37.2, r + 91.7, 0.35);
        ctx.globalAlpha = 0.10;
        ctx.fillStyle = patch > 0.5 ? "#ffffff" : "#000000";
        ctx.fillRect(x, y, pSize, pSize);
        ctx.globalAlpha = 1;

        ctx.strokeStyle = dark;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 1.2;
        const windSway = Math.sin(Date.now() / 700 + x * 0.02) * 1.6;
        for (let i = 0; i < 3; i++) {
            const hx = x + 4 + tileHash(c * 3 + i, r) * (pSize - 8);
            const hy = y + 4 + tileHash(r * 5 + i, c) * (pSize - 8);
            const lean = (tileHash(c + i, r + i) - 0.5) * 3 + windSway;
            ctx.beginPath();
            ctx.moveTo(hx, hy + 5); ctx.lineTo(hx + lean, hy - 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
}

// ----------------- ĐƯỜNG ĐI ĐẤT (PATH AUTOTILING BO GÓC) -----------------
function drawPathTile(x, y, c, r) {
    const T = 7;
    const half = TILE_SIZE / 2;

    ctx.save();
    // Vẽ nền cỏ đệm (mượt, không caro) chống răng cưa ở mép đường
    const grassBase = getGroundGrassColor(c, r);
    ctx.fillStyle = grassBase;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    const subplots = [
        { ox: 0, oy: 0, hc: c - 1, hr: r, vc: c, vr: r - 1, dc: c - 1, dr: r - 1, sx: -1, sy: -1 },
        { ox: half, oy: 0, hc: c + 1, hr: r, vc: c, vr: r - 1, dc: c + 1, dr: r - 1, sx: 1, sy: -1 },
        { ox: 0, oy: half, hc: c - 1, hr: r, vc: c, vr: r + 1, dc: c - 1, dr: r + 1, sx: -1, sy: 1 },
        { ox: half, oy: half, hc: c + 1, hr: r, vc: c, vr: r + 1, dc: c + 1, dr: r + 1, sx: 1, sy: 1 }
    ];

    // Màu đường đất biến thiên tự nhiên theo từng khoảnh (không còn 1 màu phẳng lì như trước)
    const dirtDark = "#6b5741", dirtLight = "#a68b6f";
    const pathColor = lerpHexColor(dirtDark, dirtLight, smoothTileNoise(c, r, 0.22));

    subplots.forEach(sub => {
        const hasH = getTileType(sub.hc, sub.hr) === T;
        const hasV = getTileType(sub.vc, sub.vr) === T;
        const hasD = getTileType(sub.dc, sub.dr) === T;

        const qx = x + sub.ox;
        const qy = y + sub.oy;

        ctx.save();
        ctx.beginPath();
        ctx.rect(qx, qy, half, half);
        ctx.clip();

        ctx.fillStyle = pathColor;

        if (hasH && hasV) {
            ctx.fillRect(qx, qy, half, half);
            if (!hasD) {
                ctx.fillStyle = grassBase;
                ctx.beginPath();
                ctx.arc(qx + (sub.sx === -1 ? 0 : half), qy + (sub.sy === -1 ? 0 : half), 6, 0, Math.PI*2);
                ctx.fill();
            }
        } else if (hasH && !hasV) {
            ctx.fillRect(qx, qy, half, half);
        } else if (!hasH && hasV) {
            ctx.fillRect(qx, qy, half, half);
        } else {
            ctx.beginPath();
            const arcX = qx + (sub.sx === -1 ? half : 0);
            const arcY = qy + (sub.sy === -1 ? half : 0);
            ctx.moveTo(arcX, arcY);
            ctx.arc(arcX, arcY, half - 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    });

    // Vệt đất sáng/tối mờ nhẹ cho có chiều sâu, giống đường mòn thật bị giẫm mòn ở giữa
    const quality = (typeof graphicQuality !== "undefined") ? graphicQuality : "high";
    if (quality !== "low") {
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = "#3f3327";
        ctx.beginPath();
        ctx.ellipse(x + TILE_SIZE / 2, y + TILE_SIZE / 2, TILE_SIZE * 0.34, TILE_SIZE * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    // Vẽ đá cuội nhỏ lên lối đi
    ctx.fillStyle = "#5a4c3d";
    for (let i = 0; i < 3; i++) {
        const sx = x + 4 + tileHash(c * 2 + i, r) * (TILE_SIZE - 12);
        const sy = y + 4 + tileHash(r * 2 + i, c) * (TILE_SIZE - 12);
        const sz = 3 + tileHash(c + i, r + i) * 3;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sz, sz * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// ----------------- KẾ XUẤT MẶT NƯỚC RIPPLE & CAUSTICS CHÂN THỰC (AUTOTILE WATER) -----------------
function drawWaterSceneTile(x, y, col, row) {
    const T = 2; // Water type
    const half = TILE_SIZE / 2;
    const quality = (typeof graphicQuality !== "undefined") ? graphicQuality : "high";

    ctx.save();

    // Vẽ nền cỏ đệm chống răng cưa
    let grassBase = (row + col) % 2 === 0 ? "#43766C" : "#355E3B";
    if (currentSeasonIdx === 2) grassBase = (row + col) % 2 === 0 ? "#B87333" : "#9A5323";
    if (currentSeasonIdx === 3) grassBase = (row + col) % 2 === 0 ? "#CBD5E1" : "#94A3B8";
    ctx.fillStyle = grassBase;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    let colorDeep = "#0369a1"; 
    let colorShallow = "#0284c7";
    if (currentSeasonIdx === 2) {
        colorDeep = "#0f766e"; colorShallow = "#0d9488";
    } else if (currentSeasonIdx === 3) {
        colorDeep = "#475569"; colorShallow = "#64748b";
    }

    const subplots = [
        { ox: 0, oy: 0, hc: col - 1, hr: row, vc: col, vr: row - 1, dc: col - 1, dr: row - 1, sx: -1, sy: -1 },
        { ox: half, oy: 0, hc: col + 1, hr: row, vc: col, vr: row - 1, dc: col + 1, dr: row - 1, sx: 1, sy: -1 },
        { ox: 0, oy: half, hc: col - 1, hr: row, vc: col, vr: row + 1, dc: col - 1, dr: row + 1, sx: -1, sy: 1 },
        { ox: half, oy: half, hc: col + 1, hr: row, vc: col, vr: row + 1, dc: col + 1, dr: row + 1, sx: 1, sy: 1 }
    ];

    subplots.forEach(sub => {
        const hasH = getTileType(sub.hc, sub.hr) === T;
        const hasV = getTileType(sub.vc, sub.vr) === T;
        const hasD = getTileType(sub.dc, sub.dr) === T;

        const qx = x + sub.ox;
        const qy = y + sub.oy;

        ctx.save();
        ctx.beginPath();
        ctx.rect(qx, qy, half, half);
        ctx.clip();

        const grad = ctx.createLinearGradient(x, y, x, y + TILE_SIZE);
        grad.addColorStop(0, colorDeep);
        grad.addColorStop(1, colorShallow);
        ctx.fillStyle = grad;

        if (hasH && hasV) {
            ctx.fillRect(qx, qy, half, half);
            if (!hasD) {
                ctx.fillStyle = grassBase;
                ctx.beginPath();
                ctx.arc(qx + (sub.sx === -1 ? 0 : half), qy + (sub.sy === -1 ? 0 : half), 8, 0, Math.PI*2);
                ctx.fill();
            }
        } else if (hasH && !hasV) {
            ctx.fillRect(qx, qy, half, half);
        } else if (!hasH && hasV) {
            ctx.fillRect(qx, qy, half, half);
        } else {
            ctx.beginPath();
            const arcX = qx + (sub.sx === -1 ? half : 0);
            const arcY = qy + (sub.sy === -1 ? half : 0);
            ctx.moveTo(arcX, arcY);
            ctx.arc(arcX, arcY, half - 2, 0, Math.PI * 2);
            ctx.fill();
            
            // Vẽ bãi cát mịn nhỏ viền bờ sông
            ctx.strokeStyle = "rgba(234, 179, 8, 0.45)";
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        ctx.restore();
    });

    if (quality === "low") {
        ctx.restore();
        return;
    }

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 0.8;
    const waveOffset = waterAnimationTime * 0.4;

    ctx.beginPath();
    for (let lx = 0; lx <= TILE_SIZE; lx += 4) {
        const ly = Math.sin((x + lx) * 0.15 + waveOffset * 2) * 1.5 + TILE_SIZE / 2;
        ctx.lineTo(x + lx, y + ly);
    }
    ctx.stroke();

    if (quality === "high") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.beginPath();
        for (let ly = 0; ly <= TILE_SIZE; ly += 6) {
            const lx = Math.cos((y + ly) * 0.1 - waveOffset * 1.2) * 2 + TILE_SIZE / 2;
            ctx.lineTo(x + lx, y + ly);
        }
        ctx.stroke();
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    const foam = Math.sin(waterAnimationTime * 1.1 + col) * 1.4;
    const rows = (typeof MAP_ROWS !== "undefined") ? MAP_ROWS : (WORLD_MAP ? WORLD_MAP.length : 30);
    const cols = (typeof MAP_COLS !== "undefined") ? MAP_COLS : (WORLD_MAP && WORLD_MAP[0] ? WORLD_MAP[0].length : 40);

    if (row > 0 && getTileType(col, row - 1) !== T) {
        ctx.fillRect(x, y, TILE_SIZE, 2.5 + foam);
    }
    if (row < rows - 1 && getTileType(col, row + 1) !== T) {
        ctx.fillRect(x, y + TILE_SIZE - (2.5 + foam), TILE_SIZE, 2.5 + foam);
    }
    if (col > 0 && getTileType(col - 1, row) !== T) {
        ctx.fillRect(x, y, 2.5 + foam, TILE_SIZE);
    }
    if (col < cols - 1 && getTileType(col + 1, row) !== T) {
        ctx.fillRect(x + TILE_SIZE - (2.5 + foam), y, 2.5 + foam, TILE_SIZE);
    }

    ctx.restore();
    ctx.restore();
}

function ensureSpawnVillage() {
    if (typeof MAP_COLS === "undefined" || typeof MAP_ROWS === "undefined" || typeof HOUSES === "undefined") return;

    const spawnCol = Math.floor(MAP_COLS / 2);
    const spawnRow = Math.floor(MAP_ROWS / 2);

    const centerHouses = [
        { id: "center_1", name: "Nhà Thị Trưởng", theme: "royal_crystal", c: spawnCol - 4, r: spawnRow - 3 },
        { id: "center_2", name: "Tiệm Bánh Nướng", theme: "sun_yellow", c: spawnCol + 2, r: spawnRow - 3 },
        { id: "center_3", name: "Quán Trà Nông Cụ", theme: "garden_green", c: spawnCol - 4, r: spawnRow + 2 },
        { id: "center_4", name: "Nhà Khách Làng", theme: "modern_luxury", c: spawnCol + 2, r: spawnRow + 2 },
    ];

    centerHouses.forEach(ch => {
        if (!HOUSES.some(h => h.id === ch.id)) {
            HOUSES.push({
                id: ch.id, name: ch.name, theme: ch.theme,
                x: ch.c * TILE_SIZE, y: ch.r * TILE_SIZE,
                w: TILE_SIZE * 3, h: TILE_SIZE * 2,
                indoorW: 8, indoorH: 6
            });
        }
    });
}
ensureSpawnVillage();

// ----------------- RENDER TOÀN BỘ CẢNH THẾ GIỚI -----------------
function drawWorldScene() {
    if (!ctx) return;
    waterAnimationTime += 0.05;

    if (typeof updateFishingState === "function") {
        updateFishingState();
    }

    const cam = (typeof camera !== "undefined") ? camera : { x: 0, y: 0 };
    const cols = (typeof MAP_COLS !== "undefined") ? MAP_COLS : (typeof WORLD_MAP !== "undefined" && WORLD_MAP[0] ? WORLD_MAP[0].length : 40);
    const rows = (typeof MAP_ROWS !== "undefined") ? MAP_ROWS : (typeof WORLD_MAP !== "undefined" ? WORLD_MAP.length : 30);
    const ply = (typeof player !== "undefined") ? player : { x: 0, y: 0, w: 32, h: 36 };

    const startCol = Math.max(0, Math.floor(cam.x / TILE_SIZE));
    const endCol = Math.min(cols, Math.ceil((cam.x + canvas.width) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(cam.y / TILE_SIZE));
    const endRow = Math.min(rows, Math.ceil((cam.y + canvas.height) / TILE_SIZE));

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    for (let r = startRow; r < endRow; r++) {
        for (let c = startCol; c < endCol; c++) {
            const tile = WORLD_MAP[r][c];
            const x = c * TILE_SIZE;
            const y = r * TILE_SIZE;

            if (tile === 2) {
                drawWaterSceneTile(x, y, c, r);
            } else if (tile === 7) {
                drawPathTile(x, y, c, r);
            } else if (tile === 3) {
                drawMountainTile(x, y);
            } else if (tile === 10) {
                drawFarmTile(x, y, c, r);
            } else {
                drawGrassTile(x, y, c, r, tile);
            }
        }
    }

    if (typeof drawMoveMarkers === "function") drawMoveMarkers();

    if (typeof waterRipples !== "undefined" && waterRipples) {
        waterRipples.forEach(r => {
            ctx.save();
            ctx.strokeStyle = r.color;
            ctx.globalAlpha = Math.max(0, r.alpha);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, r.r, r.r * 0.42, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        });
    }

    const renderList = [];
    renderList.push({ y: ply.y + (ply.h || 36), draw: () => drawPlayer() });

    if (typeof npcRuntime !== "undefined" && npcRuntime) {
        npcRuntime.forEach(n => {
            if (typeof drawVillager === "function") {
                renderList.push({ y: n.y + 40, draw: () => drawVillager(n) });
            }
        });
    }

    for (let r = startRow; r < endRow; r++) {
        for (let c = startCol; c < endCol; c++) {
            const tile = WORLD_MAP[r][c];
            const x = c * TILE_SIZE, y = r * TILE_SIZE;
            if (tile === 4) renderList.push({ y: y + TILE_SIZE, draw: () => drawTree(x, y) });
            else if (tile === 8) renderList.push({ y: y + TILE_SIZE, draw: () => drawRock(x, y) });
            else if (tile === 9) renderList.push({ y: y + TILE_SIZE, draw: () => drawSignBoard(x, y) });
            else if (tile === 13) renderList.push({ y: y + TILE_SIZE, draw: () => drawShopNPC(x, y) });
            else if (tile === 12) renderList.push({ y: y + TILE_SIZE, draw: () => drawAnimalPen(x, y) });
        }
    }

    if (typeof HOUSES !== "undefined" && HOUSES) {
        HOUSES.forEach(h => {
            renderList.push({ y: h.y + h.h, draw: () => drawHouse(h) });
        });
    }

    renderList.sort((a, b) => a.y - b.y);
    renderList.forEach(item => item.draw());

    drawDayNightOverlay();

    ctx.restore();
}

function drawDayNightOverlay() {
    const cam = (typeof camera !== "undefined") ? camera : { x: 0, y: 0 };
    const b = typeof getDayBrightness === "function" ? getDayBrightness() : 1;
    const quality = (typeof graphicQuality !== "undefined") ? graphicQuality : "high";
    const ply = (typeof player !== "undefined") ? player : { x: 0, y: 0 };

    let overlay;
    if (b < 0.3) {
        const alpha = 0.55 - b * 0.6;
        overlay = `rgba(15, 23, 42, ${Math.max(0, alpha)})`;
    } else if (b < 0.55) {
        const alpha = (0.55 - b) * 0.9;
        overlay = `rgba(194, 65, 12, ${Math.max(0, alpha)})`;
    }
    if (overlay) {
        ctx.fillStyle = overlay;
        ctx.fillRect(cam.x, cam.y, canvas.width, canvas.height);
    }

    const night = typeof isNightTime === "function" ? isNightTime() : false;
    if (night && quality !== "low") {
        ctx.save();
        const pCenterX = ply.x + (ply.w || 32) / 2;
        const pCenterY = ply.y + (ply.h || 36) / 2;

        const pLanternGlow = ctx.createRadialGradient(pCenterX, pCenterY, 5, pCenterX, pCenterY, 80);
        pLanternGlow.addColorStop(0, "rgba(254, 240, 138, 0.35)");
        pLanternGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
        
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = pLanternGlow;
        ctx.beginPath();
        ctx.arc(pCenterX, pCenterY, 80, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawIndoorScene() {
    if (typeof HOUSES === "undefined" || typeof player === "undefined") return;
    const ply = player;
    const house = HOUSES.find(h => h.id === ply.insideHouseId);
    if (!house) return;

    const theme = HOUSE_THEMES[house.theme] || HOUSE_THEMES.cozy_wood;

    ctx.save();
    const { roomPixelW, roomPixelH, offsetX, offsetY } = (typeof getIndoorScreenOffset === "function")
      ? getIndoorScreenOffset(house)
      : {
          roomPixelW: house.indoorW * TILE_SIZE,
          roomPixelH: house.indoorH * TILE_SIZE,
          offsetX: (canvas.width - house.indoorW * TILE_SIZE) / 2,
          offsetY: (canvas.height - house.indoorH * TILE_SIZE) / 2,
        };

    // Nền ngoài khung phòng (tối, để nổi bật căn phòng ở giữa)
    const bgGrad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 40,
        canvas.width / 2, canvas.height / 2, canvas.width * 0.7
    );
    bgGrad.addColorStop(0, "#211a2e");
    bgGrad.addColorStop(1, "#0a0712");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.beginPath();
    ctx.rect(0, 0, roomPixelW, roomPixelH);
    ctx.clip();

    if (typeof drawIndoorRoomShell === "function") drawIndoorRoomShell(house, roomPixelW, roomPixelH, theme);
    if (typeof drawIndoorFurniture === "function") drawIndoorFurniture(house, roomPixelW, roomPixelH, theme);
    if (typeof drawMoveMarkers === "function" && !player.isSleeping) drawMoveMarkers();

    if (player.isSleeping && typeof drawSleepingAnimation === "function") {
        drawSleepingAnimation(house, roomPixelW, roomPixelH);
    } else {
        drawPlayer();
    }

    ctx.restore(); // hết clip phòng
    ctx.restore();

    // Khung viền phòng (vẽ ngoài clip để viền luôn sắc nét, không bị furniture đè lên)
    ctx.save();
    ctx.strokeStyle = theme.trim;
    ctx.lineWidth = 5;
    ctx.strokeRect(offsetX, offsetY, roomPixelW, roomPixelH);
    ctx.restore();
}

/**
 * Vẽ sàn nhà kiểu ván gỗ + thảm + tường 2 tông màu (chân tường/wainscoting) + đèn trần toả sáng ấm.
 * Đẹp & có chiều sâu hơn hẳn 1 hình chữ nhật phẳng như trước.
 */
function drawIndoorRoomShell(house, roomPixelW, roomPixelH, theme) {
    // ----- Sàn ván gỗ -----
    const plankH = 22;
    for (let y = 0; y < roomPixelH; y += plankH) {
        ctx.fillStyle = (Math.floor(y / plankH) % 2 === 0) ? shadeColor(theme.wall, -6) : shadeColor(theme.wall, -14);
        ctx.fillRect(0, y, roomPixelW, plankH);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1;
    for (let y = 0; y <= roomPixelH; y += plankH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(roomPixelW, y);
        ctx.stroke();
    }

    // ----- Chân tường (wainscoting) phần trên -----
    const wallBandH = Math.min(46, roomPixelH * 0.32);
    const wallGrad = ctx.createLinearGradient(0, 0, 0, wallBandH);
    wallGrad.addColorStop(0, shadeColor(theme.wall, 22));
    wallGrad.addColorStop(1, shadeColor(theme.wall, 6));
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, roomPixelW, wallBandH);
    ctx.strokeStyle = theme.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, wallBandH);
    ctx.lineTo(roomPixelW, wallBandH);
    ctx.stroke();

    // ----- Thảm trải sàn (rug) ở giữa phòng cho ấm cúng -----
    ctx.save();
    const rugCx = roomPixelW / 2, rugCy = roomPixelH * 0.62;
    const rugW = Math.min(120, roomPixelW * 0.5), rugH = rugW * 0.6;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = shadeColor(theme.roof, 10);
    ctx.beginPath();
    ctx.ellipse(rugCx, rugCy, rugW / 2, rugH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shadeColor(theme.roof, -15);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(rugCx, rugCy, rugW / 2 - 5, rugH / 2 - 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // ----- Khung tranh treo tường trang trí -----
    ctx.save();
    const frameX = roomPixelW * 0.5 - 90;
    if (frameX > 30) {
        ctx.fillStyle = theme.trim;
        ctx.fillRect(frameX, 8, 26, 20);
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(frameX + 2, 10, 22, 16);
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🖼️", frameX + 13, 22);
    }
    ctx.restore();

    // ----- Chậu cây góc phòng cho xanh mát -----
    ctx.save();
    const potX = 24, potY = roomPixelH - 26;
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🪴", potX, potY);
    ctx.restore();

    // ----- Đèn trần toả sáng ấm áp -----
    ctx.save();
    const lampX = roomPixelW * 0.72, lampY = 4;
    ctx.strokeStyle = "#57534e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lampX, 0);
    ctx.lineTo(lampX, lampY + 14);
    ctx.stroke();

    const night = typeof isNightTime === "function" ? isNightTime() : false;
    const glowT = performance.now() * 0.002;
    const glowPulse = 0.85 + Math.sin(glowT) * 0.1;
    const lampGlow = ctx.createRadialGradient(lampX, lampY + 18, 2, lampX, lampY + 18, 70 * glowPulse);
    lampGlow.addColorStop(0, night ? "rgba(253, 224, 71, 0.55)" : "rgba(253, 224, 71, 0.28)");
    lampGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(lampX, lampY + 18, 70 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(lampX - 12, lampY + 14);
    ctx.lineTo(lampX + 12, lampY + 14);
    ctx.lineTo(lampX + 7, lampY + 28);
    ctx.lineTo(lampX - 7, lampY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

/**
 * Làm màu sáng/tối hơn 1 chút so với màu gốc (percent âm = tối hơn, dương = sáng hơn).
 * Dùng để tạo độ đậm/nhạt cho sàn gỗ, tường, thảm... mà không cần thêm ảnh nào.
 */
function shadeColor(hex, percent) {
    if (!hex || hex[0] !== "#") return hex;
    const num = parseInt(hex.slice(1), 16);
    let r = (num >> 16) + Math.round(2.55 * percent);
    let g = ((num >> 8) & 0x00ff) + Math.round(2.55 * percent);
    let b = (num & 0x0000ff) + Math.round(2.55 * percent);
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return `#${(1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1)}`;
}

/**
 * Vẽ nội thất trong nhà: giường (bed), TV, cửa sổ xem thời tiết (window), và cửa ra vào (exit).
 * Vị trí lấy từ getIndoorLayout() (định nghĩa trong nha-o.js) để luôn khớp với vùng bấm tương tác.
 */
function drawIndoorFurniture(house, roomPixelW, roomPixelH, theme) {
    if (typeof getIndoorLayout !== "function") return;
    const layout = getIndoorLayout(house);
    theme = theme || HOUSE_THEMES[house.theme] || HOUSE_THEMES.cozy_wood;

    // ----- Cửa ra vào -----
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(layout.exit.x, roomPixelH - 4, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.trim;
    ctx.fillRect(layout.exit.x - 24, roomPixelH - 60, 48, 56);
    ctx.fillStyle = shadeColor(theme.trim, 18);
    ctx.fillRect(layout.exit.x - 20, roomPixelH - 56, 40, 50);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(layout.exit.x + 14, roomPixelH - 30, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText("🚪 Ra ngoài", layout.exit.x, roomPixelH - 66);
    ctx.restore();

    // ----- Giường (Bed) -----
    ctx.save();
    const bedW = 84, bedH = 58;
    const bx = layout.bed.x - bedW / 2, by = layout.bed.y - bedH / 2 + 6;

    drawShadow(layout.bed.x, by + bedH + 6, bedW / 1.7, 8);

    // Khung gỗ + đầu giường (headboard)
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx - 6, by - 20, bedW + 12, 20, 4); else ctx.rect(bx - 6, by - 20, bedW + 12, 20);
    ctx.fill();
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx - 6, by - 6, bedW + 12, bedH + 16, 6); else ctx.rect(bx - 6, by - 6, bedW + 12, bedH + 16);
    ctx.fill();

    // Chăn (blanket) với hoạ tiết caro nhẹ
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by + 14, bedW, bedH - 14, 5); else ctx.rect(bx, by + 14, bedW, bedH - 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + (bedW / 4) * i, by + 14);
        ctx.lineTo(bx + (bedW / 4) * i, by + bedH);
        ctx.stroke();
    }

    // Gối (pillow)
    ctx.fillStyle = "#fff1f2";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx + 6, by, 28, 20, 6); else ctx.rect(bx + 6, by, 28, 20);
    ctx.fill();
    ctx.strokeStyle = "#fbcfe8";
    ctx.lineWidth = 1.5;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx + 6, by, 28, 20, 6); ctx.stroke(); }

    // Bàn ngủ nhỏ + đèn bàn cạnh giường
    ctx.fillStyle = theme.trim;
    ctx.fillRect(bx + bedW + 10, by + bedH - 22, 18, 22);
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🕯️", bx + bedW + 19, by + bedH - 10);
    ctx.restore();

    // ----- TV -----
    ctx.save();
    const tvW = 76, tvH = 48;
    const tx = layout.tv.x - tvW / 2, ty = layout.tv.y - tvH / 2;

    drawShadow(layout.tv.x, ty + tvH + 22, tvW / 1.6, 7);

    // Kệ TV (stand)
    ctx.fillStyle = theme.trim;
    ctx.fillRect(tx - 8, ty + tvH + 6, tvW + 16, 14);
    ctx.fillRect(tx - 2, ty + tvH + 20, 10, 8);
    ctx.fillRect(tx + tvW - 8, ty + tvH + 20, 10, 8);

    // Khung TV
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(tx - 6, ty - 6, tvW + 12, tvH + 16, 6); else ctx.rect(tx - 6, ty - 6, tvW + 12, tvH + 16);
    ctx.fill();

    // Màn hình - đổi màu theo thời tiết ngoài trời cho có sự sống động (đang "chiếu")
    const weatherIdx = (typeof currentWeatherIdx !== "undefined") ? currentWeatherIdx : 0;
    const tvColors = ["#38bdf8", "#64748b", "#e2e8f0", "#94a3b8"];
    const tvGrad = ctx.createLinearGradient(tx, ty, tx, ty + tvH);
    tvGrad.addColorStop(0, tvColors[weatherIdx]);
    tvGrad.addColorStop(1, shadeColor(tvColors[weatherIdx], -20));
    ctx.fillStyle = tvGrad;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(tx, ty, tvW, tvH, 2); else ctx.rect(tx, ty, tvW, tvH);
    ctx.fill();

    // Ánh sáng phản chiếu nhấp nháy nhẹ (như đang phát chương trình)
    const flicker = 0.12 + Math.abs(Math.sin(performance.now() * 0.004)) * 0.12;
    ctx.fillStyle = `rgba(255,255,255,${flicker})`;
    ctx.fillRect(tx + 4, ty + 4, tvW * 0.45, tvH * 0.3);

    // Ăng-ten nhỏ trang trí
    ctx.strokeStyle = "#3f3f46";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx + tvW * 0.3, ty - 6);
    ctx.lineTo(tx + tvW * 0.15, ty - 18);
    ctx.moveTo(tx + tvW * 0.7, ty - 6);
    ctx.lineTo(tx + tvW * 0.85, ty - 18);
    ctx.stroke();
    ctx.restore();

    // ----- Cửa sổ xem thời tiết (chill) - có rèm + thời tiết ĐỘNG y hệt ngoài trời -----
    ctx.save();
    const winW = 92, winH = 58;
    const wx = layout.window.x - winW / 2, wy = layout.window.y - winH / 2;

    // Khung cửa sổ gỗ
    ctx.fillStyle = theme.trim;
    ctx.fillRect(wx - 8, wy - 8, winW + 16, winH + 16);

    // Bầu trời nền theo mùa/thời tiết
    const seasonIdx = (typeof currentSeasonIdx !== "undefined") ? currentSeasonIdx : 0;
    const skyByWeather = ["#7dd3fc", "#64748b", "#cbd5e1", "#94a3b8"];
    const skyBySeason = ["#bbf7d0", "#7dd3fc", "#fdba74", "#e2e8f0"];
    const skyGrad = ctx.createLinearGradient(wx, wy, wx, wy + winH);
    const skyTop = weatherIdx > 0 ? skyByWeather[weatherIdx] : skyBySeason[seasonIdx];
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, shadeColor(skyTop, -12));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(wx, wy, winW, winH);

    // Vẽ hiệu ứng thời tiết ĐỘNG bên trong khung cửa sổ (mưa/tuyết/mây trôi) - clip gọn trong khung
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, winW, winH);
    ctx.clip();
    if (typeof drawIndoorWindowWeather === "function") {
        drawIndoorWindowWeather(wx, wy, winW, winH, weatherIdx, seasonIdx);
    }
    ctx.restore();

    // Chấn song cửa sổ kiểu chữ thập
    ctx.strokeStyle = theme.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + winW / 2, wy);
    ctx.lineTo(wx + winW / 2, wy + winH);
    ctx.moveTo(wx, wy + winH / 2);
    ctx.lineTo(wx + winW, wy + winH / 2);
    ctx.stroke();
    ctx.strokeRect(wx, wy, winW, winH);

    // Rèm cửa 2 bên cho ấm cúng / chill
    ctx.fillStyle = "rgba(244, 114, 182, 0.55)";
    ctx.beginPath();
    ctx.moveTo(wx - 6, wy - 10);
    ctx.quadraticCurveTo(wx + 6, wy + winH / 2, wx - 2, wy + winH + 6);
    ctx.lineTo(wx - 14, wy + winH + 6);
    ctx.lineTo(wx - 14, wy - 10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wx + winW + 6, wy - 10);
    ctx.quadraticCurveTo(wx + winW - 6, wy + winH / 2, wx + winW + 2, wy + winH + 6);
    ctx.lineTo(wx + winW + 14, wy + winH + 6);
    ctx.lineTo(wx + winW + 14, wy - 10);
    ctx.fill();

    ctx.restore();
}

// Bộ hạt mưa/tuyết riêng cho khung cửa sổ trong nhà (nhỏ gọn, không ảnh hưởng tới bộ hạt ngoài trời)
let indoorWindowRain = [];
let indoorWindowSnow = [];

function drawIndoorWindowWeather(wx, wy, winW, winH, weatherIdx, seasonIdx) {
    if (weatherIdx === 1) { // Mưa - giống hệt kiểu vẽ mưa ngoài trời, chỉ thu nhỏ lại trong khung
        if (indoorWindowRain.length === 0) {
            for (let i = 0; i < 14; i++) {
                indoorWindowRain.push({
                    x: wx + Math.random() * winW,
                    y: wy + Math.random() * winH,
                    len: 5 + Math.random() * 5,
                    speed: 2 + Math.random() * 2
                });
            }
        }
        ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
        ctx.lineWidth = 1.2;
        indoorWindowRain.forEach(p => {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 1.5, p.y + p.len);
            ctx.stroke();
            p.y += p.speed;
            p.x -= 0.5;
            if (p.y > wy + winH) { p.y = wy - 4; p.x = wx + Math.random() * winW; }
        });
    } else if (weatherIdx === 2) { // Tuyết
        if (indoorWindowSnow.length === 0) {
            for (let i = 0; i < 10; i++) {
                indoorWindowSnow.push({
                    x: wx + Math.random() * winW,
                    y: wy + Math.random() * winH,
                    size: 1 + Math.random() * 1.6,
                    speed: 0.4 + Math.random() * 0.5,
                    drift: (Math.random() - 0.5) * 0.6
                });
            }
        }
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        indoorWindowSnow.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            p.y += p.speed;
            p.x += p.drift;
            if (p.y > wy + winH) { p.y = wy - 3; p.x = wx + Math.random() * winW; }
        });
    } else if (weatherIdx === 3 || seasonIdx === 2) { // Nhiều mây / lá thu bay nhẹ
        const t = performance.now() * 0.00025;
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        for (let i = 0; i < 3; i++) {
            const cx = wx + ((t * 14 + i * 30) % (winW + 30)) - 15;
            const cy = wy + winH * 0.3 + i * 8;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 12, 5, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + 8, cy - 2, 8, 4, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    } else { // Nắng đẹp - ánh nắng nhẹ lấp lánh góc cửa sổ
        const glintT = 0.5 + Math.sin(performance.now() * 0.0015) * 0.5;
        ctx.fillStyle = `rgba(255, 244, 214, ${0.25 + glintT * 0.25})`;
        ctx.beginPath();
        ctx.arc(wx + winW * 0.78, wy + winH * 0.28, 10 + glintT * 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

/**
 * Animation ngủ: nhân vật nằm trên giường, đắp chăn, nổi bong bóng "💤" bay lên,
 * kèm màn hình tối dần nhẹ nhàng cho cảm giác chill khi nghỉ ngơi.
 */
function drawSleepingAnimation(house, roomPixelW, roomPixelH) {
    if (typeof getIndoorLayout !== "function") return;
    const layout = getIndoorLayout(house);
    const elapsed = performance.now() - (player.sleepStart || performance.now());
    const duration = (typeof SLEEP_ANIMATION_DURATION === "number") ? SLEEP_ANIMATION_DURATION : 2600;
    const t = Math.max(0, Math.min(1, elapsed / duration));
    // Độ tối: mờ dần vào giữa giấc ngủ rồi sáng nhẹ lại lúc gần thức dậy
    const darkness = Math.sin(t * Math.PI) * 0.35;

    // Nhân vật nằm ngang trên giường (đơn giản hoá, đắp chăn tới cổ)
    ctx.save();
    const lieX = layout.bed.x, lieY = layout.bed.y + 16;
    ctx.translate(lieX, lieY);
    ctx.fillStyle = "#fbcfe8";
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe4c4";
    ctx.beginPath();
    ctx.arc(-20, -1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bong bóng Zzz nổi lên nhẹ nhàng, lặp lại theo chu kỳ
    ctx.save();
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
        const cycle = ((performance.now() * 0.0012) + i * 0.4) % 1;
        const zx = layout.bed.x - 18 + cycle * 26;
        const zy = layout.bed.y - 6 - cycle * 34;
        const alpha = Math.sin(cycle * Math.PI);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = "#ffffff";
        ctx.fillText("💤", zx, zy);
    }
    ctx.restore();

    // Màn tối nhẹ phủ toàn phòng để tạo cảm giác đang chìm vào giấc ngủ
    if (darkness > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(10, 8, 20, ${darkness})`;
        ctx.fillRect(0, 0, roomPixelW, roomPixelH);
        ctx.restore();
    }
}

function drawWeatherEffects() {
    if ((typeof player !== "undefined" && player.currentScene === "indoor") || !ctx) return;
    const cam = (typeof camera !== "undefined") ? camera : { x: 0, y: 0 };
    const quality = (typeof graphicQuality !== "undefined") ? graphicQuality : "high";

    if (currentWeatherIdx === 1) { // Mưa
        ctx.strokeStyle = "rgba(186, 230, 253, 0.6)";
        ctx.lineWidth = 1.5;
        raindrops.forEach(p => {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 3, p.y + p.length);
            ctx.stroke();
            p.y += p.speed;
            p.x -= 1;
            if (p.y > canvas.height) { 
                p.y = -10; 
                p.x = Math.random() * canvas.width; 
                
                if (Math.random() < 0.12 && typeof waterRipples !== "undefined" && quality !== "low") {
                    waterRipples.push({
                        x: p.x + cam.x,
                        y: canvas.height - Math.random()*200 + cam.y,
                        r: 1.5, maxR: 8, alpha: 0.8, speed: 0.3, color: "rgba(255, 255, 255, 0.22)"
                    });
                }
            }
        });
    } else if (currentWeatherIdx === 2) { // Tuyết
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        snowflakes.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            p.y += p.speed;
            p.x += p.drift * 0.4;
            if (p.y > canvas.height) { p.y = -5; p.x = Math.random() * canvas.width; }
        });
    } else if (currentSeasonIdx === 2) { // Lá rơi (Mùa Thu)
        ctx.fillStyle = "#b45309";
        leaves.forEach(p => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.spin);
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size / 2);
            ctx.restore();
            p.y += p.speed;
            p.x += p.drift;
            p.spin += p.spinSpeed;
            if (p.y > canvas.height) { p.y = -5; p.x = Math.random() * canvas.width; }
        });
    }
}