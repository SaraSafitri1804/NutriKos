import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

// Halaman publik yang boleh dibuka tanpa login (termasuk landing page '/').
const RUTE_AKUN = ['/', '/mulai', '/login', '/register', '/lupa-sandi', '/reset-sandi'];

export async function middleware(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next(); // Supabase belum dikonfigurasi (mode pengembangan awal)

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser() memverifikasi token ke server Supabase (lebih aman daripada hanya membaca cookie).
  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  // Bawa cookie sesi yang diperbarui ke respons pengalihan.
  const alihkan = (tujuan) => {
    const res = NextResponse.redirect(tujuan);
    response.cookies.getAll().forEach((c) => {
      res.cookies.set(c.name, c.value, c);
    });
    return res;
  };

  if (path.startsWith('/api/')) {
    const isPublicApi = path === '/api/menu' || path === '/api/cek-supabase' || path === '/api/pengumuman';
    if (!user && !isPublicApi) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });

    // Cek status akun & role admin untuk API (aman jika migrasi belum dijalankan pada API biasa)
    const { data: profil, error: profilErr } = await supabase
      .from('pengguna')
      .select('role, status_akun, dihapus_pada')
      .eq('id', user.id)
      .maybeSingle();

    if (!profilErr && profil && (profil.status_akun === 'nonaktif' || profil.dihapus_pada)) {
      return NextResponse.json(
        { error: 'Akun kamu sedang dinonaktifkan oleh Admin.' },
        { status: 403 }
      );
    }

    if (path.startsWith('/api/admin')) {
      if (profilErr || !profil || profil.role !== 'admin') {
        return NextResponse.json(
          { error: 'Akses ditolak. Endpoint ini khusus untuk Admin.' },
          { status: 403 }
        );
      }
    }

    return response;
  }

  // Jika pengunjung belum login mencoba membuka halaman aplikasi atau admin, arahkan ke login
  if (!user && !RUTE_AKUN.includes(path)) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = '/login';
    tujuan.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return alihkan(tujuan);
  }

  // Jika URL membawa token pemulihan sandi (recovery), bawa langsung ke halaman /reset-sandi
  if ((path === '/' || path === '/mulai') && (request.nextUrl.searchParams.get('type') === 'recovery' || request.nextUrl.searchParams.has('code'))) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = '/reset-sandi';
    return alihkan(tujuan);
  }

  // Validasi status akun & hak akses Admin untuk pengguna yang sudah login
  if (user) {
    const isAdminRoute = path === '/admin' || path.startsWith('/admin/');
    const isLanding = path === '/' || path === '/mulai';
    const isProtectedApp = !RUTE_AKUN.includes(path);

    if (isAdminRoute || isLanding || isProtectedApp) {
      const { data: profil, error: profilErr } = await supabase
        .from('pengguna')
        .select('role, status_akun, dihapus_pada')
        .eq('id', user.id)
        .maybeSingle();

      // Jika akun dinonaktifkan atau dihapus, paksa keluar dan arahkan ke halaman login
      if (!profilErr && profil && (profil.status_akun === 'nonaktif' || profil.dihapus_pada)) {
        await supabase.auth.signOut();
        const tujuan = request.nextUrl.clone();
        tujuan.pathname = '/login';
        tujuan.search = '?status=nonaktif';
        return alihkan(tujuan);
      }

      // Pengguna biasa tidak boleh mengakses /admin atau /admin/*
      if (isAdminRoute && (profilErr || !profil || profil.role !== 'admin')) {
        const tujuan = request.nextUrl.clone();
        tujuan.pathname = '/beranda';
        tujuan.search = '';
        return alihkan(tujuan);
      }

      // Jika pengguna SUDAH login membuka landing page ('/' atau '/mulai'), arahkan sesuai role
      if (isLanding) {
        const tujuan = request.nextUrl.clone();
        tujuan.pathname = !profilErr && profil?.role === 'admin' ? '/admin' : '/beranda';
        tujuan.search = '';
        return alihkan(tujuan);
      }
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|gif|ico)$).*)'],
};
