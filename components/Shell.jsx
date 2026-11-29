'use client';
import { usePathname } from 'next/navigation';
import Header from './Header';
import BottomNav from './BottomNav';
import Sidebar from './Sidebar';
import ChatAI from './ChatAI';
import SesiSync from './SesiSync';
import SinkronData from './SinkronData';

// Halaman perkenalan dan halaman akun (login, daftar, dst.) tampil tanpa sidebar, header, dan chatbot.
export const RUTE_AKUN = ['/', '/mulai', '/login', '/register', '/lupa-sandi', '/reset-sandi'];

export default function Shell({ children }) {
  const path = usePathname();
  if (RUTE_AKUN.includes(path) || path === '/admin' || path.startsWith('/admin/')) return <>{children}</>;
  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-surface">
      <SesiSync />
      <SinkronData />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col pt-16">
        <Header />
        <main
          key={path}
          className="w-full flex-1 min-w-0 px-3.5 py-4 sm:px-6 md:px-8 xl:px-10 pb-36 sm:pb-32 lg:pb-12 animate-page-enter"
        >
          {children}
        </main>
      </div>
      <ChatAI />
      <BottomNav />
    </div>
  );
}
