// Quiet music under the cutscenes, played live like every other sound of the game: pads, plucked strings and drums.
//   const score = makeScore(sound);   score.mood('calm' | 'sad' | 'dread' | 'hope' | 'battle' | '')   score.step() every frame
// It writes the notes of the next moment ahead of time, so an uneven frame rate is never heard.
const hz = n => 440 * 2 ** ((n - 69) / 12);
// beat: seconds. chords: lowest note and the rest, one per bar of `bars` beats. pluck: which steps of a bar are played, and the scale they climb through
const MOODS = {
  calm: { beat: 0.46, bars: 8, pad: 0.030, chords: [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 55, 59, 64]], pluck: [0, 3, 5, 6], scale: [69, 72, 74, 76, 79, 81], vol: 0.055 },
  sad: { beat: 0.56, bars: 8, pad: 0.034, chords: [[38, 57, 62, 65], [46, 58, 62, 65], [41, 57, 60, 65], [45, 57, 61, 64]], pluck: [0, 4, 7], scale: [74, 75, 77, 81, 82, 86], vol: 0.06 },
  dread: { beat: 0.62, bars: 8, pad: 0.05, chords: [[26, 38, 45, 51], [26, 38, 44, 50], [25, 37, 44, 51], [26, 38, 45, 53]], pluck: [6], scale: [74, 75, 80, 81], vol: 0.035, heart: 0.30 },
  hope: { beat: 0.42, bars: 8, pad: 0.040, chords: [[41, 60, 65, 69], [43, 59, 62, 67], [45, 60, 64, 69], [48, 60, 64, 67]], pluck: [0, 1, 2, 3, 4, 5, 6, 7], scale: [72, 76, 77, 79, 84, 81, 79, 76], vol: 0.045 },
  battle: { beat: 0.2, bars: 16, pad: 0.018, chords: [[38, 50, 57, 62], [38, 50, 57, 62], [34, 50, 58, 62], [36, 52, 55, 60]], bass: [0, 3, 6, 8, 11, 14], drums: [0, 3, 6, 8, 10, 12, 14, 15], loud: [0, 6, 12], pluck: [0, 7, 10], scale: [74, 77, 79, 81, 84], vol: 0.022 },
};
export function makeScore(S) {
  let mood = '', next = 0, step = 0, bus = null, gone = [];
  const end = () => { if (!bus) return; const b = bus, t = S.ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, 0.35); gone.push([b, t + 3]); bus = null; };
  const note = (t, f, len, vol, type, cut, attack = 0.01) => { const c = S.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.35), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(l); l.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.05); };
  const drum = (t, vol, f = 96) => { const c = S.ctx, o = c.createOscillator(), g = c.createGain(), n = c.createBufferSource(), ng = c.createGain(), l = c.createBiquadFilter(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.42, t + 0.22); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.45); n.buffer = S.white; l.type = 'lowpass'; l.frequency.value = 900; ng.gain.setValueAtTime(vol * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); n.connect(l); l.connect(ng); ng.connect(bus); n.start(t, Math.random()); n.stop(t + 0.1); };
  return {
    hush: false,      // true while a song plays instead, see tunes.js
    get now() { return mood; },
    mood(m) { if (m === mood) return; mood = m; step = 0; next = 0; if (S.ctx) end(); },
    step() {
      const c = S.ctx; if (!c) return; while (gone.length && gone[0][1] < c.currentTime) gone.shift()[0].disconnect(); const M = MOODS[mood]; if (!M || this.hush || S.muted || c.state !== 'running') { if (bus) end(); return; }
      if (!bus) { bus = c.createGain(); bus.gain.setValueAtTime(0.0001, c.currentTime); bus.gain.setTargetAtTime(1, c.currentTime, 0.5); bus.connect(S.out); const wet = c.createGain(); wet.gain.value = 0.7; bus.connect(wet); wet.connect(S.room); step = 0; } if (next < c.currentTime) next = c.currentTime + 0.06;
      while (next < c.currentTime + 0.35) {
        const i = step % M.bars, bar = Math.floor(step / M.bars), ch = M.chords[bar % M.chords.length], long = M.beat * M.bars;
        if (i === 0) ch.forEach((n, j) => { for (const d of [-0.06, 0.06]) note(next, hz(n + d), long * 1.25, M.pad * (j ? 0.75 : 1.2), j ? 'sawtooth' : 'triangle', j ? 900 : 700, long * 0.3); });
        if (M.pluck.includes(i)) { const s = M.scale, n = s[(bar * 5 + step * 3 + (i > 3 ? 1 : 0)) % s.length]; note(next, hz(n), 1.3, M.vol, 'triangle', 5200, 0.004); note(next, hz(n + 12), 0.5, M.vol * 0.35, 'sine', 7000, 0.003); }
        if (M.heart && (i === 0 || i === 1)) drum(next + (i ? -0.24 : 0), M.heart * (i ? 0.6 : 1), 62);
        if (M.bass?.includes(i)) note(next, hz(ch[0] + (i === 14 ? 12 : 0)), 0.24, 0.10, 'sawtooth', 620, 0.005);
        if (M.drums?.includes(i)) drum(next, M.loud.includes(i) ? 0.34 : 0.13, M.loud.includes(i) ? 92 : 150);
        next += M.beat; step++;
      }
    },
  };
}
