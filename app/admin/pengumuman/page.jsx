'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Info,
  Lightbulb,
  Megaphone,
  Plus,
  Power,
  PowerOff,
  Trash2,
  X,
} from 'lucide-react';

const TIPE_OPTIONS = [
  { value: 'info', label: 'Informasi', icon: Info, warna: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'tips', label: 'Tips Hemat', icon: Lightbulb, warna: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'peringatan', label: 'Peringatan / Penting', icon: AlertTriangle, warna: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'sukses', label: 'Pengumuman Positif', icon: CheckCircle2, warna: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
];

export default function AdminPengumumanPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Modals
  const [modalTambah, setModalTambah] = useState(false);
  const [modalEdit, setModalEdit] = useState(null);
  const [modalHapus, setModalHapus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const formAwal = {
    judul: '',
    pesan: '',
    tipe: 'info',
    tautan: '',
    aktif: true,
  };
  const [form, setForm] = useState(formAwal);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const muatData = useCallback(async () => {
    setLoading(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/admin/announcements');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat pengumuman.');
      setItems(json.data || []);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatData();
  }, [muatData]);

  const handleSimpan = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      if (!form.judul.trim()) throw new Error('Judul pengumuman wajib diisi.');
      if (!form.pesan.trim()) throw new Error('Pesan pengumuman wajib diisi.');

      const isEdit = Boolean(modalEdit);
      const url = isEdit ? `/api/admin/announcements/${modalEdit.id}` : '/api/admin/announcements';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan pengumuman.');

      showToast(isEdit ? 'Pengumuman berhasil diubah!' : 'Pengumuman baru berhasil disiarkan!');
      setModalTambah(false);
      setModalEdit(null);
      muatData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAktif = async (item) => {
    try {
      const res = await fetch(`/api/admin/announcements/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktif: !item.aktif }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengubah status.');

      showToast(`Pengumuman ${!item.aktif ? 'diaktifkan' : 'dinonaktifkan'}.`);
      muatData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleHapus = async () => {
    if (!modalHapus) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/announcements/${modalHapus.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus pengumuman.');

      showToast('Pengumuman berhasil dihapus.');
      setModalHapus(null);
      muatData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const bukaEdit = (item) => {
    setForm({
      judul: item.judul,
      pesan: item.pesan,
      tipe: item.tipe || 'info',
      tautan: item.tautan || '',
      aktif: item.aktif,
    });
    setFormError('');
    setModalEdit(item);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-white shadow-xl animate-fade-in">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <Megaphone className="h-7 w-7 text-emerald-600" />
            Pengumuman Global
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Siarkan informasi penting, tips gizi hemat, atau pengumuman kampus ke Beranda seluruh mahasiswa.
          </p>
        </div>

        <button
          onClick={() => {
            setForm(formAwal);
            setFormError('');
            setModalTambah(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
        >
          <Plus className="h-4 w-4" />
          Buat Pengumuman Baru
        </button>
      </div>

      {/* Error banner jika migrasi belum dijalankan */}
      {errorBanner && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Tabel database &apos;pengumuman&apos; belum dibuat di Supabase.</p>
            <p className="mt-1 text-amber-800">
              Jalankan file migrasi{' '}
              <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">
                supabase/pengumuman_migration.sql
              </code>{' '}
              di Supabase SQL Editor untuk mengaktifkan fitur pengumuman ini.
            </p>
          </div>
        </div>
      )}

      {/* List Pengumuman */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400 text-sm">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent mr-2" />
          Memuat daftar pengumuman...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <Megaphone className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-3 text-base font-semibold text-gray-700">Belum Ada Pengumuman</h3>
          <p className="mt-1 text-sm text-gray-500">
            Klik tombol &quot;Buat Pengumuman Baru&quot; untuk menyiarkan informasi ke mahasiswa.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const tipeConf = TIPE_OPTIONS.find((t) => t.value === item.tipe) || TIPE_OPTIONS[0];
            const TipeIcon = tipeConf.icon;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  !item.aktif ? 'opacity-60 bg-gray-50/70 border-gray-200' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start gap-4 flex-1">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${tipeConf.warna}`}>
                    <TipeIcon size={20} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-gray-900">{item.judul}</h3>
                      <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${tipeConf.warna}`}>
                        {tipeConf.label}
                      </span>
                      {!item.aktif && (
                        <span className="rounded-md bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                          Nonaktif
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">{item.pesan}</p>
                    {item.tautan && (
                      <p className="text-xs text-emerald-700 flex items-center gap-1 font-semibold pt-1">
                        <ExternalLink size={12} /> Tautan aksi: {item.tautan}
                      </p>
                    )}
                    <p className="text-[11px] text-gray-400 pt-1">
                      Dibuat pada: {item.dibuat_pada ? new Date(item.dibuat_pada).toLocaleString('id-ID') : '-'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end md:self-center border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">
                  <button
                    onClick={() => bukaEdit(item)}
                    title="Edit Pengumuman"
                    className="p-2 rounded-xl text-blue-600 hover:bg-blue-50 transition"
                  >
                    <Edit3 size={17} />
                  </button>
                  <button
                    onClick={() => handleToggleAktif(item)}
                    title={item.aktif ? 'Nonaktifkan Pengumuman' : 'Aktifkan Pengumuman'}
                    className={`p-2 rounded-xl transition ${
                      item.aktif ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'
                    }`}
                  >
                    {item.aktif ? <PowerOff size={17} /> : <Power size={17} />}
                  </button>
                  <button
                    onClick={() => setModalHapus(item)}
                    title="Hapus Pengumuman"
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 transition"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODAL TAMBAH & EDIT ================= */}
      {(modalTambah || modalEdit) && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold text-gray-900">
                {modalEdit ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
              </h2>
              <button
                onClick={() => {
                  setModalTambah(false);
                  setModalEdit(null);
                }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSimpan} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Judul Pengumuman</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Tips Hemat Akhir Bulan dari NutriKos!"
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Pesan Pengumuman</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Tuliskan pesan yang ingin disampaikan ke seluruh mahasiswa..."
                  value={form.pesan}
                  onChange={(e) => setForm({ ...form, pesan: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Tipe Pesan</label>
                  <select
                    value={form.tipe}
                    onChange={(e) => setForm({ ...form, tipe: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    {TIPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Tautan Aksi (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Contoh: /menu atau /bahan-sisa"
                    value={form.tautan}
                    onChange={(e) => setForm({ ...form, tautan: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2 text-xs font-medium text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.aktif}
                  onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
                  className="rounded border-gray-300 accent-emerald-600"
                />
                <span>Aktifkan langsung (akan langsung muncul di Beranda mahasiswa)</span>
              </label>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalTambah(false);
                    setModalEdit(null);
                  }}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : modalEdit ? 'Simpan Perubahan' : 'Siarkan Pengumuman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL HAPUS ================= */}
      {modalHapus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <AlertTriangle className="h-6 w-6" />
              <h3 className="text-base font-bold text-gray-900">Konfirmasi Hapus Pengumuman</h3>
            </div>
            <p className="text-sm text-gray-600">
              Apakah Anda yakin ingin menghapus pengumuman <span className="font-bold">&quot;{modalHapus.judul}&quot;</span>?
            </p>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                disabled={submitting}
                onClick={() => setModalHapus(null)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                disabled={submitting}
                onClick={handleHapus}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {submitting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
