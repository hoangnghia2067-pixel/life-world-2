// =================================================================
// 📦 LIFE WORLD ENGINE - CƠ SỞ DỮ LIỆU CẤU TRÚC GAME (DATA.JS)
// =================================================================

const GAME_DATA = {
  // 1. DANH SÁCH BẤT ĐỘNG SẢN (NHÀ CỬA & THUÊ/MUA)
  houses: [
    {
      id: "house_1",
      name: "Nhà Cây Nấm Cute",
      x: 10 * 48,
      y: 10 * 48,
      w: 4 * 48,
      h: 3 * 48,
      doorX: 11,
      doorY: 12,
      rentPrice: 50,
      buyPrice: 500,
      indoorW: 10,
      indoorH: 8,
      theme: "cozy_wood"
    },
    {
      id: "house_2",
      name: "Biệt Thự Ven Hồ",
      x: 35 * 48,
      y: 12 * 48,
      w: 7 * 48,
      h: 5 * 48,
      doorX: 38,
      doorY: 16,
      rentPrice: 150,
      buyPrice: 1500,
      indoorW: 16,
      indoorH: 12,
      theme: "modern_luxury"
    },
    {
      id: "house_3",
      name: "Lâu Đài Rừng Xanh",
      x: 18 * 48,
      y: 65 * 48,
      w: 8 * 48,
      h: 6 * 48,
      doorX: 21,
      doorY: 70,
      rentPrice: 300,
      buyPrice: 3500,
      indoorW: 20,
      indoorH: 14,
      theme: "royal_crystal"
    },
    {
      id: "house_4",
      name: "Nhà Vườn Số 4",
      x: 24 * 48,
      y: 34 * 48,
      w: 3 * 48,
      h: 3 * 48,
      doorX: 25,
      doorY: 36,
      rentPrice: 40,
      buyPrice: 400,
      indoorW: 8,
      indoorH: 6,
      theme: "garden_green"
    },
    {
      id: "house_5",
      name: "Nhà Xanh Số 5",
      x: 33 * 48,
      y: 34 * 48,
      w: 3 * 48,
      h: 3 * 48,
      doorX: 34,
      doorY: 36,
      rentPrice: 45,
      buyPrice: 450,
      indoorW: 8,
      indoorH: 6,
      theme: "sky_blue"
    },
    {
      id: "house_6",
      name: "Nhà Nắng Số 6",
      x: 24 * 48,
      y: 38 * 48,
      w: 3 * 48,
      h: 3 * 48,
      doorX: 25,
      doorY: 40,
      rentPrice: 35,
      buyPrice: 350,
      indoorW: 8,
      indoorH: 6,
      theme: "sun_yellow"
    }
  ],

  // 1b. DÂN LÀNG NPC - đi lại tự do quanh nhà, có thể bắt chuyện [E]
  villagers: [
    { id: "npc_1", name: "Bà Tư", icon: "👵", homeCol: 27, homeRow: 19, roam: 3, color: "#f9a8d4",
      lines: ["Chào cháu! Hôm nay trời đẹp ghê.", "Cháu nhớ tưới cây thường xuyên nhé!", "Lâu lâu ghé thăm bà nha."] },
    { id: "npc_2", name: "Ông Tám", icon: "👴", homeCol: 34, homeRow: 23, roam: 3, color: "#93c5fd",
      lines: ["Chợ làng dạo này đông vui lắm.", "Mùa này câu cá được nhiều đó con.", "Cẩn thận đường trơn khi trời mưa nha!"] },
    { id: "npc_3", name: "Bé Mimi", icon: "🧒", homeCol: 29, homeRow: 24, roam: 4, color: "#fca5a5",
      lines: ["Chơi với em không? Hihi~", "Em thích hoa cúc nhất!", "Mùa đông lạnh, nhớ đốt lửa sưởi ấm nha!"] },
    { id: "npc_4", name: "Chú Ba Thợ Rèn", icon: "🧑‍🔧", homeCol: 24, homeRow: 21, roam: 3, color: "#fbbf24",
      lines: ["Cần câu tốt nhất là ở chỗ tui làm à nha.", "Có gì hư hỏng cứ mang tới!", "Rìu chặt cây bền lắm, ghé mua thử đi!"] },
    { id: "npc_5", name: "Cô Sáu", icon: "👩", homeCol: 26, homeRow: 35, roam: 3, color: "#c4b5fd",
      lines: ["Xóm nhà mình yên bình ghê.", "Con qua nhà cô chơi lúc nào cũng được nha.", "Cô mới trồng thêm mấy chậu hoa trước nhà đó."] }
  ],

  // 2. TỰ DO SINH SỐNG & KHU VỰC CHỨC NĂNG (NPCS & SPOTS) - tọa độ theo Ô (tile)
  spots: {
    farmZone: { x: 12, y: 25, w: 10, h: 8, name: "Nông Trại Làng" },
    fishingSpot: { x: 42, y: 28, w: 6, h: 6, name: "Hồ Câu Cá Lam" },
    huntingZone: { x: 70, y: 15, w: 15, h: 15, name: "Khu Rừng Săn Bắt" },
    shopNPC: { x: 25, y: 22, name: "Thương Nhân Bobo" },
    animalPen: { x: 21, y: 25, name: "Chuồng Trại" },
    villageSign: { x: 30, y: 20 }
  },

  // 3. NHIỆM VỤ (HỆ THỐNG DAILY / WEEKLY / MONTHLY QUESTS)
  quests: {
    daily: [
      { id: "d1", title: "Thu hoạch 3 Cà Rốt", rewardGold: 50, target: 3, current: 0, completed: false, type: "crop" },
      { id: "d2", title: "Câu được 2 con Cá Chép", rewardGold: 60, target: 2, current: 0, completed: false, type: "fish" }
    ],
    weekly: [
      { id: "w1", title: "Bán 15 Nông Sản", rewardGold: 300, target: 15, current: 0, completed: false, type: "sell" },
      { id: "w2", title: "Săn được 5 Thỏ Rừng", rewardGold: 400, target: 5, current: 0, completed: false, type: "hunt" }
    ],
    monthly: [
      { id: "m1", title: "Sở hữu 1 căn nhà chính chủ", rewardGold: 1000, target: 1, current: 0, completed: false, type: "house" }
    ]
  },

  // 4. SỰ KIỆN TUẦN (WEEKLY EVENTS)
  weeklyEvents: {
    title: "🌸 Lễ Hội Mùa Thu Vàng",
    desc: "Nhân 2 Vàng thu nhập từ Nông Sản và Cá trong suốt tuần này!",
    bonusMultiplier: 2.0
  },

  // 5. MÃ CODE QUÀ TẶNG (REDEEM CODES)
  giftCodes: {
    "WELCOME2026": { gold: 200, items: ["Cần Câu Gỗ"] },
    "ADMINCUTE": { gold: 500, items: ["Mũ Rơm Dễ Thương"] }
  },

  // 6. HÒM THƯ ADMIN (MAILBOX)
  adminMails: [
    {
      id: "mail_01",
      sender: "Admin Làng Cute 👑",
      title: "Quà Tân Thủ Life World!",
      content: "Chào mừng bạn đến với thế giới mở Life World! Gửi bạn chút vốn làm ăn ban đầu nhé.",
      rewardGold: 150
    }
  ],

  // 7. VẬT PHẨM & NGHỀ NGHIỆP
  items: {
    crops: [
      { id: "c1", name: "Cà Rốt", buyPrice: 10, sellPrice: 25, growTime: 1, icon: "🥕" },
      { id: "c2", name: "Bắp Cải", buyPrice: 15, sellPrice: 40, growTime: 2, icon: "🥬" }
    ],
    fishes: [
      { id: "f1", name: "Cá Chép", sellPrice: 35, icon: "🐟", weight: 60 },
      { id: "f2", name: "Cá Hồi Gold", sellPrice: 110, icon: "🐠", weight: 25 },
      { id: "f3", name: "Ủng Rách", sellPrice: 2, icon: "👢", weight: 15 }
    ],
    animals: [
      { id: "a1", name: "Gà Trứng", buyPrice: 100, yieldItem: "Trứng Gà", yieldIcon: "🥚", sellPrice: 20, produceTime: 3, icon: "🐔" },
      { id: "a2", name: "Bò Sữa", buyPrice: 300, yieldItem: "Sữa Tươi", yieldIcon: "🥛", sellPrice: 50, produceTime: 5, icon: "🐄" }
    ],
    hunts: [
      { id: "h1", name: "Thỏ Rừng", sellPrice: 45, icon: "🐇", chance: 0.55 },
      { id: "h2", name: "Nai Nhỏ", sellPrice: 90, icon: "🦌", chance: 0.3 },
      { id: "h3", name: "Gấu Rừng", sellPrice: 220, icon: "🐻", chance: 0.15 }
    ],
    tools: [
      { id: "t1", name: "Cần Câu Gỗ", buyPrice: 80, icon: "🎣", desc: "Cần thiết để câu cá tại Hồ Câu Cá Lam." },
      { id: "t2", name: "Cung Săn Tre", buyPrice: 120, icon: "🏹", desc: "Cần thiết để đi săn tại Khu Rừng Săn Bắt." }
    ]
  }
};
