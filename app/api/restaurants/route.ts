import { db, jsonError } from '@/lib/supabase';
import { roleOf } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  let q = db().from('restaurants').select('id,name,template,logo').eq('active', true).order('sort');
  if (roleOf(req) === 'maitre') q = q.eq('id', req.headers.get('x-restaurant') ?? '');
  const { data, error } = await q;
  if (error) return jsonError(error);
  return Response.json(data);
}
