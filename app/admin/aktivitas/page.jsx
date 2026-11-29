'use client';
import { useCallback, useEffect, useState } from 'react';
import { Activity, ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react';

const LABEL_JENIS = {
  tambah_pengguna: { label: 'Tambah Pengguna', cls: 'bg-emerald-100 text-emerald-800' },
  edit_pengguna: { label: 'Edit Pengguna', cls: 'bg-blue-100 text-blue-800' },
  nonaktifkan_akun: { label: 'Nonaktifkan Akun', cls: 'bg-amber-100 text-amber-800' },
  aktifkan_akun: { label: 'Aktifkan Akun', cls: 'bg-emerald-100 text-emerald-700' },
  hapus_akun: { label: 'Hapus Akun', cls: 'bg-red-100 text-red-700' },
  ubah_role: { label: 'Ubah Role', cls: 'bg-purple-100 text-purple-800' },
};

export default function AdminAktivitasPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [jenis, setJenis] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const muat = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (jenis) params.set('jenis', jenis);
      if (q.trim()) params.set('q', q.trim());

      const res = await fetch(`/api/admin/activities?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat aktivitas admin.');
      setItems(json.data || []);
      setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [jenis, q]);

  useEffect(() => {
    muat(1);
  }, [muat]);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama/email admin atau target..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={jenis}
            onChange={(e) => setJenis(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Semua Jenis Aktivitas</option>
            {Object.entries(LABEL_JENIS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => muat(pagination.page)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={14} /> Muat Ulang
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Tabel Log */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Waktu</th>
                <th className="px-4 py-3.5">Admin Pelaku</th>
                <th className="px-4 py-3.5">Jenis Aktivitas</th>
                <th className="px-4 py-3.5">Akun Terdampak</th>
                <th className="px-4 py-3.5">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">
                    Memuat log aktivitas...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">
                    <Activity size={28} className="mx-auto mb-2 text-slate-300" />
                    Belum ada catatan aktivitas yang sesuai.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const info = LABEL_JENIS[item.jenis_aktivitas] || {
                    label: item.jenis_aktivitas,
                    cls: 'bg-slate-100 text-slate-700',
                  };
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(item.dibuat_pada).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{item.admin_nama || 'Admin'}</div>
                        <div className="text-xs text-slate-500">{item.admin_email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${info.cls}`}>
                          {info.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{item.target_nama || '-'}</div>
                        <div className="text-xs text-slate-500">{item.target_email || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">
                        {item.detail && Object.keys(item.detail).length > 0
                          ? JSON.stringify(item.detail)
                          : '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <span>
            Total {pagination.total} catatan · Halaman {pagination.page} dari {pagination.totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => muat(pagination.page - 1)}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => muat(pagination.page + 1)}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
