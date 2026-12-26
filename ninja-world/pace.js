// Picks how sharp to draw and how much of lens.js and light.js to use (2 all, 1 the cheap part, 0 none). When frames are slow it tries less, and goes back to everything if that did not help:
// a phone in Low Power Mode draws 30 frames a second however little there is to draw.
export function makePacer(full, apply, { slow = 25, frames = 45 } = {}) {
  const mid = Math.min(full, 1.4), steps = [[full, 2], ...(mid < full ? [[mid, 2]] : []), [mid, 1], [Math.min(mid, 1), 0]]; let at = 0, times = [], before = 0, settled = false;
  const go = i => { at = i; apply(...steps[i]); };
  return {
    get ratio() { return steps[at][0]; },
    reset() { times = []; before = 0; settled = false; },
    frame(ms) {
      if (settled || ms >= 200) return; times.push(ms); if (times.length < frames) return;
      const typical = times.sort((a, b) => a - b)[frames >> 1]; times = [];
      if (typical <= slow) { before = 0; return; }
      before ||= typical;
      if (at < steps.length - 1) return go(at + 1);
      settled = true; if (typical > before * 0.85) go(0);
    },
  };
}
