// app/api/menu/route.js
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { RECIPES } from '@/lib/data';

// GET /api/menu — Mengambil seluruh daftar resep aktif (DB Supabase + fallback static)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const slot = searchParams.get('slot');
    const q = searchParams.get('q')?.toLowerCase()?.trim();

    let recipes = [];
    try {
      const db = supabaseAdmin();
      let query = db.from('menu_resep').select('*').eq('aktif', true);
      if (slot) query = query.eq('slot', slot);
      query = query.order('dibuat_pada', { ascending: false });

      const { data, error } = await query;
      if (!error && Array.isArray(data) && data.length > 0) {
        recipes = data.map((r) => ({
          ...r,
          harga: Array.isArray(r.bahan) ? r.bahan.reduce((s, x) => s + (Number(x.harga) || 0), 0) : 0,
        }));
      }
    } catch (e) {
      // Fallback jika DB belum migrate
    }

    // Jika tabel DB kosong atau belum dimigrasi, gunakan static RECIPES
    if (!recipes.length) {
      recipes = [...RECIPES];
      if (slot) {
        recipes = recipes.filter((r) => r.slot === slot);
      }
    }

    if (q) {
      recipes = recipes.filter((r) => r.nama.toLowerCase().includes(q));
    }

    return NextResponse.json({
      data: recipes,
      total: recipes.length,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
