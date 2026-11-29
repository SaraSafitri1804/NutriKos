// app/api/admin/menu/[id]/route.js
import { NextResponse } from 'next/server';
import { requireAdmin, catatAktivitasAdmin } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase/admin';

// GET /api/admin/menu/[id]
export async function GET(request, { params }) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const db = supabaseAdmin();
    const { data, error: dbErr } = await db
      .from('menu_resep').select('*').eq('id', params.id).single();

    if (dbErr) return NextResponse.json({ error: 'Resep tidak ditemukan.' }, { status: 404 });
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH /api/admin/menu/[id]
export async function PATCH(request, { params }) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const body = await request.json();
    const { nama, slot, emoji, waktu, alat, tags, kalori, protein, serat, karbo, bahan, langkah, aktif } = body;

    const updates = {};
    if (nama !== undefined)    updates.nama    = nama.trim();
    if (slot !== undefined)    updates.slot    = slot;
    if (emoji !== undefined)   updates.emoji   = emoji;
    if (waktu !== undefined)   updates.waktu   = parseInt(waktu) || 15;
    if (alat !== undefined)    updates.alat    = Array.isArray(alat) ? alat : [];
    if (tags !== undefined)    updates.tags    = Array.isArray(tags) ? tags : [];
    if (kalori !== undefined)  updates.kalori  = parseInt(kalori) || 0;
    if (protein !== undefined) updates.protein = parseInt(protein) || 0;
    if (serat !== undefined)   updates.serat   = parseInt(serat) || 0;
    if (karbo !== undefined)   updates.karbo   = parseInt(karbo) || 0;
    if (bahan !== undefined)   updates.bahan   = Array.isArray(bahan) ? bahan : [];
    if (langkah !== undefined) updates.langkah = Array.isArray(langkah) ? langkah : [];
    if (aktif !== undefined)   updates.aktif   = Boolean(aktif);

    const db = supabaseAdmin();
    const { data, error: dbErr } = await db
      .from('menu_resep').update(updates).eq('id', params.id).select().single();

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    await catatAktivitasAdmin(admin, 'edit_resep', data.id, data.nama, null);

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/admin/menu/[id]
export async function DELETE(request, { params }) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const db = supabaseAdmin();

    // Ambil data resep dulu untuk log
    const { data: resep } = await db
      .from('menu_resep').select('nama').eq('id', params.id).single();

    const { error: dbErr } = await db.from('menu_resep').delete().eq('id', params.id);
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    await catatAktivitasAdmin(admin, 'hapus_resep', params.id, resep?.nama || params.id, null);

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
