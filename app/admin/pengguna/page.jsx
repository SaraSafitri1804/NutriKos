'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  KeyRound,
  Plus,
  Power,
  PowerOff,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { rupiah } from '@/lib/data';

export default function AdminPenggunaPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filterOpsi, setFilterOpsi] = useState({ kampus: [], prodi: [], semester: [] });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Pencarian & Filter
  const [q, setQ] = useState('');
  const [kampus, setKampus] = useState('');
  const [prodi, setProdi] = useState('');
  const [semester, setSemester] = useState('');
  const [status, setStatus] = useState('semua');

  // Modals
  const [modalTambah, setModalTambah] = useState(false);
  const [modalDetail, setModalDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalEdit, setModalEdit] = useState(null);
  const [modalHapus, setModalHapus] = useState(null);
  const [modalResetPw, setModalResetPw] = useState(null);
  const [pwBaru, setPwBaru] = useState('');
  const [hapusPermanen, setHapusPermanen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form Tambah
  const [tambahForm, setTambahForm] = useState({
    nama: '',
    email: '',
    password: '',
    kampus: '',
    program_studi: '',
    semester: '1',
  });

  // Form Edit
  const [editForm, setEditForm] = useState({
    nama: '',
    email: '',
    kampus: '',
    program_studi: '',
    semester: '',
    role: 'user',
    budget_harian: 30000,
    lokasi: '',
    jenis_kelamin: 'Perempuan',
    alat_masak: '',
    alergi_pantangan: '',
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const buildQueryParams = useCallback(
    (pageOverride) => {
      const p = new URLSearchParams();
      if (q.trim()) p.set('q', q.trim());
      if (kampus) p.set('kampus', kampus);
      if (prodi) p.set('prodi', prodi);
      if (semester) p.set('semester', semester);
      if (status) p.set('status', status);
      if (pageOverride) p.set('page', String(pageOverride));
      p.set('limit', '10');
      return p;
    },
    [q, kampus, prodi, semester, status]
  );

  const muatUsers = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      setErrorBanner('');
      try {
        const params = buildQueryParams(targetPage);
        const res = await fetch(`/api/admin/users?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal memuat daftar pengguna.');
        setUsers(json.data || []);
        setPagination(json.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
        if (json.filterOpsi) setFilterOpsi(json.filterOpsi);
      } catch (e) {
        setErrorBanner(e.message);
      } finally {
        setLoading(false);
      }
    },
    [buildQueryParams]
  );

  useEffect(() => {
    const t = setTimeout(() => muatUsers(1), 200);
    return () => clearTimeout(t);
  }, [muatUsers]);

  // A. Tambah Pengguna
  const submitTambah = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tambahForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menambahkan pengguna.');
      setModalTambah(false);
      setTambahForm({ nama: '', email: '', password: '', kampus: '', program_studi: '', semester: '1' });
      showToast(json.message || 'Pengguna baru berhasil dibuat.');
      muatUsers(1);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // B. Detail Pengguna
  const bukaDetail = async (u) => {
    setModalDetail(u);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`);
      const json = await res.json();
      if (res.ok && json.user) setModalDetail(json.user);
    } catch {}
    setDetailLoading(false);
  };

  // C. Edit Pengguna
  const bukaEdit = (u) => {
    const kos = u.profil_kos || {};
    setFormError('');
    setEditForm({
      nama: u.nama || '',
      email: u.email || '',
      kampus: u.kampus || '',
      program_studi: u.program_studi || '',
      semester: u.semester ? String(u.semester) : '',
      role: u.role || 'user',
      budget_harian: kos.budget_harian ?? 30000,
      lokasi: kos.lokasi || '',
      jenis_kelamin: kos.jenis_kelamin || 'Perempuan',
      alat_masak: Array.isArray(kos.alat_masak) ? kos.alat_masak.join(', ') : '',
      alergi_pantangan: Array.isArray(kos.alergi_pantangan) ? kos.alergi_pantangan.join(', ') : '',
    });
    setModalEdit(u);
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    if (!modalEdit) return;
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${modalEdit.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aksi: 'edit',
          nama: editForm.nama,
          email: editForm.email,
          kampus: editForm.kampus,
          program_studi: editForm.program_studi,
          semester: editForm.semester,
          role: editForm.role,
          profil_kos: {
            budget_harian: editForm.budget_harian,
            lokasi: editForm.lokasi,
            jenis_kelamin: editForm.jenis_kelamin,
            alat_masak: editForm.alat_masak,
            alergi_pantangan: editForm.alergi_pantangan,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memperbarui pengguna.');
      setModalEdit(null);
      showToast(json.message || 'Data pengguna diperbarui.');
      muatUsers(pagination.page);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // D & E. Nonaktifkan / Aktifkan Akun
  const toggleStatusAkun = async (u) => {
    const aksi = u.status_akun === 'aktif' ? 'nonaktifkan' : 'aktifkan';
    setErrorBanner('');
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aksi }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengubah status akun.');
      showToast(json.message);
      muatUsers(pagination.page);
    } catch (e) {
      setErrorBanner(e.message);
    }
  };

  // F. Hapus Pengguna
  const konfirmasiHapus = async () => {
    if (!modalHapus) return;
    setSubmitting(true);
    setFormError('');
    try {
      const res = await fetch(`/api/admin/users/${modalHapus.id}?permanen=${hapusPermanen}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permanen: hapusPermanen }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus akun.');
      setModalHapus(null);
      setHapusPermanen(false);
      showToast(json.message);
      muatUsers(pagination.page);
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const bukaResetPassword = (u) => {
    setModalResetPw(u);
    setPwBaru(`NutriKos${Math.floor(1000 + Math.random() * 9000)}!`);
    setFormError('');
  };

  const simpanResetPassword = async (e) => {
    e.preventDefault();
    if (!modalResetPw) return;
    setSubmitting(true);
    setFormError('');
    try {
      const res = await fetch(`/api/admin/users/${modalResetPw.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aksi: 'reset_password', password: pwBaru }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengubah password.');
      showToast(`Kata sandi akun ${modalResetPw.email} berhasil direset!`);
      setModalResetPw(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // H. Ekspor CSV
  const eksporCsv = () => {
    const params = buildQueryParams();
    params.delete('page');
    params.delete('limit');
    window.location.href = `/api/admin/users/export?${params.toString()}`;
  };

  const resetFilter = () => {
    setQ('');
    setKampus('');
    setProdi('');
    setSemester('');
    setStatus('semua');
  };

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div className="fixed top-20 right-4 z-[70] flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white shadow-xl">
          <CheckCircle2 size={18} className="text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">
            Kelola akun pengguna terdaftar, status aktif/nonaktif, dan profil kos mahasiswa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={eksporCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs cursor-pointer"
          >
            <Download size={15} /> Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setModalTambah(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs cursor-pointer"
          >
            <Plus size={16} /> Tambah Pengguna
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={kampus}
            onChange={(e) => setKampus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Semua Kampus</option>
            {filterOpsi.kampus.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>

          <select
            value={prodi}
            onChange={(e) => setProdi(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Semua Program Studi</option>
            {filterOpsi.prodi.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Semua Semester</option>
            {filterOpsi.semester.map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="semua">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
            <option value="dihapus">Arsip Dihapus</option>
          </select>
        </div>

        {(q || kampus || prodi || semester || status !== 'semua') && (
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-slate-500">Menampilkan {pagination.total} hasil filter</span>
            <button
              type="button"
              onClick={resetFilter}
              className="font-bold text-emerald-700 hover:underline"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      {errorBanner && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          <AlertTriangle size={18} />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Tabel Pengguna */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5 w-12">No</th>
                <th className="px-4 py-3.5">Nama</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Kampus</th>
                <th className="px-4 py-3.5">Program Studi</th>
                <th className="px-4 py-3.5">Semester</th>
                <th className="px-4 py-3.5">Tanggal Bergabung</th>
                <th className="px-4 py-3.5">Status Akun</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-xs text-slate-400">
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-xs text-slate-400">
                    <Users size={28} className="mx-auto mb-2 text-slate-300" />
                    Tidak ada pengguna yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                users.map((u, idx) => {
                  const nomor = (pagination.page - 1) * pagination.limit + idx + 1;
                  const isAktif = u.status_akun === 'aktif' && !u.dihapus_pada;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs font-bold text-slate-500">{nomor}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{u.nama || 'Tanpa Nama'}</div>
                        {u.role === 'admin' && (
                          <span className="mt-0.5 inline-flex rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Admin
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-slate-600">{u.kampus || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{u.program_studi || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{u.semester || '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {u.dibuat_pada ? new Date(u.dibuat_pada).toLocaleDateString('id-ID') : '-'}
                      </td>
                      <td className="px-4 py-3">
                        {u.dihapus_pada ? (
                          <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                            Dihapus
                          </span>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isAktif ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {isAktif ? 'Aktif' : 'Nonaktif'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => bukaDetail(u)}
                            title="Detail Pengguna"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => bukaEdit(u)}
                            title="Edit Pengguna"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => bukaResetPassword(u)}
                            title="Reset Kata Sandi"
                            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          >
                            <KeyRound size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatusAkun(u)}
                            title={isAktif ? 'Nonaktifkan Akun' : 'Aktifkan Kembali Akun'}
                            className={`rounded-lg p-1.5 ${
                              isAktif
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {isAktif ? <PowerOff size={16} /> : <Power size={16} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormError('');
                              setHapusPermanen(false);
                              setModalHapus(u);
                            }}
                            title="Hapus Akun"
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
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
            Total {pagination.total} pengguna · Halaman {pagination.page} dari {pagination.totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => muatUsers(pagination.page - 1)}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => muatUsers(pagination.page + 1)}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL A: TAMBAH PENGGUNA */}
      {modalTambah && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setModalTambah(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-800">Tambah Pengguna Baru</h3>
              <button onClick={() => setModalTambah(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={submitTambah} className="mt-4 space-y-3.5">
              {formError && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{formError}</p>}
              <div>
                <label className="label">Nama Lengkap</label>
                <input
                  required
                  className="input"
                  value={tambahForm.nama}
                  onChange={(e) => setTambahForm({ ...tambahForm, nama: e.target.value })}
                  placeholder="Contoh: Budi Santoso"
                />
              </div>
              <div>
                <label className="label">Email</label>
                <input
                  required
                  type="email"
                  className="input"
                  value={tambahForm.email}
                  onChange={(e) => setTambahForm({ ...tambahForm, email: e.target.value })}
                  placeholder="nama@kampus.ac.id"
                />
              </div>
              <div>
                <label className="label">Password Awal (min. 8 karakter)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  className="input"
                  value={tambahForm.password}
                  onChange={(e) => setTambahForm({ ...tambahForm, password: e.target.value })}
                  placeholder="Minimal 8 karakter"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Kampus</label>
                  <input
                    className="input"
                    value={tambahForm.kampus}
                    onChange={(e) => setTambahForm({ ...tambahForm, kampus: e.target.value })}
                    placeholder="Contoh: UGM"
                  />
                </div>
                <div>
                  <label className="label">Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="14"
                    className="input"
                    value={tambahForm.semester}
                    onChange={(e) => setTambahForm({ ...tambahForm, semester: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label">Program Studi</label>
                <input
                  className="input"
                  value={tambahForm.program_studi}
                  onChange={(e) => setTambahForm({ ...tambahForm, program_studi: e.target.value })}
                  placeholder="Contoh: Teknik Informatika"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setModalTambah(false)} className="btn btn-soft flex-1">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Buat Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL B: DETAIL PENGGUNA */}
      {modalDetail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setModalDetail(null)} />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">Detail Pengguna</h3>
                <p className="text-xs text-slate-500">{modalDetail.email}</p>
              </div>
              <button onClick={() => setModalDetail(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <p className="py-8 text-center text-xs text-slate-400">Memuat detail...</p>
            ) : (
              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Nama</div>
                    <div className="font-bold text-slate-800">{modalDetail.nama || '-'}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Status & Role</div>
                    <div className="font-bold text-emerald-700">
                      {modalDetail.status_akun} · {modalDetail.role}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Kampus</div>
                    <div className="font-bold text-slate-800">{modalDetail.kampus || '-'}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Program Studi / Sem</div>
                    <div className="font-bold text-slate-800">
                      {modalDetail.program_studi || '-'} {modalDetail.semester ? `(Sem ${modalDetail.semester})` : ''}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                    Profil Kos & Preferensi
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500">Budget Harian:</span>{' '}
                      <b className="text-slate-800">
                        {rupiah(modalDetail.profil_kos?.budget_harian ?? 30000)}
                      </b>
                    </div>
                    <div>
                      <span className="text-slate-500">Jenis Kelamin:</span>{' '}
                      <b className="text-slate-800">{modalDetail.profil_kos?.jenis_kelamin || '-'}</b>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500">Lokasi Kos:</span>{' '}
                      <b className="text-slate-800">{modalDetail.profil_kos?.lokasi || '-'}</b>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500">Alat Masak:</span>{' '}
                      <b className="text-slate-800">
                        {modalDetail.profil_kos?.alat_masak?.length
                          ? modalDetail.profil_kos.alat_masak.join(', ')
                          : '-'}
                      </b>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500">Alergi / Pantangan:</span>{' '}
                      <b className="text-slate-800">
                        {modalDetail.profil_kos?.alergi_pantangan?.length
                          ? modalDetail.profil_kos.alergi_pantangan.join(', ')
                          : '-'}
                      </b>
                    </div>
                  </div>
                </div>

                {modalDetail.ringkasan && (
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-emerald-50 p-2.5">
                      <div className="font-extrabold text-emerald-800 text-base">
                        {modalDetail.ringkasan.jumlah_bahan_sisa}
                      </div>
                      <div className="text-emerald-700">Bahan Sisa</div>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-2.5">
                      <div className="font-extrabold text-emerald-800 text-base">
                        {modalDetail.ringkasan.jumlah_jadwal_makan}
                      </div>
                      <div className="text-emerald-700">Jadwal Makan</div>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-2.5">
                      <div className="font-extrabold text-emerald-800 text-base">
                        {modalDetail.ringkasan.jumlah_favorit}
                      </div>
                      <div className="text-emerald-700">Menu Favorit</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL C: EDIT PENGGUNA */}
      {modalEdit && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setModalEdit(null)} />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-800">Edit Pengguna</h3>
              <button onClick={() => setModalEdit(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={submitEdit} className="mt-4 space-y-3.5">
              {formError && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{formError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Nama Lengkap</label>
                  <input
                    required
                    className="input"
                    value={editForm.nama}
                    onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    required
                    type="email"
                    className="input"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Kampus</label>
                  <input
                    className="input"
                    value={editForm.kampus}
                    onChange={(e) => setEditForm({ ...editForm, kampus: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Program Studi</label>
                  <input
                    className="input"
                    value={editForm.program_studi}
                    onChange={(e) => setEditForm({ ...editForm, program_studi: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="14"
                    className="input"
                    value={editForm.semester}
                    onChange={(e) => setEditForm({ ...editForm, semester: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Role Akun</label>
                  <select
                    className="input"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="label">Budget Harian (Rp)</label>
                  <input
                    type="number"
                    min="5000"
                    step="1000"
                    className="input"
                    value={editForm.budget_harian}
                    onChange={(e) => setEditForm({ ...editForm, budget_harian: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Lokasi Kos</label>
                  <input
                    className="input"
                    value={editForm.lokasi}
                    onChange={(e) => setEditForm({ ...editForm, lokasi: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label">Alat Masak (pisahkan dengan koma)</label>
                <input
                  className="input"
                  value={editForm.alat_masak}
                  onChange={(e) => setEditForm({ ...editForm, alat_masak: e.target.value })}
                  placeholder="Rice Cooker, Kompor"
                />
              </div>
              <div>
                <label className="label">Alergi / Pantangan (pisahkan dengan koma)</label>
                <input
                  className="input"
                  value={editForm.alergi_pantangan}
                  onChange={(e) => setEditForm({ ...editForm, alergi_pantangan: e.target.value })}
                  placeholder="Udang, Kacang"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setModalEdit(null)} className="btn btn-soft flex-1">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL F: KONFIRMASI HAPUS PENGGUNA */}
      {modalHapus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setModalHapus(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-center text-lg font-extrabold text-slate-800">Hapus Akun Pengguna?</h3>
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-center text-sm border border-slate-200">
              <div className="font-extrabold text-slate-800">{modalHapus.nama || 'Tanpa Nama'}</div>
              <div className="text-xs text-slate-500">{modalHapus.email}</div>
            </div>
            <p className="mt-3 text-center text-xs text-slate-600 leading-relaxed">
              Peringatan: Penghapusan akun dapat memengaruhi seluruh data terkait milik pengguna ini (profil kos, bahan sisa, jadwal makan, favorit, dan daftar belanja).
            </p>

            <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-red-800 cursor-pointer">
              <input
                type="checkbox"
                checked={hapusPermanen}
                onChange={(e) => setHapusPermanen(e.target.checked)}
                className="mt-0.5 accent-red-600"
              />
              <span>
                <b>Hapus permanen dari database & Supabase Auth</b> (jika tidak dicentang, akun akan dinonaktifkan & diarsipkan secara bertahap / soft delete).
              </span>
            </label>

            {formError && <p className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-700">{formError}</p>}

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setModalHapus(null)}
                className="btn btn-soft flex-1"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={konfirmasiHapus}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? 'Memproses...' : 'Hapus Akun'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Reset Password */}
      {modalResetPw && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setModalResetPw(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <KeyRound size={24} />
            </div>
            <h3 className="text-center text-lg font-extrabold text-slate-800">Reset Kata Sandi Pengguna</h3>
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-center text-sm border border-slate-200">
              <div className="font-extrabold text-slate-800">{modalResetPw.nama || 'Tanpa Nama'}</div>
              <div className="text-xs text-slate-500">{modalResetPw.email}</div>
            </div>

            <form onSubmit={simpanResetPassword} className="mt-4 space-y-3">
              <div>
                <label className="label">Kata Sandi Baru</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={pwBaru}
                    onChange={(e) => setPwBaru(e.target.value)}
                    className="input flex-1 font-mono text-sm"
                    placeholder="Minimal 6 karakter"
                  />
                  <button
                    type="button"
                    onClick={() => setPwBaru(`NutriKos${Math.floor(1000 + Math.random() * 9000)}!`)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    title="Buat kata sandi acak baru"
                  >
                    Acak
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Pengguna bisa langsung masuk menggunakan password ini setelah disimpan.
                </p>
              </div>

              {formError && <p className="rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-700">{formError}</p>}

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalResetPw(null)}
                  className="btn btn-soft flex-1"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
