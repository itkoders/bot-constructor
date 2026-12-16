# Bot konstruktori (Telegram)

Bu bot foydalanuvchilarga o‘z Telegram botlarini yasash imkonini beradi. Foydalanuvchi tayyor shablonlardan birini tanlaydi va o‘zining BotFather tokenini yuboradi. Shundan so‘ng konstruktor o‘sha botni ishga tushiradi. Kod yozish talab qilinmaydi.

## Ishga tushirish

1. Telegram’da [@BotFather](https://t.me/BotFather) orqali **konstruktor botini** yarating va tokenini oling.
2. Loyiha papkasida `.env` faylini yarating:

   ```
   MASTER_BOT_TOKEN=<BotFather bergan token>
   ```

3. Kutubxonalarni o‘rnating va ishga tushiring (Node.js 18+ kerak):

   ```
   npm install
   npm start
   ```

## Foydalanish oqimi

1. Foydalanuvchi konstruktor botiga `/start` yozadi.
2. “➕ Yangi bot yasash” ni bosadi va bot nomini kiritadi.
3. @BotFather dan olingan tokenni yuboradi. Konstruktor tokenni `getMe` orqali tekshiradi.
4. Shablonni tanlaydi: Salomlashuv, Savol-javob, Buyurtma yoki Aloqa.
5. Bot darhol ishga tushadi. “🤖 Mening botlarim” bo‘limida ro‘yxatini ko‘rish mumkin.

`/cancel` buyrug‘i joriy jarayonni to‘xtatadi.

## Shablonlar

| Shablon | Nima qiladi |
|---------|-------------|
| Salomlashuv | Salom va oddiy tugmalar |
| Savol-javob | Tez-tez so‘raladigan savollar |
| Buyurtma | Mahsulot tanlash |
| Aloqa | Foydalanuvchi xabarlarini qabul qiladi |
| Restoran menyusi | Taomlar, yetkazib berish, stol band qilish |
| Ro‘yxatga olish | Ism va telefon yig‘ib, ro‘yxat tuzadi |
| So‘rovnoma | 1–5 baholash va izoh yig‘adi |

## Bot egasi uchun buyruqlar

Egasi o‘z botiga yozadigan buyruqlar:

- `/stats` — obunachilar, `/start` soni, xabarlar va ro‘yxatlar statistikasi
- `/broadcast <matn>` — barcha obunachilarga xabar yuboradi (botni bloklaganlar avtomatik olib tashlanadi)
- `/leads` — oxirgi 20 ta ro‘yxatdan o‘tgan foydalanuvchi
- `/cancel` — joriy jarayonni bekor qiladi

Konstruktorda “🤖 Mening botlarim” bo‘limidan har bir botni statistika ko‘rish, to‘xtatish/yoqish yoki o‘chirish mumkin.

## Fayllar

| Fayl | Vazifasi |
|------|----------|
| `src/index.js` | Konstruktor boti: menyu, bosqichlar, token tekshiruvi |
| `src/child.js` | Shablon asosida foydalanuvchi botlarini yaratish va ishga tushirish |
| `src/templates.js` | Shablonlar matnlari va tugmalari. Yangi shablon qo‘shish uchun shu faylni tahrirlang |
| `src/storage.js` | `data.json` da botlar ro‘yxatini saqlash |

Konstruktor qayta ishga tushganda `data.json` dagi faol botlar avtomatik qayta yuklanadi.

## Muhim eslatmalar

- **Tokenlar `data.json` da ochiq matn ko‘rinishida saqlanadi.** Bu faylni boshqalarga bermang va Git’ga qo‘shmang (`.gitignore` da bor). Productionga chiqarishdan oldin tokenlarni shifrlash tavsiya etiladi.
- Foydalanuvchilar tokenni chatda yuboradi. Ular buni faqat o‘z botlari uchun qilishi kerak.
- Bu versiya polling rejimida ishlaydi. Ko‘p foydalanuvchi bo‘lsa, webhook va alohida serverga o‘tish kerak bo‘ladi.
- Bitta jarayonda yuzlab botlarni ishlatish uchun xotira va Telegram limitlarini hisobga oling.
