-- 3-bosqich migratsiyasi: "Moddani tiklash" o'yini uchun qonun moddalari
-- Buni Supabase SQL Editor'da Run qiling (schema.sql va migration_subjects_mocks_faq.sql dan keyin, bir martalik)

-- 1) Qonun moddalari
create table if not exists articles (
  id bigint generated always as identity primary key,
  number int not null,                 -- modda raqami (masalan 104)
  title text not null,                 -- modda sarlavhasi (masalan "Odam o'ldirish")
  body text not null,                  -- modda matni; yashirin so'zlar [[...]] ichida
  blanks jsonb not null default '{}',  -- {"yashirin_so'z": ["chalg'ituvchi1", "...", "..."]}
  explanation text,                    -- qisqa izoh
  verified boolean not null default false, -- lex.uz bilan solishtirilganmi; faqat true bo'lsa o'yinda chiqadi
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2) RLS: o'quvchilar faqat tasdiqlangan va faol moddalarni ko'radi, admin hammasini
alter table articles enable row level security;

create policy "articles_select_public" on articles
  for select using ((active = true and verified = true) or is_admin());
create policy "articles_write_admin" on articles
  for all using (is_admin()) with check (is_admin());

-- ========= Namuna modda (verified = false: lex.uz bilan tekshirilgach true qiling) =========
insert into articles (number, title, body, blanks, explanation, verified) values
(104, 'Odam o''ldirish',
 'Odam o''ldirish, ya''ni boshqa shaxsning hayotini ongli ravishda [[qasddan]] olish [[jinoyat]] hisoblanadi.',
 '{"qasddan": ["tasodifan", "ehtiyotsizlik orqali", "befarq holda"], "jinoyat": ["huquqbuzarlik", "intizomiy tartibsizlik", "ma''muriy huquqbuzarlik"]}',
 'Namunaviy izoh: odam hayotini qasddan olish jinoyat hisoblanadi. Rasmiy izoh lex.uz bilan tekshirilishi kerak.',
 false);

-- Tekshirgandan keyin tasdiqlash uchun:
-- update articles set verified = true where number = 104;
