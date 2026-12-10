# ORBIT Virtual Mall — MVP

Brauzerda va keyinchalik Telegram Mini App ichida ishlashga mo‘ljallangan, procedural 3D savdo markazi prototipi.

## Ishga tushirish

```bash
npm install
npm run dev
```

## Boshqaruv

- Kompyuter: `WASD` yoki strelkalar bilan yurish; sichqoncha bilan avatar yaqinidagi ko‘rinishni burish.
- Qavat: chap paneldagi tugmalar, `E` (yuqoriga) va `Q` (pastga).
- Telefon: ekrandagi virtual joystick; ekranning bo‘sh joyiga surib kamerani burish.
- Do‘konni bosing yoki pastdagi ro‘yxatdan tanlang.

## Joriy MVP

- 5 qavatli atrium karkasi, markaziy ochiq qism, lift shaxtalari va eskalator geometriyasi.
- Birinchi qavatda 12 ta procedural do‘kon. Ma’lumotlar 5 × 12 slotga tayyorlangan; keyingi bosqichda qolgan 48 do‘kon katalogdan to‘ldiriladi.
- Qayta ishlatiladigan ustunlar `InstancedMesh` orqali chiziladi. Three.js frustum culling odatiy holatda yoqilgan; kamera DPR 1–1.5 bilan cheklangan.
- Har bir do‘konda demo mahsulotlar vitrinasi, mahsulot rasmlari, narxlar va Telegram buyurtma havolasi.
- Vazifalar orqali Coin mukofotlari, bosiladigan yashirin Coinlar, avatar kosmetikalari va 80 Coin evaziga do‘kon band qilish.
- Band qilingan do‘kon egasi mahsulotlarni brauzerda qo‘shishi, tahrirlashi va o‘chirishi mumkin.
- Holat `orbit-mall-v2` kaliti bilan LocalStorage’da saqlanadi. Bu namoyish rejimi: obuna tasdig‘i mijoz tomonida imitatsiya qilinadi, haqiqiy Telegram tekshiruvi yoki umumiy foydalanuvchi bazasi emas.

## Tuzilma

```text
virtual-mall/
├── database/schema.sql
├── src/
│   ├── App.tsx          # UI, klaviatura, joystik
│   ├── Mall.tsx         # procedural 3D bino, do‘konlar, avatar
│   ├── MallStore.tsx    # markaziy holat va LocalStorage
│   ├── catalog.ts       # demo mahsulotlar, vazifalar, kosmetika
│   ├── main.tsx
│   ├── styles.css
│   └── types.ts         # mall do‘konlari va qavat o‘lchamlari
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig*.json
└── vite.config.ts
```

## Ma’lumotlar bazasi

Supabase uchun boshlang‘ich PostgreSQL sxemasi `database/schema.sql` ichida. Coin mukofotlarini foydalanuvchi klientidan bevosita yozish mumkin emas: keyingi bosqichda transaction va obuna tasdig‘i server funksiyasi orqali atomik bajarilishi kerak.
