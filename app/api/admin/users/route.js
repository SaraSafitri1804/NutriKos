import { NextResponse } from 'next/server';
import { requireAdmin, catatAktivitasAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';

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
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10));

    const [usersRes, kosRes] = await Promise.all([
      adminClient
        .from('pengguna')
        .select('id, nama, email, kampus, program_studi, semester, avatar, role, status_akun, dibuat_pada, dinonaktifkan_pada, dihapus_pada')
        .order('dibuat_pada', { ascending: false }),
      adminClient
        .from('profil_kos')
        .select('pengguna_id, budget_harian, alat_masak, alergi_pantangan, jenis_kelamin, lokasi'),
    ]);

    if (usersRes.error) throw usersRes.error;

    const kosMap = new Map();
    for (const k of kosRes.data || []) {
      kosMap.set(k.pengguna_id, k);
    }

    const semua = (usersRes.data || []).map((u) => ({
      ...u,
      profil_kos: kosMap.get(u.id) || null,
    }));

    // Opsi filter dari pengguna yang belum di-soft-delete
    const nonDeleted = semua.filter((u) => !u.dihapus_pada);
    const filterOpsi = {
      kampus: [...new Set(nonDeleted.map((u) => u.kampus).filter(Boolean))].sort(),
      prodi: [...new Set(nonDeleted.map((u) => u.program_studi).filter(Boolean))].sort(),
      semester: [...new Set(nonDeleted.map((u) => u.semester).filter((v) => v !== null && v !== undefined))].sort(
        (a, b) => Number(a) - Number(b)
      ),
    };

    const filtered = semua.filter((u) => {
      if (status === 'dihapus') {
        if (!u.dihapus_pada) return false;
      } else {
        if (u.dihapus_pada) return false;
        if (status === 'aktif' && u.status_akun !== 'aktif') return false;
        if (status === 'nonaktif' && u.status_akun !== 'nonaktif') return false;
      }

      if (q) {
        const matchNama = (u.nama || '').toLowerCase().includes(q);
        const matchEmail = (u.email || '').toLowerCase().includes(q);
        if (!matchNama && !matchEmail) return false;
      }

      if (kampus && u.kampus !== kampus) return false;
      if (prodi && u.program_studi !== prodi) return false;
      if (semester && String(u.semester || '') !== semester) return false;

      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const data = filtered.slice(start, start + limit);

    return NextResponse.json({
      data,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
      filterOpsi,
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal mengambil daftar pengguna.', detail: e?.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { admin, adminClient } = auth;

  try {
    const body = await request.json();
    const nama = String(body.nama || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const kampus = String(body.kampus || '').trim();
    const programStudi = String(body.program_studi || '').trim();
    const semesterNum = body.semester ? parseInt(body.semester, 10) : null;

    if (!nama) {
      return NextResponse.json({ error: 'Nama lengkap wajib diisi.' }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Format email tidak valid.' }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password awal minimal 8 karakter.' }, { status: 400 });
    }

    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        nama,
        kampus,
        program_studi: programStudi,
        semester: semesterNum ? String(semesterNum) : '',
      },
    });

    if (createErr) {
      const msg = /already/i.test(createErr.message)
        ? 'Email ini sudah terdaftar di NutriKos.'
        : createErr.message;
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const newUserId = created.user.id;

    // Pastikan data di tabel public.pengguna & profil_kos lengkap dan sinkron
    const { error: upsertErr } = await adminClient.from('pengguna').upsert(
      {
        id: newUserId,
        nama,
        email,
        kampus: kampus || null,
        program_studi: programStudi || null,
        semester: Number.isFinite(semesterNum) ? semesterNum : null,
        role: 'user',
        status_akun: 'aktif',
      },
      { onConflict: 'id' }
    );

    if (upsertErr) throw upsertErr;

    await adminClient.from('profil_kos').upsert(
      {
        pengguna_id: newUserId,
        alat_masak: [],
        alergi_pantangan: [],
        lokasi: '',
      },
      { onConflict: 'pengguna_id' }
    );

    await catatAktivitasAdmin(adminClient, {
      admin,
      jenis: 'tambah_pengguna',
      targetId: newUserId,
      targetNama: nama,
      targetEmail: email,
      detail: { kampus, program_studi: programStudi, semester: semesterNum },
    });

    return NextResponse.json(
      {
        message: 'Akun pengguna baru berhasil dibuat.',
        user: {
          id: newUserId,
          nama,
          email,
          kampus,
          program_studi: programStudi,
          semester: semesterNum,
          role: 'user',
          status_akun: 'aktif',
        },
      },
      { status: 201 }
    );
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal menambahkan pengguna baru.', detail: e?.message },
      { status: 500 }
    );
  }
}
