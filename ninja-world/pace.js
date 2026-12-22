// Picks how sharp to draw. When frames are slow it tries fewer pixels, and goes back to full sharpness if that did not help:
// a phone in Low Power Mode draws 30 frames a second however little there is to draw.
export function makePacer(full, apply, { slow = 25, frames = 45 } = {}) {
  const steps = [full, ...[1.4, 1].filter(r => r < full)]; let at = 0, times = [], before = 0, settled = false;
  const go = i => { at = i; apply(steps[i]); };
  return {
    get ratio() { return steps[at]; },
    reset() { times = []; before = 0; settled = false; },
    frame(ms) {
      if (settled || ms >= 200) return; times.push(ms); if (times.length < frames) return;
      const mid = times.sort((a, b) => a - b)[frames >> 1]; times = [];
      if (mid <= slow) { before = 0; return; }
      before ||= mid;
      if (at < steps.length - 1) return go(at + 1);
      settled = true; if (mid > before * 0.85) go(0);
    },
  };
}
