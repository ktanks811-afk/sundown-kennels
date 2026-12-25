// Carries saved things between pages as a short text code. Each page can only read what was saved on that page,
// so the older fighter and map pages show a code, and this one takes it in.
const PACK = 'NINJA1:';
export const pack = data => { const b = new TextEncoder().encode(JSON.stringify(data)); let s = ''; for (const c of b) s += String.fromCharCode(c); return PACK + btoa(s); };
// finds every code in a pasted text; returns { outfit, world, game } with whatever was inside
export function unpack(text) {
  const out = {}; for (const m of text.replace(/\s+/g, '').split(PACK).slice(1)) { const s = atob(m.match(/^[A-Za-z0-9+/]+=*/)?.[0] || ''), d = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))); for (const k of ['outfit', 'world', 'game']) if (d[k] && typeof d[k] === 'object') out[k] = d[k]; }
  if (!Object.keys(out).length) throw new Error('No code found'); return out;
}

// The game can be open in two tabs at once. Only the one opened last writes to this device; the other would put its older ninja, or an empty one, over the save.
// It starts over with the current save when the player comes back to it.
const HOLDER = 'ninja-holder', ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
export const holds = () => { try { return (localStorage.getItem(HOLDER) || ID) === ID; } catch { return true; } };
export function hold() {
  try { localStorage.setItem(HOLDER, ID); } catch {} const back = () => { if (!document.hidden && !holds()) location.reload(); };
  document.addEventListener('visibilitychange', back); addEventListener('focus', back); addEventListener('pageshow', back);
}
