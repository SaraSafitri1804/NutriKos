import { writeFileSync } from 'fs';
import { RECIPES } from '../lib/data.js';

let sql = `-- NutriKos - Migrasi Tabel menu_resep dan Seed 50 Resep Awal
-- Jalankan di Supabase: SQL Editor > New query > paste > Run.
-- Aman dijalankan berulang kali (idempoten).

create table if not exists public.menu_resep (
  id              text primary key,
  nama            text        not null,
  slot            text        not null check (slot in ('pagi', 'siang', 'malam')),
  emoji           text        not null default '🍽️',
  waktu           integer     not null default 15,
  alat            text[]      not null default '{}',
  tags            text[]      not null default '{}',
  kalori          integer     not null default 0,
  protein         integer     not null default 0,
  serat           integer     not null default 0,
  karbo           integer     not null default 0,
  bahan           jsonb       not null default '[]'::jsonb,
  langkah         text[]      not null default '{}',
  aktif           boolean     not null default true,
  dibuat_oleh     uuid        references public.pengguna(id) on delete set null,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create index if not exists menu_resep_slot_idx   on public.menu_resep (slot);
create index if not exists menu_resep_aktif_idx  on public.menu_resep (aktif);
create index if not exists menu_resep_dibuat_idx on public.menu_resep (dibuat_pada desc);

alter table public.menu_resep enable row level security;

drop policy if exists "menu_resep_baca" on public.menu_resep;
create policy "menu_resep_baca" on public.menu_resep
  for select using (aktif = true or exists (
    select 1 from public.pengguna p
    where p.id = auth.uid() and p.role = 'admin' and p.status_akun = 'aktif'
  ));

drop policy if exists "menu_resep_admin_all" on public.menu_resep;
create policy "menu_resep_admin_all" on public.menu_resep
  for all using (
    exists (
      select 1 from public.pengguna p
      where p.id = auth.uid() and p.role = 'admin' and p.status_akun = 'aktif'
    )
  );

create or replace function public.update_menu_resep_timestamp()
returns trigger language plpgsql as $$
begin
  new.diperbarui_pada = now();
  return new;
end;
$$;

drop trigger if exists menu_resep_timestamp on public.menu_resep;
create trigger menu_resep_timestamp
  before update on public.menu_resep
  for each row execute function public.update_menu_resep_timestamp();

-- Seed data 50 resep bawaan NutriKos
`;

for (const r of RECIPES) {
  const id = r.id.replace(/'/g, "''");
  const nama = r.nama.replace(/'/g, "''");
  const slot = r.slot;
  const emoji = (r.emoji || '🍽️').replace(/'/g, "''");
  const waktu = r.waktu || 15;
  const alatPg = 'ARRAY[' + (r.alat || []).map(a => "'" + a.replace(/'/g, "''") + "'").join(',') + ']::text[]';
  const tagsPg = 'ARRAY[' + (r.tags || []).map(t => "'" + t.replace(/'/g, "''") + "'").join(',') + ']::text[]';
  const langkahPg = 'ARRAY[' + (r.langkah || []).map(l => "'" + l.replace(/'/g, "''") + "'").join(',') + ']::text[]';
  const bahanJson = JSON.stringify(r.bahan || []).replace(/'/g, "''");

  sql += `insert into public.menu_resep (id, nama, slot, emoji, waktu, alat, tags, kalori, protein, serat, karbo, bahan, langkah, aktif)
values ('${id}', '${nama}', '${slot}', '${emoji}', ${waktu}, ${alatPg}, ${tagsPg}, ${r.kalori || 0}, ${r.protein || 0}, ${r.serat || 0}, ${r.karbo || 0}, '${bahanJson}'::jsonb, ${langkahPg}, true)
on conflict (id) do nothing;\n`;
}

writeFileSync('./supabase/menu_resep_migration.sql', sql, 'utf8');
console.log('Successfully generated supabase/menu_resep_migration.sql with 50 recipes!');
