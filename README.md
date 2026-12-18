# Xodimlar portali (frontend)

React 19 + Vite + react-router. Telefon va kompyuterga moslashgan.

```bash
cp .env.example .env   # birinchi marta: sozlamalar (backend manzili, IP, port)
npm install
npm run dev            # http://<kompyuter IP>:5173 — tarmoqdagi boshqa qurilmalardan ham ochiladi
npm run build          # dist/ — production uchun
```

## Sozlamalar (.env)

| O'zgaruvchi | Vazifasi | Standart |
|---|---|---|
| `VITE_BACKEND_URL` | `/api` so'rovlari uzatiladigan backend manzili (proksi) | `http://127.0.0.1:8000` |
| `VITE_API_URL` | To'ldirilsa — brauzer backendga to'g'ridan-to'g'ri murojaat qiladi (`http://IP:8000/api`). Backendda `CORS_ALLOWED_ORIGINS` kerak. Build paytida kodga yoziladi | bo'sh (proksi) |
| `VITE_HOST` | Frontend serveri tinglaydigan manzil. `0.0.0.0` — barcha tarmoqlar, `127.0.0.1` — faqat shu kompyuter | `0.0.0.0` |
| `VITE_PORT` | Port | `5173` |
| `VITE_ALLOWED_HOSTS` | Sayt domen nomi bilan ochilsa — domenlar (vergul bilan). IP bilan ochish har doim mumkin | bo'sh |

**Misol.** Backend `192.168.1.10` da, frontend shu kompyuterda:
```
VITE_BACKEND_URL=http://192.168.1.10:8000
```
Xodimlar brauzerda `http://<frontend kompyuteri IP>:5173` ni ochadi.

`VITE_` bilan boshlangan qiymatlar brauzerga yetib boradi — `.env` ga parol yoki maxfiy kalit yozmang.
`.env` o'zgarsa, `npm run dev` ni qayta ishga tushiring.
