// Fusion: two of the ninja's elements melted into one power, a third once the pair has grown. The fusing is shown on the home screen, around the ninja.
//   G.fusion.power               the fused power in use, { els, stage, name }, or null; ninja-techs.js throws it (T_fuse)
//   G.fusion.has('Tide')         an element the player owns: their own, one free one, and one from every rival of the world they have beaten
//   G.fusion.grant('Tide')       an element known from the start (a race can give one); never saved
//   G.fusion.used()              it was thrown in a fight; returns the new stage when it grew, or 0
// A pair grows by being used, in four stages with their own look; the next visit to the screen shows the change. Saved in ninja-game-v1 as fusion.
import * as THREE from 'three';
import { FORMS } from './ninja-forms.js';
import { Poser, REST } from './ninja-poses.js';
import { MARK, hue, orbAt, fusedOrbAt, burst, ease, smooth, V, TAU } from './ninja-techfx.js';
import { open, shut } from './duel.js';
export const ELS = FORMS.filter(f => f.rank === 1).map(f => f.element), GROW = [0, 6, 16, 32];
// names[i][j]: element i with element i + 1 + j, in the order of ELS
const NAMES = `Plasma Fang,Scald Geyser,Frostfire,Wildfire,Magma Fist,Cinder Venom,Burning Petals,Ember Moon,Sunflare,Black Flame,Molten Glass,Boiling Blood,Ghostfire,Dragon Furnace
Thunder Tide,Hailstorm,Cyclone Bolt,Iron Thunder,Toxic Spark,Thunder Bloom,Midnight Thunder,Skybreaker,Dark Lightning,Prism Bolt,Red Thunder,Phantom Current,Storm Wyrm
Glacial Wave,Typhoon,Mudslide,Acid Rain,Lotus Stream,Moon Tide,Rainbow Surge,Abyss Current,Mirror Sea,Crimson Flood,Drowned Souls,Sea Serpent
Blizzard,Permafrost,Frostbite,Winter Bloom,Silver Winter,Aurora,Absolute Cold,Diamond Dust,Frozen Heart,Snow Wraith,Ice Wyvern
Sandstorm,Plague Wind,Petal Storm,Night Gale,Desert Wind,Hollow Wind,Razor Glass,Scarlet Whirl,Howling Ghosts,Sky Serpent
Toxic Quake,Ancient Grove,Falling Moon,Meteor,Gravity Core,Geode Breaker,Iron Blood,Golem Soul,Mountain Drake
Nightshade,Moon Viper,Rotting Sun,Black Toxin,Jade Poison,Blood Venom,Cursed Mist,Hydra
Moonflower,Golden Bloom,Black Rose,Glass Garden,Blood Rose,Soul Bloom,Dragon Orchid
Eclipse,New Moon,Moonstone,Blood Moon,Moon Phantom,Lunar Drake
Dying Star,Sunstone Ray,Red Giant,Halo,Sun Dragon
Dark Prism,Event Horizon,Lost Souls,Void Wyrm
Ruby Edge,Soul Mirror,Diamond Dragon
Vengeful Blood,Blood Dragon
Ancestor Dragon`.split('\n').map(l => l.split(','));
const THIRD = { Ember: 'Burning', Storm: 'Thundering', Tide: 'Drowning', Frost: 'Frozen', Gale: 'Howling', Stone: 'Crushing', Venom: 'Toxic', Blossom: 'Blooming', Lunar: 'Moonlit', Solar: 'Radiant', Void: 'Hollow', Crystal: 'Shining', Crimson: 'Scarlet', Spirit: 'Haunted', Dragon: 'Mighty' };
const good = L => Array.isArray(L) && L.length >= 2 && L.length <= 3 && L.every((e, i) => ELS.includes(e) && L.indexOf(e) === i), keyOf = els => els.slice(0, 2).map(e => ELS.indexOf(e)).sort((a, b) => a - b).join('-');
export const nameOf = els => { const [a, b] = els.slice(0, 2).map(e => ELS.indexOf(e)).sort((x, y) => x - y); return (els[2] ? `${THIRD[els[2]]} ` : '') + NAMES[a][b - a - 1]; };
export const stageOf = points => GROW.filter(n => points >= n).length;
// online: the elements as numbers and the stage, [3, 7, 2] or [3, 7, 11, 2]
export const packFusion = p => p ? [...p.els.map(e => ELS.indexOf(e)), p.stage] : [], readFusion = L => { if (!Array.isArray(L) || L.length < 3) return null; const els = L.slice(0, -1).map(i => ELS[i]), stage = Math.round(+L[L.length - 1]); return good(els) && stage >= 1 && stage <= GROW.length ? { els, stage, name: nameOf(els) } : null; };

// the ninja's part: arms wide, the powers drawn in between the palms, and the burst that throws the arms open
const BANG = 2.3, END = 3.5;
const clip = n => { const W = { ...REST, yaw: 0, twist: 0, look: 0, fl: [0.27, 0.05, 22, 0, 0], fr: [-0.27, -0.02, -22, 0, 0] }, wide = { ...W, hip: [0, -0.10, 0], lean: -8, nod: -8, r: [-0.66, 1.42, 0.16], l: [0.66, 1.42, 0.16], w: [-0.7, 0.7, 0.2] }, near = { ...W, hip: [0, -0.26, 0], lean: 12, nod: 10, r: [-0.24, 1.18, 0.40], l: [0.24, 1.18, 0.40], w: [0, 0.8, 0.6] }, out = { ...W, hip: [0, 0.03, 0], lean: -14, nod: -26, r: [-0.60, 1.74, 0.05], l: [0.60, 1.74, 0.05], w: [-0.6, 0.8, 0.1] }, hold = { ...W, hip: [0, -0.04, 0], lean: -4, nod: -4, twist: -6, look: 16, r: [-0.36, 0.98, 0.10], l: [0.50, 1.26, 0.32], w: [-0.4, -0.5, 0.6] }, k = (t, p, m) => ({ ...p, ...m, t });
  return new Poser(n).clip('Fusing', [k(0, REST), k(0.4, wide), k(1.0, wide, { hip: [0, -0.14, 0] }), k(1.7, near), k(2.2, near, { hip: [0, -0.32, 0], lean: 18, r: [-0.17, 1.14, 0.42], l: [0.17, 1.14, 0.42] }), k(BANG + 0.08, out), k(BANG + 0.5, out, { lean: -10 }), { ...k(END, hold), hold: true }], END); };

export function makeFusion(G, kept) {
  const $ = id => document.getElementById(id), { hero, sound, motion, fx, stage: scene } = G, gift = new Set(), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
  let els = null, mix = {}, seen = {}, free = null, sel = [], on = false, balls = [], one = null, clock = 0, show = 0, banged = false, told = '';
  const read = s => { if (!s) return; if (good(s.els)) els = [...s.els]; if (ELS.includes(s.free)) free = s.free; for (const [from, to] of [[s.mix, mix], [s.seen, seen]]) for (const [k, v] of Object.entries(from || {})) if (/^\d+-\d+$/.test(k) && +v > 0) to[k] = Math.max(to[k] || 0, Math.round(+v)); }; read(kept);
  const has = e => e === G.power || e === free || gift.has(e) || G.kin.known(e) || G.beaten.has(ELS.indexOf(e)), stage = L => stageOf(mix[keyOf(L)] || 0), made = L => seen[keyOf(L)] > 0, same = L => !!els && L.join() === els.join();
  hero.learn('Fusing', clip(hero), { loop: false, hold: true });

  // ---------- what floats round the ninja: the chosen powers, or the fused one
  const at = V(), p = V(), HANDS = V(0, 1.22, 0.62), OVER = V(0.60, 1.78, 0.34);
  const drop = () => { for (const b of balls) b.drop(); balls = []; one?.drop(); one = null; };
  const float = () => { const old = new Map(balls.map(b => [b.el, b])); if (same(sel)) { drop(); one = fusedOrbAt(scene.scene, sel, stage(sel), 0.62); one.t = 0; return; } one?.drop(); one = null; balls = sel.map(e => { const b = old.get(e) || Object.assign(orbAt(scene.scene, e, 0.62), { el: e, t: 0 }); old.delete(e); return b; }); for (const b of old.values()) b.drop(); };
  const bang = () => {
    banged = true; const L = sel, c = L.map(e => hue(e)[0]), st = stage(L); for (const b of balls) b.drop(); balls = []; one?.drop(); one = fusedOrbAt(scene.scene, L, st, 0.62); one.t = 0; at.copy(HANDS);
    fx.flash(at.clone(), '#ffffff', 1.5, 0.28); fx.boom(at.clone(), c, 1.1); for (let i = 0; i < 2 + st; i++) fx.ring(at.clone(), c[i % c.length], { size: 1.8 + i, life: 0.5 + 0.12 * i, flat: false, dir: at.clone().add(V(0.6 * (i - 1), 0.3, 2)) }); fx.ring(hero.object.position.clone().setY(0.05), c[1], { size: 5, life: 0.9, width: 0.2 }); for (const e of L) burst(fx, e, at.clone(), 1.7); fx.dust?.(hero.object.position.clone(), 1.4);
    G.dojo.lean(-0.12); G.dojo.jolt(1); motion.burst(c[0]); sound.play('fuse'); sound.play('burst', { level: 60 + 60 * st }); G.dojo.title(nameOf(L), 1.9);
  };
  const begin = () => { show = 1e-6; banged = false; $('fusion').classList.add('hide'); if (hero.form) hero.powerDown(); hero.rest = 'Idle'; hero.play('Fusing'); sound.special(sel[0], 'cast'); fx.later(0.4, () => on && sound.special(sel[1], 'cast')); G.dojo.lean(0.2); };
  const finish = () => { show = 0; G.dojo.lean(0); $('fusion').classList.remove('hide'); paint(); };

  // ---------- the screen
  const rival = e => G.explore?.rings.find(r => r.i === ELS.indexOf(e))?.name;
  const tile = e => { const b = el('button', { className: 'element' }, el('b', { textContent: MARK[e], ariaHidden: 'true' })), [x, y] = hue(e); b.dataset.el = e; b.style.setProperty('--a', x); b.style.setProperty('--b', y); b.setAttribute('aria-label', e); b.onclick = () => pick(e); return b; };
  $('elements').append(...ELS.map(tile));
  const pick = e => {
    told = ''; if (!has(e)) { told = rival(e) ? `Beat ${rival(e)}` : `Beat the ${e} master`; sound.play('guard'); paint(); motion.slam($('fusename')); return; }
    const i = sel.indexOf(e); if (i >= 0) sel.splice(i, 1); else { if (sel.length >= 2 && (sel.length > 2 || stage(sel) < 2)) sel.pop(); sel.push(e); burst(fx, e, V(0, 1.3, 0.5), 0.9); }
    if (els && sel.length === els.length && sel.every(x => els.includes(x)) && keyOf(sel) === keyOf(els)) sel = [...els]; sound.play('appear'); float(); paint(); motion.slam($('fusename'));
  };
  const paint = () => {
    for (const b of $('elements').children) { const e = b.dataset.el; b.setAttribute('aria-pressed', sel.includes(e)); b.classList.toggle('locked', !has(e)); b.setAttribute('aria-label', has(e) ? e : `${e}, locked`); }
    const two = sel.length > 1, st = two ? stage(sel) : 0, pts = two ? mix[keyOf(sel)] || 0 : 0, mine = same(sel); $('fusename').textContent = told || (two ? made(sel) || mine ? nameOf(sel) : sel.join(' + ') : sel[0] || ''); $('fusepips').replaceChildren(...GROW.map((_, i) => el('i', { className: two && made(sel) && i < st ? 'on' : '' }))); $('fusepips').style.visibility = $('fusebar').style.visibility = two && made(sel) && !told ? '' : 'hidden';
    $('fusebar').firstChild.style.width = `${st >= GROW.length ? 100 : two ? 100 * (pts - GROW[st - 1]) / (GROW[st] - GROW[st - 1]) : 0}%`; $('fuseit').style.visibility = two && !mine ? '' : 'hidden';
  };
  $('fuseit').onclick = () => { if (sel.length < 2 || show || same(sel)) return; told = ''; const first = !Object.keys(seen).length; els = [...sel]; seen[keyOf(els)] = stage(els); if (first && !G.techs.list.includes('fuse')) G.techs.equip('fuse', 1); G.save(); begin(); };
  const enter = () => {
    if (hero.form) hero.powerDown(); if (!free) { const L = ELS.filter(e => !has(e)); free = L[Math.floor(Math.random() * L.length)] || null; G.save(); }
    on = true; told = ''; clock = 0; sel = els ? [...els] : [G.power]; document.body.classList.add('posing'); G.framing = 0.2; G.dojo.home(); hero.rest = 'Idle'; hero.play('Idle'); $('fusion').classList.remove('hide'); open($('fusion')); paint();
    if (els && stage(els) > (seen[keyOf(els)] || 0)) { balls = sel.map(e => Object.assign(orbAt(scene.scene, e, 0.62), { el: e, t: 0 })); seen[keyOf(els)] = stage(els); G.save(); begin(); } else float();
  };
  const leave = () => { if (!on) return; on = false; show = 0; drop(); document.body.classList.remove('posing'); G.framing = 0; G.dojo.lean(0); hero.rest = 'Idle'; hero.play('Idle'); G.dojo.home(); };
  $('hfuse').onclick = enter; $('fuseout').onclick = () => { shut($('fusion')); leave(); }; $('fusion').addEventListener('close', leave);

  return {
    has, get power() { return good(els) ? { els: [...els], stage: stage(els), name: nameOf(els) } : null; }, get fresh() { return !!els && stage(els) > (seen[keyOf(els)] || 0); }, get deep() { return show ? banged ? 0.7 : 0.9 * smooth(show / 1.2) : 0; }, get on() { return on; },
    grant(e) { if (ELS.includes(e)) gift.add(e); }, used(n = 1) { if (!good(els)) return 0; const k = keyOf(els), was = stage(els); mix[k] = (mix[k] || 0) + n; const now = stage(els); G.save(); return now > was ? now : 0; },
    step(dt) {
      if (!on) return; clock += dt; const o = hero.object.position, mid = show && show < END - 0.3 ? 0.001 : 0.2; if (Math.abs(G.framing - mid) > 1e-4) { G.framing += (mid - G.framing) * (1 - Math.exp(-dt * 5)); G.dojo.place(); }
      if (show) { show += dt; if (!banged) { scene.tone.set(hue(sel[Math.floor(show * 5) % sel.length])[0]); if (show >= BANG) bang(); } else if (show > END + 0.2) finish(); }
      const v = show && !banged ? Math.min(1, show / BANG) : 0, spin = clock * 0.9 + 15 * v ** 4, r = 1.02 * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, v * 2.2))) * (1 - 0.95 * smooth((v - 0.4) / 0.6));
      balls.forEach((b, i) => { b.t += dt; const w = spin + i / balls.length * TAU, k = smooth((v - 0.3) / 0.7); p.set(Math.sin(w) * r, 1.35 + 0.16 * Math.sin(clock * 1.7 + i * 2), Math.cos(w) * r * 0.8).lerp(at.set(HANDS.x + Math.sin(w) * r * 0.5, HANDS.y + Math.cos(w * 1.3) * r * 0.4, HANDS.z + Math.cos(w) * r * 0.3), k); b.g.position.copy(o).add(p); b.step(clock + i * 2, ease(b.t * 4) * (1 - 0.3 * v)); if (v > 0.25 && Math.random() < 0.6) fx.spray(b.g.position.clone(), hue(b.el), { n: 2, speed: 0.9, life: 0.4, size: 0.05, gravity: 0, shape: 'dot' }); });
      if (v > 0.5 && balls.length > 1 && Math.random() < 0.5) { const i = Math.floor(Math.random() * balls.length); fx.bolt(balls[i].g.position.clone(), balls[(i + 1) % balls.length].g.position.clone(), hue(balls[i].el)[1], { width: 0.03, life: 0.1, n: 6, jag: 1 }); } if (v > 0.6) G.dojo.jolt(0.25 * v);
      if (one) { one.t += dt; const rise = banged || !show ? smooth(show ? (show - BANG - 0.35) / 0.9 : 1) : 0; one.g.position.copy(o).add(p.copy(HANDS).lerp(OVER, rise)); one.g.position.y += 0.05 * Math.sin(clock * 2); const q = one.t; one.step(clock, show && q < 0.6 ? 1.15 + 0.8 * Math.exp(-q * 6) * Math.cos(q * 18) : ease(show ? 1 : q * 4) * 1.15); }
    },
    keep: () => ({ fusion: { els, mix, seen, free } }), join(s) { read(s?.fusion); if (on) paint(); },
  };
}
