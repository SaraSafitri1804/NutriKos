-- NutriKos - Migrasi Tabel Pengumuman Global
-- Jalankan di Supabase: SQL Editor > New query > paste > Run.
-- Aman dijalankan berulang kali (idempoten).

create table if not exists public.pengumuman (
  id              uuid primary key default gen_random_uuid(),
  judul           text        not null,
  pesan           text        not null,
  tipe            text        not null default 'info' check (tipe in ('info', 'peringatan', 'tips', 'sukses')),
  tautan          text,
  aktif           boolean     not null default true,
  dibuat_oleh     uuid        references public.pengguna(id) on delete set null,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create index if not exists pengumuman_aktif_idx on public.pengumuman (aktif);
create index if not exists pengumuman_dibuat_idx on public.pengumuman (dibuat_pada desc);

alter table public.pengumuman enable row level security;

-- Pengguna manapun dapat membaca pengumuman yang aktif
drop policy if exists "pengumuman_baca_semua" on public.pengumuman;
create policy "pengumuman_baca_semua" on public.pengumuman
  for select using (aktif = true or exists (
    select 1 from public.pengguna p
    where p.id = auth.uid() and p.role = 'admin' and p.status_akun = 'aktif'
  ));

-- Admin dapat mengelola semua pengumuman
drop policy if exists "pengumuman_admin_all" on public.pengumuman;
create policy "pengumuman_admin_all" on public.pengumuman
  for all using (
    exists (
      select 1 from public.pengguna p
      where p.id = auth.uid() and p.role = 'admin' and p.status_akun = 'aktif'
    )
  );

-- Seed contoh pengumuman perdana
insert into public.pengumuman (judul, pesan, tipe, tautan, aktif)
values (
  'Tips Hemat Akhir Bulan dari NutriKos! 💡',
  'Gunakan fitur Cek Bahan Sisa untuk mengolah stok sayur dan telur di kosan agar belanja mingguan tetap di bawah bujet.',
  'tips',
  '/bahan-sisa',
  true
)
on conflict do nothing;
