import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  let user = null;
  try {
    const sb = supabaseServer();
    const { data } = await sb.auth.getUser();
    user = data?.user || null;
  } catch {
    redirect('/login');
  }

  if (!user) {
    redirect('/login?next=/admin');
  }

  let profil = null;
  try {
    const client = process.env.SUPABASE_SERVICE_ROLE_KEY ? supabaseAdmin() : supabaseServer();
    const { data, error } = await client
      .from('pengguna')
      .select('id, nama, email, role, status_akun, dihapus_pada')
      .eq('id', user.id)
      .maybeSingle();

    if (!error) profil = data;
  } catch {
    profil = null;
  }

  if (!profil || profil.status_akun === 'nonaktif' || profil.dihapus_pada) {
    redirect('/login?status=nonaktif');
  }

  if (profil.role !== 'admin') {
    redirect('/beranda');
  }

  return <AdminShell admin={profil}>{children}</AdminShell>;
}
