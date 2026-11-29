// app/api/admin/announcements/route.js
import { NextResponse } from 'next/server';
import { requireAdmin, catatAktivitasAdmin } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase/admin';

// GET /api/admin/announcements
export async function GET(request) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const db = supabaseAdmin();
    const { data, error: dbErr } = await db
      .from('pengumuman')
      .select('*')
      .order('dibuat_pada', { ascending: false });

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
    return NextResponse.json({ data: data || [] });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/admin/announcements
export async function POST(request) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const body = await request.json();
    const { judul, pesan, tipe, tautan, aktif } = body;

    if (!judul?.trim()) return NextResponse.json({ error: 'Judul pengumuman wajib diisi.' }, { status: 400 });
    if (!pesan?.trim()) return NextResponse.json({ error: 'Pesan pengumuman wajib diisi.' }, { status: 400 });

    const db = supabaseAdmin();
    const { data, error: dbErr } = await db
      .from('pengumuman')
      .insert({
        judul: judul.trim(),
        pesan: pesan.trim(),
        tipe: tipe || 'info',
        tautan: tautan?.trim() || null,
        aktif: aktif !== undefined ? Boolean(aktif) : true,
        dibuat_oleh: admin.id,
      })
      .select()
      .single();

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    await catatAktivitasAdmin(admin, 'tambah_pengumuman', data.id, data.judul, null);

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
