// Mails the code for a forgotten password. Supabase edge function "nw-mail", called by the login screen with {"name": "..."}; no sign in needed, so verify_jwt is off.
// nw_mail_code (server/accounts.sql) makes the code and keeps count, so nobody can flood a mailbox. The answer never says whether the player exists or where the mail went.
// Secrets: NW_MAIL_KEY (Brevo API key) and NW_MAIL_FROM (the sender address confirmed there).
const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, content-type', 'access-control-max-age': '86400' };
const answer = (d, status = 200) => Response.json(d, { status, headers: HEADERS }), env = k => Deno.env.get(k) || '';

const code = async (name, from) => {
  const key = env('SUPABASE_SECRET_KEYS') ? JSON.parse(env('SUPABASE_SECRET_KEYS')).default : env('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/nw_mail_code`, { method: 'POST', headers: { apikey: key, 'content-type': 'application/json', ...(key.startsWith('sb_') ? {} : { authorization: `Bearer ${key}` }) }, body: JSON.stringify({ p_name: name, p_from: from }) });
  if (!r.ok) throw new Error(`nw_mail_code ${r.status}`); return r.json();
};
const send = async d => {
  const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': env('NW_MAIL_KEY'), 'content-type': 'application/json', accept: 'application/json' }, signal: AbortSignal.timeout(8000), body: JSON.stringify({
    sender: { name: 'Trap Alchemy', email: env('NW_MAIL_FROM') }, to: [{ email: d.mail }], subject: `${d.code} is your Trap Alchemy code`,
    textContent: `Hi ${d.name},\n\nyour code for a new password is ${d.code}\n\nIt works for 15 minutes. If you did not ask for it, you can ignore this email: your password stays the same.\n\nTrap Alchemy`,
  }) });
  // the reason, never the address
  if (!r.ok) throw new Error(`mail service ${r.status} ${(await r.json().catch(() => ({}))).code || ''}`);
};

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== 'POST') return answer({ error: 'method' }, 405);
  const { name } = await req.json().catch(() => ({})) || {}; if (typeof name !== 'string' || !/^\w{3,16}$/.test(name)) return answer({});
  if (!env('NW_MAIL_KEY') || !env('NW_MAIL_FROM')) { console.error('NW_MAIL_KEY or NW_MAIL_FROM is missing'); return answer({ error: 'send' }); }
  try {
    const d = await code(name, req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim());
    if (d.error) return answer({ error: d.error }); if (d.code) await send(d); return answer({});
  } catch (e) { console.error(e.message); return answer({ error: 'send' }); }
});
