export async function POST() {
  const res = Response.json({ ok: true });
  res.headers.append('Set-Cookie', 'mdd_session=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0');
  return res;
}
