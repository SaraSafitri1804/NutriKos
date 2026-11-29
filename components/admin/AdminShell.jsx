'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  X,
  ExternalLink,
} from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useApp } from '@/components/AppProvider';

const MENU_ADMIN = [
  { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/pengguna', label: 'Manajemen Pengguna', Icon: Users },
  { href: '/admin/menu', label: 'Manajemen Resep', Icon: UtensilsCrossed },
  { href: '/admin/pengumuman', label: 'Pengumuman Global', Icon: Megaphone },
  { href: '/admin/aktivitas', label: 'Aktivitas Pengguna', Icon: Activity },
  { href: '/admin/pengaturan', label: 'Pengaturan Admin', Icon: Settings },
];

const JUDUL_HALAMAN = {
  '/admin': 'Dashboard Admin',
  '/admin/pengguna': 'Manajemen Pengguna',
  '/admin/menu': 'Manajemen Resep & Menu Makanan',
  '/admin/pengumuman': 'Pengumuman Global Mahasiswa',
  '/admin/aktivitas': 'Aktivitas Pengguna & Log Admin',
  '/admin/pengaturan': 'Pengaturan Admin',
};

export default function AdminShell({ admin, children }) {
  const path = usePathname();
  const router = useRouter();
  const { reset } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState([]);
  const notifRef = useRef(null);

  // Auto tutup saat navigasi halaman
  useEffect(() => {
    setSidebarOpen(false);
  }, [path]);

  // Handle Escape & body scroll lock
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  }, [sidebarOpen]);

  // Tutup dropdown notifikasi saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Muat notifikasi ringkas aktivitas
  useEffect(() => {
    let aktif = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/activities?limit=5');
        if (!res.ok) return;
        const json = await res.json();
        if (aktif && Array.isArray(json.data)) setNotifItems(json.data);
      } catch {}
    })();
    return () => {
      aktif = false;
    };
  }, [path]);

  const logout = async () => {
    try {
      await supabaseBrowser().auth.signOut();
    } catch {}
    if (reset) reset();
    router.push('/login');
    router.refresh();
  };

  const judul = JUDUL_HALAMAN[path] || 'Dashboard Admin';
  const inisial = (admin?.nama || admin?.email || 'A')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isMenuActive = (href) =>
    href === '/admin' ? path === '/admin' : path === href || path.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* ================= DRAWER SIDEBAR PERSIS SEPERTI MAHASISWA ================= */}
      <div
        className={`fixed inset-0 z-50 transition-all duration-300 ${
          sidebarOpen ? 'visible opacity-100 pointer-events-auto' : 'invisible opacity-0 pointer-events-none'
        }`}
        aria-hidden={!sidebarOpen}
      >
        {/* Backdrop redup blur */}
        <div
          className={`fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity duration-300 ${
            sidebarOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        {/* Panel Drawer Sidebar yang meluncur dari kiri dengan animasi */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 sm:w-80 flex-col overflow-y-auto rounded-r-3xl sm:rounded-r-[2.5rem] bg-brand-dark shadow-2xl transition-transform duration-300 ease-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          role="dialog"
          aria-label="Menu Navigasi Admin NutriKos"
        >
          {/* Tombol Tutup X */}
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu"
            className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>

          {/* Logo Brand NutriKos */}
          <Link
            href="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-6 pb-6 pt-6"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Logo NutriKos"
              className="h-10 w-10 rounded-xl bg-white object-contain p-1 shadow-sm"
            />
            <div>
              <span className="text-2xl font-extrabold tracking-tight text-white leading-none">NutriKos</span>
              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 mt-0.5">
                <ShieldCheck size={13} /> Panel Admin
              </div>
            </div>
          </Link>

          {/* Navigasi Menu */}
          <nav className="flex-1 space-y-1.5 pl-4 pr-0 py-2">
            {MENU_ADMIN.map(({ href, label, Icon }) => {
              const isActive = isMenuActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-l-full py-3 pl-5 pr-4 text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white text-brand-dark shadow-sm font-extrabold'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={19} className={isActive ? 'text-brand-dark' : 'text-white/80'} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Footer Sidebar */}
          <div className="space-y-3 p-5 border-t border-white/10">
            <Link
              href="/beranda"
              onClick={() => setSidebarOpen(false)}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <ExternalLink size={16} />
              <span>Lihat Aplikasi Mahasiswa</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <LogOut size={19} />
              <span>Log Out</span>
            </button>
            <div className="text-center text-[11px] text-white/60">NutriKos v2.0 · Panel Admin</div>
          </div>
        </aside>
      </div>

      {/* ================= HEADER UTAMA ADMIN ================= */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm border border-slate-200 hover:text-brand-dark hover:border-slate-300 transition-colors cursor-pointer"
            aria-label="Buka menu admin"
            title="Buka Menu Admin"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg sm:text-xl font-extrabold text-slate-800">
              {judul}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Tombol Lihat Aplikasi Pengguna */}
          <Link
            href="/beranda"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            title="Buka Aplikasi Mahasiswa"
          >
            <ExternalLink size={13} />
            <span>Web Pengguna</span>
          </Link>

          {/* Notifikasi Admin */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm border border-slate-200 hover:text-brand-dark transition-colors"
              aria-label="Notifikasi aktivitas admin"
            >
              <Bell size={18} />
              {notifItems.length > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-40">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Aktivitas Admin Terbaru
                  </span>
                  <Link
                    href="/admin/aktivitas"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-bold text-emerald-700 hover:underline"
                  >
                    Lihat Semua
                  </Link>
                </div>
                <div className="space-y-2">
                  {notifItems.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">Belum ada aktivitas tercatat.</p>
                  ) : (
                    notifItems.map((n) => (
                      <div key={n.id} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                        <div className="font-bold text-slate-800 capitalize">
                          {n.jenis_aktivitas?.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {n.target_nama || n.target_email || 'Sistem'}
                        </div>
                        <div className="mt-1 text-[10px] text-slate-400">
                          {n.dibuat_pada ? new Date(n.dibuat_pada).toLocaleTimeString('id-ID') : ''}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profil Admin */}
          <div className="flex items-center gap-2 border-l border-slate-200 pl-2.5 sm:pl-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-xs font-extrabold text-white ring-2 ring-emerald-500/30">
              {inisial}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-xs font-extrabold text-slate-800 line-clamp-1">
                {admin?.nama || 'Admin NutriKos'}
              </div>
              <div className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider">
                Administrator
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ================= KONTEN HALAMAN ADMIN (FULL WIDTH & LEGA) ================= */}
      <main className="w-full flex-1 px-4 sm:px-6 md:px-8 xl:px-10 py-6 max-w-7xl mx-auto">
        {children}
      </main>
    </div>
  );
}
