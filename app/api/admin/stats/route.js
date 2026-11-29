import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';

const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { adminClient } = auth;

  try {
    const [usersRes, actRes] = await Promise.all([
      adminClient
        .from('pengguna')
        .select('id, nama, email, kampus, program_studi, semester, role, status_akun, dibuat_pada, dinonaktifkan_pada, dihapus_pada')
        .order('dibuat_pada', { ascending: false }),
      adminClient
        .from('aktivitas_admin')
        .select('*')
        .order('dibuat_pada', { ascending: false })
        .limit(8),
    ]);

    if (usersRes.error) throw usersRes.error;

    const allRows = usersRes.data || [];
    const activeRows = allRows.filter((u) => !u.dihapus_pada);
    const totalTerdaftar = activeRows.length;
    const totalAktif = activeRows.filter((u) => u.status_akun === 'aktif').length;
    const totalNonaktif = activeRows.filter((u) => u.status_akun === 'nonaktif').length;
    const totalDihapus = allRows.filter((u) => Boolean(u.dihapus_pada)).length;
    const totalAdmin = activeRows.filter((u) => u.role === 'admin' && u.status_akun === 'aktif').length;

    const sekarang = new Date();
    const bulanIni = sekarang.getMonth();
    const tahunIni = sekarang.getFullYear();

    const baruBulanIni = activeRows.filter((u) => {
      if (!u.dibuat_pada) return false;
      const d = new Date(u.dibuat_pada);
      return d.getMonth() === bulanIni && d.getFullYear() === tahunIni;
    }).length;

    // Grafik pertumbuhan 6 bulan terakhir
    const pertumbuhan = [];
    for (let i = 5; i >= 0; i--) {
      const ref = new Date(tahunIni, bulanIni - i, 1);
      const m = ref.getMonth();
      const y = ref.getFullYear();
      const akhirBulan = new Date(y, m + 1, 0, 23, 59, 59, 999);

      const baru = activeRows.filter((u) => {
        if (!u.dibuat_pada) return false;
        const d = new Date(u.dibuat_pada);
        return d.getMonth() === m && d.getFullYear() === y;
      }).length;

      const kumulatif = activeRows.filter((u) => {
        if (!u.dibuat_pada) return false;
        return new Date(u.dibuat_pada) <= akhirBulan;
      }).length;

      pertumbuhan.push({
        label: `${NAMA_BULAN[m]} ${String(y).slice(-2)}`,
        baru,
        kumulatif,
      });
    }

    const daftarKampus = [...new Set(activeRows.map((u) => u.kampus).filter(Boolean))].sort();
    const daftarProdi = [...new Set(activeRows.map((u) => u.program_studi).filter(Boolean))].sort();

    return NextResponse.json({
      statistik: {
        totalTerdaftar,
        totalAktif,
        totalNonaktif,
        totalDihapus,
        totalAdmin,
        baruBulanIni,
      },
      pertumbuhan,
      penggunaTerbaru: activeRows.slice(0, 6),
      aktivitasTerbaru: actRes.error ? [] : actRes.data || [],
      filterOpsi: {
        kampus: daftarKampus,
        prodi: daftarProdi,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal memuat statistik dashboard admin.', detail: e?.message },
      { status: 500 }
    );
  }
}
