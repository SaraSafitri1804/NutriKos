'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, Users, AlertCircle } from 'lucide-react';

export default function AdminPengaturanPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/settings');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal memuat pengaturan.');
        setData(json);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-700">
        {error}
      </div>
    );
  }

  const status = data?.statusSistem || {};
  const daftarAdmin = data?.daftarAdmin || [];
  const adminSaatIni = data?.adminSaatIni || {};

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profil Admin Saat Ini */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-800">Akun Admin Aktif</h2>
              <p className="text-xs text-slate-500">Sesi administrator yang sedang masuk</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Nama</dt>
              <dd className="font-bold text-slate-800 mt-0.5">{adminSaatIni.nama || '-'}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="font-bold text-slate-800 mt-0.5 break-all">{adminSaatIni.email}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Role</dt>
              <dd className="mt-0.5">
                <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {adminSaatIni.role}
                </span>
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Status</dt>
              <dd className="mt-0.5 font-bold text-emerald-700">{adminSaatIni.status_akun}</dd>
            </div>
          </dl>
        </section>

        {/* Status Konfigurasi Keamanan Server */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <KeyRound size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-800">Status Konfigurasi Server</h2>
              <p className="text-xs text-slate-500">Kunci rahasia hanya diakses di server API</p>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            {[
              { nama: 'NEXT_PUBLIC_SUPABASE_URL', aktif: status.supabaseUrl },
              { nama: 'SUPABASE_SERVICE_ROLE_KEY (Server Only)', aktif: status.serviceRoleKey },
              { nama: 'GEMINI_API_KEY (AI Rekomendasi)', aktif: status.geminiKey },
            ].map((item) => (
              <div
                key={item.nama}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
              >
                <span className="font-mono text-xs font-semibold text-slate-700">{item.nama}</span>
                {item.aktif ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 size={15} /> Terpasang
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <AlertCircle size={15} /> Belum diisi
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Daftar Seluruh Admin */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <Users size={18} className="text-emerald-600" />
          <h2 className="text-base font-extrabold text-slate-800">
            Daftar Akun Administrator ({daftarAdmin.length})
          </h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="py-3 pr-4">Nama</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Terdaftar Sejak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {daftarAdmin.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-4 font-bold text-slate-800">
                    {a.nama || 'Admin'}
                    {a.id === adminSaatIni.id && (
                      <span className="ml-2 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Anda
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{a.email}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        a.status_akun === 'aktif'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {a.status_akun === 'aktif' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-500">
                    {a.dibuat_pada ? new Date(a.dibuat_pada).toLocaleDateString('id-ID') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
