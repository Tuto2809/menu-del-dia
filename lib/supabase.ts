import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/**
 * Cliente de base de datos: SOLO se usa en el servidor (rutas /api).
 * Acceso con la clave pública + cabecera secreta x-app-key (APP_DB_SECRET),
 * que las políticas RLS comprueban. Si existe SUPABASE_SERVICE_ROLE_KEY, se usa esa.
 */
export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Faltan SUPABASE_URL y SUPABASE_ANON_KEY');
    client = createClient(url, key, {
      auth: { persistSession: false },
      global: { headers: { 'x-app-key': process.env.APP_DB_SECRET ?? '' } },
    });
  }
  return client;
}

export function jsonError(e: unknown, status = 500) {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  return Response.json({ error: msg }, { status });
}
