// The pictures of Trapagram: /api/picture?id=<uuid>, and &s=1 for the small one. They are kept in the database (server/trapagram.sql); a copy stays at the edge for an hour, so a picture many look at is fetched from the database once.
const DB = process.env.NW_DB || 'https://fikdilgfjponqygiwofa.supabase.co', PUBLIC_KEY = 'sb_publishable_X7bhi2RvfjUxUt8cK_c88w_gTw1hB8x';
export default async function picture(q, r) {
  const u = new URL(q.url, 'http://x').searchParams, id = u.get('id') || '', end = (code, text) => { r.statusCode = code; r.setHeader('cache-control', 'no-store'); r.end(text); };
  if (q.method !== 'GET' && q.method !== 'HEAD') return end(405, 'Only GET'); if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return end(400, 'No such picture');
  try {
    const a = await fetch(`${DB}/rest/v1/rpc/nw_trap_pic`, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_id: id, p_small: u.get('s') === '1' }), signal: AbortSignal.timeout(8000) }); if (!a.ok) throw new Error(`nw_trap_pic ${a.status}`);
    const { pic } = await a.json(); if (!pic) return end(404, 'No such picture');
    r.setHeader('content-type', 'image/jpeg'); r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('content-security-policy', "default-src 'none'"); r.setHeader('cache-control', 'public, max-age=86400, s-maxage=3600'); r.end(Buffer.from(pic, 'base64'));
  } catch (e) { console.error(e); end(502, 'Try again'); }
}
