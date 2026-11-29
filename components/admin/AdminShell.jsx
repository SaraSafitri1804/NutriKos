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

  useEffect(() => {
    setSidebarOpen(false);
  }, [path]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const sidebarBody = (
    <div className="flex h-full flex-col bg-emerald-800 text-white">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-emerald-700/80">
        <Link href="/admin" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="NutriKos"
            className="h-10 w-10 rounded-xl bg-white object-contain p-1 shadow-sm"
          />
          <div>
            <div className="text-lg font-extrabold tracking-tight leading-none">NutriKos</div>
            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-600/80 px-2 py-0.5 text-[10px] font-bold text-emerald-100">
              <ShieldCheck size={11} /> Panel Admin
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-emerald-100 hover:bg-emerald-700"
          aria-label="Tutup menu"
        >
          <X size={20} />
        </button>
      </div>

      {/* Menu Navigasi */}
      <nav className="flex-1 space-y-1.5 px-3 py-5">
        {MENU_ADMIN.map(({ href, label, Icon }) => {
          const aktif = isMenuActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                aktif
                  ? 'bg-white text-emerald-800 shadow-sm font-bold'
                  : 'text-emerald-100 hover:bg-emerald-700/70 hover:text-white'
              }`}
            >
              <Icon size={18} className={aktif ? 'text-emerald-600' : 'text-emerald-200'} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Sidebar */}
      <div className="border-t border-emerald-700/80 p-4 space-y-2">
        <Link
          href="/beranda"
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-700/70 hover:text-white transition-colors"
        >
          <ExternalLink size={16} />
          <span>Lihat Aplikasi Pengguna</span>
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-red-500/20 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 shadow-xl">
        {sidebarBody}
      </aside>

      {/* Drawer Sidebar Mobile/Tablet */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Header Admin */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu admin"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg sm:text-xl font-extrabold text-slate-800">
                {judul}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifikasi Admin */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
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
                      Lihat semua
                    </Link>
                  </div>
                  {notifItems.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Belum ada catatan aktivitas admin.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifItems.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl bg-slate-50 p-2.5 text-xs border border-slate-100"
                        >
                          <div className="font-bold text-slate-800">
                            {n.jenis_aktivitas.replace(/_/g, ' ')}
                          </div>
                          <div className="text-slate-600 mt-0.5 truncate">
                            {n.target_nama || n.target_email || '-'}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            Oleh {n.admin_nama || n.admin_email} ·{' '}
                            {new Date(n.dibuat_pada).toLocaleString('id-ID')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profil Admin */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-xs font-extrabold text-white">
                {inisial}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-extrabold text-slate-800 max-w-[140px] truncate">
                  {admin?.nama || 'Administrator'}
                </div>
                <div className="text-[10px] font-bold text-emerald-700">Admin NutriKos</div>
              </div>
            </div>
          </div>
        </header>

        {/* Konten Halaman */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
