import { NextResponse } from 'next/server';
import { requireAdmin, catatAktivitasAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';

async function hitungAdminAktifLain(adminClient, excludeId) {
  const { count, error } = await adminClient
    .from('pengguna')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'admin')
    .eq('status_akun', 'aktif')
    .is('dihapus_pada', null)
    .neq('id', excludeId);

  if (error) throw error;
  return count || 0;
}

export async function GET(_request, { params }) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { adminClient } = auth;
  const { id } = params;

  try {
    const [pgRes, kosRes, bahanRes, jadwalRes, favRes] = await Promise.all([
      adminClient.from('pengguna').select('*').eq('id', id).maybeSingle(),
      adminClient.from('profil_kos').select('*').eq('pengguna_id', id).maybeSingle(),
      adminClient.from('bahan_sisa').select('id', { count: 'exact', head: true }).eq('pengguna_id', id),
      adminClient.from('jadwal_makan').select('id', { count: 'exact', head: true }).eq('pengguna_id', id),
      adminClient.from('favorit').select('resep_id', { count: 'exact', head: true }).eq('pengguna_id', id),
    ]);

    if (pgRes.error) throw pgRes.error;
    if (!pgRes.data) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        ...pgRes.data,
        profil_kos: kosRes.data || null,
        ringkasan: {
          jumlah_bahan_sisa: bahanRes.count || 0,
          jumlah_jadwal_makan: jadwalRes.count || 0,
          jumlah_favorit: favRes.count || 0,
        },
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal mengambil detail pengguna.', detail: e?.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { admin, adminClient } = auth;
  const { id } = params;

  try {
    const { data: target, error: findErr } = await adminClient
      .from('pengguna')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    const body = await request.json();
    const aksi = body.aksi || 'edit';

    // 1) Nonaktifkan akun
    if (aksi === 'nonaktifkan') {
      if (target.id === admin.id) {
        return NextResponse.json(
          { error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' },
          { status: 400 }
        );
      }
      if (target.role === 'admin') {
        const lain = await hitungAdminAktifLain(adminClient, target.id);
        if (lain < 1) {
          return NextResponse.json(
            { error: 'Tidak dapat menonaktifkan akun Admin terakhir.' },
            { status: 400 }
          );
        }
      }

      const { error: authErr } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: '876000h',
      });
      if (authErr) throw authErr;

      const waktu = new Date().toISOString();
      const { error: updErr } = await adminClient
        .from('pengguna')
        .update({ status_akun: 'nonaktif', dinonaktifkan_pada: waktu })
        .eq('id', id);
      if (updErr) throw updErr;

      await catatAktivitasAdmin(adminClient, {
        admin,
        jenis: 'nonaktifkan_akun',
        targetId: target.id,
        targetNama: target.nama,
        targetEmail: target.email,
        detail: { dinonaktifkan_pada: waktu },
      });

      return NextResponse.json({ message: `Akun ${target.nama || target.email} berhasil dinonaktifkan.` });
    }

    // 2) Aktifkan kembali akun
    if (aksi === 'aktifkan') {
      const { error: authErr } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: 'none',
      });
      if (authErr) throw authErr;

      const { error: updErr } = await adminClient
        .from('pengguna')
        .update({
          status_akun: 'aktif',
          dinonaktifkan_pada: null,
          dihapus_pada: null,
        })
        .eq('id', id);
      if (updErr) throw updErr;

      await catatAktivitasAdmin(adminClient, {
        admin,
        jenis: 'aktifkan_akun',
        targetId: target.id,
        targetNama: target.nama,
        targetEmail: target.email,
      });

      return NextResponse.json({ message: `Akun ${target.nama || target.email} berhasil diaktifkan kembali.` });
    }

    // 2b) Reset kata sandi pengguna langsung oleh Admin
    if (aksi === 'reset_password') {
      const passwordBaru = String(body.password || '').trim();
      if (!passwordBaru || passwordBaru.length < 6) {
        return NextResponse.json({ error: 'Password baru minimal 6 karakter.' }, { status: 400 });
      }

      const { error: authErr } = await adminClient.auth.admin.updateUserById(id, {
        password: passwordBaru,
      });
      if (authErr) throw authErr;

      await catatAktivitasAdmin(adminClient, {
        admin,
        jenis: 'reset_password_pengguna',
        targetId: target.id,
        targetNama: target.nama,
        targetEmail: target.email,
        detail: { keterangan: 'Password diubah langsung oleh Admin' },
      });

      return NextResponse.json({
        message: `Kata sandi akun ${target.nama || target.email} berhasil diubah.`,
      });
    }

    // 3) Edit profil & informasi akun
    const nama = body.nama !== undefined ? String(body.nama).trim() : target.nama;
    const email = body.email !== undefined ? String(body.email).trim().toLowerCase() : target.email;
    const kampus = body.kampus !== undefined ? String(body.kampus).trim() : target.kampus;
    const programStudi =
      body.program_studi !== undefined ? String(body.program_studi).trim() : target.program_studi;
    const semester =
      body.semester !== undefined
        ? body.semester === '' || body.semester === null
          ? null
          : parseInt(body.semester, 10)
        : target.semester;
    const roleBaru = body.role === 'admin' || body.role === 'user' ? body.role : target.role;

    if (!nama) {
      return NextResponse.json({ error: 'Nama lengkap tidak boleh kosong.' }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Format email tidak valid.' }, { status: 400 });
    }

    if (target.role === 'admin' && roleBaru !== 'admin') {
      if (target.id === admin.id) {
        return NextResponse.json(
          { error: 'Anda tidak dapat menurunkan role akun Anda sendiri.' },
          { status: 400 }
        );
      }
      const lain = await hitungAdminAktifLain(adminClient, target.id);
      if (lain < 1) {
        return NextResponse.json(
          { error: 'Tidak dapat mengubah role akun Admin terakhir.' },
          { status: 400 }
        );
      }
    }

    if (email !== target.email) {
      const { error: emailErr } = await adminClient.auth.admin.updateUserById(id, {
        email,
        email_confirm: true,
      });
      if (emailErr) {
        return NextResponse.json({ error: `Gagal memperbarui email: ${emailErr.message}` }, { status: 400 });
      }
    }

    const { error: pgErr } = await adminClient
      .from('pengguna')
      .update({
        nama,
        email,
        kampus: kampus || null,
        program_studi: programStudi || null,
        semester: Number.isFinite(semester) ? semester : null,
        role: roleBaru,
      })
      .eq('id', id);

    if (pgErr) throw pgErr;

    // Update profil_kos jika dikirim
    if (body.profil_kos) {
      const kos = body.profil_kos;
      const toArr = (v) =>
        Array.isArray(v)
          ? v.map((x) => String(x).trim()).filter(Boolean)
          : String(v || '')
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean);

      const { error: kosErr } = await adminClient.from('profil_kos').upsert(
        {
          pengguna_id: id,
          budget_harian: Math.max(5000, parseInt(kos.budget_harian, 10) || 30000),
          alat_masak: toArr(kos.alat_masak),
          alergi_pantangan: toArr(kos.alergi_pantangan),
          jenis_kelamin: kos.jenis_kelamin || 'Perempuan',
          lokasi: String(kos.lokasi || '').trim(),
        },
        { onConflict: 'pengguna_id' }
      );
      if (kosErr) throw kosErr;
    }

    await catatAktivitasAdmin(adminClient, {
      admin,
      jenis: roleBaru !== target.role ? 'ubah_role' : 'edit_pengguna',
      targetId: target.id,
      targetNama: nama,
      targetEmail: email,
      detail: {
        perubahan_role: roleBaru !== target.role ? `${target.role} -> ${roleBaru}` : undefined,
        kampus,
        program_studi: programStudi,
      },
    });

    return NextResponse.json({ message: 'Data pengguna berhasil diperbarui.' });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal memperbarui pengguna.', detail: e?.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;
  const { admin, adminClient } = auth;
  const { id } = params;

  try {
    const { data: target, error: findErr } = await adminClient
      .from('pengguna')
      .select('id, nama, email, role, status_akun')
      .eq('id', id)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    if (target.id === admin.id) {
      return NextResponse.json(
        { error: 'Anda tidak dapat menghapus akun Anda sendiri.' },
        { status: 400 }
      );
    }

    if (target.role === 'admin') {
      const lain = await hitungAdminAktifLain(adminClient, target.id);
      if (lain < 1) {
        return NextResponse.json(
          { error: 'Tidak dapat menghapus akun Admin terakhir.' },
          { status: 400 }
        );
      }
    }

    const { searchParams } = new URL(request.url);
    let permanen = searchParams.get('permanen') === 'true';
    try {
      const body = await request.json();
      if (body?.permanen === true) permanen = true;
    } catch {}

    if (permanen) {
      const { error: delErr } = await adminClient.auth.admin.deleteUser(id);
      if (delErr) throw delErr;
    } else {
      const { error: banErr } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: '876000h',
      });
      if (banErr) throw banErr;

      const waktu = new Date().toISOString();
      const { error: softErr } = await adminClient
        .from('pengguna')
        .update({
          status_akun: 'nonaktif',
          dinonaktifkan_pada: waktu,
          dihapus_pada: waktu,
        })
        .eq('id', id);
      if (softErr) throw softErr;
    }

    await catatAktivitasAdmin(adminClient, {
      admin,
      jenis: 'hapus_akun',
      targetId: permanen ? null : target.id,
      targetNama: target.nama,
      targetEmail: target.email,
      detail: { mode: permanen ? 'permanen' : 'soft_delete' },
    });

    return NextResponse.json({
      message: permanen
        ? `Akun ${target.email} telah dihapus secara permanen.`
        : `Akun ${target.email} telah dinonaktifkan dan diarsipkan (soft delete).`,
    });
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal menghapus akun pengguna.', detail: e?.message },
      { status: 500 }
    );
  }
}
