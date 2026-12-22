// Carries saved things between pages as a short text code. Each page can only read what was saved on that page,
// so the older fighter and map pages show a code, and this one takes it in.
const PACK = 'NINJA1:';
export const pack = data => { const b = new TextEncoder().encode(JSON.stringify(data)); let s = ''; for (const c of b) s += String.fromCharCode(c); return PACK + btoa(s); };
// finds every code in a pasted text; returns { outfit, world, game } with whatever was inside
export function unpack(text) {
  const out = {}; for (const m of text.replace(/\s+/g, '').split(PACK).slice(1)) { const s = atob(m.match(/^[A-Za-z0-9+/]+=*/)?.[0] || ''), d = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))); for (const k of ['outfit', 'world', 'game']) if (d[k] && typeof d[k] === 'object') out[k] = d[k]; }
  if (!Object.keys(out).length) throw new Error('No code found'); return out;
}
