-- HuquqBot veb-ilovasi uchun Supabase (Postgres) sxemasi
-- Buni Supabase loyihangizda: SQL Editor -> New query -> shu faylni joylashtiring -> Run

-- 1) Foydalanuvchi profili (auth.users ga qo'shimcha ma'lumotlar)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  phone text,
  is_admin boolean not null default false,
  premium_until timestamptz,
  referred_by uuid references profiles(id),
  intro_done boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2) Asosiy savollar bazasi (mock testlar uchun)
create table if not exists questions (
  id bigint generated always as identity primary key,
  topic text not null,
  question text not null,
  options jsonb not null, -- ["A varianti","B varianti","C varianti","D varianti"]
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3) Kirish testi savollari (ro'yxatdan o'tishdan oldin, alohida baza)
create table if not exists intro_questions (
  id bigint generated always as identity primary key,
  question text not null,
  options jsonb not null,
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4) Kirish testi natijalari
create table if not exists intro_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  question_ids bigint[] not null,
  answers smallint[] not null,
  correct_count int not null,
  total int not null,
  created_at timestamptz not null default now()
);

-- 5) Mock test natijalari
create table if not exists mock_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  topics text[] not null,
  question_ids bigint[] not null,
  answers smallint[] not null, -- -1 = javobsiz
  correct_count int not null,
  total int not null,
  elapsed_seconds int not null default 0,
  created_at timestamptz not null default now()
);

-- 6) To'lovlar (Premium, chek rasm orqali qo'lda tasdiqlash)
create table if not exists payments (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  plan text not null, -- 'week' | 'month' | '3months' | '6months' | 'year'
  amount int not null,
  receipt_path text, -- Supabase Storage'dagi fayl yo'li
  status text not null default 'pending', -- pending | approved | rejected
  reviewed_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- ========= Row Level Security =========
alter table profiles enable row level security;
alter table questions enable row level security;
alter table intro_questions enable row level security;
alter table intro_results enable row level security;
alter table mock_results enable row level security;
alter table payments enable row level security;

-- Yordamchi: joriy foydalanuvchi admin ekanini tekshirish
create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

-- profiles: har kim o'zinikini ko'radi/tahrirlaydi, admin hammasini ko'radi
create policy "profiles_select_own_or_admin" on profiles
  for select using (auth.uid() = id or is_admin());
create policy "profiles_update_own_or_admin" on profiles
  for update using (auth.uid() = id or is_admin());
create policy "profiles_insert_own" on profiles
  for insert with check (auth.uid() = id);

-- questions: har kim o'qiydi (faol savollar), faqat admin yozadi/o'zgartiradi
create policy "questions_select_all" on questions
  for select using (active = true or is_admin());
create policy "questions_write_admin" on questions
  for all using (is_admin()) with check (is_admin());

-- intro_questions: xuddi shunday
create policy "intro_questions_select_all" on intro_questions
  for select using (active = true or is_admin());
create policy "intro_questions_write_admin" on intro_questions
  for all using (is_admin()) with check (is_admin());

-- intro_results: faqat o'ziniki yoziladi/o'qiladi, admin hammasini ko'radi
create policy "intro_results_own_or_admin" on intro_results
  for select using (auth.uid() = user_id or is_admin());
create policy "intro_results_insert_own" on intro_results
  for insert with check (auth.uid() = user_id);

-- mock_results: xuddi shunday
create policy "mock_results_own_or_admin" on mock_results
  for select using (auth.uid() = user_id or is_admin());
create policy "mock_results_insert_own" on mock_results
  for insert with check (auth.uid() = user_id);

-- payments: foydalanuvchi o'z to'lovini yaratadi/ko'radi, admin hammasini ko'radi va yangilaydi
create policy "payments_select_own_or_admin" on payments
  for select using (auth.uid() = user_id or is_admin());
create policy "payments_insert_own" on payments
  for insert with check (auth.uid() = user_id);
create policy "payments_update_admin" on payments
  for update using (is_admin());

-- ========= Chek rasmlari uchun Storage bucket =========
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

create policy "receipts_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "receipts_select_own_or_admin" on storage.objects
  for select using (
    bucket_id = 'receipts' and (
      (storage.foldername(name))[1] = auth.uid()::text or is_admin()
    )
  );

-- ========= Namuna savollar (demo, keyin admin panel orqali almashtiriladi) =========
insert into intro_questions (question, options, correct_index, explanation) values
('O''zbekiston Respublikasi Konstitutsiyasi qachon qabul qilingan?', '["1991-yil 31-avgust","1992-yil 8-dekabr","1993-yil 1-yanvar","1995-yil 26-mart"]', 1, 'Konstitutsiya 1992-yil 8-dekabrda qabul qilingan.'),
('Fuqarolik muomala layoqati umumiy qoidaga ko''ra necha yoshdan to''liq boshlanadi?', '["16 yosh","18 yosh","21 yosh","14 yosh"]', 1, 'To''liq muomala layoqati 18 yoshda vujudga keladi.'),
('Jinoyat javobgarligi umumiy qoidaga ko''ra necha yoshdan boshlanadi?', '["14 yosh","16 yosh","18 yosh","15 yosh"]', 1, 'Umumiy qoidaga ko''ra 16 yoshdan boshlanadi.'),
('Haftalik normal ish vaqti necha soatdan oshmasligi kerak?', '["36 soat","40 soat","48 soat","44 soat"]', 1, 'Normal ish vaqti haftasiga 40 soatdan oshmasligi kerak.'),
('Oliy Majlisning quyi palatasi qanday ataladi?', '["Senat","Qonunchilik palatasi","Kengash","Kurultoy"]', 1, 'Quyi palata — Qonunchilik palatasi.')
on conflict do nothing;

insert into questions (topic, question, options, correct_index, explanation) values
('Davlat va huquq nazariyasi', 'Huquq normasining tarkibiy qismi bo''lmagan elementni ko''rsating:', '["Gipoteza","Dispozitsiya","Sanksiya","Prezumptsiya"]', 3, 'Norma gipoteza, dispozitsiya va sanksiyadan iborat.'),
('Konstitutsiyaviy huquq', 'Prezidentlikka nomzod uchun minimal yosh chegarasi nechada?', '["30 yosh","35 yosh","40 yosh","25 yosh"]', 1, 'Konstitutsiyaga ko''ra 35 yosh.'),
('Fuqarolik huquqi', 'Shartnomaning muhim shartiga kirmaydiganini toping:', '["Predmet","Narx","Taraflarning kayfiyati","Muddat"]', 2, 'Kayfiyat huquqiy shart emas.'),
('Jinoyat huquqi', 'Zaruriy mudofaa chegarasidan chiqmagan holatda:', '["To''liq javobgarlikka tortiladi","Javobgarlikka tortilmaydi","Faqat jarima","Har doim qamoq"]', 1, 'Chegaradan chiqmasa javobgarlik yo''q.'),
('Mehnat huquqi', 'Asosiy mehnat ta''tilining minimal davomiyligi necha ish kuni?', '["12 kun","15 kun","24 kun","21 kun"]', 2, 'Kamida 24 ish kuni.'),
('Ma''muriy huquq', 'Ma''muriy jazo turi bo''lmaganini ko''rsating:', '["Ogohlantirish","Ma''muriy jarima","Qamoq jazosi","Ma''muriy qamoq"]', 2, 'Qamoq jazosi jinoyat jazosi turi.')
on conflict do nothing;
