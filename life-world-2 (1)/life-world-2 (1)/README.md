# Life World 2 — Cấu trúc thư mục & Tính năng

## 📁 Cấu trúc thư mục (đã đặt tên tiếng Việt để dễ chỉnh sửa)

```
life-world_2/
├── index.html                    ← điểm vào duy nhất, mở file này để chạy game
├── dang-nhap/                    ← ĐĂNG NHẬP / TÀI KHOẢN
│   └── xac-thuc.js                  đăng nhập, đăng ký, khôi phục tài khoản, sao lưu
├── he-thong/                     ← HỆ THỐNG LÕI (engine, không phải nội dung chơi)
│   ├── da-ngon-ngu.js                gói ngôn ngữ Tiếng Việt / English
│   ├── du-lieu.js                    dữ liệu cấu hình gốc (item, NPC, nhà, bản đồ...)
│   ├── loi-cot.js                    canvas, camera (zoom), âm thanh (Web Audio), ngày/đêm
│   ├── tao-the-gioi.js               sinh bản đồ thế giới
│   ├── tim-duong.js                  tìm đường đi khi bấm di chuyển
│   ├── hieu-ung.js                   hiệu ứng hạt (particles) màn hình đăng nhập
│   ├── tuy-chinh-giao-dien.js        kéo-thả đổi vị trí các nút HUD (bao gồm nút Câu cá)
│   └── chinh.js                      game loop chính + gắn toàn bộ sự kiện & Cài đặt
├── loi-choi/                     ← LỐI CHƠI (gameplay)
│   ├── nguoi-choi.js                 di chuyển, hoạt ảnh nhân vật, tương tác trong/ngoài nhà
│   ├── nhan-vat-npc.js               dân làng NPC
│   ├── nha-o.js                      nhà cửa, bất động sản, nội thất (giường/TV/cửa sổ)
│   ├── kho-do.js                     túi đồ
│   ├── gieo-trong.js                 trồng trọt
│   ├── chan-nuoi.js                  chăn nuôi
│   ├── cau-ca.js                     câu cá
│   ├── san-ban.js                    săn bắn
│   ├── cua-hang.js                   mua bán
│   ├── nhiem-vu.js                   nhiệm vụ
│   ├── xa-hoi.js                     tương tác xã hội
│   └── tien-trinh.js                 cấp độ, kinh nghiệm
└── giao-dien/                    ← GIAO DIỆN & HIỂN THỊ
    ├── ve-hinh.js                    vẽ toàn bộ thế giới, trong nhà, thời tiết, ngày/đêm
    ├── giao-dien.js                  cập nhật nút tương tác / HUD theo ngữ cảnh
    └── kieu-dang.css                 toàn bộ style, biến CSS (--hud-opacity, safe-area...)
```

> Thứ tự nạp `<script>` trong `index.html` vẫn giữ nguyên logic phụ thuộc cũ (he-thong trước, giao-dien/ve-hinh kế tiếp, rồi loi-choi, rồi giao-dien.js/tuy-chinh-giao-dien, dang-nhap, và chinh.js chạy sau cùng). Nếu đổi tên/di chuyển file, nhớ cập nhật lại đường dẫn `<script src="...">` tương ứng trong `index.html`.

## ✅ Các lỗi đã fix & tính năng mới thêm trong bản này

### 1. Tài khoản người chơi
- **Fix lưu game an toàn hơn**: `saveGameData()` giờ có try/catch, tự phục hồi lại record tài khoản nếu bị mất giữa chừng, tự lưu khi đóng tab/chuyển app (`beforeunload`, `pagehide`, `visibilitychange`) — trước đây chỉ lưu định kỳ 20s nên có thể mất tiến trình gần nhất khi thoát đột ngột.
- **Khôi phục tài khoản nếu bị mất**: khi đăng ký, hệ thống tự sinh 1 **Khoá khôi phục** (dạng `XXXX-XXXX-XXXX-XXXX`), hiển thị ngay sau đăng ký để lưu lại. Dùng khoá này ở màn đăng nhập (nút "🔑 Quên mật khẩu / Khôi phục tài khoản?") để đặt lại mật khẩu nếu quên.
- **Sao lưu/khôi phục qua file** (dùng khi mất hẳn dữ liệu trình duyệt hoặc đổi thiết bị): trong Cài đặt trong game có nút "📤 Xuất file sao lưu tài khoản" và "📥 Nhập file sao lưu"; ở màn đăng nhập cũng có nút "📥 Khôi phục từ file sao lưu (.json)" để dùng khi không đăng nhập được nữa.
- **Tự động điền thông tin tài khoản**: có ô "Ghi nhớ đăng nhập trên máy này" (mặc định bật). Lần sau mở game, tên/mật khẩu tự điền sẵn + hiện thêm thanh "Đăng nhập nhanh" để vào game chỉ 1 chạm, không cần gõ lại thủ công.

### 2. Cài đặt / Tùy chỉnh giao diện HUD
- **Fix lỗi không thoát/lưu được khi chỉnh giao diện**: trước đây bấm "Tùy chỉnh giao diện HUD" thì modal Cài đặt vẫn mở đè lên toàn màn hình, chặn hết thao tác kéo thả phía sau nên không thể chỉnh hay thoát ra được. Giờ bấm vào sẽ tự đóng modal Cài đặt, hiện 1 thanh nổi "🎛️ Đang chỉnh giao diện... [✅ Xong, Lưu lại]" — bấm nút đó để lưu & quay lại Cài đặt.
- **Fix không di chuyển được nút Câu cá**: nút này trước đây bị ẩn (`hidden`) trừ khi đứng gần chỗ câu cá, nên không thể thấy để kéo. Giờ khi bật chế độ chỉnh giao diện, nút này được ép hiện ra để có thể kéo tới vị trí tuỳ ý, dù không đứng gần nước.

### 3. Di chuyển & nội thất trong nhà
- **Fix tương tác trong nhà không hoạt động**: code tương tác giường/TV/cửa sổ đã có sẵn từ trước nhưng **chưa từng được gọi** trong vòng lặp game (dead code), lại còn gọi nhầm hàm không tồn tại — nên trước đây không có tác dụng gì cả. Đã nối lại đúng luồng (`nguoi-choi.js` gọi `checkIndoorInteractions()` trong `nha-o.js`).
- **Thêm nội thất trong nhà**: giường 🛏️ (ngủ hồi năng lượng), TV 📺 (giải trí ngẫu nhiên), cửa sổ 🪟 (xem thời tiết + mùa hiện tại ngoài trời cho chill) — giờ được **vẽ trực quan** trong phòng (`giao-dien/ve-hinh.js → drawIndoorFurniture`), không còn là phòng trống nữa. Cửa sổ đổi màu bầu trời theo thời tiết/mùa thực tế trong game.
- Di chuyển trong nhà (bấm chạm để đi tới) vẫn dùng chung hệ thống pathfinding/click-to-move như ngoài trời.

### 4. Hiệu năng & chống lộ bản đồ qua zoom trình duyệt
- **Fix giật/lag khung hình + lộ toàn bộ bản đồ khi zoom trình duyệt ra xa**: trước đây `canvas.width/height` (dùng để tính số ô cần vẽ mỗi khung hình) lấy thẳng theo `clientWidth/clientHeight` của khung chứa. Khi người chơi bấm zoom trình duyệt ra xa (Ctrl -, Ctrl+cuộn chuột...), kích thước này phình to hơn hẳn màn hình thật, khiến `drawWorldScene()` phải vẽ ra hàng nghìn ô cùng lúc thay vì chỉ vùng quanh nhân vật — vừa lộ gần hết bản đồ, vừa gây tụt khung hình rõ rệt.
- Đã tách riêng độ phân giải **vẽ thật** (`canvas.width/height`, nay bị giới hạn trần theo `window.screen.availWidth/availHeight` — kích thước màn hình vật lý, không đổi theo % zoom trang) khỏi kích thước **hiển thị** (CSS, vẫn luôn lấp đầy khung chứa). Khi chơi ở zoom 100% bình thường thì không có gì thay đổi; chỉ khi zoom ra xa bất thường thì độ phân giải vẽ mới bị giữ ở mức trần, tự động co giãn hiển thị bù lại (`he-thong/loi-cot.js → resizeCanvas()`).

## ⚠️ Việc còn lại nếu muốn hoàn thiện thêm
- Dịch nốt các thông báo linh tinh trong `loi-choi/*.js` sang i18n (dùng hàm `t("key")` có sẵn).
- Khoá khôi phục hiện lưu ở dạng chữ thường trong LocalStorage (không mã hoá) — phù hợp cho game offline/local, không nên dùng lại mật khẩu này cho tài khoản quan trọng khác.
- Test thực tế trên thiết bị iOS/Android thật.
