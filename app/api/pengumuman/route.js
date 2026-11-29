// app/api/pengumuman/route.js
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

// GET /api/pengumuman — mengambil daftar pengumuman aktif untuk mahasiswa
export async function GET() {
  try {
    const db = supabaseAdmin();
    const { data, error } = await db
      .from('pengumuman')
      .select('id, judul, pesan, tipe, tautan, dibuat_pada')
      .eq('aktif', true)
      .order('dibuat_pada', { ascending: false })
      .limit(3);

    if (error) {
      // Jika tabel belum dibuat, kembalikan array kosong dengan graceful
      return NextResponse.json({ data: [] });
    }

    return NextResponse.json({ data: data || [] });
  } catch (err) {
    return NextResponse.json({ data: [] });
  }
}
