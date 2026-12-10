# Ilmzor — Vazifalar, ballar va Ilmzor puli tizimi

## Tarkibi
| Qism | Qayerda | Vazifasi |
|---|---|---|
| `ilmzor-baho` | Cloudflare Worker + D1 (`a3440e9f-…`) | Sayt: rahbar, ustoz, sotuvchi; o'quvchi sahifasi `/men`; ochiq reyting `/reyting` |
| `ilmzor-test-bot` | Cloudflare Worker + D1 (`b2ef9963-…`) | @ilmzor_test_bot: testlar, Vazifalarim, Ilmzor pulim, Do'kon, xabarnomalar, kunlik zaxira |
| Kod | GitHub `nomonovnosirbek15-ux/ilmzor-pullari`, `ilmzor-baho` tarmog'i | `src/` — manba, `dist/` — yuklanadigan fayllar (`python3 build.py`) |

Bot saytga `BAHO` service binding orqali murojaat qiladi (`https://baho/api/bot/*`, `/api/s/*`).
Bot sirlari (BOT_TOKEN va b.) Cloudflare'da Secret sifatida turadi — kodda yo'q.

## Zaxira
* Har kuni 23:00 (Toshkent) bot CEO ga `ilmzor-zaxira-SANA.json.gz` yuboradi (ikkala baza).
* Istalgan vaqt: botga `/zaxira` yoki saytda «💾 Hozir yuklab olish».
* Cloudflare D1 o'zi ham oxirgi kunlar holatiga qaytara oladi (Time Travel).

## Tiklash
1. `python3 tools/tiklash.py ilmzor-zaxira-SANA.json.gz` → `baho.sql`, `bot.sql`
2. Yangi/bo'sh D1 ga: `npx wrangler d1 execute DB --remote --file baho.sql` (bot uchun ham shunday)
3. Workerlarni `dist/` dan qayta yuklash, bindinglarni ulash (DB, BAHO, Secret'lar).
4. Zaxirada parollar yo'q: rahbar paroli D1 da yangilanadi, xodimlarga «🔑 Yangi parol».

## Uzoq muddat uchun qoidalar
* Ilovaga oxirgi ~13 oy vazifalari yuklanadi; eskilari bazada va zaxirada qoladi.
* Reyting va hisobotlar sana bo'yicha indeks bilan o'qiladi, 30 soniya keshlanadi.
* Ilmzor puli: avtomatik pul `Qoidalar → boshlanish sanasi` dan keyingi vazifalarga.

## Telegram Mini App (25.11.2026)
* `ilmzor-test-bot` worker'ida `/app` — o'quvchi sahifasi (`/men`) Telegram ichida. Kirish Telegram `initData` imzosi bilan (BOT_TOKEN), kod `baho_link` jadvalidan olinadi.
* Botdagi pastki chap «📱 Ilova» tugmasi (setChatMenuButton, `appcfg.menu=v1`) va «📝 Vazifalarim» xabaridagi «📱 Ilovada ochish».
* Kod: `bot/miniapp.js` (bot worker oxiriga qo'shilgan qism).

## 📝 Uy vazifasi — bot testi orqali avtomatik tekshirish (2026-12-09)
- Ustoz ilovada «➕ Yangi test» → 8-band «📝 Uy vazifasi»da guruhni tanlaydi (yoki tayyor test sahifasida «📝 Uy vazifasi» kartasidan bogʻlaydi).
  Bot baho'da shu guruhga «Uy vazifasi» turidagi vazifa ochadi: max = savollar soni, `botTest` = test kodi.
- Ustoz bot va baho'da **bir xil telefon raqam** bilan boʻlishi kerak (bot profilidagi raqam ↔ baho foydalanuvchi raqami).
- Oʻquvchi topshirishi bilan: ball, foiz, har savol boʻyicha toʻgʻri javob darhol koʻrinadi; ball vazifaga yoziladi (`/api/bot/hw/grade`), `subs`ga topshirgan vaqti, coinlar qayta hisoblanadi.
- Ustoz oʻzi qoʻl bilan baho qoʻygan boʻlsa — bot ustiga yozmaydi. Kalit oʻzgarsa, bot qoʻygan ballar qayta hisoblanadi.
- Oʻquvchi baho kodiga ulanmagan boʻlsa: ism-familiya orqali avtomatik ulanishga urinadi; boʻlmasa, «Vazifalar va reyting»ga kirgach eski natijalari oʻzi yuboriladi.
- Baho endpointlari (faqat BAHO binding): `/api/bot/hw/groups`, `/api/bot/hw/create`, `/api/bot/hw/grade`. Bot: `tests.task_id`, `tests.hw_group`.

## 🧾 Har qanday bot testi → «Vazifalar» (2026-12-10)
- Uy vazifasiga bogʻlanmagan test ham: oʻquvchi Vazifalar roʻyxatida boʻlsa (bot kodi ulangan yoki ism-familiya mos), natijasi oʻzi yoziladi.
- Baho `/api/bot/hw/auto`: oʻquvchi guruhida «Test» turidagi vazifa (`auto: 1`, `botTest`) ochiladi — **faqat yechganlar** roʻyxatda, boshqalarga 0 qoʻyilmaydi.
  Bir guruh + bir test = bitta vazifa (id `ba` + xesh). Testni tuzgan ustoz shu oʻquvchining ustozi boʻlsa — oʻsha guruhga, aks holda oʻquvchining asosiy guruhiga.
- Faqat birinchi urinish (mashq urinishlari yozilmaydi). Ustoz qoʻl bilan baho qoʻygan boʻlsa — ustiga yozilmaydi. Kalit oʻzgarsa — qayta hisoblanadi.
- Bizning oʻquvchi boʻlmasa — hech narsa yozilmaydi, xabar ham chiqmaydi. Bunday testlarda toʻgʻri javoblar oshkor qilinmaydi (faqat uy vazifasida).
- 10.12.2026 dan oldingi natijalar avtomatik koʻchirilmaydi.
