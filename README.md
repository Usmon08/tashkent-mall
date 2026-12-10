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

## 3-bosqich: Supabase va Telegram

`database/schema.sql` Supabase SQL Editor uchun profil, 60 ta do‘kon, mahsulotlar, vazifalar va Coin yozuvlarini yaratadi. Brauzer Supabase anonymous auth orqali noyob `auth.users.id` oladi. Profil laqabi o‘zgarishi mumkin, Coin va do‘kon egaligi esa faqat cheklangan SQL funksiyalari orqali yangilanadi. `claim_store` bitta tranzaksiyada 80 Coin yechadi va do‘konni bir foydalanuvchiga bog‘laydi; RLS siyosati mahsulotni faqat do‘kon egasiga tahrirlashga ruxsat beradi.

1. Supabase loyihangizda **Authentication → Sign In / Providers → Anonymous Sign-Ins** ni yoqing.
2. `database/schema.sql` ni Supabase SQL Editor’da ishga tushiring (bu boshlang‘ich sxema; avvalgi stage-1 jadvallari qo‘llangan bazaga migratsiya sifatida ko‘r-ko‘rona qayta ishlatmang).
3. Vercel project env vars-ga `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` qo‘shing. Serverless function uchun `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID` ni qo‘shing. Maxfiy kalitlar faqat Vercel’da turishi kerak.
4. Botni kanalga admin qilib qo‘ying va `TELEGRAM_CHANNEL_ID` ni `@kanal_nomi` ko‘rinishida kiriting. Telegram task Telegram Mini App ichida `initData` imzosini tekshirib, so‘ng `getChatMember` chaqiradi.

Supabase env bo‘lmasa, dastur LocalStorage fallback’iga o‘tadi. Online rejimda mahsulotlar, profil, Coinlar, tashriflar va do‘kon egaligi barcha foydalanuvchilar uchun umumiy bo‘ladi. Nickname orqali anonim profil ayni qurilmada davom etadi; Telegram ID obuna taski tasdiqlanganda profilga bog‘lanadi.

## Yuklanish tezligi

3D scena `React.lazy` / `Suspense` bilan alohida chunk’da ochiladi; `vite.config.ts` Three.js, R3F, React va Supabase paketlarini vendor chunk’lariga ajratadi. Birinchi sahifa UI ko‘rinishini 3D chunk kutib to‘xtatmaydi.
## 4-bosqich

4-bosqich uchun `database/stage4.sql` mavjud Supabase sxemasiga xavfsiz, takror ishlatish mumkin bo‘lgan migratsiya qo‘shadi. U do‘kon peshtoq rangi, tavsifi, ijtimoiy/aloqa URL va sotuv/ijara e’lonini; mahsulotlar uchun qo‘shimcha rasm URLlari hamda 0–90% chegirmani; `payment_requests` jadvalini yaratadi. To‘lov so‘rovi `pending` bilan boshlanadi. `admin_set_payment_status` faqat `service_role` uchun `pending → paid → active` (yoki pending’dan bekor/rad) o‘tishini ruxsat qiladi. Hozir Click/Payme/Stars orqali pul yechish ulanmagan.

Realtime qavat kanallari `mall-floor-1`…`mall-floor-5` private topic bo‘lib, `realtime.messages` RLS faqat shu topiclarda authenticated sessiyalarga Presence/Broadcast beradi. Presence faqat onlayn identifikatsiya; koordinatalar harakatda 180 ms, harakatsizda 1 s interval bilan Broadcast qilinadi. 3D avatarlar taxminiy koordinatalarni ko‘rsatadi.

Frontend: 60 do‘kon 5 qavatga taqsimlangan; qidiruv do‘kon/mahsulotni topib qavatga o‘tkazadi, “Mening do‘konlarim” filtri bor. Egasi peshtoq, tavsif, havola va listingni o‘zgartiradi. Bo‘sh joydan kontakt bilan pending buyurtma so‘rovi yuboriladi; mahsulotlarda rasm galereyasi va chegirma ko‘rinadi.

Supabase Editor orqali mavjud loyihaga qo‘llash kerak bo‘lsa, `database/stage4.sql` to‘liq bajariladi. Bu loyiha ulangan Supabase’da sxema bevosita qo‘llangan.

## Stage 7 holati

`database/stage7.sql` faqat tayyorlov migratsiyasi: tariflar administrator tomonidan `billing_products` jadvalida sozlanmaguncha o‘chirilgan. Click, Payme va Telegram Stars integratsiyalari mavjud emas; `api/payment-webhook.ts` 503 qaytaradi. Qo‘lda tasdiqlash faqat haqiqiy login va server tomonidan berilgan `app_metadata.mall_admin=true` bilan ishlaydi. Supabase anonymous login orqali admin bo‘lib bo‘lmaydi.

Ishga tushirishdan avval tariflar, tasdiqlangan to‘lov usuli, to‘lov identifikatori, ijara muddati tugashi uchun rejalashtirilgan service-role ish, mahsulotlarning egalik muddati tugaganidan keyingi taqdiri va administratorni tayinlash tartibi ishlab chiqilishi kerak. `stage5.sql` va `stage6.sql` production bazada mavjudligini tekshiring. Ushbu bosqich haqiqiy to‘lov uchun tayyor deb hisoblanmasin.

