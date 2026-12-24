// Two weapons smashed into one: the first gives the moves, the second its blade, its brand, its gift and its trait. 121 weapons (11 plain, 110 branded) make 13,310 of them.
//   second                       the other half as a number: 1 + 11 * weapon + brand (0 plain, 1 to 10), so 1 to 121; 0 is no fusion
//   codeOf(a, k, second)         a whole fused weapon as one number, readCode(code) takes it apart, titleOf(code) names it
//   new Graft2(arms)             what the second blade looks like; ninja-arms.js calls step() every frame
//   G.fuses                      which ones the player made and carries. Saved in ninja-game-v1 as fuses
// Which second half somebody has: arms.fuseOf = id => second. Online all of them travel as 22 letters, `fuse`.
import * as THREE from 'three';
import { BASES, BRANDS, brandOf, dress } from './brands.js';
import { buildWeapon, WEAPONS } from './ninja-weapons.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MOST = 121, LIST = 200;
const PLAIN = { katana: ['Steel', 'Oath'], twin: ['Twin', 'Fangs'], great: ['Giant', 'Cleaver'], naginata: ['Long', 'Lance'], staff: ['Old', 'Pillar'], club: ['Ogre', 'Hammer'], sickle: ['Hooked', 'Sickle'], chucks: ['Chained', 'Flail'], ki: ['Bright', 'Beam'], living: ['Living', 'Maw'], shuriken: ['Falling', 'Star'] };
export const secondOf = (id, k = 0) => { const b = BASES.indexOf(id); return b < 0 ? 0 : 1 + b * 11 + Math.min(10, Math.max(0, k)); };
export const halfOf = s => { if (!(Number.isInteger(s) && s >= 1 && s <= MOST)) return null; const base = BASES[Math.floor((s - 1) / 11)], k = (s - 1) % 11, brand = brandOf(base, k); return { base, k, brand, color: brand?.color || WEAPONS.find(w => w.id === base).color }; };
export const codeOf = (id, k, second) => { const a = secondOf(id, k), h = halfOf(second); return a && h && h.base !== id ? (a - 1) * MOST + second : 0; };
export const readCode = c => { if (!Number.isInteger(c) || c < 1 || c > MOST * MOST) return null; const second = (c - 1) % MOST + 1, a = halfOf(Math.floor((c - 1) / MOST) + 1), b = halfOf(second); return a.base === b.base ? null : { code: c, second, a, b }; };
const words = (h, last) => { const L = (h.brand?.name || '').split(' ').filter(w => !/^(of|and|the)$/i.test(w)); return h.brand ? L[last ? L.length - 1 : 0] : PLAIN[h.base][last ? 1 : 0]; };
export const titleOf = c => { const f = readCode(c); if (!f) return ''; const x = words(f.a), y = words(f.b, true); return x === y ? `${x} ${PLAIN[f.b.base][1]}` : `${x} ${y}`; };
export const readFuses = s => { const L = /^[0-9a-z]{22}$/.test(s) ? BASES.map((id, i) => { const n = parseInt(s.slice(i * 2, i * 2 + 2), 36), h = halfOf(n); return h && h.base !== id ? n : 0; }) : []; return id => L[BASES.indexOf(id)] || 0; };

// ---------- how it looks: the second blade grows out of the back end, smaller, with its own brand on it and a ring of light where the two meet
export function graft(M, half, second) {
  const h = halfOf(second), B = buildWeapon(h.base, 1), g = new THREE.Group(), turn = new THREE.Group(), box = new THREE.Box3().setFromObject(M[half]), up = M.chain?.from.y < 0, long = Math.max(0.35, M.to.y), size = Math.min(1, Math.max(0.42, 0.8 * long / Math.max(0.3, B.to.y))), at = up ? box.max.y - 0.06 : Math.max(-0.9, box.min.y) + 0.02;
  B.right.position.y = -(h.base === 'shuriken' ? 0 : Math.max(0, B.from.y - 0.10)); turn.add(B.right); let coat = null; if (h.k) { coat = dress(B, 'right', h.base, h.k - 1); coat.position.copy(B.right.position); turn.add(coat); }
  if (!up) turn.rotation.x = Math.PI; turn.scale.setScalar(size); turn.position.y = at; g.add(turn);
  const ring = [h.color, '#ffffff'].map((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.034 + 0.016 * i, 0.007, 6, 22).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 0.7 : 1, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.y = at; g.add(m); return m; });
  g.traverse(o => { o.frustumCulled = false; }); const from = B.from.clone().add(B.right.position), to = B.to.clone().add(B.right.position); turn.updateMatrix(); g.from = from.applyMatrix4(turn.matrix); g.to = to.applyMatrix4(turn.matrix); g.color = h.color;
  g.step = (t, cutting, dt = 0.016) => { coat?.step(t, cutting, dt); B.live?.(t, cutting ? 1 : 0); ring.forEach((m, i) => { m.scale.setScalar(1 + 0.18 * Math.sin(t * 6 + i * 2) + (cutting ? 0.5 : 0)); m.rotation.y = t * (i ? -3 : 2); }); }; return g;
}
export class Graft2 {
  constructor(arms) { this.a = arms; this.key = ''; this.on = []; this.kept = {}; }
  step(dt, cutting) {
    const A = this.a, s = A.model && BASES.includes(A.id) ? A.fused : null, key = s ? `${A.id}${A.shape || 1}.${s.second}` : '';
    if (key !== this.key) { for (const [g] of this.on) g.removeFromParent(); this.key = key; if (Object.keys(this.kept).length > 6) this.kept = {}; this.on = !s ? [] : this.kept[key] ||= ['right', 'left'].filter(h => A.model[h] && !(h === 'left' && A.model.chain)).map(h => [graft(A.model, h, s.second), h]); for (const [g, h] of this.on) (h === 'left' ? A.L : A.R).add(g); }
    const S = A.sweeps.f; if (S && !this.on.length) S.update(dt, false);
    for (const [g, h] of this.on) { const m = A.model[h]; g.scale.copy(m.scale); g.position.copy(m.position); g.visible = A.shown !== false && m.visible && A.pop > 0.05; g.step(A.time, cutting, dt); }
    // the back blade draws its own trail
    if (this.on.length) { const [g] = this.on[0], T = A.sweeps.f ||= new A.sweeps.r.constructor('#fff', A.scene); T.mesh.material.uniforms.color.value.set(g.color); if (cutting && dt > 0 && g.visible) { g.updateWorldMatrix(true, false); T.update(dt, true, g.localToWorld(g.from.clone().lerp(g.to, 0.15)), g.localToWorld(g.to.clone())); } else T.update(dt, false); }
  }
}

// ---------- what the player made
const worth = h => h.brand ? h.brand.price : 400;
export const costOf = c => { const f = readCode(c); return f ? 100 * Math.round((800 + 0.25 * (worth(f.a) + worth(f.b))) / 100) : 0; };
export function makeFuses(G, kept) {
  const A = () => G.armory, own = [], on = {}; let seen = null; const pics = {};
  const add = c => { if (!readCode(c) || own.includes(c)) return false; own.push(c); if (own.length > LIST) own.splice(own.findIndex(x => x !== on[readCode(x).a.base]), 1); return true; };
  const read = s => { for (const c of Array.isArray(s?.own) ? s.own : []) add(c); for (const id of BASES) { const c = +s?.on?.[id]; if (!on[id] && own.includes(c) && readCode(c).a.base === id && readCode(c).a.k === G.brands.on(id)) on[id] = c; } }; read(kept);
  const wears = id => seen ? seen.id === id ? seen.s : 0 : on[id] ? readCode(on[id]).second : 0; A().arms.fuseOf = wears;
  const api = {
    own, on: id => on[id] || 0, get line() { return BASES.map(id => (on[id] ? readCode(on[id]).second : 0).toString(36).padStart(2, '0')).join(''); },
    // the shop tries weapons on: nothing fused is shown then
    try(id, s = 0) { seen = id ? { id, s } : null; }, off(id) { delete on[id]; },
    has: c => own.includes(c), carried: c => { const f = readCode(c); return A().weapon.id === f.a.base && on[f.a.base] === c; },
    // the weapons that can be thrown in: [second, ...] for everything the player owns
    get parts() { return BASES.flatMap(id => [...(A().owned.has(id) ? [secondOf(id)] : []), ...BRANDS.filter(b => b.base === id && G.brands.has(b.n)).map(b => secondOf(id, b.kind + 1))]); },
    use(c) { const f = readCode(c); if (!own.includes(c)) return false; const id = f.a.base; if (!A().owned.has(id)) A().grant(id); if (f.a.k) { if (!G.brands.has(f.a.brand.n)) G.brands.win(f.a.brand.n); G.brands.use(f.a.brand.n); } else { G.brands.plain(id); A().use(id); } on[id] = c; G.save(); A().refresh(); return true; },
    // costs coins; both weapons stay in the rack
    make(c) { const f = readCode(c); if (!f || own.includes(c) || !A().pay(costOf(c))) return false; add(c); return api.use(c); },
    win(c) { if (!add(c)) return false; G.save(); return true; },
    picture: c => pics[c] ||= A().portrait(readCode(c).a.brand || { base: readCode(c).a.base }, readCode(c).second),
    keep: () => ({ fuses: { own: [...own], on: { ...on } } }), join(s) { read(s?.fuses); A().refresh(); },
  };
  return api;
}
// elites now and then and legends often carry one. Everybody sees the same, because it follows from who they are
export const fuseFor = (seed, tier, id, k) => { const h = Math.imul(seed ^ 0x51f3, 0x9E3779B1) >>> 0; if (!BASES.includes(id) || h % 100 >= [0, 0, 14, 55][tier]) return 0; const s = 1 + (h >>> 8) % MOST, half = halfOf(s); return half.base === id ? secondOf(BASES[(BASES.indexOf(id) + 3) % 11], half.k) : s; };
