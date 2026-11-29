import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';

function csvCell(val) {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET(request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { adminClient } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const kampus = (searchParams.get('kampus') || '').trim();
    const prodi = (searchParams.get('prodi') || '').trim();
    const semester = (searchParams.get('semester') || '').trim();
    const status = (searchParams.get('status') || 'semua').trim();

    const [usersRes, kosRes] = await Promise.all([
      adminClient
        .from('pengguna')
        .select('id, nama, email, kampus, program_studi, semester, role, status_akun, dibuat_pada, dihapus_pada')
        .order('dibuat_pada', { ascending: false }),
      adminClient
        .from('profil_kos')
        .select('pengguna_id, budget_harian, alat_masak, alergi_pantangan, jenis_kelamin, lokasi'),
    ]);

    if (usersRes.error) throw usersRes.error;

    const kosMap = new Map((kosRes.data || []).map((k) => [k.pengguna_id, k]));

    const filtered = (usersRes.data || []).filter((u) => {
      if (status === 'dihapus') {
        if (!u.dihapus_pada) return false;
      } else {
        if (u.dihapus_pada) return false;
        if (status === 'aktif' && u.status_akun !== 'aktif') return false;
        if (status === 'nonaktif' && u.status_akun !== 'nonaktif') return false;
      }
      if (q && !(u.nama || '').toLowerCase().includes(q) && !(u.email || '').toLowerCase().includes(q)) {
        return false;
      }
      if (kampus && u.kampus !== kampus) return false;
      if (prodi && u.program_studi !== prodi) return false;
      if (semester && String(u.semester || '') !== semester) return false;
      return true;
    });

    const header = [
      'No',
      'Nama',
      'Email',
      'Kampus',
      'Program Studi',
      'Semester',
      'Role',
      'Status Akun',
      'Budget Harian (Rp)',
      'Lokasi Kos',
      'Alat Masak',
      'Alergi/Pantangan',
      'Tanggal Bergabung',
    ];

    const rows = filtered.map((u, i) => {
      const kos = kosMap.get(u.id) || {};
      return [
        i + 1,
        u.nama || '',
        u.email || '',
        u.kampus || '',
        u.program_studi || '',
        u.semester || '',
        u.role || 'user',
        u.dihapus_pada ? 'Dihapus (Arsip)' : u.status_akun || 'aktif',
        kos.budget_harian ?? '',
        kos.lokasi || '',
        (kos.alat_masak || []).join('; '),
        (kos.alergi_pantangan || []).join('; '),
        u.dibuat_pada ? new Date(u.dibuat_pada).toISOString().slice(0, 10) : '',
      ]
        .map(csvCell)
        .join(',');
    });

    const csv = '\uFEFF' + [header.map(csvCell).join(','), ...rows].join('\r\n');

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="pengguna-nutrikos-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal mengekspor data pengguna.', detail: e?.message },
      { status: 500 }
    );
  }
}
