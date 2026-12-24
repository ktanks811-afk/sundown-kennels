// Hits, cuts, blocks and swings are recordings (hits.js). Everything else is made live with the browser's audio engine; until the recordings are there, so are the hits.
import { VOICES, voiceOf, FILE as YELLS } from './scream.js';
import { SIZES, RATE, FILE, REAL, FEEL } from './hits.js';
//   const sound = new Sound();  sound.unlock();            // call unlock() from a tap or key press; browsers require it
//   sound.play('hit');  sound.strike(contact(from, foe, S, guard));  sound.special('Frost', 'cast');  sound.special('Frost', 'land');
//   sound.charge(true); sound.charge(false);  sound.muted = true;
const LOUD = { heartbeat: 1.8, whisper: 2, slowin: 2, xray: 2.4, bone: 2, gush: 2.4, swing: 5, bigswing: 4, hit: 2.8, heavy: 1.6, guard: 3.2, dodge: 4, dash: 2.6, vanish: 3.4, appear: 3.6, shot: 2.6, thud: 1.8, down: 2, empty: 3, slash: 4, cut: 2.6, clang: 2.2, kiswing: 3, chain: 3, throw: 4, eat: 3, draw: 2.6, ready: 2.6, read: 3, catch: 2.4, shatter: 1.8, bell: 2.4 };
export class Sound {
  constructor(ctx = null) { this.ctx = ctx; this.muted = false; this.last = {}; this.was = {}; this.yells = new Map(); this.boost = 1; this.near = 1; if (ctx) this.build(); }
  unlock() { if (!this.ctx) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; this.ctx = new C(); this.build(); } if (this.ctx.state !== 'running') this.ctx.resume?.()?.catch?.(() => {}); }
  sleep() { this.charge(false); this.hush(); this.rain(0); if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {}); }
  build() {
    const c = this.ctx, comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.16;
    this.out = c.createGain(); this.out.gain.value = 0.75; this.out.connect(comp); 
    // everything ends here: untouched up to 0.8, rounded off above, so a storm of blows does not crackle
    const end = c.createWaveShaper(), soft = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, k = Math.abs(x); soft[i] = Math.sign(x) * (k < 0.8 ? k : 0.8 + 0.18 * Math.tanh((k - 0.8) / 0.18)); } end.curve = soft; end.connect(c.destination); comp.connect(end);
    const n = c.sampleRate * 2, w = this.white = c.createBuffer(1, n, c.sampleRate), d = w.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // a short canyon echo shared by the big sounds
    const m = Math.floor(c.sampleRate * 1.3), ir = c.createBuffer(2, m, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < m; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / m) ** 3.2; }
    this.room = c.createConvolver(); this.room.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.35; this.room.connect(wet); wet.connect(this.out);
    // the recorded hits go past the compressor above, which would take their punch away, into a limiter of their own
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 14; lim.attack.value = 0.001; lim.release.value = 0.07; this.hits = c.createGain(); this.hits.gain.value = 0.9; this.hits.connect(lim); lim.connect(end); this.loaded = this.load();
    const s = this.shaper = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; s[i] = Math.tanh(x * 3); }
  }
  async load() {
    const read = async (file, sizes) => { const r = await fetch(new URL(file, import.meta.url)); if (!r.ok) return null; const d = new Int16Array(await r.arrayBuffer()), bank = {}; let at = 0; for (const k in sizes) bank[k] = [sizes[k]].flat().map(n => { const b = this.ctx.createBuffer(1, n, RATE), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = d[at + i] / 32768; at += n; return b; }); return at === d.length ? bank : null; };
    await Promise.all([read(FILE, SIZES).then(b => { this.bank = b; }), read(YELLS, VOICES).then(b => { this.takes = b; })].map(p => p.catch(() => { /* the made up sounds stay */ })));
  }
  // ---------- the yell, see scream.js. Returns false when there is no voice for it, so that the old roar can take its place
  yell(who, stage, form = null, player = false) {
    if (!stage || stage === 'down' || stage === 'done') return this.quiet(who, stage === 'done' ? 0.28 : 0.12); if (!this.takes) return false; if (this.muted) return this.quiet(who, 0.05); const c = this.ctx, t = c.currentTime; let y = this.yells.get(who);
    if (stage === 'charge') { if (y) return true; if (t < (this.breath?.get(who) || 0)) return true; }
    if (!y || y.mode === 'charge' && stage !== 'charge' || stage === 'gather' || stage === 'beast') {
      if (stage === 'finish') return true; if (c.state !== 'running' && !c.startRendering) return true; if (y) this.quiet(who, 0.08); if (this.yells.size > 3) return true;
      y = this.throat(voiceOf(who, form, player), t); y.mode = stage === 'charge' ? 'charge' : 'form'; this.yells.set(who, y); y.end = setTimeout(() => this.quiet(who, 0.35, y), stage === 'charge' ? 3600 : 7500);
    }
    // loudness, pitch, how wide the mouth is open, how long it takes to get there
    const s = y.v.size, [loud, high, open, long] = { gather: [0.16, 0.80, 700, 0.7], strain: [0.50 + 0.14 * s, 1.10 + 0.06 * s, 3600, 0.9], burst: [0.78 + 0.22 * s, 1.24 + 0.10 * s, 9000, 0.10], finish: [0.42 + 0.16 * s, 1.06, 4200, 0.5], charge: [0.34, 1.12, 3400, 2.6], beast: [0.70, 1.22, 6000, 0.9], turn: [1.05, 0.46, 3000, 0.55] }[stage] || [0.5, 1, 4000, 0.5];
    const to = (p, v) => { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const now = p.value; p.cancelScheduledValues(t); p.setValueAtTime(now, t); } p.linearRampToValueAtTime(v, t + long); };
    to(y.g.gain, loud * 0.27 * this.near); to(y.mouth.frequency, open); for (const [o, k] of y.pitch) to(o.playbackRate, y.v.pitch * k * high); to(y.growl.gain, (stage === 'turn' ? 0.55 : stage === 'gather' ? 0.3 : 0.42) * Math.min(1, y.v.rough + (stage === 'burst' ? 0.1 : 0))); if (stage === 'turn') { to(y.low.gain, 0.8); y.v = { ...y.v, under: 0.8 }; }
    return true;
  }
  // from the vocal cords out: one or more takes, a tremble that grows into a growl, some grit, the mouth, and the arena around it
  throat(v, t) {
    const c = this.ctx, mix = c.createGain(), shake = c.createGain(), grit = c.createWaveShaper(), mouth = c.createBiquadFilter(), body = c.createBiquadFilter(), g = c.createGain(), growl = c.createGain(), low = c.createGain(), nodes = [], pitch = [], buf = this.takes[v.take][0], add = (k, gain, out = mix) => { const s = c.createBufferSource(), a = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = v.pitch * k * 0.72; a.gain.value = gain; s.connect(a); a.connect(out); s.start(t, Math.random() * buf.duration); nodes.push(s); pitch.push([s, k]); return s; };
    add(1, 0.75); if (v.wide > 0.1) { add(1 + 0.022 * v.wide, 0.45 * v.wide); add(1 - 0.018 * v.wide, 0.35 * v.wide); } low.gain.value = v.under; low.connect(mix); add(0.5, 0.7, low);
    const wave = (type, f, depth, p) => { const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.value = depth; o.connect(a); if (p) a.connect(p); o.start(t); nodes.push(o); return a; };
    for (const [s] of pitch) { wave('sine', 5.3 + Math.random(), 0.012, s.playbackRate); wave('triangle', 11 + 4 * Math.random(), 0.008, s.playbackRate); }      // no throat holds a note still
    shake.gain.value = 1; growl.gain.value = 0.1; wave('sawtooth', 31 + 9 * v.pitch, 1).connect(growl); wave('sine', 47 + 13 * Math.random(), 0.6).connect(growl); growl.connect(shake.gain);
    grit.curve = this.shaper; if (v.air) { const n = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); n.buffer = this.white; n.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7; a.gain.value = 0.5 * v.air; n.connect(f); f.connect(a); a.connect(mix); n.start(t); nodes.push(n); }
    mouth.type = 'lowpass'; mouth.frequency.value = 420; mouth.Q.value = 0.8; body.type = 'peaking'; body.frequency.value = 950 * Math.sqrt(v.pitch); body.gain.value = 4; body.Q.value = 0.9; g.gain.value = 0.0001; mix.connect(shake); shake.connect(grit); grit.connect(mouth); mouth.connect(body); body.connect(g); g.connect(this.hits); const w = c.createGain(); w.gain.value = 0.25 + 0.3 * v.size; g.connect(w); w.connect(this.room);
    return { v, g, mouth, growl, low, pitch, nodes };
  }
  // the breath runs out: softer, darker and a little lower
  quiet(who, long = 0.2, only = null) {
    const y = this.yells.get(who); if (!y || only && only !== y) return true; this.yells.delete(who); clearTimeout(y.end); const t = this.ctx.currentTime; if (y.mode === 'charge') (this.breath ||= new WeakMap()).set(who, t + 0.7); const fall = (p, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(k, t, long / 2); };
    fall(y.g.gain, 0.0001); fall(y.mouth.frequency, 500); for (const [o, k] of y.pitch) fall(o.playbackRate, y.v.pitch * k * 0.8); for (const n of y.nodes) n.stop(t + long * 3.5 + 0.05); return true;
  }
  hush() { for (const who of [...this.yells.keys()]) this.quiet(who, 0.05); }
  // One recorded sound: never the same version twice in a row, and never quite the same pitch or loudness
  real(kind, { gain = 1, rate = 1, at = 0 } = {}) {
    const L = this.bank?.[kind]; if (!L) return false; const c = this.ctx, t = c.currentTime + 0.002 + at, { room = 0, sub = 0 } = FEEL[kind] || {}; let i = Math.floor(Math.random() * (L.length - 1)); if (i >= (this.was[kind] ?? 9)) i++; this.was[kind] = i;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[i]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); gain *= this.near; g.gain.value = 1.5 * gain * (0.88 + Math.random() * 0.24); s.connect(g); g.connect(this.hits); if (room) { const w = c.createGain(); w.gain.value = room; g.connect(w); w.connect(this.room); } s.start(t);
    if (sub) { const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.22); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(sub * gain, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(e); e.connect(this.hits); o.start(t); o.stop(t + 0.3); }
    return true;
  }
  // A blow, as told by contact, meeting or dummy in hits.js. other is the made up sound for energy, and for when the recordings are missing
  strike(list, other = 'hit') { if (!list || !this.bank) return this.play(other, { energy: true }); if (this.ready(list[0][0])) for (const [k, o] of list) this.real(k, o); }
  env(t, a, peak, len) { peak *= this.boost * this.near; const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + len); return g; }
  wire(node, big) { node.connect(this.out); if (big) node.connect(this.room); }
  // filtered noise: f0 to f1 is the filter sweep
  noise(t, len, vol, f0, f1, { type = 'bandpass', q = 1, attack = 0.004, big = false } = {}) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.env(t, attack, vol, len); s.buffer = this.white; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + attack + len); s.connect(f); f.connect(g); this.wire(g, big); s.start(t, Math.random()); s.stop(t + attack + len + 0.05); }
  tone(t, len, vol, f0, f1, { type = 'sine', attack = 0.003, big = false, wobble = 0, rate = 20 } = {}) { const c = this.ctx, o = c.createOscillator(), g = this.env(t, attack, vol, len); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + attack + len); if (wobble) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = rate; k.gain.value = wobble; l.connect(k); k.connect(o.frequency); l.start(t); l.stop(t + attack + len + 0.05); } o.connect(g); this.wire(g, big); o.start(t); o.stop(t + attack + len + 0.05); }
  // A shouted roar: a rough voice source through vowel filters. depth 0 is lighter, 1 is deeper.
  roar(t, len, depth = 0.3, vol = 0.5) {
    vol *= this.near;
    const c = this.ctx, base = 190 - 85 * depth, src = c.createGain(), dist = c.createWaveShaper(), g = c.createGain(); dist.curve = this.shaper; src.gain.value = 0.5;
    for (const [k, v] of [[1, 0.6], [1.013, 0.5], [0.5, 0.4]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; a.gain.value = v; o.frequency.setValueAtTime(base * 0.8 * k, t); o.frequency.linearRampToValueAtTime(base * 1.45 * k, t + len * 0.35); o.frequency.linearRampToValueAtTime(base * 1.6 * k, t + len * 0.8); o.frequency.linearRampToValueAtTime(base * 0.9 * k, t + len); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 27 + 5 * k; lg.gain.value = base * 0.09; l.connect(lg); lg.connect(o.frequency); for (const x of [o, l]) { x.start(t); x.stop(t + len + 0.1); } o.connect(a); a.connect(src); }
    const n = c.createBufferSource(), ng = c.createGain(); n.buffer = this.white; n.loop = true; ng.gain.value = 0.22; n.connect(ng); ng.connect(src); n.start(t); n.stop(t + len + 0.1); src.connect(dist);
    for (const [f, q, v] of [[720 - 140 * depth, 5, 1], [1180 - 160 * depth, 7, 0.7], [2600 - 300 * depth, 8, 0.35], [180, 1, 0.5]]) { const b = c.createBiquadFilter(), a = c.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * 0.7, t); b.frequency.linearRampToValueAtTime(f, t + len * 0.3); a.gain.value = v; dist.connect(b); b.connect(a); a.connect(g); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.25); g.gain.setValueAtTime(vol, t + len * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + len); this.wire(g, true);
  }
  ready(name, gap = 0.03) { if (!this.ctx || this.muted || (this.ctx.state !== 'running' && !this.ctx.startRendering)) return false; const now = this.ctx.currentTime; if (now - (this.last[name] ?? -9) < gap && !this.ctx.startRendering) return false; this.last[name] = now; return true; }
  play(name, { at = 0, depth = 0.3, level = 0, energy = false } = {}) {
    if (!this.ready(name)) return; if (!energy && REAL[name] && this.real(REAL[name], { at })) return; const t = this.ctx.currentTime + 0.002 + at, r = 0.92 + Math.random() * 0.16, m = level > 300 ? 1 : level / 300; this.boost = LOUD[name] || 1;      // short sounds need more level to be heard next to the big ones
    switch (name) {
      case 'swing': this.noise(t, 0.20, 0.30, 700 * r, 2600 * r, { q: 1.4, attack: 0.04 }); break;
      case 'bigswing': this.noise(t, 0.32, 0.42, 350 * r, 1700 * r, { q: 1.2, attack: 0.07 }); break;
      case 'hit': this.tone(t, 0.20, 0.75, 190 * r, 55); this.noise(t, 0.14, 0.6, 2600 * r, 700, { q: 0.7 }); this.noise(t, 0.025, 0.5, 5200, 3000, { q: 0.6 }); break;
      case 'heavy': this.tone(t, 0.50, 1.0, 150 * r, 34, { big: true }); this.noise(t, 0.28, 0.8, 1900 * r, 260, { q: 0.6, big: true }); this.noise(t, 0.03, 0.7, 6000, 2500, { q: 0.5 }); break;
      case 'guard': this.tone(t, 0.16, 0.30, 620 * r, 480, { type: 'triangle' }); this.tone(t, 0.12, 0.2, 1370 * r, 1100, { type: 'triangle' }); this.noise(t, 0.06, 0.4, 1500, 600); break;
      case 'slash': this.noise(t, 0.16, 0.34, 1800 * r, 6200 * r, { q: 1.8, attack: 0.03 }); this.tone(t + 0.02, 0.18, 0.05, 2900 * r, 3500 * r, { type: 'triangle' }); break;
      case 'cut': this.noise(t, 0.10, 0.75, 6800 * r, 1700, { q: 0.8 }); this.tone(t, 0.14, 0.5, 240 * r, 70); this.tone(t, 0.20, 0.09, 3300 * r, 2500, { type: 'triangle' }); break;
      case 'clang': for (const [f, v] of [[1240, 0.26], [1873, 0.20], [2710, 0.16], [4120, 0.10]]) this.tone(t, 0.55, v, f * r, f * r * 0.992, { type: 'triangle', attack: 0.001, big: true }); this.noise(t, 0.05, 0.7, 6500, 3200, { q: 0.6 }); break;
      case 'kiswing': this.tone(t, 0.26, 0.24, 150 * r, 330 * r, { type: 'sawtooth', attack: 0.04, wobble: 24, rate: 46 }); this.noise(t, 0.20, 0.2, 900, 3600, { q: 2, attack: 0.05 }); break;
      case 'chain': for (let i = 0; i < 6; i++) this.tone(t + i * 0.028, 0.05, 0.12, (2100 + Math.random() * 1600), 2000, { type: 'square' }); this.noise(t, 0.2, 0.2, 2500, 5200, { q: 2, attack: 0.03 }); break;
      case 'throw': this.noise(t, 0.16, 0.34, 1400, 4800, { q: 2.4, attack: 0.02 }); break;
      case 'eat': [0, 0.12].forEach(d => this.noise(t + d, 0.06, 0.5, 1500, 700, { q: 1 })); [523, 659, 880].forEach((f, i) => this.tone(t + 0.22 + i * 0.07, 0.35, 0.16, f, f, { type: 'triangle', big: true })); break;
      case 'draw': this.noise(t, 0.20, 0.3, 2400, 7000, { q: 3, attack: 0.08 }); this.tone(t + 0.14, 0.6, 0.12, 2350, 2330, { type: 'triangle', attack: 0.002, big: true }); this.tone(t + 0.14, 0.5, 0.08, 3540, 3500, { type: 'triangle', big: true }); break;
      case 'dodge': this.noise(t, 0.20, 0.32, 500, 1900, { q: 0.9, attack: 0.05 }); break;
      case 'dash': this.noise(t, 0.36, 0.5, 300, 2400, { q: 0.8, attack: 0.06 }); this.tone(t, 0.25, 0.2, 90, 220); break;
      case 'vanish': this.tone(t, 0.16, 0.30, 420, 2900, { type: 'triangle' }); this.noise(t, 0.12, 0.35, 5200, 1200, { q: 1.6 }); break;
      case 'appear': this.tone(t, 0.12, 0.26, 2600, 380, { type: 'triangle' }); this.noise(t, 0.10, 0.3, 1200, 4200, { q: 1.4 }); break;
      case 'shot': this.tone(t, 0.22, 0.42, 980 * r, 210, { type: 'sawtooth' }); this.noise(t, 0.14, 0.35, 3200, 700); break;
      case 'beam': this.noise(t, 0.85, 0.65, 260, 1500, { q: 0.6, attack: 0.05, big: true }); this.tone(t, 0.85, 0.5, 74, 58, { type: 'sawtooth', attack: 0.03, wobble: 9, rate: 31, big: true }); this.tone(t, 0.8, 0.16, 640, 900, { type: 'square', attack: 0.04, wobble: 60, rate: 46 }); break;
      case 'gather': this.tone(t, 0.9, 0.22, 110 + 60 * m, 330 + 160 * m, { type: 'triangle', attack: 0.3, wobble: 6, rate: 11, big: true }); this.noise(t, 0.9, 0.16, 400, 2600, { q: 3, attack: 0.4 }); break;
      case 'roar': this.roar(t, 0.95 + 0.35 * m, depth, 0.5); this.noise(t, 0.9, 0.28, 200, 900, { type: 'lowpass', attack: 0.3, big: true }); break;
      case 'burst': this.tone(t, 0.9, 1.0, 130, 26, { big: true }); this.noise(t, 0.75, 0.8, 3200, 160, { type: 'lowpass', big: true }); this.tone(t + 0.03, 0.8, 0.16, 520 + 380 * m, 1040 + 760 * m, { type: 'triangle', attack: 0.05, big: true }); break;
      case 'down': this.tone(t, 0.45, 0.25, 520, 110, { type: 'triangle' }); break;
      case 'thud': this.tone(t, 0.22, 0.8, 105, 36); this.noise(t, 0.18, 0.4, 700, 150, { type: 'lowpass' }); break;
      case 'ko': this.tone(t, 1.3, 1.0, 120, 24, { big: true }); this.noise(t, 0.9, 0.7, 2600, 120, { type: 'lowpass', big: true }); this.tone(t + 0.05, 1.6, 0.35, 98, 96, { type: 'triangle', big: true }); break;
      case 'gong': for (const [f, v] of [[98, 0.5], [147, 0.28], [233, 0.22], [311, 0.16], [466, 0.10]]) this.tone(t, 1.7, v, f, f * 0.985, { attack: 0.006, big: true }); this.noise(t, 0.10, 0.3, 2400, 600); break;
      case 'win': [392, 523, 659, 784].forEach((f, i) => { this.tone(t + i * 0.12, 0.5, 0.26, f, f, { type: 'triangle', big: true }); this.tone(t + i * 0.12, 0.4, 0.10, f * 2, f * 2, { big: true }); }); break;
      case 'lose': [330, 294, 247, 196].forEach((f, i) => this.tone(t + i * 0.17, 0.6, 0.26, f, f * 0.98, { type: 'triangle', big: true })); break;
      case 'thunder': this.noise(t, 0.05, 0.9 * m, 7000, 2200, { type: 'highpass', big: true }); this.noise(t + 0.02, 1.6 + m, 0.35 + 0.6 * m, 900 + 900 * m, 60, { type: 'lowpass', attack: 0.03 + 0.2 * (1 - m), big: true }); this.noise(t + 0.5, 1.8, 0.3, 260, 50, { type: 'lowpass', attack: 0.3, big: true }); this.tone(t, 0.9, 0.25 + 0.5 * m, 70, 26, { attack: 0.02, big: true }); break;
      case 'crash': this.tone(t, 0.3, 0.7, 120 * r, 38, { big: true }); this.noise(t, 0.35, 0.8, 1500 * r, 220, { q: 0.6, big: true }); for (let i = 0; i < 5; i++) this.noise(t + 0.05 + i * 0.05 * r, 0.06, 0.4, 900 + 500 * i, 400, { q: 1.4 }); break;
      case 'ready': this.tone(t, 0.16, 0.22, 1320, 1330, { type: 'triangle' }); this.tone(t + 0.06, 0.34, 0.24, 1980, 1990, { type: 'triangle', big: true }); break;
      case 'freeze': this.tone(t, 1.2, 0.5, 1400, 46, { type: 'triangle', attack: 0.004, big: true }); this.noise(t, 0.9, 0.4, 5200, 120, { q: 2, big: true }); for (let i = 0; i < 6; i++) this.tone(t + 0.25 + i * (0.12 + i * 0.03), 0.05, 0.22, i % 2 ? 1500 : 2100, 1400, { type: 'square' }); break;
      case 'timebreak': this.tone(t, 0.9, 1.0, 120, 28, { big: true }); this.noise(t, 0.35, 0.9, 7600, 1400, { q: 0.6, big: true }); for (let i = 0; i < 12; i++) this.tone(t + 0.02 + i * 0.035 * r, 0.25, 0.12 * m + 0.05, 2400 + Math.random() * 3600, 2000 + Math.random() * 2600, { type: 'triangle', big: true }); break;
      case 'curse': for (const [f, v] of [[55, 0.6], [58.5, 0.5], [82, 0.3], [117, 0.18]]) this.tone(t, 1.6, v, f, f * 0.8, { type: 'sawtooth', attack: 0.05, wobble: 5, rate: 9, big: true }); this.noise(t, 1.2, 0.4, 300, 2400, { q: 1.4, attack: 0.5, big: true }); break;
      case 'eye': this.tone(t, 0.55, 0.26, 240, 1900, { type: 'triangle', attack: 0.35, big: true }); this.tone(t + 0.5, 0.7, 0.24, 1568, 1560, { type: 'triangle', attack: 0.003, big: true }); this.tone(t + 0.56, 0.7, 0.16, 2349, 2340, { type: 'triangle', attack: 0.003, big: true }); break;
      case 'fuse': this.tone(t, 0.9, 1.0, 110, 26, { big: true }); this.noise(t, 0.8, 0.8, 4200, 180, { type: 'lowpass', big: true }); [262, 330, 392, 523, 784].forEach((f, i) => this.tone(t + i * 0.045, 1.1, 0.16, f, f * 2, { type: 'triangle', attack: 0.02, big: true })); break;
      case 'read': this.tone(t, 0.34, 0.20, 2100, 3900, { type: 'triangle', attack: 0.002, big: true }); this.tone(t + 0.05, 0.5, 0.12, 5200, 5150, { attack: 0.002, big: true }); this.noise(t, 0.08, 0.25, 7000, 9000, { q: 3 }); break;
      case 'catch': this.noise(t, 0.05, 0.9, 3400 * r, 900, { q: 0.6 }); this.tone(t, 0.16, 0.8, 260 * r, 70); this.tone(t + 0.01, 0.3, 0.12, 900, 880, { type: 'triangle', big: true }); break;
      case 'shatter': this.noise(t, 0.3, 0.8, 7500, 2300, { type: 'highpass', big: true }); for (let i = 0; i < 8; i++) this.tone(t + 0.02 + i * 0.035, 0.25, 0.12, 1900 + 460 * (i * 5 % 8), 1500 + 400 * (i * 5 % 8), { type: 'triangle', big: true }); this.tone(t, 0.4, 0.9, 150, 34, { big: true }); break;
      case 'fall': this.noise(t, 3.2, 0.2 + 0.5 * m, 260, 1500, { type: 'lowpass', attack: 2.0, big: true }); this.tone(t, 3.4, 0.05 + 0.16 * m, 1500, 230, { type: 'sawtooth', attack: 1.6, wobble: 24, rate: 19, big: true }); break;
      case 'impact': this.tone(t, 1.8, 0.4 + 0.7 * m, 92, 19, { big: true }); this.noise(t, 0.06, 0.8 * m + 0.1, 6000, 1800, { q: 0.5, big: true }); this.noise(t, 1.9, 0.3 + 0.7 * m, 2600, 70, { type: 'lowpass', big: true }); for (let i = 0; i < 7; i++) this.noise(t + 0.35 + i * 0.13 * r, 0.12, 0.25 * m + 0.05, 700 + 260 * (i * 3 % 7), 220, { q: 1.2 }); break;
      case 'cheer': for (let i = 0; i < 9; i++) this.tone(t + i * 0.055 * r, 0.42, 0.055, 420 + 90 * (i * 4 % 9), 660 + 110 * (i * 4 % 9), { type: 'sawtooth', attack: 0.09, wobble: 26, rate: 7 + i % 3, big: true }); this.noise(t, 1.1, 0.16, 1400, 2600, { q: 0.8, attack: 0.25, big: true }); break;
      case 'bell': for (const [f, d] of [[1318, 0], [1760, 0.16], [1318, 0.42], [1976, 0.58]]) { this.tone(t + d, 0.9, 0.14, f, f * 0.998, { type: 'triangle', attack: 0.002, big: true }); this.tone(t + d, 0.5, 0.05, f * 2.76, f * 2.75, { attack: 0.002, big: true }); } break;
      case 'coins': [1568, 2093, 2637, 3136].forEach((f, i) => { this.tone(t + i * 0.06, 0.22, 0.14, f * r, f * r, { type: 'square', attack: 0.002 }); }); break;
      // an x-ray hit: time slowing down, the body turning to glass, the bone, the blood
      case 'slowin': this.tone(t, 0.9, 0.5, 210, 38, { type: 'triangle', attack: 0.02, big: true }); this.noise(t, 0.8, 0.4, 3200, 160, { q: 1.2, attack: 0.05, big: true }); break;
      case 'xray': this.tone(t, 0.45, 0.16, 900, 2700, { type: 'triangle', attack: 0.02, wobble: 60, rate: 34, big: true }); this.noise(t, 0.3, 0.16, 5200, 8000, { q: 5, attack: 0.03 }); for (const d of [0.38, 0.72]) { this.tone(t + d, 0.14, 0.7, 62, 40); this.tone(t + d + 0.13, 0.12, 0.45, 54, 36); } break;
      case 'thrum': this.tone(t, 0.75, 0.42, 92, 88, { type: 'triangle', attack: 0.16, wobble: 5, rate: 27, big: true }); this.tone(t, 0.75, 0.12, 276, 264, { type: 'sine', attack: 0.2, wobble: 9, rate: 27 }); break;
      case 'heartbeat': for (const [d, v] of [[0, 1], [0.17, 0.75]]) { this.tone(t + d, 0.20, v, 74, 34, { attack: 0.006, big: true }); this.noise(t + d, 0.05, 0.25 * v, 240, 90, { q: 0.8, big: true }); } break;
      // a breath with a voice under it, never a word
      case 'whisper': for (let i = 0; i < 5; i++) { const s = t + i * 0.085 * r + Math.random() * 0.03; this.noise(s, 0.10, 0.26, 1500 + Math.random() * 1800, 2600 + Math.random() * 1500, { q: 2.6, attack: 0.03 }); this.tone(s, 0.12, 0.08 + 0.16 * depth, 62 + Math.random() * 16, 48, { type: 'sawtooth', attack: 0.03, wobble: 6, rate: 23 }); } break;
      case 'bone': this.noise(t, 0.022, 1.0, 5200, 2400, { q: 0.5 }); this.noise(t + 0.028 * r, 0.03, 0.9, 2600, 1100, { q: 0.8 }); for (let i = 0; i < 6; i++) this.noise(t + 0.05 + i * 0.024 * r, 0.018, 0.65 - i * 0.08, 3600 - i * 330, 1500, { q: 2.2 }); this.tone(t, 0.07, 0.8, 420 * r, 120, { type: 'square' }); this.tone(t, 0.6, 1.0, 96, 28, { big: true }); break;
      case 'gush': this.noise(t, 0.45, 0.55, 1700, 340, { q: 0.8, attack: 0.03 }); for (let i = 0; i < 6; i++) this.tone(t + 0.08 + i * 0.05 * r, 0.05, 0.16, 300 + Math.random() * 260, 150, { attack: 0.004 }); break;
      case 'empty': this.tone(t, 0.09, 0.2, 190, 140, { type: 'square' }); break;
    }
    this.boost = 1;
  }
  // the same sounds from further away: loud() gives 0 to 1. For fights that are only watched, see show.js
  afar(loud) { const far = this, throats = new Set(), at = f => (...a) => { const k = loud(); if (k < 0.04) return; this.near = k; try { f(...a); } finally { this.near = 1; } }; return { play: at((...a) => this.play(...a)), special: at((...a) => this.special(...a)), charge() {}, ready: () => true, strike: at((...a) => this.strike(...a)),
    // the yells of these fighters only: nobody else falls silent when a watched fight ends
    get takes() { return far.takes; }, yells: this.yells, quiet: (who, ...a) => this.quiet(who, ...a), hush: () => { for (const who of throats) this.quiet(who, 0.05); throats.clear(); },
    yell: (who, stage, form) => { const k = loud(); if (k < 0.04) return this.quiet(who, 0.12); throats.add(who); this.near = k; try { return this.yell(who, stage, form); } finally { this.near = 1; } } }; }
  // Each element has its own voice: one sound for the cast and one for the impact.
  special(el, part) {
    el = this.voice?.(el, part) || el;                              // the race specials borrow voices, see race-arts.js
    if (!this.ready(el + part)) return; const t = this.ctx.currentTime + 0.002, N = (a, ...x) => this.noise(t + a, ...x), T = (a, ...x) => this.tone(t + a, ...x), B = { big: true }, cast = part === 'cast', thump = (k = 1) => { T(0, 0.5 * k, 0.9, 140, 30, B); N(0, 0.35 * k, 0.6, 2200, 180, { type: 'lowpass', big: true }); };
    switch (el) {
      case 'Ember': if (cast) { N(0, 0.6, 0.6, 300, 1400, { q: 0.5, attack: 0.1, big: true }); T(0, 0.5, 0.3, 90, 180, { type: 'sawtooth' }); } else { thump(1.2); for (let i = 0; i < 6; i++) N(0.1 + i * 0.07, 0.10, 0.3, 900 + 300 * i, 400, { q: 0.8 }); } break;
      case 'Storm': if (cast) { for (let i = 0; i < 9; i++) N(i * 0.05 + Math.random() * 0.02, 0.03, 0.45, 5500, 2500, { type: 'highpass' }); T(0, 0.5, 0.18, 60, 120, { type: 'square', wobble: 30, rate: 60 }); } else { N(0, 0.05, 0.9, 7000, 2000, { type: 'highpass', big: true }); N(0.03, 0.9, 0.8, 1500, 90, { type: 'lowpass', big: true }); T(0, 0.4, 0.6, 90, 28); } break;
      case 'Tide': if (cast) { N(0, 1.0, 0.7, 240, 1100, { type: 'lowpass', attack: 0.4, big: true }); T(0, 0.8, 0.2, 70, 130); } else { N(0, 0.9, 0.8, 3800, 350, { type: 'lowpass', big: true }); for (let i = 0; i < 5; i++) T(0.1 + i * 0.08, 0.08, 0.16, 500 + 170 * (i * 3 % 5), 900 + 200 * i); } break;
      case 'Frost': if (cast) for (let i = 0; i < 8; i++) { T(i * 0.045, 0.22, 0.14, 1600 + 260 * i, 1500 + 250 * i, { type: 'triangle', big: true }); N(i * 0.045, 0.05, 0.25, 6000, 3500); } else { N(0, 0.3, 0.7, 7500, 2500, { type: 'highpass', big: true }); for (let i = 0; i < 9; i++) T(i * 0.03, 0.3, 0.11, 2100 + 530 * (i * 4 % 9), 1900 + 500 * (i * 4 % 9), { type: 'triangle', big: true }); T(0, 0.3, 0.6, 120, 40); } break;
      case 'Gale': if (cast) { N(0, 1.1, 0.6, 350, 1900, { q: 2.4, attack: 0.35, big: true }); N(0.1, 0.9, 0.35, 900, 3400, { q: 4, attack: 0.3 }); } else { N(0, 0.6, 0.7, 2800, 300, { q: 1.2, big: true }); T(0, 0.3, 0.6, 130, 45); } break;
      case 'Stone': if (cast) { T(0, 0.9, 0.7, 52, 34, { type: 'triangle', wobble: 12, rate: 17, big: true }); for (let i = 0; i < 6; i++) N(i * 0.06, 0.12, 0.45, 500, 140, { type: 'lowpass' }); } else { thump(1.5); for (let i = 0; i < 6; i++) T(0.12 + i * 0.07, 0.10, 0.35, 130 - 9 * i, 60); } break;
      case 'Venom': if (cast) { N(0, 0.7, 0.4, 4200, 6800, { q: 2, attack: 0.15 }); T(0, 0.6, 0.2, 180, 130, { type: 'sawtooth', wobble: 40, rate: 14 }); } else { T(0, 0.12, 0.6, 210, 60); for (let i = 0; i < 9; i++) T(0.06 + i * 0.07, 0.07, 0.22, 240 + 60 * (i * 5 % 7), 620 + 40 * i); } break;
      case 'Blossom': if (cast) { [523, 659, 784, 988, 1175].forEach((f, i) => T(i * 0.08, 0.5, 0.16, f, f, { type: 'triangle', big: true })); N(0, 0.8, 0.2, 1800, 4200, { q: 1.5, attack: 0.3 }); } else { thump(0.7); [784, 988, 1175, 1568].forEach(f => T(0.04, 0.9, 0.12, f, f, { type: 'triangle', big: true })); } break;
      case 'Lunar': if (cast) { T(0, 0.9, 0.24, 440, 442, { attack: 0.2, big: true }); T(0, 0.9, 0.16, 659, 657, { attack: 0.25, big: true }); N(0.05, 0.2, 0.4, 1800, 6200, { q: 2, attack: 0.05 }); } else { N(0, 0.16, 0.7, 6800, 1600, { q: 1.6, big: true }); T(0, 0.7, 0.2, 1320, 1310, { big: true }); T(0, 0.2, 0.6, 150, 50); } break;
      case 'Solar': if (cast) { T(0, 1.0, 0.35, 110, 440, { type: 'sawtooth', attack: 0.4, big: true }); T(0, 1.0, 0.25, 165, 660, { type: 'triangle', attack: 0.4, big: true }); } else { thump(2); N(0.1, 1.1, 0.5, 900, 120, { type: 'lowpass', attack: 0.1, big: true }); [220, 277, 330].forEach(f => T(0.05, 1.0, 0.16, f, f, { type: 'sawtooth', big: true })); } break;
      case 'Void': if (cast) { T(0, 1.0, 0.6, 260, 28, { attack: 0.05, wobble: 8, rate: 7, big: true }); N(0, 0.9, 0.4, 2600, 90, { q: 2, attack: 0.5 }); } else { T(0, 1.1, 1.0, 85, 22, { big: true }); N(0, 0.5, 0.6, 180, 3200, { q: 0.8, big: true }); } break;
      case 'Crystal': if (cast) { T(0, 0.16, 0.4, 300, 90, { type: 'sawtooth' }); for (let i = 0; i < 6; i++) T(0.03 + i * 0.05, 0.35, 0.12, 1180 * 1.122 ** (i * 2), 1175 * 1.122 ** (i * 2), { big: true }); } else { N(0, 0.2, 0.6, 8000, 3200, { type: 'highpass', big: true }); [1480, 1865, 2217, 2960].forEach((f, i) => T(i * 0.025, 0.7, 0.13, f, f, { big: true })); T(0, 0.2, 0.5, 170, 60); } break;
      case 'Crimson': if (cast) for (let i = 0; i < 4; i++) N(i * 0.13, 0.12, 0.6, 5200, 900, { q: 1.8, attack: 0.015 }); else { N(0, 0.28, 0.9, 6400, 500, { q: 1.2, big: true }); T(0, 0.4, 0.9, 170, 32, B); this.roar(t, 0.5, 0.9, 0.3); } break;
      case 'Spirit': if (cast) [392, 494, 587, 740, 880].forEach((f, i) => T(i * 0.09, 0.9, 0.14, f, f * 1.01, { attack: 0.1, wobble: 5, rate: 5, big: true })); else { thump(0.9); T(0, 1.0, 0.26, 880, 440, { attack: 0.02, wobble: 14, rate: 6, big: true }); } break;
      case 'Dragon': if (cast) { this.roar(t, 1.1, 1, 0.6); N(0, 1.0, 0.45, 260, 1300, { q: 0.6, attack: 0.06, big: true }); } else { thump(1.6); T(0, 0.8, 0.3, 65, 60, { type: 'sawtooth', wobble: 9, rate: 27, big: true }); } break;
      default: if (cast) this.play('beam'); else thump(1);
    }
  }
  // steady rain; k 0 to 1
  rain(k) {
    if (!this.ctx || this.muted || k < 0.02) { if (this.wet) { const { g, n } = this.wet, t = this.ctx.currentTime; g.gain.setTargetAtTime(0.0001, t, 0.4); n.stop(t + 2); this.wet = null; } return; }
    if (!this.wet) { if (this.ctx.state !== 'running') return; const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.white; n.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.35; g.gain.value = 0.0001; n.connect(f); f.connect(g); g.connect(this.out); n.start(); this.wet = { g, n }; }
    this.wet.g.gain.setTargetAtTime(0.10 * k, this.ctx.currentTime, 0.4);
  }
  charge(on) {
    if (on && !this.hum && this.ready('charge', 0)) { const c = this.ctx, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(), n = c.createBufferSource(), ng = c.createGain(), os = [55, 82.5, 110.7].map(q => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(q, t); o.frequency.exponentialRampToValueAtTime(q * 2.2, t + 3); o.connect(f); o.start(t); return o; }); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1500, t + 3); n.buffer = this.white; n.loop = true; ng.gain.value = 0.35; n.connect(ng); ng.connect(f); n.start(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.10, t + 0.25); f.connect(g); g.connect(this.out); this.hum = { g, nodes: [...os, n] }; }
    if (!on && this.hum) { const { g, nodes } = this.hum, t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.05); nodes.forEach(o => o.stop(t + 0.3)); this.hum = null; }
  }
}
