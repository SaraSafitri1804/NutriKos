import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

/**
 * Memvalidasi apakah pemanggil adalah Admin yang terautentikasi dan aktif.
 * Selalu dipanggil di sisi server pada setiap API route /api/admin/*.
 */
export async function requireAdmin() {
  let sb;
  try {
    sb = supabaseServer();
  } catch (e) {
    return {
      errorResponse: NextResponse.json({ error: e.message }, { status: 500 }),
    };
  }

  const {
    data: { user },
    error: authError,
  } = await sb.auth.getUser();

  if (authError || !user) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' },
        { status: 401 }
      ),
    };
  }

  let adminClient;
  try {
    adminClient = supabaseAdmin();
  } catch (e) {
    return {
      errorResponse: NextResponse.json(
        {
          error:
            'Konfigurasi server admin belum lengkap (SUPABASE_SERVICE_ROLE_KEY belum diatur).',
          code: e.code || 'ADMIN_CONFIG_ERROR',
        },
        { status: 500 }
      ),
    };
  }

  const { data: profil, error: profilError } = await adminClient
    .from('pengguna')
    .select('id, nama, email, role, status_akun, dihapus_pada')
    .eq('id', user.id)
    .maybeSingle();

  if (profilError) {
    return {
      errorResponse: NextResponse.json(
        {
          error:
            'Gagal memverifikasi hak akses Admin. Pastikan migrasi SQL admin sudah dijalankan di Supabase.',
          detail: profilError.message,
        },
        { status: 500 }
      ),
    };
  }

  if (
    !profil ||
    profil.role !== 'admin' ||
    profil.status_akun !== 'aktif' ||
    profil.dihapus_pada
  ) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Akses ditolak. Halaman dan API ini khusus untuk Admin.' },
        { status: 403 }
      ),
    };
  }

  return { admin: profil, adminClient };
}

/**
 * Mencatat aktivitas penting Admin ke tabel aktivitas_admin.
 */
export async function catatAktivitasAdmin(
  adminClient,
  { admin, jenis, targetId = null, targetNama = '', targetEmail = '', detail = {} }
) {
  try {
    await adminClient.from('aktivitas_admin').insert({
      admin_id: admin?.id || null,
      admin_nama: admin?.nama || 'Admin',
      admin_email: admin?.email || '',
      jenis_aktivitas: jenis,
      target_id: targetId,
      target_nama: targetNama || null,
      target_email: targetEmail || null,
      detail,
    });
  } catch (e) {
    console.warn('Gagal mencatat aktivitas admin:', e?.message);
  }
}
