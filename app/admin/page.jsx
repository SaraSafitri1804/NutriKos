'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  UtensilsCrossed,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const muat = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/stats');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat statistik.');
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 p-5" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 shrink-0 text-amber-600" size={22} />
          <div className="space-y-2">
            <h2 className="text-base font-extrabold">Gagal Memuat Data Dashboard</h2>
            <p className="text-sm">{error}</p>
            <p className="text-xs text-amber-800">
              Pastikan <code className="font-mono font-bold">SUPABASE_SERVICE_ROLE_KEY</code> sudah diisi di environment server dan migrasi{' '}
              <code className="font-mono font-bold">supabase/admin_migration.sql</code> sudah dijalankan di Supabase SQL Editor.
            </p>
            <button
              type="button"
              onClick={muat}
              className="mt-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const s = data?.statistik || {};
  const pertumbuhan = data?.pertumbuhan || [];
  const maxBaru = Math.max(1, ...pertumbuhan.map((p) => p.baru));
  const penggunaTerbaru = data?.penggunaTerbaru || [];
  const aktivitasTerbaru = data?.aktivitasTerbaru || [];

  const cards = [
    {
      label: 'Total Pengguna Terdaftar',
      nilai: s.totalTerdaftar ?? 0,
      ket: `${s.totalAdmin ?? 0} akun Admin`,
      Icon: Users,
      ikonBg: 'bg-emerald-100 text-emerald-700',
    },
    {
      label: 'Pengguna Aktif',
      nilai: s.totalAktif ?? 0,
      ket: 'Dapat mengakses aplikasi',
      Icon: UserCheck,
      ikonBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Akun Dinonaktifkan',
      nilai: s.totalNonaktif ?? 0,
      ket: 'Akses ditangguhkan',
      Icon: UserX,
      ikonBg: 'bg-red-50 text-red-600',
    },
    {
      label: 'Pengguna Baru Bulan Ini',
      nilai: s.baruBulanIni ?? 0,
      ket: 'Pendaftaran bulan berjalan',
      Icon: UserPlus,
      ikonBg: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 Card Statistik */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, nilai, ket, Icon, ikonBg }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-sm transition-shadow"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-800">{nilai}</p>
                <p className="mt-1 text-xs text-slate-500">{ket}</p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ikonBg}`}>
                <Icon size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Grafik Pertumbuhan + Ringkasan Aktivitas */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Grafik Pertumbuhan Pengguna */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <TrendingUp size={18} />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800">
                  Grafik Pertumbuhan Pengguna
                </h2>
                <p className="text-xs text-slate-500">
                  Pendaftaran pengguna baru 6 bulan terakhir (data asli database)
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-end justify-between gap-3 h-52 pt-6">
            {pertumbuhan.map((item) => {
              const tinggiPersen = Math.max(8, Math.round((item.baru / maxBaru) * 100));
              return (
                <div key={item.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="text-xs font-extrabold text-emerald-700">
                    +{item.baru}
                  </div>
                  <div className="w-full max-w-[48px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300 hover:from-emerald-700 hover:to-emerald-500"
                      style={{ height: `${item.baru === 0 ? 6 : tinggiPersen}%` }}
                      title={`${item.label}: +${item.baru} pengguna baru (Total: ${item.kumulatif})`}
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-[11px] font-bold text-slate-700">{item.label}</div>
                    <div className="text-[10px] text-slate-400">Total {item.kumulatif}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Log Aktivitas Terbaru */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-emerald-600" />
              <h2 className="text-base font-extrabold text-slate-800">Aktivitas Admin</h2>
            </div>
            <Link
              href="/admin/aktivitas"
              className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              Semua <ArrowRight size={13} />
            </Link>
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {aktivitasTerbaru.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada catatan aktivitas admin.
              </p>
            ) : (
              aktivitasTerbaru.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      {act.jenis_aktivitas.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(act.dibuat_pada).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                  <div className="mt-1.5 font-bold text-slate-800 truncate">
                    {act.target_nama || act.target_email || '-'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Oleh {act.admin_nama || act.admin_email}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Daftar Pengguna Terbaru */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-extrabold text-slate-800">Pengguna Terbaru</h2>
            <p className="text-xs text-slate-500">Akun yang baru mendaftar di NutriKos</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/menu"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <UtensilsCrossed size={14} /> Kelola Resep Makanan
            </Link>
            <Link
              href="/admin/pengguna"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
            >
              Kelola Pengguna <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                <th className="py-3 pr-4">Nama</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Kampus</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Bergabung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {penggunaTerbaru.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    Belum ada pengguna terdaftar.
                  </td>
                </tr>
              ) : (
                penggunaTerbaru.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-4 font-bold text-slate-800">
                      <div className="flex items-center gap-2">
                        <span>{u.nama || 'Tanpa Nama'}</span>
                        {u.role === 'admin' && (
                          <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Admin
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                    <td className="py-3 pr-4 text-slate-600">{u.kampus || '-'}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.status_akun === 'aktif'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {u.status_akun === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500 text-xs">
                      {u.dibuat_pada ? new Date(u.dibuat_pada).toLocaleDateString('id-ID') : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
