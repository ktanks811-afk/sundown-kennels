// Keeps the game smooth: turns the graphics setting (gfx.js) into sharpness, and in Auto finds the level this phone can hold.
// Slow frames take it a level down, frames that stay fast take it one up again. Each time that turns out wrong it waits twice as long before the next try, so it does not swing.
// A phone in Low Power Mode draws 30 frames a second however little there is to draw: when less detail changes nothing, everything comes back and it stays that way.
import { gfx } from './gfx.js';
// how sharp: dots for every dot of the page, and the most dots in all (a tablet has three times those of a phone)
const SHARP = [[1, 1.0e6], [1.4, 1.5e6], [1.85, 2.7e6], [2.5, 4.4e6]];
export const sharpness = (level, full, area) => { const [r, most] = SHARP[level]; return Math.max(0.75, Math.min(full, r, Math.sqrt(most / Math.max(1, area)))); };
export function makePacer({ gfx: g = gfx, slow = 25, fast = 18.5, frames = 45 } = {}) {
  let times = [], skip = 0, from = -1, before = 0, still = false, good = 0, patience = 5, tried = false, low = 0, calm = 0;
  const clear = () => { times = []; good = calm = 0; skip = 12; }, go = (n, sure) => { clear(); g.found(n, sure); };
  return {
    get still() { return still; },
    reset() { clear(); from = -1; before = 0; still = false; tried = false; low = 0; },
    // ms since the last frame. climb: only the open world, the heaviest place, says whether a phone can take more
    frame(ms, climb = true) {
      if (!g.auto || still || ms >= 200) return; if (skip > 0) return void skip--; times.push(ms); if (times.length < frames) return;
      times.sort((a, b) => a - b); const typical = times[frames >> 1], late = times[Math.floor(frames * 0.9)]; times = [];
      if (typical > slow) {
        good = calm = 0; if (tried) { tried = false; patience = Math.min(160, patience * 2); }
        if (from < 0) { from = g.level; before = typical; }
        if (g.level > 0) return go(Math.max(0, g.level - (typical > 48 ? 2 : 1)), false);
        // the bottom, and still slow: 30 frames all the way is a phone saving power, anything else is a phone that needs every bit of help
        if (before < 37 && typical > 30 && typical < 37 && !low) { still = true; g.found(from, false); } else if (++low === 6) g.found(0, true); return;
      }
      from = -1; low = 0; if (!climb) return; if (++calm === 5) { tried = false; g.found(g.level, true); } good = typical < fast && late < slow ? good + 1 : 0;
      if (good >= patience && g.level < 3) { tried = true; go(g.level + 1, false); }
    },
  };
}
