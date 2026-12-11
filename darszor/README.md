# Darszor — maktab o'qituvchilari uchun yordamchi

* Bot: @darszorbot · Kanal: @darszor_uz
* Mini ilova: https://darszor.nomonovnosirbek15.workers.dev/app
* Cloudflare Worker `darszor` + Durable Object (SQLite) baza + Workers AI

## Tuzilishi
| Fayl | Vazifasi |
|---|---|
| `src/worker.src.js` | Bot webhook (`/tg`), API (`/api/*`), Word fayl, alifbo o'giruvchi |
| `src/app.html` | Telegram Mini App (interfeys doim yangi alifboda) |
| `build.py` | `dist/worker.js` ni yig'adi |
| `../tools/darszor_deploy.py` | Worker, baza, workers.dev, webhook — avtomatik |

`ilmzor-baho` tarmog'iga `darszor/src/` o'zgarishi push qilinsa, GitHub Actions o'zi Cloudflare'ga yuklaydi.
Natija: `darszor/deploy-status.json`.

## Sirlar
* `BOT_TOKEN` — Cloudflare'da worker siri (yoki GitHub'da `DARSZOR_BOT_TOKEN` siri).
* `GEMINI_API_KEY` — ixtiyoriy. Bo'lsa ishlanma Gemini orqali yoziladi, bo'lmasa Cloudflare Workers AI.

## Alifbo
Interfeys — yangi alifbo (Ö, Ğ, Ş, Ç). Hujjatlar — ustoz tanlaydi (profil va har bir hujjatda).
