import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';

export async function GET(request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { adminClient } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const jenis = (searchParams.get('jenis') || '').trim();
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '15', 10) || 15));

    let query = adminClient
      .from('aktivitas_admin')
      .select('*')
      .order('dibuat_pada', { ascending: false })
      .limit(300);

    if (jenis) {
      query = query.eq('jenis_aktivitas', jenis);
    }

    const { data, error } = await query;
    if (error) throw error;

    const filtered = (data || []).filter((item) => {
      if (!q) return true;
      return (
        (item.admin_nama || '').toLowerCase().includes(q) ||
        (item.admin_email || '').toLowerCase().includes(q) ||
        (item.target_nama || '').toLowerCase().includes(q) ||
        (item.target_email || '').toLowerCase().includes(q)
      );
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    return NextResponse.json({
      data: filtered.slice(start, start + limit),
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal memuat log aktivitas admin.', detail: e?.message },
      { status: 500 }
    );
  }
}
