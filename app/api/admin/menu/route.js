// app/api/admin/menu/route.js
import { NextResponse } from 'next/server';
import { requireAdmin, catatAktivitasAdmin } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase/admin';

// GET  /api/admin/menu  — daftar semua resep (termasuk nonaktif)
export async function GET(request) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const q       = searchParams.get('q')?.trim() || '';
    const slot    = searchParams.get('slot') || '';
    const aktif   = searchParams.get('aktif');
    const page    = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit   = Math.min(50, parseInt(searchParams.get('limit') || '20'));
    const offset  = (page - 1) * limit;

    const db = supabaseAdmin();
    let query = db.from('menu_resep').select('*', { count: 'exact' });

    if (q)      query = query.or(`nama.ilike.%${q}%`);
    if (slot)   query = query.eq('slot', slot);
    if (aktif !== null && aktif !== '') query = query.eq('aktif', aktif === 'true');

    query = query.order('dibuat_pada', { ascending: false }).range(offset, offset + limit - 1);

    const { data, error: dbErr, count } = await query;
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    return NextResponse.json({
      data,
      meta: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/admin/menu  — tambah resep baru
export async function POST(request) {
  try {
    const { admin, error } = await requireAdmin(request);
    if (error) return NextResponse.json({ error }, { status: 401 });

    const body = await request.json();
    const { nama, slot, emoji, waktu, alat, tags, kalori, protein, serat, karbo, bahan, langkah } = body;

    if (!nama?.trim()) return NextResponse.json({ error: 'Nama resep wajib diisi.' }, { status: 400 });
    if (!['pagi', 'siang', 'malam'].includes(slot)) return NextResponse.json({ error: 'Slot tidak valid.' }, { status: 400 });

    // Generate slug id dari nama
    const baseId = nama.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim().replace(/\s+/g, '-');
    const id = `${baseId}-${Date.now()}`;

    const db = supabaseAdmin();
    const { data, error: dbErr } = await db.from('menu_resep').insert({
      id,
      nama: nama.trim(),
      slot,
      emoji: emoji || '🍽️',
      waktu: parseInt(waktu) || 15,
      alat: Array.isArray(alat) ? alat : [],
      tags: Array.isArray(tags) ? tags : [],
      kalori: parseInt(kalori) || 0,
      protein: parseInt(protein) || 0,
      serat: parseInt(serat) || 0,
      karbo: parseInt(karbo) || 0,
      bahan: Array.isArray(bahan) ? bahan : [],
      langkah: Array.isArray(langkah) ? langkah : [],
      aktif: true,
      dibuat_oleh: admin.id,
    }).select().single();

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    await catatAktivitasAdmin(admin, 'tambah_resep', data.id, data.nama, null);

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
