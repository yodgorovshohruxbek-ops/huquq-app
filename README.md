# Huquq DTM — veb-ilova (1-bosqich)

> **Sizning Supabase kalitlaringiz allaqachon shu papkadagi `.env` fayliga yozilgan**, shuning uchun 1- va 2-qadamlarni o'tkazib yuborishingiz mumkin. Vercel'ga joylashda esa pastdagi aniq qiymatlarni kiritasiz (3-qadam).

HuquqBot (Telegram bot) asosida qurilgan, bepul infratuzilmada (Supabase + Vercel) ishlaydigan veb-ilova. Talaba tomoni: ro'yxatdan o'tish, majburiy kirish testi, mock test, natijalar, Premium (chek orqali). Admin tomoni: savollar bazasi, foydalanuvchilar, to'lovlarni tasdiqlash.

## 1-qadam: Supabase loyihasini sozlash

1. [supabase.com](https://supabase.com) da bepul akkaunt oching, "New project" yarating.
2. Chap menyudan **SQL Editor** ga o'ting → "New query" → `supabase/schema.sql` faylining butun matnini joylashtiring → **Run**.
   - Bu barcha jadvallarni, xavfsizlik qoidalarini (RLS) va bir nechta namuna savolni yaratadi.
3. Chap menyudan **Authentication → Providers** ga o'ting → Email provideri yoniq bo'lishi kerak (default shunday).
   - Tezroq sinash uchun: **Authentication → Settings** da "Confirm email" ni vaqtincha o'chirib qo'yishingiz mumkin (keyin ishlab chiqarishga o'tganda yoqib qo'yasiz).
4. **Settings → API** ga o'ting, ikkita qiymatni nusxalab oling:
   - **Project URL**
   - **anon public** kalit

## 2-qadam: Loyihani kompyuteringizda ishga tushirish (ixtiyoriy, sinash uchun)

```
npm install
cp .env.example .env
# .env faylini oching, VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY ni qo'ying
npm run dev
```

## 3-qadam: GitHub'ga yuklash

1. [github.com](https://github.com) da akkaunt oching (bepul).
2. "New repository" tugmasini bosing → nom bering (masalan `huquq-app`) → "Create repository".
3. Ochilgan sahifada "uploading an existing file" havolasini bosing (yoki "Add file → Upload files").
4. Shu papkadagi **hamma fayl va papkalarni** (node_modules'dan tashqari — u bo'lmasligi kerak ham) tortib tashlang yoki tanlab yuklang. `.env` faylini **yuklamang** — unda shaxsiy kalitlar bor, GitHub'ga kerak emas (Vercel'ga alohida kiritasiz).
5. Pastda "Commit changes" tugmasini bosing.

## 4-qadam: Vercelga bepul joylashtirish

1. [vercel.com](https://vercel.com) da "Sign Up" → **Continue with GitHub** orqali kiring (shu orqali repository'laringizni ko'radi).
2. "Add New..." → "Project" → ro'yxatdan `huquq-app` repository'ni toping → "Import".
3. "Environment Variables" bo'limini oching va ikkita qatorni aniq shunday kiriting:

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://oybtsnsfxhuasteldivq.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | `sb_publishable_vsVlnkZQB9NGpUd_j_V7rA_Y0pXRRGa` |

4. "Deploy" tugmasini bosing. 1-2 daqiqadan so'ng ilovangiz `https://huquq-app-sizning-nom.vercel.app` ko'rinishidagi manzilda jonli ishlaydi — shu havolani telefoningizda ochib, "Bosh ekranga qo'shish" qilishingiz mumkin.

## 4-qadam: O'zingizni admin qilish

Ro'yxatdan birinchi bo'lib o'zingiz (haqiqiy admin sifatida ishlatmoqchi bo'lgan email bilan) o'ting. Keyin Supabase **Table Editor → profiles** jadvalida o'z qatoringizni toping va `is_admin` ustunini `true` qiling. Shundan so'ng tizimga kirganingizda "⚙️ Admin panel" tugmasi chiqadi.

## 5-qadam: Premium karta raqamini sozlash

`src/pages/Premium.jsx` faylida `CARD_NUMBER` o'zgaruvchisiga haqiqiy karta raqamingizni yozing, so'ng GitHub'ga push qiling — Vercel avtomatik qayta joylaydi.

## Keyingi bosqichlar (hali qo'shilmagan)

- Haftalik jonli mock imtihon
- Onlayn darslar (kanalga kirish)
- Referal tizimi
- Kunlik savol / streak
- Reyting
- Telegram botdagi mavjud foydalanuvchilar bilan sinxronlash

Bular 2—3-bosqichda qo'shiladi.
