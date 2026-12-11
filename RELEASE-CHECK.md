# ORBIT mahalliy reliz nomzodi

Asos — orbit-release ishchi fayllari, GitHub main aa048b5c2c6b450165611b743b3e7d41075ce46f.
Tekshirishda kuzatilgan diff untracked fayllarni hisobga olmay o'chirilgan deb ko'rsatgan.
Ushbu fayllar nusxaga ham olindi. Avvalgi checkout o'zgarishlari saqlangan.

## Ishga tushirish

Workspace ildizida PowerShell orqali

    .\node_modules\.bin\vite.cmd orbit-candidate --host 127.0.0.1 --port 4192

Build

    npm.cmd run build --prefix orbit-candidate

Development rejimi standart holatda mahalliy katalog va profil keshidan foydalanadi. Production build VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY sozlangan bo'lsa Supabase Auth bilan ishlaydi.
Ishchi nusxaga .env yoki provider maxfiy kalitlari ko'chirilmagan.
Production yoki GitHub main yangilanmagan.

## O'zgarishlar

- 60 do'konda markaziy ochiq eshik, yon/back devorlar, vitrina va uchta javon.
- Radiusli avatar to'qnashuvi, kichik qadamli harakat, devor bo'ylab sirpanish.
- Tezlashish, yumshoq burilish, oyoq/qo'l va gavda yurish animatsiyasi.
- Kamera devorga yaqinlashganda masofasini qisqartiradi.
- Eskalator yo'laklari markaziy ko'prikda, ko'tarilish va tushish zonalari bor.
- Haqiqiy mahsuloti yo'q do'konlarda kategoriyaga mos 12 demo mahsulot.
- Haqiqiy katalog ustuvor va demo buyurtmalarida tashqi buyurtma tugmasi yo'q.

## O'tgan tekshiruvlar

- TypeScript va Vite production build.
- 60 do'kon uchun kirish, ichki yo'lak, chiqish, javon, devor va vitrina nuqtalari.
- Desktop 1280x800 va mobil 390x844 brauzer ko'rinishi.
- Besh qavat katalogi, 12 demo kartochka, demo buyurtma havolasi yopilgan.
- Brauzerda klaviatura va joystik hodisalari, pageerror kuzatilmagan.
- Klaviatura bilan eskalator orqali 1-qavatdan 2-qavatga o'tish va qaytib 1-qavatga tushish.

## Qolgan tekshiruvlar

Haqiqiy mobil GPU/FPS sinovi o'tkazilmagan. 60 FPS kafolatlanmaydi.
Har bir do'konni brauzerda qo'lda aylanib chiqish o'tkazilmagan, 60 do'kon geometriyasi avtomatik hisob-kitobda tekshirildi.
Jonli katalog, multiplayer, RPC va to'lov integratsiyalari bu offline nusxada sinovdan o'tkazilmagan.
Bu ommaga ochishdan oldingi cheklovlar hisoblanadi.

## Oddiy foydalanuvchi kirishi

Ko'rinadigan Kirish tugmasi avatar tanlash ekranida va mall ichida mavjud.
Email/parol Supabase signInWithPassword orqali yuboriladi. User va Super-Admin alohida klient va storageKey ishlatadi.
Auth identity almashganda MallProvider qayta yaratiladi. Masofaviy sessiya guest keshiga yozilmaydi.
Candidate guest keshi alohida orbit-candidate-guest-v1 kalitida saqlanadi.
Default candidate Supabase ulanishini yoqmaydi. Faqat alohida test loyiha uchun VITE_ENABLE_TEST_AUTH=true,
VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY bilan klient yaratiladi. Ushbu relizda ular sozlanmagan.
dist-auth-test katalogi soxta tarmoq javoblari uchun yig'ilgan alohida test buildidir. Foydalanuvchi sinovi uchun dist ishlatiladi.

Tekshirildi — sozlanmagan holat, forma, muvaffaqiyatsiz kirish xabari, test sessiyasi,
reload'da saqlanishi va logout'dan keyin guest ekraniga qaytish.
Parol localStorage'da yo'qligi tekshirildi.
Jonli Supabase email provayderi, jonli profil va Coin/egalik ma'lumotlari sinovdan o'tkazilmagan.

## Mebella boshqaruv DEMO

Mahalliy dev URL — http://127.0.0.1:4192/mebella-demo
Oddiy mall — http://127.0.0.1:4192/
DEMO mustaqil manzil orqali ochiladi. Rol sinovi haqiqiy akkauntga huquq bermaydi.
60 slot, oylik/yillik hisob, ijara muddati ogohlantirishi, VIP/tarif,
vitrina ko'rinishi, transfer tasdig'i va imtiyozlar sintetik holatda ishlaydi.
KYC faqat uydirma metama'lumotlardan iborat. Hujjatlar, haqiqiy reyting va hisoblar yuklanmaydi.
Mahsulot/media/3D/kategoriya/banner/aksiya/sharh moderatsiyasi faqat sintetik navbat.
Savat-do'kon buyurtmalari, nizo/refund/payout ko'rib chiqish navbati va tranzaksiya auditidagi
tasdiqlar moliyaviy simulyatsiyadir. Haqiqiy operatsiya mavjud emas.
Analitika raqamlari fixture. Kampaniya va maintenance faqat demo sahifa xotirasida o'zgaradi.
Audit kim, qachon, qaysi obyekt, amal va ruxsat natijasini ko'rsatadi.
Sahifa yangilanganda holat tozalanadi.

Permission tekshiruvi barcha 36 rol/bo'lim kombinatsiyasida o'tdi.
Kabisa yili, 31-yanvar va 29-fevraldan yil qo'shish, bugun tugash/kechikish tekshirildi.
Desktop/mobil brauzerda 60 slot, transfer checkbox, KYC, moderatsiya va rad etish auditini tekshirish skripti bor.
Dastlabki brauzer sinovi umumiy HTML'dagi Telegram SDK so'rovini topdi.
DEMO uchun o'z HTML kirishi qo'shildi; u App/Auth/Billing klientlarini import qilmaydi.
Production build DEMO importini DEV sharti bilan chiqarib tashlaydi.

Build o'tdi. dist ichida DEMO audit va moderatsiya modulining markerlari topilmadi.

Yakuniy brauzer testi 1280 va 390 px da o'tdi. 60 slot, transfer tasdig'i, KYC, katalog, rol rad etishi, audit va tashqi so'rovlar soni 0 tekshirildi.

## Yurish / kamera / mahsulotlar yangilanishi

Avatar son, tizza va yelka bo'g'imlarida yuradi. Qo'l/oyoq qismlari birga harakatlanadi.
Animatsiya bosilgan tugma tezligiga emas, to'qnashuvdan keyingi haqiqiy bosib o'tilgan masofaga bog'langan.
Kamera yaw yo'nalishi tuzatildi, balandlikni surish va birinchi shaxs/orqadan ko'rinish tugmalari qo'shildi.
Xona ichida kamera masofasi va devordan saqlanish tekshiruvi mavjud.
Katalogdagi 3D kirish va chiqish tugmalari mavjud; eshikdan jismonan yurish ham ishlaydi.
Javondagi 9 tagacha mahsulot faqat foydalanuvchi do'kon ichida bo'lganda yuklanadi.
Mahsulot nomi, rasm va kategoriya bo'yicha namuna 3D shakllar ko'rsatiladi.
Modeli yo'q mahsulot shakli namuna deb belgilanadi; real mahsulotning aniq 3D nusxasi deb ko'rsatilmaydi.
Sotuvchi GLB URLni mavjud gallery_urls ichida saqlashi mumkin. Ko'rish oynasi ushbu modelni alohida yuklaydi.
Jonli sxema o'zgartirilmagan. GLB CORS va mavjudlik talablari sotuvchi hostingiga bog'liq.
Haqiqiy mahsulot kartasida faqat HTTP/HTTPS buyurtma URL bo'lsa havola faol.
Demo, bo'sh yoki xavfli URL holatida xarid havolasi ko'rsatilmaydi.
Tashqi buyurtma havolasi sotuvchiga o'tishni ta'minlaydi. To'lov, ombor va yetkazishning avtomatik tizimi ulanmagan.
Default candidate offline ishlaydi. Jonli sotuvchi kataloglari va haqiqiy buyurtma yuborilishi bu relizda tekshirilmaydi.

Build va 60 eshik/to'siq geometriya sinovi o'tdi.
1280/390 brauzerda mahsulot 3D oynasi, demo buyurtma cheklovi, kirish, yurish hodisalari,
ikki kamera rejimi va chiqish tekshirildi.

Yakuniy 1280 va 390 px tekshiruvida javondagi 3D shaklni bevosita bosib mahsulot ko'rish
oynasini ochish ham o'tdi. Sintetik sotuvchi yozuvi bilan GLB yuklanishi va HTTP/HTTPS
buyurtma havolasi tekshirildi. Tashqi buyurtma yuborilmadi. Jonli savdo sinovdan o'tkazilmadi.
Remote avatarlar uchun ham shu bo'g'imli animatsiya va burilish kodi qo'llandi,
lekin jonli multiplayer ulanishi ushbu offline candidate'da tekshirilmagan.

## Email registratsiyasi va Google OAuth

Email/password kirish bilan bir oynada registratsiya qo'shildi. Parol takrori tekshiriladi.
SignUp javobi session bermasa email tasdiqlashi kutilayotgani ko'rsatiladi.
Google OAuth PKCE (S256) ishlatadi, getSession callback kodini almashtirgach URL tozalanadi.
Google o'chirilgan provayder uchun foydalanuvchiga aniq xabar beriladi.
Super-Admin klienti va huquqlari bu o'zgarishdan alohida.
1280/390 testlarda parol mosligi, email tasdiqi, Google o'chirilgan holati, sintetik OAuth
qaytishi, PKCE verifier, session reload va logout o'tdi. Haqiqiy signup yoki xat yuborish bajarilmadi.
Supabase public settings o'qildi — email yoqilgan, signup ruxsat etilgan, Google o'chirilgan.
on_auth_user_created_profile triggeri mavjudligi faqat o'qish bilan tekshirildi.
Google Cloud OAuth Client va Supabase Google konfiguratsiyasi hali ulanmagan.
Ushbu tashqi sozlama uchun boshqaruv kirishi kerak. Jonli konfiguratsiya va foydalanuvchilar o'zgartirilmagan.
# Product visual identity — 2026-12-12

Removed category-generated bags, shirts, bottles and other generic meshes from product displays. Cards, shelf photos, storefront posters and the viewer resolve images from the same product record, contain the full image and do not insert an unrelated stock-photo substitute. A product with a GLB in its own gallery uses one shared normalized-model component in the shelf and the viewer. The heavy model loads only in the store/viewer; exterior displays use the actual photo. Failed GLB loads fall back to that product's image, and image hosts without WebGL CORS can use the same image through a transformed HTML display.

Products without a GLB have a photo preview explicitly labelled as a photo; they are not advertised as generated volume models. No image-to-3D reconstruction was performed. Exact geometry/material fidelity still requires a separately supplied, product-specific GLB and confirmation that the model represents the photographed SKU. Existing seller/catalog database rows were not altered.

Validation: TypeScript/Vite build; `node tests/product-media.cjs`; desktop 1280/mobile 390 synthetic GLB, failed model, missing image, non-CORS texture fallback and aspect-ratio browser tests; all 12 first-store catalog cards compared to their enlarged image/name at both widths, demo orders blocked and store entry preserved. Browser tests: `tests/product-visual.cjs`, `tests/product-catalog.cjs` (Playwright Core + installed Edge; optional ORBIT_PLAYWRIGHT_PATH). All external requests in tests were intercepted or blocked. Photo-only fallback intentionally replaces the former misleading generic mesh.

# Continuous escalators and navigation — 2026-12-12

Passenger transport and moving steps share metre-based geometry and a 0.65 m/s belt speed. Boarding preserves lateral position and starts on a flat landing; standing riders move automatically and walking along the belt adds speed. The continuous height curve includes both landings. Real floor openings, side guards and wider bypass walkways keep the shaft closed to pedestrians. Both floors render during travel even in low quality. The ride camera shortens its boom to avoid the escalator underside.

Removed the floor-selector rail, search floor-jump buttons and Q/E floor shortcuts. Search still previews stores/products on other floors, but 3D store entry requires being on that floor; it no longer teleports through floors. Current-floor labels remain as wayfinding.

Validation: `node tests/escalators.cjs` checks all four floor links in both directions, continuous coordinates, standing speed, legal boarding, safe exits, shaft collisions and bypass routes. `tests/escalator-browser.cjs` uses the actual App and transport with a synthetic Presence module, blocks all external requests, and checks desktop WASD plus mobile CDP touch-joystick boarding, standing ascent/descent, floor-control removal and no page errors. Browser test needs Playwright Core and installed Edge; set ORBIT_PLAYWRIGHT_PATH to a local module path if it is not installed in this checkout. Browser fixtures and tests are excluded from Vercel uploads. No live database or financial state changed.

# Visual realism pass — 2026-12-12

Replaced box torsos and footwear with shaped, rounded geometry; added facial, collar, button, belt and joint details while preserving all eight identities and independent walk animation. Added a soft contact footprint, restrained body sway and a narrower 58-degree camera. These remain lightweight procedural/stylized avatars, not scanned photoreal humans.

Store windows now contain volumetric mannequins/category displays behind reflective glass. Marble veining, wood grain, shelf lighting, metallic trims, glass balustrades and instanced foliage enrich the scene. A locally generated lighting environment is used above low quality; it does not download HDR files. Moving escalator steps use InstancedMesh. Extra window merchandise is limited to the current floor. Added collision volumes for the new window plinths.

Validation: TypeScript/Vite production build; all 60 entrance/exit/obstacle checks; desktop 1280 and mobile 390 store entry, walking, first/third-person camera, product viewer and exit; all five floor selectors and keyboard/joystick inputs, no page errors. An older fixed-duration escalator test failed; a coordinate-driven local fixture then verified ascent to (-2,13.7) on floor 2 and descent to (1,4.3) on floor 1. Screenshots were inspected locally. Hardware mobile FPS and live multiplayer performance were not measured.

# Shared commerce reliability — 2026-12-11

Public visitors now load the seller catalog and store availability from Supabase. Guest caches cannot provide balances or ownership in hosted mode. Signed-in/offline and guest commerce mutations fail closed; local-only demonstrations stay explicitly separate. Invalid prices and unsafe product URLs are rejected before submission. Catalog refresh uses Realtime notifications when published, with a 60-second visible-page fallback and refresh on reconnect/focus. Claimed stores without products show an empty catalog instead of fabricated demo inventory.

Verified with synthetic browser fixtures at 1280px and 390px: public reads without profile access, poisoned guest-cache rejection, guest/offline write blocking, server-derived ownership, negative-price rejection, and catalog refresh. Live metadata inspection confirmed RLS on core tables and nickname-only authenticated profile updates. No live database rows or migrations were changed. These checks do not establish payment-provider readiness or replace server-side authorization. `create_payment_request` currently records a request, not a completed payment; automatic merchant billing/settlement remains unconnected.

