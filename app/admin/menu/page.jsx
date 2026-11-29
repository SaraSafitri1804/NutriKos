'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Flame,
  Plus,
  Power,
  PowerOff,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ALAT_OPTIONS, PANTANGAN_OPTIONS, PANTANGAN_TAG, rupiah } from '@/lib/data';

const SLOT_OPTIONS = [
  { value: 'pagi', label: 'Sarapan' },
  { value: 'siang', label: 'Makan Siang' },
  { value: 'malam', label: 'Makan Malam' },
];

const KAT_OPTIONS = [
  { value: 'karbo', label: 'Karbohidrat' },
  { value: 'protein', label: 'Protein' },
  { value: 'sayur', label: 'Sayuran / Buah' },
  { value: 'bumbu', label: 'Bumbu / Pelengkap' },
];

export default function AdminMenuPage() {
  const [recipes, setRecipes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Filter & Search
  const [q, setQ] = useState('');
  const [slot, setSlot] = useState('');
  const [aktifFilter, setAktifFilter] = useState('');

  // Modals
  const [modalTambah, setModalTambah] = useState(false);
  const [modalEdit, setModalEdit] = useState(null);
  const [modalDetail, setModalDetail] = useState(null);
  const [modalHapus, setModalHapus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form State Template
  const formAwal = {
    nama: '',
    slot: 'siang',
    emoji: '🍽️',
    waktu: 15,
    kalori: 400,
    protein: 15,
    serat: 5,
    karbo: 50,
    alat: ['Kompor'],
    tags: [],
    bahan: [
      { nama: 'Nasi putih', kunci: 'nasi', qty: '1 piring', harga: 1500, kat: 'karbo' },
      { nama: 'Telur ayam', kunci: 'telur', qty: '1 butir', harga: 1800, kat: 'protein' },
    ],
    langkah: ['Tumis bumbu hingga harum.', 'Masukkan bahan utama, masak hingga matang.'],
  };

  const [form, setForm] = useState(formAwal);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const muatData = useCallback(
    async (pageOverride = 1) => {
      setLoading(true);
      setErrorBanner('');
      try {
        const p = new URLSearchParams();
        if (q.trim()) p.set('q', q.trim());
        if (slot) p.set('slot', slot);
        if (aktifFilter !== '') p.set('aktif', aktifFilter);
        p.set('page', String(pageOverride));
        p.set('limit', '12');

        const res = await fetch(`/api/admin/menu?${p.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal memuat resep.');

        setRecipes(json.data || []);
        if (json.meta) setPagination(json.meta);
      } catch (err) {
        setErrorBanner(err.message);
      } finally {
        setLoading(false);
      }
    },
    [q, slot, aktifFilter]
  );

  useEffect(() => {
    muatData(1);
  }, [muatData]);

  // Handle Tambah / Edit Submit
  const handleSimpan = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      if (!form.nama.trim()) throw new Error('Nama resep wajib diisi.');
      if (!form.bahan.length) throw new Error('Minimal tambahkan 1 bahan masakan.');
      if (!form.langkah.length) throw new Error('Minimal tambahkan 1 langkah memasak.');

      const isEdit = Boolean(modalEdit);
      const url = isEdit ? `/api/admin/menu/${modalEdit.id}` : '/api/admin/menu';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan resep.');

      showToast(isEdit ? 'Resep berhasil diperbarui!' : 'Resep baru berhasil ditambahkan!');
      setModalTambah(false);
      setModalEdit(null);
      muatData(pagination.page);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Aktif / Nonaktif
  const handleToggleAktif = async (resep) => {
    try {
      const res = await fetch(`/api/admin/menu/${resep.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktif: !resep.aktif }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengubah status.');

      showToast(`Resep "${resep.nama}" ${!resep.aktif ? 'diaktifkan' : 'dinonaktifkan'}.`);
      muatData(pagination.page);
    } catch (err) {
      alert(err.message);
    }
  };

  // Hapus Resep
  const handleHapus = async () => {
    if (!modalHapus) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/menu/${modalHapus.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus resep.');

      showToast(`Resep "${modalHapus.nama}" berhasil dihapus.`);
      setModalHapus(null);
      muatData(1);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Buka modal edit
  const bukaEdit = (r) => {
    setForm({
      nama: r.nama,
      slot: r.slot,
      emoji: r.emoji || '🍽️',
      waktu: r.waktu || 15,
      kalori: r.kalori || 0,
      protein: r.protein || 0,
      serat: r.serat || 0,
      karbo: r.karbo || 0,
      alat: Array.isArray(r.alat) ? r.alat : [],
      tags: Array.isArray(r.tags) ? r.tags : [],
      bahan: Array.isArray(r.bahan) ? r.bahan : [],
      langkah: Array.isArray(r.langkah) ? r.langkah : [],
    });
    setFormError('');
    setModalEdit(r);
  };

  // Helper Tambah / Ubah Bahan
  const tambahBahanRow = () => {
    setForm((f) => ({
      ...f,
      bahan: [...f.bahan, { nama: '', kunci: '', qty: '1 porsi', harga: 1000, kat: 'sayur' }],
    }));
  };

  const updateBahanRow = (idx, field, val) => {
    setForm((f) => {
      const copy = [...f.bahan];
      copy[idx] = { ...copy[idx], [field]: field === 'harga' ? Number(val) || 0 : val };
      if (field === 'nama' && !copy[idx].kunci) {
        copy[idx].kunci = val.toLowerCase().replace(/[^a-z0-9]/g, '');
      }
      return { ...f, bahan: copy };
    });
  };

  const hapusBahanRow = (idx) => {
    setForm((f) => ({ ...f, bahan: f.bahan.filter((_, i) => i !== idx) }));
  };

  // Helper Tambah / Ubah Langkah
  const tambahLangkahRow = () => {
    setForm((f) => ({ ...f, langkah: [...f.langkah, ''] }));
  };

  const updateLangkahRow = (idx, val) => {
    setForm((f) => {
      const copy = [...f.langkah];
      copy[idx] = val;
      return { ...f, langkah: copy };
    });
  };

  const hapusLangkahRow = (idx) => {
    setForm((f) => ({ ...f, langkah: f.langkah.filter((_, i) => i !== idx) }));
  };

  const hitungTotalBiaya = (bahan) => {
    if (!Array.isArray(bahan)) return 0;
    return bahan.reduce((s, b) => s + (Number(b.harga) || 0), 0);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notifikasi */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-white shadow-xl animate-fade-in">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <UtensilsCrossed className="h-7 w-7 text-emerald-600" />
            Manajemen Resep Makanan
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola katalog resep, bahan, estimasi harga, dan nilai gizi yang tersedia untuk mahasiswa.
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
          Tambah Resep Baru
        </button>
      </div>

      {/* Error Banner jika tabel belum ada */}
      {errorBanner && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Tabel database &apos;menu_resep&apos; belum dibuat atau belum ada data.</p>
            <p className="mt-1 text-amber-800">
              Jalankan file migrasi{' '}
              <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">
                supabase/menu_resep_migration.sql
              </code>{' '}
              di Supabase SQL Editor untuk membuat tabel dan memasukkan 50 resep bawaan.
            </p>
          </div>
        </div>
      )}

      {/* Filter & Pencarian */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari resep makanan..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Slot */}
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Semua Waktu Makan</option>
            <option value="pagi">Sarapan (Pagi)</option>
            <option value="siang">Makan Siang</option>
            <option value="malam">Makan Malam</option>
          </select>

          {/* Filter Status */}
          <select
            value={aktifFilter}
            onChange={(e) => setAktifFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Semua Status</option>
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Grid Resep */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400 text-sm">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent mr-2" />
          Memuat daftar resep...
        </div>
      ) : recipes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <UtensilsCrossed className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-3 text-base font-semibold text-gray-700">Tidak ada resep ditemukan</h3>
          <p className="mt-1 text-sm text-gray-500">
            Coba ubah kata kunci pencarian atau tambah resep baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.map((r) => {
            const biaya = hitungTotalBiaya(r.bahan);
            const labelSlot =
              r.slot === 'pagi' ? 'Sarapan' : r.slot === 'siang' ? 'Makan Siang' : 'Makan Malam';
            const warnaSlot =
              r.slot === 'pagi'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : r.slot === 'siang'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-purple-50 text-purple-700 border-purple-200';

            return (
              <div
                key={r.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                  !r.aktif ? 'opacity-60 bg-gray-50/70 border-gray-200' : 'border-gray-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-2xl shadow-inner flex-shrink-0">
                        {r.emoji || '🍽️'}
                      </span>
                      <div>
                        <h3 className="font-bold text-gray-900 line-clamp-1">{r.nama}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${warnaSlot}`}>
                            {labelSlot}
                          </span>
                          {!r.aktif && (
                            <span className="rounded-md bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-600">
                              Nonaktif
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Info Ringkas */}
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-600 border-t border-b border-gray-100 py-3">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-gray-400" />
                      <span>{r.waktu || 15} Menit</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5 text-amber-500" />
                      <span>{r.kalori || 0} kkal • {r.protein || 0}g protein</span>
                    </div>
                    <div className="col-span-2 flex items-center justify-between text-xs font-medium text-emerald-700 pt-1">
                      <span>Estimasi Bahan:</span>
                      <span className="font-bold text-sm text-emerald-800">{rupiah(biaya)}</span>
                    </div>
                  </div>

                  {/* Bahan Ringkas */}
                  <div className="mt-3">
                    <p className="text-xs text-gray-400">
                      {Array.isArray(r.bahan) ? `${r.bahan.length} Bahan: ` : ''}
                      <span className="text-gray-600">
                        {Array.isArray(r.bahan)
                          ? r.bahan.map((b) => b.nama).slice(0, 3).join(', ') +
                            (r.bahan.length > 3 ? ` +${r.bahan.length - 3} lainnya` : '')
                          : '-'}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Tombol Aksi */}
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setModalDetail(r)}
                      title="Lihat Detail Resep"
                      className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => bukaEdit(r)}
                      title="Edit Resep"
                      className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleToggleAktif(r)}
                      title={r.aktif ? 'Nonaktifkan Resep' : 'Aktifkan Resep'}
                      className={`p-1.5 rounded-lg transition ${
                        r.aktif ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      {r.aktif ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                    </button>
                  </div>

                  <button
                    onClick={() => setModalHapus(r)}
                    title="Hapus Resep"
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
          <span className="text-xs text-gray-500">
            Total {pagination.total} resep (Halaman {pagination.page} dari {pagination.totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => muatData(pagination.page - 1)}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => muatData(pagination.page + 1)}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              Selanjutnya <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL TAMBAH & EDIT ================= */}
      {(modalTambah || modalEdit) && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold text-gray-900">
                {modalEdit ? 'Edit Resep Makanan' : 'Tambah Resep Baru'}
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

            <form onSubmit={handleSimpan} className="flex-1 overflow-y-auto pr-1 py-4 space-y-5">
              {/* Info Dasar */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Emoji</label>
                  <input
                    type="text"
                    value={form.emoji}
                    onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-center text-xl"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Nama Resep</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Nasi Goreng Kampung Telur & Kol"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Waktu Makan (Slot)</label>
                  <select
                    value={form.slot}
                    onChange={(e) => setForm({ ...form, slot: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    {SLOT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Waktu Masak (Menit)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.waktu}
                    onChange={(e) => setForm({ ...form, waktu: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Total Biaya Resep</label>
                  <div className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-sm font-bold text-emerald-800">
                    {rupiah(hitungTotalBiaya(form.bahan))}
                  </div>
                </div>
              </div>

              {/* Nilai Gizi */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Estimasi Nilai Gizi (Per Porsi)</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div>
                    <span className="text-[11px] text-gray-500">Kalori (kkal)</span>
                    <input
                      type="number"
                      value={form.kalori}
                      onChange={(e) => setForm({ ...form, kalori: Number(e.target.value) || 0 })}
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-gray-500">Protein (g)</span>
                    <input
                      type="number"
                      value={form.protein}
                      onChange={(e) => setForm({ ...form, protein: Number(e.target.value) || 0 })}
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-gray-500">Serat (g)</span>
                    <input
                      type="number"
                      value={form.serat}
                      onChange={(e) => setForm({ ...form, serat: Number(e.target.value) || 0 })}
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-gray-500">Karbohidrat (g)</span>
                    <input
                      type="number"
                      value={form.karbo}
                      onChange={(e) => setForm({ ...form, karbo: Number(e.target.value) || 0 })}
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Alat Masak */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Alat Masak yang Dibutuhkan</label>
                <div className="flex flex-wrap gap-2">
                  {ALAT_OPTIONS.map((alat) => {
                    const checked = form.alat.includes(alat);
                    return (
                      <button
                        type="button"
                        key={alat}
                        onClick={() =>
                          setForm({
                            ...form,
                            alat: checked ? form.alat.filter((a) => a !== alat) : [...form.alat, alat],
                          })
                        }
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition border ${
                          checked
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}
                        {alat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bahan-Bahan Masakan */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-gray-700">Daftar Bahan & Estimasi Harga Warung</label>
                  <button
                    type="button"
                    onClick={tambahBahanRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Bahan
                  </button>
                </div>

                <div className="space-y-2">
                  {form.bahan.map((b, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-100 bg-gray-50/70 p-2.5">
                      <input
                        type="text"
                        placeholder="Nama bahan (mis: Telur)"
                        value={b.nama}
                        onChange={(e) => updateBahanRow(idx, 'nama', e.target.value)}
                        className="flex-1 min-w-[130px] rounded-lg border border-gray-200 px-2 py-1 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Qty (mis: 2 butir)"
                        value={b.qty}
                        onChange={(e) => updateBahanRow(idx, 'qty', e.target.value)}
                        className="w-24 rounded-lg border border-gray-200 px-2 py-1 text-xs bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Harga (Rp)"
                        value={b.harga}
                        onChange={(e) => updateBahanRow(idx, 'harga', e.target.value)}
                        className="w-24 rounded-lg border border-gray-200 px-2 py-1 text-xs bg-white"
                      />
                      <select
                        value={b.kat}
                        onChange={(e) => updateBahanRow(idx, 'kat', e.target.value)}
                        className="w-28 rounded-lg border border-gray-200 px-2 py-1 text-xs bg-white"
                      >
                        {KAT_OPTIONS.map((k) => (
                          <option key={k.value} value={k.value}>
                            {k.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => hapusBahanRow(idx)}
                        className="p-1 text-gray-400 hover:text-rose-500 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Langkah Memasak */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-gray-700">Langkah-Langkah Memasak</label>
                  <button
                    type="button"
                    onClick={tambahLangkahRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Langkah
                  </button>
                </div>

                <div className="space-y-2">
                  {form.langkah.map((l, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800 flex-shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        placeholder={`Langkah ke-${idx + 1}...`}
                        value={l}
                        onChange={(e) => updateLangkahRow(idx, e.target.value)}
                        className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => hapusLangkahRow(idx)}
                        className="p-1 text-gray-400 hover:text-rose-500 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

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
                  {submitting ? 'Menyimpan...' : modalEdit ? 'Simpan Perubahan' : 'Tambahkan Resep'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL DETAIL ================= */}
      {modalDetail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-3xl shadow-inner">
                  {modalDetail.emoji || '🍽️'}
                </span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{modalDetail.nama}</h2>
                  <p className="text-xs text-gray-500 capitalize">
                    Slot {modalDetail.slot} • {modalDetail.waktu} Menit Memasak
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalDetail(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Nutrisi */}
              <div className="grid grid-cols-4 gap-2 rounded-xl bg-gray-50 p-3 text-center text-xs">
                <div>
                  <div className="text-gray-400">Kalori</div>
                  <div className="font-bold text-gray-800 mt-0.5">{modalDetail.kalori || 0} kkal</div>
                </div>
                <div>
                  <div className="text-gray-400">Protein</div>
                  <div className="font-bold text-gray-800 mt-0.5">{modalDetail.protein || 0} g</div>
                </div>
                <div>
                  <div className="text-gray-400">Serat</div>
                  <div className="font-bold text-gray-800 mt-0.5">{modalDetail.serat || 0} g</div>
                </div>
                <div>
                  <div className="text-gray-400">Karbo</div>
                  <div className="font-bold text-gray-800 mt-0.5">{modalDetail.karbo || 0} g</div>
                </div>
              </div>

              {/* Bahan */}
              <div>
                <h4 className="text-xs font-bold text-gray-800 mb-2">Bahan-Bahan ({modalDetail.bahan?.length || 0}):</h4>
                <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 text-xs">
                  {modalDetail.bahan?.map((b, i) => (
                    <div key={i} className="flex items-center justify-between p-2">
                      <span className="font-medium text-gray-700">
                        {b.nama} <span className="text-gray-400 font-normal">({b.qty})</span>
                      </span>
                      <span className="font-semibold text-emerald-700">{rupiah(b.harga || 0)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between p-2 bg-emerald-50/50 font-bold text-emerald-800">
                    <span>Total Estimasi Biaya</span>
                    <span>{rupiah(hitungTotalBiaya(modalDetail.bahan))}</span>
                  </div>
                </div>
              </div>

              {/* Langkah */}
              <div>
                <h4 className="text-xs font-bold text-gray-800 mb-2">Langkah Memasak:</h4>
                <ol className="space-y-1.5 text-xs text-gray-600 pl-4 list-decimal">
                  {modalDetail.langkah?.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ol>
              </div>

              {/* Alat */}
              {modalDetail.alat?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-800 mb-1">Alat Masak:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {modalDetail.alat.map((a, i) => (
                      <span key={i} className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL HAPUS ================= */}
      {modalHapus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <AlertTriangle className="h-6 w-6" />
              <h3 className="text-base font-bold text-gray-900">Konfirmasi Hapus Resep</h3>
            </div>
            <p className="text-sm text-gray-600">
              Apakah Anda yakin ingin menghapus resep <span className="font-bold">&quot;{modalHapus.nama}&quot;</span>?
            </p>
            <p className="mt-2 text-xs text-gray-500">
              Tindakan ini akan menghapus resep secara permanen dari katalog resep NutriKos.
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
                {submitting ? 'Menghapus...' : 'Hapus Resep'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
