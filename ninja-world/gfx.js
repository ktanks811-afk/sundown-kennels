// The graphics setting, and how much may be drawn right now. Nothing here needs three.js: any file can import it.
//   import { gfx } from './gfx.js';
//   gfx.level                 0 smooth, 1 balanced, 2 high, 3 everything. Changes while the game runs: read it where you draw
//   gfx.pick(a, b, c, d)      the value for this level: gfx.pick(0, 200, 600, 1200)
//   gfx.follow(fn)            calls fn(level) now and after every change; gives back a function that stops it
// The rule for anything new: 3 all of it, 2 what a normal phone can take, 1 a cheap version, 0 nothing extra at all.
// Change counts, uniforms and visible, never shader code or defines: a new shader in the middle of a fight is a stutter of its own.
const KEY = 'ninja-gfx-v1', fans = new Set(); let choice = 'auto', learned = 2, level = 2;
export const CHOICES = [['auto', 'Auto'], [0, 'Smooth'], [1, 'Balanced'], [2, 'High'], [3, 'Max']];
const ok = v => [0, 1, 2, 3].includes(v);
try { const k = JSON.parse(localStorage.getItem(KEY)) || {}; if (ok(k.choice)) choice = k.choice; if (ok(k.learned)) learned = k.learned; } catch {}
level = choice === 'auto' ? learned : choice;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ choice, learned })); } catch {} };
const set = n => { if (n === level) return; level = n; for (const f of [...fans]) try { f(level); } catch (e) { console.error(e); } };
export const gfx = {
  get level() { return level; }, get choice() { return choice; }, get auto() { return choice === 'auto'; },
  pick: (...v) => v[Math.min(level, v.length - 1)],
  follow(fn) { fans.add(fn); fn(level); return () => fans.delete(fn); },
  // the player's choice, kept on this device only: another phone of the same account may be faster or slower
  choose(c) { choice = c === 'auto' || ok(c) ? c : 'auto'; keep(); set(choice === 'auto' ? learned : choice); },
  // what pace.js found out about this phone. sure: worth starting with next time
  found(n, sure) { if (choice !== 'auto') return; if (sure && learned !== n) { learned = n; keep(); } set(n); },
};
