# 📑 LAMPIRAN PENGEMBANGAN FITUR: DASHBOARD ADMIN & PANEL MANAJEMEN NUTRIKOS

> **Dokumen Spesifikasi Teknis & Narasi Pengembangan Fitur untuk Proposal / Laporan Proyek NutriKos**  
> *Karya Lomba SEVENT X National Competition — Kategori Software Development*  
> *Tema: Developing Sustainable Tech Solutions for Society*

---

## 1. Latar Belakang & Urgensi Penambahan Fitur

Pada tahap implementasi awal, NutriKos berfokus pada pengalaman pengguna akhir (*client-side application*) bagi mahasiswa perantau dalam merencanakan menu makan sehat dan hemat. Namun, untuk mewujudkan platform teknologi yang berkelanjutan (*sustainable*), terpercaya, dan siap diskalakan (*production-ready*), keberadaan **Dashboard Admin** menjadi komponen krusial yang tidak dapat dipisahkan.

Penambahan modul Dashboard Admin ini dilandasi oleh kebutuhan:
1. **Tata Kelola Akun & Keamanan Data Mahasiswa:** Memerlukan mekanisme pengawasan terpusat terhadap akun terdaftar, pencegahan penyalahgunaan akun, serta penanganan masalah autentikasi (seperti lupa sandi) secara langsung dan aman.
2. **Fleksibilitas Katalog Resep Makanan Lokal:** Makanan dan harga bahan warung bersifat dinamis. Admin memerlukan antarmuka (*Content Management System / CMS*) untuk menambah, mengedit bahan, memperbarui estimasi harga warung, serta menyesuaikan nilai gizi resep tanpa harus mengubah dan melakukan *deploy* ulang kode sumber (*hardcoded*).
3. **Komunikasi & Kampanye Edukasi Gizi:** Kebutuhan menyiarkan informasi terpusat (pengumuman, tips hemat akhir bulan, dan kampanye pola makan bergizi) langsung ke layar Beranda mahasiswa secara *real-time*.
4. **Audit & Akuntabilitas Sistem:** Memastikan setiap tindakan administratif tercatat dalam riwayat (*audit trail*) yang transparan dan dapat dipertanggungjawabkan.

---

## 2. Arsitektur Keamanan & Role-Based Access Control (RBAC)

Keamanan merupakan prioritas utama dalam perancangan Dashboard Admin NutriKos. Sistem menerapkan prinsip *Defense-in-Depth* (pertahanan berlapis) berbasis server:

```
[ Pengunjung / Mahasiswa ]            [ Akun Administrator ]
          │                                     │
          ▼                                     ▼
 ┌─────────────────────────────────────────────────────────────┐
 │                Next.js Edge Middleware                      │
 │  - Verifikasi token JWT via Supabase Auth                   │
 │  - Pengecekan status akun: Aktif vs Nonaktif (Suspended)    │
 │  - Pemblokiran akses rute /admin/* dan /api/admin/*         │
 └──────────────────────────────┬──────────────────────────────┘
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
      [ Rute Mahasiswa ]               [ Server-Side API Admin ]
   - /beranda, /menu, dsb.             - requireAdmin() server guard
   - Anon Key (Terbatas RLS)           - SUPABASE_SERVICE_ROLE_KEY
                                       - Bypass RLS secara terkontrol
                                       - Pencatatan otomatis ke aktivitas_admin
```

### Prinsip Keamanan yang Diterapkan:
1. **Server-Side Authorization (Tanpa Kompromi di Frontend):** Validasi hak akses Admin **tidak pernah** hanya mengandalkan kondisi tampilan (*rendering*) di browser. Setiap panggilan ke halaman `/admin/*` maupun API `/api/admin/*` diverifikasi langsung di server melalui fungsi pengawal `requireAdmin()`.
2. **Perlindungan `SUPABASE_SERVICE_ROLE_KEY`:** Kunci administratif tertinggi ini hanya diakses di lingkungan server Node.js dan tidak pernah diekspos ke browser atau kode *client*.
3. **Database Trigger Protection:** Kolom sensitif pada tabel `pengguna` (`role`, `status_akun`, `dinonaktifkan_pada`, `dihapus_pada`) dilindungi oleh *trigger* fungsi PostgreSQL `lindungi_kolom_admin_pengguna()`. Pengguna biasa tidak dapat memanipulasi *role*-nya sendiri menjadi admin melalui REST API klien.
4. **Perlindungan Akun Admin Terakhir:** Sistem secara cerdas memblokir upaya penonaktifan atau penurunan *role* pada akun Admin terakhir yang aktif untuk mencegah penguncian sistem (*system lockout*).

---

## 3. Rincian Fitur Dashboard Admin

Modul Dashboard Admin NutriKos menyediakan 6 sub-sistem utama:

### 3.1. Dashboard Ringkasan Statistik Realtime (`/admin`)
* **Metrik Utama:**
  - *Total Pengguna Terdaftar:* Menghitung seluruh mahasiswa yang telah bergabung.
  - *Pengguna Aktif:* Mahasiswa yang akunnya berstatus aktif dan dapat mengakses layanan.
  - *Akun Dinonaktifkan:* Akun yang sedang ditangguhkan sementara.
  - *Pengguna Baru Bulan Ini:* Pertumbuhan akuisisi pengguna pada bulan berjalan.
* **Grafik Pertumbuhan Pengguna (6 Bulan Terakhir):** Visualisasi tren pendaftaran pengguna berbasis data asli dari database Supabase (bukan angka *dummy*).
* **Tabel Pengguna Terbaru & Ringkasan Aktivitas Admin:** Memberikan visibilitas langsung terhadap aktivitas mutakhir platform.

### 3.2. Manajemen Pengguna Terpadu (`/admin/pengguna`)
* **Tabel Interaktif Multi-Filter:**
  - Pencarian cepat berdasarkan nama lengkap atau alamat email.
  - Filter bertingkat berdasarkan asal Kampus, Program Studi, Semester (1–8), dan Status Akun (*Aktif, Nonaktif, Diarsipkan*).
  - Paginasi data yang rapi dan responsif.
* **Detail Komprehensif Mahasiswa (Modal Profil Kos):**
  - Melihat data akademik lengkap.
  - Meninjau profil kos: besaran bujet harian makan (Rp), daftar alat masak yang dimiliki (kompor, rice cooker, dsb.), riwayat alergi / pantangan makanan, serta kota lokasi kos.
  - Meninjau metrik penggunaan: jumlah stok bahan sisa di kulkas, jumlah jadwal makan yang tersimpan, dan menu favorit.
* **Fitur Penambahan & Edit Pengguna:**
  - Admin dapat mendaftarkan akun baru secara langsung melalui integrasi Supabase Auth Admin API.
  - Mengoreksi kesalahan data profil mahasiswa jika diperlukan.
* **Penonaktifan Akun (Suspend / Ban):**
  - Menonaktifkan akun pelanggar. Sesi mahasiswa seketika dicabut (*token invalidated*) dan diarahkan ke halaman login dengan notifikasi penonaktifan resmi.
* **Reset Kata Sandi Pengguna Langsung:**
  - Fitur pemulihan cepat ketika mahasiswa kehilangan akses. Admin dapat memasukkan sandi baru atau membuat sandi acak aman dalam sekali klik.
* **Penghapusan Akun Bertahap & Permanen:**
  - *Soft Delete:* Mengarsipkan akun tanpa menghapus jejak riwayat konsumsi.
  - *Permanent Delete:* Menghapus menyeluruh dari Supabase Auth dan tabel relasional sesuai kepatuhan retensi data.
* **Ekspor Data ke CSV:** Mengunduh rekapitulasi data mahasiswa terfilter untuk keperluan pelaporan kegiatan kampus.

### 3.3. Manajemen Katalog Resep Makanan (`/admin/menu`)
* **Katalog Dinamis Tanpa Utak-Atik Koding:**
  - Menampilkan seluruh katalog resep dengan filter waktu makan (*Sarapan, Makan Siang, Makan Malam*) dan pencarian nama masakan.
* **Formulir Tambah & Edit Resep Interaktif:**
  - *Informasi Utama:* Nama resep, slot makan, emoji representatif, waktu memasak (menit).
  - *Kalkulasi Gizi:* Kalori (kkal), Protein (g), Serat (g), Karbohidrat (g).
  - *Alat Masak & Tag Pantangan:* Checklist alat masak kos dan deteksi pantangan alergi (telur, seafood, susu, kacang).
  - *Daftar Bahan & Estimasi Harga Warung Dinamis:* Baris bahan fleksibel (tambah/hapus) dengan kuantitas, kategori (*karbo, protein, sayur, bumbu*), dan harga satuan yang otomatis menghitung total estimasi biaya masakan secara langsung.
  - *Langkah Memasak Berurutan:* Input instruksi memasak langkah demi langkah yang rapi.
* **Sinkronisasi Otomatis:** Resep yang dibuat atau diperbarui Admin otomatis tersedia pada algoritma rekomendasi menu harian dan mingguan seluruh mahasiswa.

### 3.4. Pengumuman Global ke Beranda Mahasiswa (`/admin/pengumuman`)
* Menyebarkan pesan, peringatan, atau tips hemat gizi yang langsung tampil sebagai **Banner Atas** di Beranda (`/beranda`) mahasiswa.
* Mendukung 4 kategori visual: *Informasi (Biru), Tips Hemat (Kuning/Amber), Peringatan Penting (Merah), dan Pengumuman Positif (Hijau)*.
* Menyertakan tombol tautan aksi instan (misal mengarahkan langsung ke fitur `/bahan-sisa` atau `/menu`).

### 3.5. Audit Trail & Log Aktivitas Admin (`/admin/aktivitas`)
* Rekam jejak kronologis yang mencatat:
  - Waktu pelaksanaan tindakan (*timestamp*).
  - Identitas Admin pelaksana (nama dan email).
  - Jenis aktivitas (*tambah_resep, edit_pengguna, nonaktifkan_akun, reset_password_pengguna, tambah_pengumuman, dll.*).
  - Objek atau akun mahasiswa yang terdampak.
* Menjamin transparansi dan kepatuhan tata kelola data digital.

### 3.6. Navigasi Dua Arah & Desain Responsif
* **Sidebar Drawer Khas NutriKos:** Mengadopsi bahasa visual NutriKos dengan latar *brand navy* (`bg-brand-dark`), sudut kanan membulat anggun (`rounded-r-3xl`), dan tab aktif bergaya *rounded-l-full pill*.
* **Bebas Kramping di Layar Desktop:** Berbentuk drawer fleksibel yang dapat dibuka-tutup lewat tombol menu header sehingga tabel data di layar komputer tetap mendapatkan ruang horizontal penuh (*full width*).
* **Pintasan Cepat:** Tombol hijau *"Dashboard Admin"* otomatis terpasang di Header dan Sidebar mahasiswa khusus saat akun Administrator sedang masuk.

---

## 4. Spesifikasi Skema Database Baru (Supabase PostgreSQL)

Pengembangan ini menambahkan 3 tabel baru dan menyempurnakan tabel pengguna:

### 1. Perubahan Tabel `public.pengguna`
```sql
ALTER TABLE public.pengguna
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  ADD COLUMN IF NOT EXISTS status_akun TEXT NOT NULL DEFAULT 'aktif' CHECK (status_akun IN ('aktif', 'nonaktif')),
  ADD COLUMN IF NOT EXISTS dinonaktifkan_pada TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dihapus_pada TIMESTAMPTZ;
```

### 2. Tabel Log Aktivitas Admin (`public.aktivitas_admin`)
```sql
CREATE TABLE public.aktivitas_admin (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id        UUID REFERENCES public.pengguna(id) ON DELETE SET NULL,
  admin_nama      TEXT NOT NULL DEFAULT '',
  admin_email     TEXT NOT NULL DEFAULT '',
  jenis_aktivitas TEXT NOT NULL,
  target_id       TEXT,
  target_nama     TEXT,
  target_email    TEXT,
  detail          JSONB NOT NULL DEFAULT '{}'::jsonb,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3. Tabel Katalog Resep Dinamis (`public.menu_resep`)
```sql
CREATE TABLE public.menu_resep (
  id              TEXT PRIMARY KEY,
  nama            TEXT NOT NULL,
  slot            TEXT NOT NULL CHECK (slot IN ('pagi', 'siang', 'malam')),
  emoji           TEXT NOT NULL DEFAULT '🍽️',
  waktu           INTEGER NOT NULL DEFAULT 15,
  alat            TEXT[] NOT NULL DEFAULT '{}',
  tags            TEXT[] NOT NULL DEFAULT '{}',
  kalori          INTEGER NOT NULL DEFAULT 0,
  protein         INTEGER NOT NULL DEFAULT 0,
  serat           INTEGER NOT NULL DEFAULT 0,
  karbo           INTEGER NOT NULL DEFAULT 0,
  bahan           JSONB NOT NULL DEFAULT '[]'::jsonb,
  langkah         TEXT[] NOT NULL DEFAULT '{}',
  aktif           BOOLEAN NOT NULL DEFAULT true,
  dibuat_oleh     UUID REFERENCES public.pengguna(id) ON DELETE SET NULL,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 4. Tabel Pengumuman Global (`public.pengumuman`)
```sql
CREATE TABLE public.pengumuman (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  judul           TEXT NOT NULL,
  pesan           TEXT NOT NULL,
  tipe            TEXT NOT NULL DEFAULT 'info' CHECK (tipe IN ('info', 'peringatan', 'tips', 'sukses')),
  tautan          TEXT,
  aktif           BOOLEAN NOT NULL DEFAULT true,
  dibuat_oleh     UUID REFERENCES public.pengguna(id) ON DELETE SET NULL,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 5. Nilai Tambah & Keunggulan bagi Juri Kompetisi

Implementasi Dashboard Admin ini memberikan nilai diferensiasi tinggi bagi NutriKos dalam kompetisi teknologi:
1. **Bukan Sekadar Purwarupa Tampilan (Bukan Dummy):** Seluruh statistik, grafik 6 bulan, penonaktifan akun, dan pembuatan resep terintegrasi nyata dengan backend Next.js API Routes dan database Supabase PostgreSQL.
2. **Kesiapan Menuju Skala Produksi (*Scalability*):** Aplikasi tidak lagi bergantung pada data statis yang ditanam di kode (*hardcoded*). Pengelola dapat memperkaya konten resep lokal di berbagai kota kampus dengan cepat.
3. **Standar Keamanan Industri:** Menerapkan pemisahan hak akses berbasis peran (RBAC), perlindungan RLS, enkripsi *session cookie*, dan pencegahan eksploitasi di tingkat basis data.
4. **Desain Terpadu & Human-Centered:** Mempertahankan keindahan estetika *mobile-first* yang intuitif, ramah pengguna, dan responsif di segala ukuran gawai.

---
*Dokumentasi ini disusun oleh Tim Pengembang NutriKos sebagai bahan pelengkap proposal inovasi teknologi berdaya guna dan berkelanjutan.*
