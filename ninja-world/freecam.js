// The free cam: walks round the ninja in the world, in the dojo or in the middle of a paused fight, and takes a picture. The picture goes to darkroom.js to be edited, and from there to Trapagram or onto the phone.
//   const cam = G.freecam = makeFreecam(G, { dojo, world, mode, draw, resize })     made by game.js; draw() draws one frame, resize() puts the picture back to the size of the screen
//   cam.open(from)            from: 'world', 'dojo' (opened from Origins) or 'fight' (from the pause menu, where time stands still)
//   cam.step(dt, play)        instead of the frame's own step while it is on. play(dt) moves the game on
//   cam.hides                 the editor covers everything: nothing needs to be drawn
// Free flies anywhere near the ninja. The other five hang on the ninja and differ in how far, how high and how wide: see MODES.
// A picture is drawn once more at its own size and shape, so it does not depend on the phone's screen. The depth of the picture comes along for the blur behind the ninja.
import * as THREE from 'three';
import { EMOTES } from './emotes.js';
import { makeDarkroom } from './darkroom.js';
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false && k !== '')); return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), $ = id => document.getElementById(id);

// A slider that also works while the whole game is drawn a quarter turn round, where the browser's own does not. from and to are its ends, at is where it stands, zero is where the coloured part begins
export function slider(G, name, { from, to, at, zero = from, set, word = v => Math.round(v * 100) }) {
  const fill = el('u'), box = el('i', {}, fill, el('b')), num = el('em'), e = el('div', { className: 'pslide', tabIndex: 0 }, el('span', { textContent: name }), box, num); e.setAttribute('role', 'slider'); e.setAttribute('aria-label', name); e.setAttribute('aria-valuemin', from); e.setAttribute('aria-valuemax', to); const k = v => (v - from) / (to - from);
  const show = () => { const a = k(at), z = k(zero); fill.style.left = `${Math.min(a, z) * 100}%`; fill.style.width = `${Math.abs(a - z) * 100}%`; box.lastChild.style.left = `${a * 100}%`; num.textContent = word(at); e.setAttribute('aria-valuenow', +at.toFixed(2)); }, put = v => { v = clamp(v, from, to); if (Math.abs(v - zero) < (to - from) * 0.025) v = zero; if (v === at) return; at = v; show(); set(at); };
  let held = null; const drag = p => { const r = box.getBoundingClientRect(), a = G.view.turned ? (p.clientY - r.top) / r.height : (p.clientX - r.left) / r.width; put(from + clamp(a, 0, 1) * (to - from)); };
  e.addEventListener('pointerdown', p => { p.stopPropagation(); held = p.pointerId; try { e.setPointerCapture(held); } catch {} drag(p); }); e.addEventListener('pointermove', p => { if (p.pointerId === held) drag(p); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { held = null; });
  e.addEventListener('keydown', p => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[p.code]; if (d) { p.preventDefault(); p.stopPropagation(); put(at + d * (to - from) / 20); } }); show(); e.put = v => { at = clamp(v, from, to); show(); }; return e;
}

// far and high: least, at the start, most. high is the angle over the level, aim how high on the body it looks (1 = the head), wide the lens in degrees, side the angle from the front, spin how fast it goes round by itself
const MODES = {
  free: { name: 'Free', wide: 50 },
  orbit: { name: 'Orbit', far: [1.2, 4.6, 30], high: [-0.35, 0.16, 1.45], aim: 0.62, wide: 42, side: 0.5 },
  selfie: { name: 'Selfie', far: [0.75, 1.25, 2.4], high: [-0.5, 0.14, 0.9], aim: 0.95, wide: 62, side: -0.32, tip: -6 },
  drone: { name: 'Drone', far: [4, 11, 60], high: [0.05, 0.42, 1.4], aim: 0.5, wide: 55, side: 0.4, spin: 0.24 },
  low: { name: 'Low', far: [1.2, 2.7, 12], high: [-0.3, -0.19, 0.1], aim: 0.8, wide: 74, side: 0.55, floor: 0.16 },
  wild: { name: 'Random', far: [1.1, 4, 26], high: [-0.35, 0.2, 1.3], aim: 0.65, wide: 50, side: 0.5 },
};
const SHAPES = [['4:5', 4 / 5, 864, 1080], ['1:1', 1, 1000, 1000], ['16:9', 16 / 9, 1280, 720]], TIMES = [['Time runs', 1], ['Slow motion', 0.2], ['Time stands still', 0]];
const CSS = `#shoot{display:none;position:fixed;inset:0 calc(-1*var(--r)) 0 calc(-1*var(--l));z-index:3;touch-action:none;overflow:hidden;-webkit-user-select:none;user-select:none}body.shooting #shoot{display:block}body.shooting #game>:not(#view,#shoot,#darkroom,#flash){visibility:hidden!important;opacity:0!important;pointer-events:none!important}body.shooting #game>:not(#view,#shoot,#darkroom,#flash) *{visibility:hidden!important;pointer-events:none!important}
#finder{position:absolute;left:50%;top:50%;translate:-50% -50%;box-shadow:0 0 0 2000px #0d0b14a8;outline:2px solid #fff8ecc0;pointer-events:none}#finder::before,#finder::after{content:"";position:absolute;border:0 solid #ffffff38}#finder::before{inset:0 33.333%;border-width:0 1px}#finder::after{inset:33.333% 0;border-width:1px 0}
#shoot button{border-radius:3px;transform:skewX(-9deg);background:#1e1b27;border:2px solid #0d0b14;min-height:42px;padding:0 6px;white-space:nowrap}#shoot button[aria-pressed=true]{background:#fff8ec;color:#0d0b14;box-shadow:0 4px 0 #ff2b3d;font-weight:700}
#sleft{position:absolute;left:calc(var(--l) + 14px);top:10px;bottom:12px;width:min(216px,26cqw);display:flex;flex-direction:column;gap:7px;pointer-events:none}#sright{position:absolute;right:calc(var(--r) + 14px);top:10px;bottom:12px;width:min(226px,27cqw);display:flex;flex-direction:column;gap:7px;pointer-events:none}:is(#sleft,#sright) :is(button,.pslide){pointer-events:auto}
#smodes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#shoot #sclose{align-self:flex-start;width:52px;background:#d22b3c;font-size:28px;line-height:1;padding:0}#sshapes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#shoot #shutter{width:92px;height:92px;min-height:0;padding:0;border-radius:50%;transform:none;background:#ff2b3d;border:6px solid #fff8ec;box-shadow:0 0 0 4px #0d0b14;margin:auto 6px 4px auto}#shoot #shutter:active{scale:.92;background:#ffd23f}
#sstick{margin-top:auto;width:118px;height:118px;border-radius:50%;background:#0d0b1490;border:3px solid #fff8ecb0;position:relative;pointer-events:none}#sstick i{position:absolute;left:33px;top:33px;width:46px;height:46px;border-radius:50%;background:#fff8ec}#srow{display:flex;align-items:flex-end;gap:12px;margin-top:auto}#srise{display:grid;gap:7px}#shoot #srise button{width:62px;height:54px}#srise[hidden]{display:none}
.pslide{display:grid;grid-template-columns:62px 1fr 40px;align-items:center;gap:8px;min-height:40px;padding:0 8px;background:#1e1b27f0;border:2px solid #0d0b14;border-radius:3px;touch-action:none;cursor:pointer;font-size:17px}.pslide i{position:relative;display:block;height:10px;background:#07060b;margin:0 7px}.pslide u{position:absolute;top:0;bottom:0;background:#ffd23f}.pslide i b{position:absolute;top:50%;width:16px;height:26px;translate:-50% -50%;background:#fff8ec;border:2px solid #0d0b14;transform:skewX(-9deg)}.pslide em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}.pslide:focus-visible{outline:3px solid #fff}
#sposes{position:absolute;inset:auto 0 0;padding:12px calc(var(--r) + 14px) 14px calc(var(--l) + 14px);background:#0d0b14f2;border-top:4px solid #fff8ec;display:grid;grid-template-columns:repeat(8,1fr);gap:7px;animation:sposein .22s cubic-bezier(.2,1.1,.4,1)}#sposes[hidden]{display:none}#sposes button{overflow:hidden;text-overflow:ellipsis;font-size:clamp(13px,1.9cqw,17px)}@keyframes sposein{from{translate:0 100%}}
@container(orientation:portrait){#sleft{width:44cqw}#sright{width:46cqw}#sposes{grid-template-columns:repeat(4,1fr)}}@container(max-height:350px){:is(#sleft,#sright){gap:5px;top:6px;bottom:6px}#shoot button{min-height:36px}.pslide{min-height:34px}#shoot #shutter{width:74px;height:74px}#sstick{width:96px;height:96px}#sstick i{left:22px;top:22px}#shoot #srise button{height:44px}}
@media(prefers-reduced-motion:reduce){#sposes{animation:none}}`;

export function makeFreecam(G, { dojo, world, mode, draw, resize }) {
  const { view, sound, motion, renderer, lens } = G; document.head.append(el('style', { textContent: CSS }));
  let on = false, from = '', kind = 'orbit', shape = 0, time = 0, who = 0, cam = null, W = null, back = null, editing = false, fresh = true, clock = 0;
  const P = new THREE.Vector3(), aim = new THREE.Vector3(), goal = new THREE.Vector3(), eyeAt = new THREE.Vector3(), v = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, rise = { up: 0, down: 0 }, keys = new Set(), s = { side: 0, high: 0, far: 4, lift: 0 }, L = { yaw: 0, pitch: 0, tip: 0, wide: 50 };
  const live = () => document.body.classList.contains('online');

  // ---------- the screen
  const press = (text, act, more = {}) => el('button', { type: 'button', textContent: text, onclick: act, ...more });
  const finder = el('div', { id: 'finder' }), modes = el('div', { id: 'smodes', role: 'group', ariaLabel: 'Camera' }, ...Object.entries(MODES).map(([k, m]) => { const b = press(m.name, () => { choose(k); sound.play('dodge'); }); b.dataset.mode = k; return b; })), knob = el('i'), ring = el('div', { id: 'sstick', ariaHidden: 'true' }, knob), shapes = el('div', { id: 'sshapes', role: 'group', ariaLabel: 'Shape' }, ...SHAPES.map(([t], i) => press(t, () => { shape = i; sound.play('dodge'); paint(); })));
  const hold = (t, k) => { const b = press(t, null); b.onpointerdown = e => { rise[k] = 1; try { b.setPointerCapture(e.pointerId); } catch {} }; b.onpointerup = b.onpointercancel = () => { rise[k] = 0; }; return b; }, lift = el('div', { id: 'srise' }, hold('Up', 'up'), hold('Down', 'down'));
  const wide = slider(G, 'Zoom', { from: 0, to: 1, at: 0.5, set: k => { L.wide = 100 - 85 * k; } }), tip = slider(G, 'Tilt', { from: -45, to: 45, at: 0, zero: 0, set: k => { L.tip = k; }, word: k => `${Math.round(k)}\u00b0` });
  const timeB = press('', () => { time = (time + 1) % TIMES.length; sound.play('dodge'); paint(); }), poseB = press('Pose', () => { poses.hidden = !poses.hidden; }), whoB = press('', () => { who = (who + 1) % 3; sound.play('dodge'); paint(); });
  const strike = m => { const h = G.hero; h.rest = 'Idle'; h.speed = 1; if (h.current !== m || m !== 'Idle') h.play(m); if (!TIMES[time][1]) time = 0; poses.hidden = true; paint(); };
  const power = () => { poses.hidden = true; time = 0; paint(); if (G.hero.transforming) return; $(from === 'world' ? 'form' : 'power').click(); };
  const poses = el('div', { id: 'sposes', hidden: true }, press('Stand', () => strike('Idle')), press('Power up', power, { id: 'spower' }), ...EMOTES.filter(([m]) => m !== 'E_charge').map(([m, t]) => press(t, () => strike(m)))), shutter = press('', () => take(), { id: 'shutter', ariaLabel: 'Take the picture' });
  const root = el('div', { id: 'shoot', role: 'dialog', ariaLabel: 'Free cam' }, finder, el('div', { id: 'sleft' }, press('\u00d7', () => close(), { id: 'sclose', ariaLabel: 'Close' }), modes, el('div', { id: 'srow' }, ring, lift)), el('div', { id: 'sright' }, shapes, wide, tip, poseB, whoB, timeB, shutter), poses); G.game.append(root);
  const paint = () => {
    for (const b of modes.children) b.setAttribute('aria-pressed', b.dataset.mode === kind); [...shapes.children].forEach((b, i) => b.setAttribute('aria-pressed', i === shape)); const fight = from === 'fight';
    timeB.hidden = fight || live(); timeB.textContent = TIMES[time][0]; poseB.hidden = fight; whoB.hidden = !fight || kind === 'free'; whoB.textContent = ['Look at you', 'Look at them', 'Look at both'][who]; lift.hidden = kind !== 'free'; wide.put((100 - L.wide) / 85); tip.put(L.tip); frame();
  };
  // the part of the screen that will be the picture, and the lens that belongs to it
  const part = () => { const A = view.w / view.h, R = SHAPES[shape][1]; return A >= R ? 1 : A / R; }, frame = () => { const h = view.h * part(); finder.style.height = `${h}px`; finder.style.width = `${h * SHAPES[shape][1]}px`; };

  // ---------- where the camera is
  const base = () => mode() === W ? W.base : v.set(0, 0, 0), body = () => { const F = from === 'fight' && G.duel.fight; return F ? [F.hero.n, F.rival.n] : [G.hero]; };
  const head = (n, out) => { n.bone('Head', out).add(base()); return out; }, a = new THREE.Vector3(), b = new THREE.Vector3(), feet = n => n.object.position.y + base().y;
  const subject = (out, k) => { const N = body(); if (N.length < 2 || who < 2) { const n = N[who === 1 && N[1] ? 1 : 0]; head(n, out); const f = feet(n); out.y = f + (out.y - f) * k; return out; } head(N[0], a); head(N[1], b); const f = Math.min(feet(N[0]), feet(N[1])); out.copy(a).lerp(b, 0.5); out.y = f + (out.y - f) * k; return out; };
  const facing = () => { const N = body(), n = N[who === 1 && N[1] ? 1 : 0]; if (who === 2 && N[1]) { v.copy(N[1].object.position).sub(N[0].object.position); return Math.atan2(v.x, v.z) + Math.PI / 2; } return n.object.rotation.y; };
  const clear = c => {
    if (mode() !== W) { c.y = Math.max(c.y, 0.12); return; } const o = head(body()[0], a), M = MODES[kind], floor = Math.max(W.stride.deep ? -44 : 0.35, W.world.heightAt(c.x, c.z) + (M.floor || 0.3)); if (c.y < floor) c.y = floor; if (W.stride.deep && c.y > -0.5) c.y = -0.5;
    if (!W.stride.ghost) W.world.pushOut(c, 0.35); W.hall.keep(c, W.pos); W.shop.keep(c, W.pos); const d = c.distanceTo(o); if (d > 90) c.lerpVectors(o, b.copy(c), 90 / d);
  };
  const choose = k => {
    const M = MODES[k], was = kind; kind = k; L.wide = M.wide; L.tip = M.tip || 0; s.lift = 0;
    if (k === 'free') { E.setFromQuaternion(cam.quaternion); L.yaw = E.y; L.pitch = clamp(E.x, -1.5, 1.5); P.copy(cam.position); if (was !== 'free' && !fresh) L.tip = 0; }
    else if (k === 'wild') { const R = Math.random, pick = R(); s.side = facing() + (R() - 0.5) * 4.4; s.high = pick < 0.35 ? -0.25 + R() * 0.15 : pick < 0.8 ? R() * 0.45 : 0.7 + R() * 0.55; s.far = pick < 0.35 ? 1.7 + R() * 1.6 : 1.5 + R() ** 2 * 9; L.wide = pick < 0.35 ? 66 + R() * 18 : 26 + R() * 40; L.tip = Math.round((R() - 0.5) * (R() < 0.5 ? 8 : 44)); }
    else { s.side = facing() + M.side; s.high = M.high[1]; s.far = M.far[1] * (from === 'fight' && who === 2 ? 1.4 : 1); }
    fresh = true; paint();
  };
  let due = 0; const place = dt => {
    const M = MODES[kind], sx = clamp(stick.x + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), -1, 1), sy = clamp(stick.y + (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), -1, 1), up = rise.up - rise.down + (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
    if (kind === 'free') {
      const f = 7 * (Math.hypot(sx, sy) > 0.95 ? 1.7 : 1) * dt; E.set(L.pitch, L.yaw, 0); v.set(sx * f, 0, -sy * f).applyEuler(E); P.add(v); P.y += up * 5 * dt; clear(P); cam.position.copy(P); E.set(L.pitch, L.yaw, L.tip * Math.PI / 180); cam.quaternion.setFromEuler(E);
    } else {
      s.side += sx * 1.6 * dt + (M.spin || 0) * dt; s.far = clamp(s.far * Math.exp(-sy * 1.3 * dt), M.far[0], M.far[2]); s.high = clamp(s.high, M.high[0], M.high[2]); subject(goal, M.aim); goal.y += s.lift; const k = fresh ? 1 : 1 - Math.exp(-dt * 12); aim.lerp(goal, k); const h = s.high + (M.spin && !G.calm ? Math.sin(clock * 0.4) * 0.12 : 0), c = Math.cos(h);
      goal.set(aim.x + Math.sin(s.side) * c * s.far, aim.y + Math.sin(h) * s.far, aim.z + Math.cos(s.side) * c * s.far); if (M.floor) goal.y = Math.max(goal.y, 0); clear(goal); eyeAt.lerp(goal, k); cam.position.copy(eyeAt); cam.lookAt(aim); cam.rotateZ(L.tip * Math.PI / 180); fresh = false;
    }
    if (mode() === W) cam.near = kind !== 'free' && s.far > 3 ? 0.8 : 0.3; cam.fov = L.wide; cam.zoom = 1; cam.updateProjectionMatrix();
  };

  // ---------- touch: the left third is the stick, the rest looks round, two fingers bring it closer
  const T = new Map(); let gap = 0; const span = () => { const [p, q] = [...T.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]); }, closer = k => { if (kind === 'free') { L.wide = clamp(L.wide * k, 15, 100); wide.put((100 - L.wide) / 85); } else { const M = MODES[kind]; s.far = clamp(s.far * k, M.far[0], M.far[2]); } }, rest = () => { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  const letGo = () => { T.clear(); keys.clear(); rise.up = rise.down = 0; rest(); };
  root.addEventListener('pointerdown', e => { if (e.target.closest('button,.pslide,#sposes')) return; e.preventDefault(); if (!poses.hidden) { poses.hidden = true; return; } const x = view.x(e), y = view.y(e); try { root.setPointerCapture(e.pointerId); } catch {} if (stick.id === null && x < view.left + view.w * 0.24 && y > view.h * 0.45) return void Object.assign(stick, { id: e.pointerId, ox: x, oy: y }); T.set(e.pointerId, [x, y]); if (T.size === 2) gap = span(); });
  root.addEventListener('pointermove', e => {
    const x = view.x(e), y = view.y(e); if (e.pointerId === stick.id) { const dx = x - stick.ox, dy = y - stick.oy, l = Math.max(1, Math.hypot(dx, dy) / 44); stick.x = dx / 44 / l; stick.y = -dy / 44 / l; knob.style.transform = `translate(${stick.x * 34}px,${-stick.y * 34}px)`; return; }
    const p = T.get(e.pointerId); if (!p) return; const dx = x - p[0], dy = y - p[1]; p[0] = x; p[1] = y; if (T.size === 2) { const g = span(); if (gap > 0 && g > 0) closer(gap / g); gap = g; return; }
    const k = 0.0062 * L.wide / 60; if (kind === 'free') { L.yaw += dx * k; L.pitch = clamp(L.pitch + dy * k, -1.5, 1.5); } else { const M = MODES[kind]; s.side -= dx * 0.0072; s.high = clamp(s.high + dy * 0.006, M.high[0], M.high[2]); if (kind === 'low') s.lift = clamp(s.lift + dy * 0.004, -1, 2.5); }
  });
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, e => { if (e.pointerId === stick.id) rest(); T.delete(e.pointerId); gap = 0; });
  root.addEventListener('wheel', e => { e.preventDefault(); closer(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  // none of the game's own keys while the camera is up
  addEventListener('keydown', e => { if (!on) return; if (e.target.matches?.('input,textarea')) { e.stopImmediatePropagation(); return; } if (e.code === 'Escape') { e.stopImmediatePropagation(); if (!e.repeat) editing ? room.back() : poses.hidden ? close() : poses.hidden = true; return; } if (editing || /Tab|Enter/.test(e.code) || e.target.closest?.('.pslide')) return; e.stopImmediatePropagation(); if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) take(); } else keys.add(e.code); }, true);
  addEventListener('keyup', e => { if (!on) return; keys.delete(e.code); if (!editing) e.stopImmediatePropagation(); }, true); addEventListener('blur', letGo); addEventListener('resize', () => { if (on) setTimeout(frame, 60); });

  // ---------- a controller: left stick moves, right stick looks, triggers go down and up, shoulders change the camera, A takes the picture, B closes
  let held = []; const gamepad = dt => {
    let p = null; try { p = [...navigator.getGamepads()].find(p => p?.connected && p.buttons.length > 9); } catch {} if (!p) return; const now = p.buttons.map(q => q.pressed || q.value > 0.5), hit = i => now[i] && !held[i], ax = i => Math.abs(p.axes[i] || 0) < 0.18 ? 0 : p.axes[i];
    if (stick.id === null) { stick.x = ax(0); stick.y = -ax(1); } const k = dt * 2.2; if (kind === 'free') { L.yaw -= ax(2) * k; L.pitch = clamp(L.pitch - ax(3) * k, -1.5, 1.5); } else { s.side += ax(2) * k; s.high += ax(3) * k * 0.7; } if (now[6] || now[7] || held[6] || held[7]) { rise.down = now[6] ? 1 : 0; rise.up = now[7] ? 1 : 0; }
    const K = Object.keys(MODES), turn = d => choose(K[(K.indexOf(kind) + d + K.length) % K.length]); if (hit(4)) turn(-1); if (hit(5)) turn(1); const go = hit(0), out = hit(1); if (hit(9)) timeB.click(); held = now; if (go) take(); else if (out) close();
  };

  // ---------- the picture
  const shot = () => {
    const [, R, w, h] = SHAPES[shape], q = lens.quality, fov = cam.fov, c = el('canvas', { width: w, height: h }); let depth = null;
    // the ninja is what stays sharp: how far away they are, along the line of sight
    const far = subject(goal, 0.8).sub(cam.position).dot(cam.getWorldDirection(v));
    try { renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = R; cam.fov = 2 * Math.atan(part() * Math.tan(fov * Math.PI / 360)) * 180 / Math.PI; if (cam.view) cam.view.enabled = false; cam.updateProjectionMatrix(); lens.quality = Math.max(1, q); draw(); c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h); depth = lens.depth?.(Math.round(w / 4), Math.round(h / 4)) || null; }
    finally { lens.quality = q; cam.fov = fov; cam.aspect = view.w / view.h; cam.updateProjectionMatrix(); resize(); draw(); }
    return { canvas: c, depth, far };
  };
  const where = () => { if (from === 'fight') { const n = G.duel.foe?.name; return n ? `Fighting ${n}`.slice(0, 40) : ''; } return from === 'world' ? ($('where').querySelector('b').textContent || '').slice(0, 40) : 'Emberleaf Village'; };
  const take = () => {
    if (!on || editing) return; let p; try { p = shot(); } catch (e) { console.error(e); G.busy('The picture did not work. Try again.', 3); return; } letGo(); sound.play('catch'); sound.play('swing');
    editing = true; root.classList.add('away'); root.style.display = 'none'; room.open({ ...p, place: where(), done: posted => { root.style.display = ''; root.classList.remove('away'); editing = false; if (posted) close(posted); } });
  };
  const room = makeDarkroom(G, () => { }); G.game.append(room.root);

  const close = posted => {
    if (!on) return; const f = from; on = editing = false; lens.still = false; letGo(); poses.hidden = true; root.style.display = ''; document.body.classList.remove('shooting'); Object.assign(cam, back); cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); G.pacer.reset(); sound.play('dodge'); if (G.hero.current !== 'Idle' && f !== 'fight' && !G.hero.transforming) { G.hero.rest = 'Idle'; G.hero.play('Idle'); }
    resize(); if (mode() === W) W.size(); else if (f === 'dojo') dojo.home(); else dojo.place(); if (f === 'fight') return void G.duel.pause(); if (posted && f === 'dojo') G.trap?.posted(posted); if (posted && f === 'world') W.banner('Posted', 'It is on your Trapagram page');
  };
  return {
    get on() { return on; }, get hides() { return editing; }, get kind() { return kind; }, choose, take, close, room, state: s, look: L,
    // can the camera come out here and now?
    can: f => { const w = world(); if (on || G.story?.where || G.hero.transforming) return false; if (f === 'fight') return !!G.duel?.on && !G.duel.foe?.net && !G.duel.foe?.waves; if (f === 'world') return !!w && mode() === w && !G.duel?.on && !w.beast.on && !w.titans.on && !w.market.on && !w.playing && !G.story?.racing; return mode() === dojo && !G.duel?.on; },
    open(f) {
      if (!this.can(f)) { sound.play('guard'); return false; } W = world(); from = f; cam = mode() === W ? W.camera : G.camera; back = { fov: cam.fov, near: cam.near, zoom: cam.zoom }; if (f === 'world') W.halt(); if (cam.view) cam.clearViewOffset(); on = lens.still = true; time = who = 0; clock = 0; held = [0, 1, 4, 5, 9].reduce((h, i) => { h[i] = true; return h; }, []); document.body.classList.add('shooting'); document.activeElement?.blur?.();
      resize(); fresh = true; choose(f === 'fight' ? 'orbit' : kind === 'free' ? 'orbit' : kind); if (f === 'fight') { subject(goal, 0.62); v.copy(cam.position).sub(goal); s.side = Math.atan2(v.x, v.z); } sound.play('bigswing'); return true;
    },
    // the open world asks for this before it picks what to draw; anywhere else, and while time stands still, step() does it
    aim() { if (on && !editing && due) { place(due); due = 0; } },
    step(dt, play) { clock += dt; due = dt; const run = live() ? 1 : from === 'fight' ? 0 : editing ? 0 : TIMES[time][1]; if (run) play(dt * run); if (!on || editing) return; gamepad(dt); if (on && due) { this.aim(); if (mode() === W) W.world.update(0, cam); } },
  };
}
