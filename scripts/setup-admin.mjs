// Script setup akun Admin NutriKos
// Jalankan: node scripts/setup-admin.mjs

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://uplijjyxkkdaxgpvtoif.supabase.co';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const ADMIN_EMAIL = 'adminnutrikost@gmail.com';
const ADMIN_PASSWORD = 'Adminnutrikost123.';
const ADMIN_NAMA = 'Admin NutriKos';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  console.log('🚀 Setup Admin NutriKos\n');

  // ── 1. Jalankan SQL Migration ─────────────────────────────────────────────
  console.log('1️⃣  Menjalankan SQL migration...');
  const migrationSQL = readFileSync(
    join(__dirname, '../supabase/admin_migration.sql'),
    'utf-8'
  );

  // Jalankan migration via rpc exec_sql (tersedia di Supabase)
  // Migration via rpc exec_sql (skip — jalankan manual via SQL Editor)
  console.log('   ⚠️  SQL migration harus dijalankan manual di Supabase SQL Editor');
  console.log('      (kolom role & status_akun mungkin belum ada)');

  // ── 3. Cek apakah akun sudah ada ─────────────────────────────────────────
  console.log('\n2️⃣  Mengecek akun yang sudah ada...');
  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  const existing = existingUsers?.users?.find(u => u.email === ADMIN_EMAIL);

  let userId;

  if (existing) {
    console.log(`   ℹ️  Akun ${ADMIN_EMAIL} sudah ada (id: ${existing.id})`);
    userId = existing.id;

    // Update password jika perlu
    const { error: pwErr } = await supabase.auth.admin.updateUserById(userId, {
      password: ADMIN_PASSWORD,
      email_confirm: true,
    });
    if (pwErr) {
      console.log(`   ⚠️  Gagal update password: ${pwErr.message}`);
    } else {
      console.log('   ✅ Password diperbarui');
    }
  } else {
    // ── 4. Buat akun baru ─────────────────────────────────────────────────
    console.log(`\n3️⃣  Membuat akun baru: ${ADMIN_EMAIL}...`);
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { nama: ADMIN_NAMA },
    });

    if (createErr) {
      console.error(`   ❌ Gagal membuat akun: ${createErr.message}`);
      process.exit(1);
    }

    userId = newUser.user.id;
    console.log(`   ✅ Akun dibuat (id: ${userId})`);

    // ── 5. Insert ke tabel pengguna jika belum ada (trigger mungkin sudah handle) ──
    await new Promise(r => setTimeout(r, 1000)); // tunggu trigger

    const { data: existP } = await supabase
      .from('pengguna')
      .select('id')
      .eq('id', userId)
      .single();

    if (!existP) {
      const { error: insErr } = await supabase.from('pengguna').insert({
        id: userId,
        nama: ADMIN_NAMA,
        email: ADMIN_EMAIL,
        role: 'admin',
        status_akun: 'aktif',
      });
      if (insErr) {
        console.log(`   ⚠️  Insert pengguna: ${insErr.message}`);
      } else {
        console.log('   ✅ Profil pengguna dibuat');
      }
    }
  }

  // ── 6. Set role = admin di tabel pengguna ────────────────────────────────
  console.log('\n4️⃣  Set role = admin...');
  const { error: roleErr } = await supabase
    .from('pengguna')
    .update({ role: 'admin', status_akun: 'aktif', dihapus_pada: null })
    .eq('id', userId);

  if (roleErr) {
    console.error(`   ❌ Gagal set role: ${roleErr.message}`);
    console.log('\n   👉 Jalankan SQL ini secara manual di Supabase SQL Editor:');
    console.log(`   UPDATE public.pengguna SET role = 'admin', status_akun = 'aktif' WHERE email = '${ADMIN_EMAIL}';`);
  } else {
    console.log('   ✅ Role admin berhasil di-set!');
  }

  // ── 7. Verifikasi ─────────────────────────────────────────────────────────
  console.log('\n5️⃣  Verifikasi...');
  const { data: check, error: checkErr } = await supabase
    .from('pengguna')
    .select('id, nama, email, role, status_akun')
    .eq('email', ADMIN_EMAIL)
    .single();

  if (checkErr) {
    console.log(`   ⚠️  Tidak bisa verifikasi: ${checkErr.message}`);
  } else {
    console.log('   ✅ Data akun admin:');
    console.log(`      Nama   : ${check.nama}`);
    console.log(`      Email  : ${check.email}`);
    console.log(`      Role   : ${check.role}`);
    console.log(`      Status : ${check.status_akun}`);
  }

  console.log('\n🎉 Selesai! Login ke NutriKos dengan:');
  console.log(`   Email    : ${ADMIN_EMAIL}`);
  console.log(`   Password : ${ADMIN_PASSWORD}`);
  console.log('   URL      : https://nutri-kos.vercel.app/login');
  console.log('   → Akan otomatis diarahkan ke /admin\n');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
