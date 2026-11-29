-- NutriKos - Migrasi Dashboard Admin (Role, Status Akun, Soft Delete, Keamanan RLS, & Log Aktivitas)
-- Jalankan di Supabase: SQL Editor > New query > tempel > Run.
-- Aman dijalankan berulang kali (idempoten) dan TIDAK menghapus data pengguna yang sudah ada.

-- 1) Tambah kolom role, status_akun, dinonaktifkan_pada, dan dihapus_pada pada tabel public.pengguna
alter table public.pengguna
  add column if not exists role text not null default 'user',
  add column if not exists status_akun text not null default 'aktif',
  add column if not exists dinonaktifkan_pada timestamptz,
  add column if not exists dihapus_pada timestamptz;

-- Pastikan constraint nilai valid untuk role dan status_akun
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'pengguna_role_check'
  ) then
    alter table public.pengguna
      add constraint pengguna_role_check check (role in ('user', 'admin'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'pengguna_status_akun_check'
  ) then
    alter table public.pengguna
      add constraint pengguna_status_akun_check check (status_akun in ('aktif', 'nonaktif'));
  end if;
end $$;

create index if not exists pengguna_role_idx on public.pengguna (role);
create index if not exists pengguna_status_akun_idx on public.pengguna (status_akun);
create index if not exists pengguna_dibuat_pada_idx on public.pengguna (dibuat_pada desc);

-- 2) Cegah pengguna biasa mengubah role, status_akun, dinonaktifkan_pada, atau dihapus_pada dirinya sendiri
-- Hanya service_role (API Server Admin) atau SQL Editor (current_user postgres) yang boleh mengubah kolom sensitif ini.
create or replace function public.lindungi_kolom_admin_pengguna()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text;
begin
  jwt_role := coalesce(current_setting('request.jwt.claim.role', true), '');

  -- Jika dipanggil dari client authenticated (bukan service_role dan bukan superuser/postgres SQL Editor)
  if jwt_role = 'authenticated' then
    if new.role is distinct from old.role then
      raise exception 'Tidak diizinkan mengubah role akun.';
    end if;
    if new.status_akun is distinct from old.status_akun then
      raise exception 'Tidak diizinkan mengubah status akun.';
    end if;
    if new.dinonaktifkan_pada is distinct from old.dinonaktifkan_pada then
      raise exception 'Tidak diizinkan mengubah waktu penonaktifan akun.';
    end if;
    if new.dihapus_pada is distinct from old.dihapus_pada then
      raise exception 'Tidak diizinkan mengubah status penghapusan akun.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists cek_kolom_admin_pengguna on public.pengguna;
create trigger cek_kolom_admin_pengguna
  before update on public.pengguna
  for each row execute function public.lindungi_kolom_admin_pengguna();

-- 3) Tabel catatan aktivitas Admin
create table if not exists public.aktivitas_admin (
  id              uuid primary key default gen_random_uuid(),
  admin_id        uuid references public.pengguna (id) on delete set null,
  admin_nama      text not null default '',
  admin_email     text not null default '',
  jenis_aktivitas text not null,
  target_id       uuid,
  target_nama     text,
  target_email    text,
  detail          jsonb not null default '{}'::jsonb,
  dibuat_pada     timestamptz not null default now()
);

create index if not exists aktivitas_admin_dibuat_pada_idx on public.aktivitas_admin (dibuat_pada desc);
create index if not exists aktivitas_admin_jenis_idx on public.aktivitas_admin (jenis_aktivitas);

-- RLS ketat: pengguna biasa tidak bisa membaca maupun menulis aktivitas_admin.
-- API Server Admin menggunakan SUPABASE_SERVICE_ROLE_KEY (bypass RLS setelah validasi role di server).
alter table public.aktivitas_admin enable row level security;

drop policy if exists "aktivitas_admin_hanya_admin" on public.aktivitas_admin;
create policy "aktivitas_admin_hanya_admin" on public.aktivitas_admin
  for select using (
    exists (
      select 1 from public.pengguna p
      where p.id = auth.uid()
        and p.role = 'admin'
        and p.status_akun = 'aktif'
        and p.dihapus_pada is null
    )
  );

-- 4) Jadikan akun tertentu sebagai Admin (ganti email sesuai akun Admin kamu lalu jalankan di SQL Editor):
-- update public.pengguna set role = 'admin', status_akun = 'aktif' where email = 'email-admin@contoh.com';
