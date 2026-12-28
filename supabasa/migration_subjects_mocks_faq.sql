-- 2-bosqich migratsiyasi: Fanlar, Mock testlar, FAQ
-- Buni ham Supabase SQL Editor'da Run qiling (schema.sql dan keyin, bir martalik)

-- 1) Fanlar (masalan: "Huquq", "Konstitutsiyaviy huquq asoslari" va h.k.)
create table if not exists subjects (
  id bigint generated always as identity primary key,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2) Har fan ichidagi mock testlar (masalan: "1-mock", "Yakuniy nazorat")
create table if not exists mocks (
  id bigint generated always as identity primary key,
  subject_id bigint not null references subjects(id) on delete cascade,
  title text not null,
  minutes int, -- butun mock uchun umumiy vaqt (daqiqa), bo'sh = cheksiz
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3) questions jadvaliga fan/mockka bog'lanish ustunlari
alter table questions add column if not exists subject_id bigint references subjects(id) on delete set null;
alter table questions add column if not exists mock_id bigint references mocks(id) on delete set null;

-- 4) mock_results'ga ham bog'lash (tahlil uchun, ixtiyoriy)
alter table mock_results add column if not exists subject_id bigint references subjects(id);
alter table mock_results add column if not exists mock_id bigint references mocks(id);

-- 5) Yordam/FAQ
create table if not exists faqs (
  id bigint generated always as identity primary key,
  question text not null,
  answer text not null,
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ========= RLS =========
alter table subjects enable row level security;
alter table mocks enable row level security;
alter table faqs enable row level security;

create policy "subjects_select_all" on subjects
  for select using (active = true or is_admin());
create policy "subjects_write_admin" on subjects
  for all using (is_admin()) with check (is_admin());

create policy "mocks_select_all" on mocks
  for select using (active = true or is_admin());
create policy "mocks_write_admin" on mocks
  for all using (is_admin()) with check (is_admin());

create policy "faqs_select_all" on faqs
  for select using (active = true or is_admin());
create policy "faqs_write_admin" on faqs
  for all using (is_admin()) with check (is_admin());

-- ========= Namuna fan va FAQ (xohlasangiz o'chirib tashlashingiz mumkin) =========
insert into subjects (name) values ('Huquq') on conflict do nothing;

insert into faqs (question, answer, position) values
('Premium qancha turadi?', 'Premium narxlari Premium bo''limida ko''rsatilgan. Chek yuklagach, admin 1 kun ichida tasdiqlaydi.', 1),
('Test natijam saqlanadimi?', 'Ha, har bir test natijasi "Natijalarim" bo''limida saqlanadi va istalgan vaqt ko''rishingiz mumkin.', 2),
('Parolni unutdim, nima qilaman?', 'Hozircha parolni tiklash funksiyasi qo''shilmagan — admin bilan bog''laning.', 3)
on conflict do nothing;
