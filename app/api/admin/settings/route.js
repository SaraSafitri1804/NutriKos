import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { admin, adminClient } = auth;

  try {
    const { data: daftarAdmin, error } = await adminClient
      .from('pengguna')
      .select('id, nama, email, kampus, status_akun, dibuat_pada')
      .eq('role', 'admin')
      .is('dihapus_pada', null)
      .order('dibuat_pada', { ascending: true });

    if (error) throw error;

    return NextResponse.json({
      adminSaatIni: admin,
      daftarAdmin: daftarAdmin || [],
      statusSistem: {
        supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
        serviceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
        geminiKey: Boolean(process.env.GEMINI_API_KEY),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal memuat pengaturan admin.', detail: e?.message },
      { status: 500 }
    );
  }
}
