import { createClient } from '@supabase/supabase-js';

// Client Supabase khusus server untuk operasi Admin (bypass RLS & akses Auth Admin API).
// JANGAN pernah mengimpor berkas ini di komponen 'use client'.
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    const err = new Error(
      'SUPABASE_SERVICE_ROLE_KEY belum diisi di environment server (.env.local / Vercel).'
    );
    err.code = 'ADMIN_SERVICE_ROLE_MISSING';
    throw err;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
