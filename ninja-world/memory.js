// Rivals that remember. Each one counts which moves the player leans on, and comes back with an answer to the favourites.
//   const memory = makeMemory(G, kept);        saved in ninja-game-v1 as `memory`: for each rival { n: fights, w: player's wins, m: { move: weight } }
//   memory.begin(fight, 'r3')                  gives fight.mind what rival 3 knows; without a key the rival learns nothing
//   memory.end(won)                            after the fight: what was seen is added, and older habits fade
//   memory.studied('r3', difficulty)           the moves he has an answer to, best known first
// During the fight Mind watches the player's moves, and act() takes over from the usual computer opponent while a counter plays.
// Every counter is announced by a glint, costs him a pause before the next one, and can be made to miss: a missed counter makes him doubt it.
import * as THREE from 'three';
import { Poser, REST } from './ninja-poses.js';
import { puff, tornado } from './ninja-tricks.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), R = Math.random, UP = V(0, 1, 0);

// how often a move is used in an ordinary fight, so that a favourite is one used more than usual, and what a rival says who knows it
export const HABITS = {
  attack: { usual: 9, name: 'punch combos', say: ['Same combo again? I counted every hit.', 'I can feel that punch coming.'] },
  heavy: { usual: 4, name: 'heavy kicks', say: ['That big kick won\u2019t land twice.', 'You wind up too long.'] },
  shot: { usual: 5, name: 'shots', say: ['Throw another one. I\u2019ll send it back.', 'Your shots are mine now.'] },
  special: { usual: 2, name: 'special attack', say: ['I\u2019ve seen your best move. I was waiting for it.', 'Your special? Too slow.'] },
  guard: { usual: 5, name: 'guard', say: ['Hide behind that guard. I\u2019ll break it.', 'No wall holds me twice.'] },
  vanish: { usual: 2.5, name: 'vanishing', say: ['Vanish. I know where you\u2019ll appear.', 'I don\u2019t need eyes to find you.'] },
  charge: { usual: 3, name: 'charging up', say: ['You won\u2019t get time to charge.', 'Rest later. Fight now.'] },
  dodge: { usual: 6, name: 'dodging', say: ['Dodge left, dodge right. I know the rhythm.', 'You can\u2019t dodge what\u2019s already there.'] },
};
const KEYS = Object.keys(HABITS), casts = n => n.startsWith('Sig') || n === 'Art' || n === 'Blast', read = m => KEYS.filter(k => m[k] > 0).sort((p, q) => m[q] / HABITS[q].usual - m[p] / HABITS[p].usual);
export const kindOf = (n, f) => n === 'Jab' ? 'attack' : n === 'Kick' || n === 'Uppercut' && f?.launcher ? 'heavy' : n === 'Shot' ? 'shot' : casts(n) ? 'special' : n === 'Vanish' ? 'vanish' : /^(Slip|Hop|Dash)/.test(n) ? 'dodge' : null;

// ---------- the counters' own moves
const CLIPS = {
  // the punch is caught in the open left hand, and the arm is twisted down and away
  Catch: [0.62, 0.5, k => [k(0), k(0.09, { yaw: -30, twist: -22, lean: 2, l: [0.10, 1.30, 0.50], r: [-0.30, 1.06, -0.02], hip: [0, -0.05, 0.04] }), k(0.16, { yaw: -34, twist: -24, l: [0.02, 1.31, 0.54], r: [-0.34, 1.04, -0.06], hip: [0, -0.08, 0.06] }), k(0.32, { yaw: 24, twist: 30, lean: 16, l: [0.40, 0.98, 0.16], r: [-0.30, 1.22, 0.10], hip: [0.04, -0.20, 0.08], fl: [0.28, 0.30, 24, 0, 0] }), k(0.62, { yaw: 6, twist: 10, l: [0.28, 1.12, 0.24] })]],
  // a flat backhand across the body sends a shot back where it came from
  Swat: [0.46, 0.34, k => [k(0), k(0.06, { yaw: 24, twist: 34, l: [0.26, 1.16, 0.16], r: [0.26, 1.36, 0.22], w: [0.8, 0.5, 0.2], hip: [0, -0.06, 0] }), k(0.15, { yaw: -40, twist: -36, lean: 8, r: [-0.60, 1.34, 0.34], w: [-0.9, 0.3, 0.4], l: [0.34, 1.02, -0.06], hip: [-0.04, -0.10, 0.06] }), k(0.24, { yaw: -44, twist: -40, r: [-0.64, 1.22, 0.16], w: [-1, 0, 0.1], l: [0.34, 1.02, -0.10] }), k(0.46)]],
  // sinks low with the fist far back, then drives an open palm straight through a guard
  Crush: [1.05, 0.86, k => [k(0), k(0.18, { yaw: -52, twist: -40, lean: 10, hip: [0, -0.26, -0.10], r: [-0.34, 1.00, -0.34], w: [0, 0.4, -1], l: [0.06, 1.28, 0.46], fl: [0.18, 0.36, 8, 0, 0], fr: [-0.22, -0.34, -60, 0, 0] }), k(0.44, { yaw: -60, twist: -46, lean: 12, hip: [0, -0.32, -0.14], r: [-0.36, 0.98, -0.40], w: [0, 0.3, -1], l: [0.06, 1.30, 0.48], fl: [0.18, 0.36, 8, 0, 0], fr: [-0.22, -0.36, -62, 0, 0] }), k(0.56, { yaw: 34, twist: 34, lean: 20, hip: [0, -0.22, 0.26], r: [-0.02, 1.26, 0.86], w: [0, 0.3, 1], l: [0.36, 1.00, -0.18], fl: [0.18, 0.62, 6, 0, 0], fr: [-0.20, -0.30, -40, 0, 40] }), { ...k(0.70, { yaw: 38, twist: 36, lean: 22, hip: [0, -0.24, 0.28], r: [-0.02, 1.25, 0.88], w: [0, 0.3, 1], l: [0.36, 1.00, -0.20], fl: [0.18, 0.62, 6, 0, 0], fr: [-0.20, -0.30, -40, 0, 42] }), hold: true }, k(1.05)]],
  // without looking round: the elbow, then the back of the fist, for whoever appears behind
  Sense: [0.62, 0.46, k => [k(0), k(0.08, { spin: 40, yaw: 10, twist: 26, look: -30, nod: 8, r: [-0.10, 1.26, 0.40], l: [0.10, 1.30, 0.40], hip: [0, -0.10, 0] }), k(0.20, { spin: 300, yaw: -30, twist: -40, lean: 6, r: [-0.68, 1.38, 0.28], w: [-1, 0.1, 0.3], l: [0.34, 1.10, -0.04], hip: [0, -0.12, 0], fl: [0.24, 0.10, 0, 0, 0], fr: [-0.24, -0.10, -30, 0, 0] }), k(0.30, { spin: 350, yaw: -34, twist: -44, r: [-0.66, 1.30, 0.10], w: [-1, 0, 0], l: [0.34, 1.08, -0.08] }), k(0.62, { spin: 360 })]],
};
const cache = {};
export function teachCounters(ninja) { const P = new Poser(ninja); for (const n in CLIPS) { const [s, cancel, make] = CLIPS[n]; ninja.learn(n, cache[n] ||= P.clip(n, make((t, p = {}) => ({ ...REST, ...p, t })), s), { loop: false, cancel }); } }

export class Mind {
  // knows: moves he already has an answer to; meets: how often they fought
  constructor(fight, { knows = [], meets = 0, dull = false } = {}) { this.g = fight; this.trust = Object.fromEntries(knows.map(k => [k, 1])); this.meets = meets; this.dull = dull; this.count = {}; this.cool = 2.2; this.plan = null; this.last = -1; this.held = 0; this.charged = 0; this.watch = null; this.done = 0; }
  knows(k) { return this.trust[k] > 0.3; }
  get r() { return this.g.rival; } get h() { return this.g.hero; }
  // every frame of the fight: what is the player doing?
  step(dt) {
    const g = this.g, h = this.h; if (g.state !== 'fight') return; this.cool -= dt; const cur = h.n.current;
    if (this.last < 0) this.last = h.n.starts; else if (h.n.starts !== this.last) { this.last = h.n.starts; const k = kindOf(cur, h); if (k && !(k === 'shot' && h.tool?.id === 'food')) this.note(k); }
    if (cur === 'Guard' || cur === 'GuardHit') { if (this.held < 0.45 && this.held + dt >= 0.45) this.note('guard'); this.held += dt; } else this.held = 0;
    if (h.charging) { if (this.charged < 0.35 && this.charged + dt >= 0.35) this.note('charge'); this.charged += dt; } else this.charged = 0;
    // did the last counter land? A miss makes him doubt what he knew, and gives the player a little energy
    const w = this.watch; if (w && (w.t -= dt) <= 0) { this.watch = null; if (h.hp >= w.hp && !h.dead) { this.trust[w.k] *= 0.5; h.gain(0.12); g.fx.ring(h.pos.clone().setY(0.05), h.colors[0], { size: 1.8, life: 0.4 }); g.emit('outwit', h, w.k); } }
  }
  note(k) {
    const g = this.g, D = g.difficulty, r = this.r; this.count[k] = (this.count[k] || 0) + 1;
    // he also learns while fighting: a move used far more than usual is read before the fight is over
    if (!(k in this.trust) && this.count[k] / HABITS[k].usual > [1.9, 1.3, 0.95][D] && read(this.count)[0] === k) { this.trust[k] = 0.85; if (!r.dead) { this.glint(); g.emit('learn', r, k); } return; }
    if (this.plan || this.cool > 0 || !this.knows(k) || !this.able(k)) return;
    if (R() > Math.min(0.75, [0.32, 0.38, 0.5][D] + 0.03 * this.meets) * this.trust[k] * (this.dull ? 0.5 : 1)) { this.cool = 0.8; return; }
    this.plan = { k, t: 0, i: 0 }; this.hp = this.h.hp;
  }
  able(k) { const r = this.r, d = r.pos.distanceTo(this.h.pos); if (r.dead || r.away || r.down || r.n.transforming || r.dazed > 0 || casts(r.n.current) || /^(Hurt|Stagger|T_)/.test(r.n.current)) return false; return k === 'attack' ? d < 2.7 : k === 'heavy' ? d < 3.6 : k === 'guard' ? d < 3.6 : k === 'charge' ? d > 1.6 : k === 'shot' ? d > 1.9 : true; }
  // the sign that he has read it: his eye flashes
  glint(size = 1) {
    const g = this.g, r = this.r, at = r.n.bone('Head', V()).add(V(0, 0.10, 0)), c = r.colors[0]; g.sound?.play('read');
    g.fx.add(0.42, put => [[1.5, 0.05, '#ffffff'], [0.9, 0.035, c], [0.34, 0.2, '#ffffff']].flatMap(([l, w, q], i) => [0, 1].map(j => { const s = new THREE.Shape(); s.moveTo(-l / 2, 0); s.lineTo(0, w / 2); s.lineTo(l / 2, 0); s.lineTo(0, -w / 2); const m = put(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: q, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false }), 12); m.userData.a = j * Math.PI / 2 + i * 0.4; return m; })), (P, u, t, dt, G) => { r.n.bone('Head', G.position); G.position.y += 0.10; if (g.eye) G.quaternion.copy(g.eye.quaternion); const o = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6; P.forEach(m => { m.rotation.z = m.userData.a + u * 0.9; m.scale.setScalar(o * size + 1e-3); m.material.opacity = 1 - u ** 3; }); }, at);
  }
  tell(line = true) { const g = this.g, p = this.plan, r = this.r; this.glint(1.25); g.slowmo(0.2); r.n.arms?.tricks?.run?.('blur', { t: 0.35, gap: 0.04 }); r.want = null; r.casting = null; g.emit('read', r, { k: p.k, first: !this.done++ }); }
  finish(A, plan = 'wait', wait = 0.4, hits = 0) { const p = this.plan; this.plan = null; this.cool = [7, 5, 3.6][this.g.difficulty]; this.watch = { k: p.k, hp: this.hp, t: 1.3 }; A.plan = plan; A.t = wait; A.hits = hits; A.guard = A.charge = false; A.move.set(0, 0, 0); return A; }
  blink(turn, far) { const T = this.r.n.arms?.tricks; if (!T?.act) return; T.act.foe = this.h; T.goto(T.round(turn, far)); T.turned = false; this.r.pos.y = 0; this.g.bound(this.r); this.r.face(1); this.g.sound?.play('vanish'); }
  blow(S, reach) { const r = this.r, h = this.h, g = this.g; if (h.away || h.dead || h.safe > 0 || h.down || r.pos.distanceTo(h.pos) > reach) return false; r.combo++; r.comboT = 1.3; g.shake(1); h.take(r, S); return true; }

  // The counter being played, a frame at a time. True while he is busy with it: the usual opponent waits.
  act(dt, A) {
    const p = this.plan; if (!p) return false; const g = this.g, r = this.r, h = this.h, n = r.n; if (g.state !== 'fight' || r.dead || r.down || r.n.transforming || p.t > 0 && /^(Stagger|HurtUp|Launch)/.test(n.current)) { this.plan = null; this.cool = 2; return false; }
    A.guard = A.charge = false; A.move.set(0, 0, 0); A.t = 0.3; if (!p.i) { p.i = 1; p.step = 0; this.tell(); } p.t += dt; let i = 0; const cue = (t, go) => { i++; if (p.step === i - 1 && p.t >= t) { p.step = i; p.mark = p.t; go(); } };
    switch (p.k) {
      case 'attack':
        r.safe = Math.max(r.safe, 0.12); cue(0, () => { n.play('Catch'); r.face(1); });
        cue(0.13, () => { const at = r.chest(V()).lerp(h.chest(V()), 0.45); g.sound?.play(r.armed ? 'clang' : 'catch'); g.fx.flash(at, '#ffffff', 0.55); g.fx.ring(at, r.colors[0], { size: 1.5, life: 0.35, flat: false, dir: h.chest(V()) }); g.fx.spray(at, ['#fff3b0', r.colors[0], '#ffffff'], { n: 26, speed: 6, size: 0.04 }); g.shake(0.9); g.slowmo(0.34); h.want = null; h.combo = 0; if (!h.dead && !h.down && !h.away && !h.n.transforming && r.pos.distanceTo(h.pos) < 3) { h.face(1); h.struck = true; h.n.play('Stagger'); } });
        cue(0.36, () => { r.press('heavy'); }); if (p.t > 0.4) { this.finish(A, 'wait', 0.55); return true; } break;
      case 'heavy':
        r.safe = Math.max(r.safe, p.t < 0.35 ? 0.15 : 0); cue(0.06, () => { this.blink(180, 1.25); g.slowmo(0.3); }); cue(0.30, () => { r.face(1); r.press('attack'); }); if (p.t > 0.34) { this.finish(A, 'combo', 1.2, 3); return true; } break;
      case 'shot':
        // knives and bombs are sidestepped, an energy shot is sent back, see swat()
        if (h.tool) { cue(0.10, () => { this.blink(R() < 0.5 ? 70 : -70, 1.5); }); r.safe = Math.max(r.safe, p.t < 0.5 ? 0.12 : 0); cue(0.42, () => r.press('attack')); if (p.t > 0.46) { this.finish(A, 'combo', 1.1, 2); return true; } }
        else if (p.t > 1.5) { this.finish(A, 'close', 0.4); return true; } r.face(1 - Math.exp(-dt * 10)); break;
      case 'special': {
        const m = h.n.moves[h.n.current], casting = casts(h.n.current); r.safe = Math.max(r.safe, 0.15); if (!casting && p.step === 0) { this.plan = null; this.cool = 1; return false; }
        if (p.step === 0 && h.n.time > (m.hits?.[0] ?? m.hit ?? 0.5) - 0.07) { p.step = 1; p.mark = p.t; r.vanish(); g.slowmo(0.4); break; }
        if (p.step === 1 && !r.away && p.t > p.mark + 0.3 && (!casting || p.t > p.mark + 1.1)) { r.face(1); if (r.pos.distanceTo(h.pos) > 2) this.blink(180, 1.3); tornado(g.fx, r, r.colors[0], { life: 0.5, size: 0.9 }); r.safe = 0; r.press('heavy'); this.finish(A, 'wait', 0.6); return true; } break; }
      case 'guard':
        cue(0, () => { n.play('Crush'); r.face(1); g.sound?.play('gather', { level: 90 }); g.fx.windup(o => n.bone('RightFingers1', o), r.colors, 0.5); });
        if (p.t < 0.44) r.face(1 - Math.exp(-dt * 12)); else if (p.t < 0.6) { a.copy(h.pos).sub(r.pos).setY(0); const d = a.length(); if (d > 1.15 && d < 4) r.pos.addScaledVector(a.normalize(), Math.min(d - 1.15, dt * 17)); }
        cue(0.56, () => { const held = h.guarding(r), at = h.chest(V()).lerp(r.chest(V()), 0.35); g.sound?.play('bigswing'); if (!this.blow({ dmg: held ? 120 : 62, react: 'Stagger', breaks: true, heavy: true, freeze: 0.14, skill: 'heavy' }, 1.9)) return; if (held) { h.energy = Math.max(0, h.energy - 0.15); g.sound?.play('shatter'); g.slowmo(0.35); g.fx.boom(at, [h.colors[0], '#ffffff'], 1.1); g.fx.spray(at, [h.colors[0], '#ffffff'], { n: 34, speed: 6, size: 0.10, shape: 'chip', gravity: 9, life: 0.9 }); } });
        if (p.t > 0.92) { this.finish(A, 'combo', 1, 2); r.press('attack'); return true; } break;
      case 'vanish':
        r.safe = Math.max(r.safe, p.step ? 0 : 0.2); if (!p.step) { if (h.away) break; p.step = 1; p.mark = p.t; n.play('Sense'); r.safe = 0.3; g.fx.ring(r.pos.clone().setY(1.1), r.colors[0], { size: 1.7, life: 0.3 }); break; }
        if (p.step === 1 && p.t > p.mark + 0.2) { p.step = 2; r.face(1); g.sound?.play('bigswing'); h.safe = 0; this.blow({ dmg: 66, react: 'KnockDown', heavy: true, freeze: 0.12, skill: 'heavy' }, 2.1); } if (p.step === 2 && p.t > p.mark + 0.5) { this.finish(A, 'wait', 0.4); return true; } break;
      case 'charge':
        cue(0.16, () => { puff(g.fx, r.pos, 0.9); this.blink(R() < 0.5 ? 0 : 180, 1.35); }); cue(0.30, () => { r.face(1); r.press('attack'); }); if (p.t > 0.34) { this.finish(A, 'combo', 1.2, 3); return true; } break;
      case 'dodge':
        r.safe = Math.max(r.safe, p.t < 0.2 ? 0.1 : 0); cue(0.24, () => { this.blink(R() < 0.5 ? 25 : -25, 1.3); }); cue(0.40, () => { r.face(1); r.press('attack'); }); if (p.t > 0.44) { this.finish(A, 'combo', 1.2, 3); return true; } break;
    }
    return true;
  }
  // an energy shot on its way to him at p, d metres off. True when he has sent it back
  swat(from, at, d) {
    const P = this.plan, r = this.r, g = this.g; if (!P || P.k !== 'shot' || from !== this.h || r.away || r.down || r.dead) return false; if (d < 2.3 && !(P.wind > g.time - 0.3)) { P.wind = g.time; r.n.play('Swat'); r.face(1); } if (d > 0.8) return false;
    const c = from.colors[0], h = this.h; r.safe = 0.1; g.sound?.play('catch'); g.sound?.play('shot'); g.fx.flash(at.clone(), '#ffffff', 0.7); g.fx.ring(at.clone(), c, { size: 1.3, life: 0.3, flat: false, dir: h.chest(V()) }); g.shake(0.5); g.slowmo(0.16); P.t = Math.max(P.t, 0.9);
    g.fx.shot(at.clone(), () => h.chest(V()), r.colors[0], 0.14, 15, (q, e) => { if (e > 0.55 || h.away || h.dead || h.safe > 0) return false; g.fx.spray(q.clone(), r.colors, { n: 14, speed: 4 }); g.fx.flash(q.clone(), r.colors[0], 0.6); h.take(r, { dmg: 34, react: 'HurtA', freeze: 0.04, skill: 'shot' }); return true; }); return true;
  }
}

export function makeMemory(G, kept) {
  const book = {}; let now = null; const take = o => { if (!o || typeof o !== 'object') return; for (const id in o) { const e = o[id]; if (!/^(r\d+|dojo)$/.test(id) || !e || typeof e !== 'object') continue; const n = Math.max(0, Math.round(+e.n) || 0); if (book[id] && book[id].n >= n) continue; const m = {}; for (const k of KEYS) { const v = +e.m?.[k]; if (v > 0) m[k] = Math.min(60, v); } book[id] = { n, w: Math.max(0, Math.round(+e.w) || 0), m }; } }; take(kept);
  const api = {
    of: id => book[id] || null,
    // one move after the first fight, two after the third, three for the hard ones who have met the player often
    studied(id, difficulty = 1) { const e = book[id]; if (!e?.n) return []; return read(e.m).filter(k => e.m[k] / HABITS[k].usual > 0.4).slice(0, Math.min(difficulty + 1, e.n < 3 ? 1 : e.n < 6 ? 2 : 3)); },
    say(id, difficulty) { const [k] = api.studied(id, difficulty); return k ? HABITS[k].say[book[id].n % 2] : ''; },
    note(id, difficulty) { const e = book[id]; if (!e) return ''; const L = api.studied(id, difficulty).map(k => HABITS[k].name); return `You won ${e.w} of ${e.n}.${L.length ? ` Knows your ${L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]}.` : ''}`; },
    begin(fight, id, extra = 0) { now = id ? { id, fight } : null; fight.mind = id ? new Mind(fight, { knows: api.studied(id, Math.min(2, fight.difficulty + extra)), meets: (book[id]?.n || 0) + extra, dull: G.charms?.has('fox') }) : null; return fight.mind; },
    end(won) { if (!now) return; const { id, fight } = now, e = book[id] ||= { n: 0, w: 0, m: {} }, c = fight.mind?.count || {}; now = null; e.n++; if (won) e.w++; for (const k of KEYS) { const v = (e.m[k] || 0) * 0.55 + (c[k] || 0); if (v > 0.2) e.m[k] = +v.toFixed(2); else delete e.m[k]; } G.save(); },
    keep: () => ({ memory: book }), join: s => take(s?.memory),
  };
  return api;
}
