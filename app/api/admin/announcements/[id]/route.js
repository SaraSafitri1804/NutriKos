// app/api/admin/announcements/[id]/route.js
import { NextResponse } from 'next/server';
import { requireAdmin, catatAktivitasAdmin } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase/admin';

// PATCH /api/admin/announcements/[id]
export async function PATCH(request, { params }) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const body = await request.json();
    const { judul, pesan, tipe, tautan, aktif } = body;

    const updates = {};
    if (judul !== undefined) updates.judul = judul.trim();
    if (pesan !== undefined) updates.pesan = pesan.trim();
    if (tipe !== undefined)  updates.tipe  = tipe;
    if (tautan !== undefined) updates.tautan = tautan?.trim() || null;
    if (aktif !== undefined) updates.aktif = Boolean(aktif);

    const db = supabaseAdmin();
    const { data, error: dbErr } = await db
      .from('pengumuman')
      .update(updates)
      .eq('id', params.id)
      .select()
      .single();

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    await catatAktivitasAdmin(admin, 'edit_pengumuman', data.id, data.judul, null);

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/admin/announcements/[id]
export async function DELETE(request, { params }) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const db = supabaseAdmin();
    const { data: item } = await db.from('pengumuman').select('judul').eq('id', params.id).single();

    const { error: dbErr } = await db.from('pengumuman').delete().eq('id', params.id);
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    await catatAktivitasAdmin(admin, 'hapus_pengumuman', params.id, item?.judul || params.id, null);

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
