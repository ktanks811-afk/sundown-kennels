// What a story fight is about when it is not simply the knockout. duel.js makes one from foe.task, asks step(dt) every frame, and gets 'won' or 'lost' back.
//   { kind: 'hype', need: 100, time: 80 }      the crowd: combos fill the bar, different moves more than the same one again; being hit empties it a little
//   { kind: 'quick', time: 60 }                the knockout before the bell
//   { kind: 'hold', time: 60 }                 still standing when the time is up; the rival cannot be beaten
//   { kind: 'steal', n: 3, thing, floor }      a knockdown, or enough hits, makes the rival drop a piece, which has to be picked up before they take it back, and gives some health. floor: health they keep until then; with it the fight goes on to the knockout, without it the last piece ends it
//   { kind: 'spare', need: 100 }               somebody who must not be hurt: guarding, dodging and staying close fill the bar, hitting them empties it. Each of these gives some health
//   { kind: 'guard', who: ninja, name, hp }    somebody to protect while a gang goes for them (gang.js); with time: until then, without: until all are beaten
//   { kind: 'trap', weak: 0.45 }                 silver, salt and soulfire lie in three places: walking over them draws the circle in the middle. The first of the gang cannot be beaten by hand; worn down to `weak` they are caught as soon as they step into it
//   { kind: 'spring', n: 3, hurt: 70 }         one circle after another draws itself somewhere: the rival has to be led or knocked into it. A player who steps into a drawn one springs it on themselves
//   { kind: 'round', who: ninja, n: 5, hurt: 80 }   two against one: the rival fights while the other one stands aside and draws circles where the player is. They close after a moment, on whoever is in them, the rival too. Five pieces of silver have to be fetched, one after the other
// slam: the two or three words at the start. lost: what the result says when it goes wrong. endless: do not count how many of the gang are left.
import * as THREE from 'three';
import { Snare, STUFFS } from './story-snare.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const CSS = `#goal{position:fixed;left:50%;top:72px;translate:-50% 0;width:min(250px,30cqw);pointer-events:none;display:none;justify-items:center;gap:3px;z-index:2;color:#fff}#goal.on{display:grid}#goal b{font:400 clamp(20px,6cqh,27px)/1 Bangers,Impact,sans-serif;letter-spacing:.04em;-webkit-text-stroke:5px #0d0b14;paint-order:stroke fill}#goal b.late{color:#ff5a4a;animation:cue2 .5s infinite alternate}@keyframes cue2{to{scale:1.18}}
#goal div{width:100%;height:13px;background:#0d0b14d9;border:3px solid #0d0b14;transform:skewX(-18deg);overflow:hidden}#goal i{display:block;height:100%;transform-origin:0 50%;background:linear-gradient(90deg,var(--a),var(--b));transition:transform .18s}#goal div[hidden]{display:none}#goal span{display:flex;gap:7px}#goal u{width:21px;height:21px;background:#0d0b14d9;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}#goal u.on{background:var(--a)}
body.feasting #goal,body.won #goal,body.duo #goal,body.telling #goal{visibility:hidden}body.cameo :is(#swap,#swapt){display:none!important}@container(max-height:350px){#goal{top:62px}}`;
export const goalBox = (() => { let box = null; return game => { if (box) return box; document.head.append(el('style', { textContent: CSS })); const word = el('b'), fill = el('i'), bar = el('div', {}, fill), dots = el('span'), root = el('div', { id: 'goal' }, word, bar, dots); game.insertBefore(root, $('load')); return box = {
  show(a, b) { root.style.setProperty('--a', a); root.style.setProperty('--b', b); root.classList.add('on'); dots.replaceChildren(); word.className = ''; }, hide() { root.classList.remove('on'); },
  set(text, k = null, late = false) { if (word.textContent !== text) word.textContent = text; word.classList.toggle('late', late); bar.hidden = k === null; if (k !== null) fill.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; },
  dots(n, of) { if (dots.children.length !== of) dots.replaceChildren(...Array.from({ length: of }, () => el('u'))); [...dots.children].forEach((u, i) => u.classList.toggle('on', i < n)); }, pop(motion) { motion.pop(word, 1.7); } }; }; })();

const EASE = { trap: 8, hype: 9, hold: 7, steal: 9, spare: 10, spring: 13, round: 13 };
export function makeTask({ G, fight, foe, spec, say, calm }) {
  const { fx, sound, motion } = G, hud = goalBox(G.game), hero = fight.hero, rival = fight.rival, scene = G.stage.scene, K = spec.kind, tones = { hype: ['#ffd23f', '#ff7a1f'], quick: ['#ff8a2e', '#ff3d5a'], hold: ['#8fc4ff', '#4dffd2'], steal: ['#ffd84a', '#fff6c8'], spare: ['#ff9ac0', '#fff0f6'], guard: ['#ffe27a', '#5fd35a'], trap: ['#4dffb0', '#eafff6'], spring: ['#4dffb0', '#eafff6'], round: ['#bcd8ff', '#ffffff'] }[K];
  let t = 0, meter = spec.from || 0, began = false, last = '', run = 0, level = 0, got = 0, wasDown = false, rest = 0, piece = null, ward = null, over = false; const mend = n => { hero.hp = Math.min(hero.full || 1000, hero.hp + n); }, add = n => { meter = Math.max(0, Math.min(spec.need || 100, meter + n)); };
  hud.show(...tones); if (K === 'guard') { ward = fight.protect(spec.who, { hp: spec.hp || 500, name: spec.name, x: spec.x || 0, z: spec.z ?? -4.6 }); for (const f of fight.gang.mob) { f.mad = 0; f.prey = true; } }
  if (K === 'trap') fight.first.floor = 1; const lasting = K === 'hype' || K === 'spare' || K === 'spring' || K === 'round' || K === 'hold' && !fight.gang; if (lasting) fight.first.floor = 1; if (K === 'steal') fight.first.floor = spec.floor || 1;
  // a piece of what was stolen lies on the ground and shines until somebody takes it
  const geo = new THREE.OctahedronGeometry(0.2, 0), mat = new THREE.MeshBasicMaterial({ color: spec.color || '#ffd84a', fog: false }), rayG = new THREE.CylinderGeometry(0.13, 0.22, 7, 10, 1, true).translate(0, 3.5, 0), rayM = new THREE.MeshBasicMaterial({ color: spec.color || '#ffd84a', transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const drop = from => { run = 0; const a = Math.random() * 6.283, p = from.pos.clone().setY(0.55); p.x += Math.sin(a) * 1.7; p.z += Math.cos(a) * 1.7; const r = Math.hypot(p.x, p.z); if (r > 6.8) { p.x *= 6.8 / r; p.z *= 6.8 / r; } const m = new THREE.Mesh(geo, mat), ray = new THREE.Mesh(rayG, rayM); ray.position.y = -0.55; m.add(ray); m.position.copy(p); scene.add(m); piece = { m, t: 0 }; sound.play('shatter'); fx.flash(p.clone(), spec.color || '#ffd84a', 1); fx.ring(p.clone().setY(0.05), spec.color || '#ffd84a', { size: 1.8, life: 0.5 }); }, lift = () => { piece?.m.removeFromParent(); piece = null; };
  // the trap: its circle in the middle, and the three things it is made of round it
  const circle = (K === 'trap' || K === 'spring' || K === 'round') && new Snare(scene, { r: K === 'trap' ? 2.5 : 1.9, dark: K !== 'trap' }), beam = (K === 'spring' || K === 'round') && new THREE.Mesh(rayG, rayM), weak = spec.weak || 0.45, marks = K !== 'trap' ? [] : STUFFS.map((s, i) => { const a = i / 3 * 6.283 + 0.5, p = V(Math.sin(a) * 5.6, 0, Math.cos(a) * 5.6), M = new THREE.MeshBasicMaterial({ color: s.color, fog: false }), L = rayM.clone(); L.color.set(s.color); const m = new THREE.Mesh(geo, M), ray = new THREE.Mesh(rayG, L); ray.position.y = -0.8; m.add(ray); m.position.copy(p).setY(0.8); scene.add(m); return { ...s, p, m, ray, off() { m.removeFromParent(); M.dispose(); L.dispose(); } }; });
  const lay = q => { got++; q.off(); marks.splice(marks.indexOf(q), 1); circle.set(got / STUFFS.length, got); fx.boom(q.m.position.clone(), [q.color, '#ffffff'], 0.8); fx.ring(q.p.clone().setY(0.05), q.color, { size: 2.6, life: 0.5 }); sound.play('appear'); sound.play('bell'); motion.burst(q.color, 0.7); hero.gain(0.2); mend(130); hud.dots(got, STUFFS.length); hud.pop(motion); };
  let shut = 0; const snap = f => { shut = 1.5; f.n.rest = 'Idle'; f.n.play(f.n.moves.S_caught ? 'S_caught' : 'Stagger'); motion.burst(tones[0], 1); circle.catch(out => f.n.bone('Chest', out)); sound.play('heavy'); sound.play('shatter'); fx.ring(V(0, 0.05, 0), tones[0], { size: 7, life: 0.8 }); fx.boom(f.pos.clone().setY(1), tones, 1.8); say('Caught!', 1.4); hud.hide(); };
  if (beam) { rayM.color.set(tones[0]); rayM.opacity = 0.5; beam.visible = false; scene.add(beam); }
  // the training: where the circle is, how long it has been there, and how long somebody is held in it
  const spot = V(), ring = { on: false, age: 0, held: 0, wait: 0.6, turn: Math.random() * 6.283 }, inside = f => !f.down && f.pos.y < 1.4 && Math.hypot(f.pos.x - spot.x, f.pos.z - spot.z) < 1.35;
  const drawNew = f => { for (let i = 0; i < 12; i++) { ring.turn += 1.9 + Math.random() * 1.6; spot.set(Math.sin(ring.turn) * 3.5, 0, Math.cos(ring.turn) * 3.5); if (spot.distanceTo(hero.pos) > 2.6 && spot.distanceTo(f.pos) > 1.8) break; } ring.on = true; ring.age = 0; circle.at(spot).set(0, 0, true).set(1, got + 1); sound.play('appear'); fx.ring(spot.clone().setY(0.05), tones[0], { size: 3, life: 0.5 }); };
  const spring = f => { got++; ring.held = got < spec.n ? 2.3 : 1.6; ring.on = false; f.n.play(f.n.moves.S_caught ? 'S_caught' : 'Stagger'); motion.burst(tones[0], 1); circle.catch(out => f.n.bone('Chest', out)); sound.play('heavy'); sound.play('shatter'); fx.ring(spot.clone().setY(0.05), tones[0], { size: 6, life: 0.7 }); fx.boom(f.pos.clone().setY(1), tones, 1.4); hero.gain(0.25); mend(180); hud.dots(got, spec.n); hud.pop(motion); say(got < spec.n ? ['', 'Caught!', 'Again!'][got] || 'Caught!' : 'Trap master!', 1.2); };
  const misfire = () => { ring.on = false; ring.wait = 1.4; circle.set(0, 0, true); fx.boom(spot.clone().setY(0.6), ['#ff2a2a', '#3a0a14'], 1.6); fx.ring(spot.clone().setY(0.05), '#ff2a2a', { size: 5, life: 0.5 }); sound.play('crash'); motion.burst('#ff2a2a', 0.8); say('Misfire!', 1); hero.hp = Math.max(1, hero.hp - (spec.hurt || 70)); hero.n.play('Stagger'); hero.safe = 0.6; };
  // round one: the silver, and the brother who builds the traps. He stands at the edge in his final form
  const coin = K === 'round' && new THREE.Mesh(geo, mat), maker = K === 'round' && spec.who, silver = V(); if (coin) { mat.color.set(tones[0]); scene.add(coin); maker.show(true); maker.transform(50000, { instant: true }); maker.travel = false; maker.rest = 'S_cross'; maker.play('S_cross'); maker.object.position.set(0, 0, 8.6); maker.object.rotation.set(0, Math.PI, 0); ring.wait = 2.5; }
  const putSilver = () => { for (let i = 0; i < 12; i++) { ring.turn += 1.7 + Math.random() * 2; silver.set(Math.sin(ring.turn) * 5, 0, Math.cos(ring.turn) * 5); if (silver.distanceTo(hero.pos) > 4) break; } sound.play('bell', { level: 0.5 }); fx.ring(silver.clone().setY(0.05), tones[0], { size: 2, life: 0.5 }); }; if (coin) putSilver();
  const fetch = () => { got++; const p = silver.clone().setY(0.8); fx.boom(p.clone(), tones, 0.8); fx.spray(p, tones, { n: 18, speed: 4 }); sound.play('coins'); sound.play('appear'); motion.burst(tones[0], 0.7); hero.gain(0.2); mend(120); hud.dots(got, spec.n); hud.pop(motion); if (got < spec.n) putSilver(); };
  const build = () => { spot.copy(hero.pos).setY(0); const l = Math.hypot(spot.x, spot.z); if (l > 6) spot.multiplyScalar(6 / l); ring.on = true; ring.age = 0; circle.at(spot).set(0, 0, true).set(1, 3); maker.play('S_slam'); sound.play('appear'); };
  const shutOn = (f, foe) => { ring.held = foe ? 2 : 0.9; ring.who = f; circle.catch(out => f.n.bone('Chest', out)); f.n.play(f.n.moves.S_caught ? 'S_caught' : 'Stagger'); fx.boom(f.pos.clone().setY(1), ['#4dffb0', '#eafff6'], 1.3); sound.play('heavy'); sound.play('shatter'); if (foe) { say('Got KT5!', 1); hero.gain(0.3); mend(120); } else { hero.hp = Math.max(1, hero.hp - (spec.hurt || 80)); hero.safe = 1.2; motion.burst('#ff2a2a', 0.7); } };
  const api = {
    get lost() { return over ? spec.lost || 'Time is up' : ''; }, get meter() { return meter; }, get got() { return got; }, get left() { return (spec.time || 0) - t; }, get piece() { return piece; }, ward,
    // for tests: the next of the three things to fetch, and whether the trap can close
    get next() { return coin ? silver : marks[0]?.p; }, get spot() { return ring.on ? spot : null; }, get tired() { return fight.first.hp <= weak * (fight.first.full || 1000); },
    note(type, who, d) {
      if (type === 'fight' && spec.slam) say(spec.slam, 1.5); if (type === 'ko' && who === ward) over = true; if (fight.state !== 'fight') return;
      if (K === 'hype') {
        if (type === 'damage' && who.side && d > 1) { const move = hero.n.current, fresh = move !== last; last = move; run = fresh ? run + 1 : 0; add(Math.min(9, d * 0.075) * (0.7 + 0.09 * Math.min(12, hero.combo)) * (fresh ? 1 : 0.45)); const L = Math.floor(meter / (spec.need || 100) * 4); if (L > level && L < 4) { level = L; say(['', 'They look up!', 'They\u2019re on their feet!', 'They\u2019re roaring!'][L], 1); sound.play('cheer'); motion.burst(tones[0], 0.8); hud.pop(motion); for (let i = 0; i < 8; i++) fx.later(i * 0.05, () => { const a = i / 8 * 6.283, p = V(Math.sin(a) * 8, 0.4, Math.cos(a) * 8); fx.spray(p, tones, { n: 9, speed: 4.5, gravity: 5, life: 1 }); }); } }
        if (type === 'damage' && who === hero) add(-Math.min(6, d * 0.05)); if (type === 'dodged' && who === hero) add(2); if (type === 'repel' && who === hero) add(4);
      }
      if (K === 'steal' && type === 'damage' && who === fight.first && got < spec.n && !piece && rest <= 0 && (run += d) >= 125) drop(who);
      if (K === 'spare') {
        const with_ = n => { add(n); mend(n * 3); hud.pop(motion); fx.ring(hero.pos.clone().setY(0.05), tones[0], { size: 1.7, life: 0.4 }); };
        if (type === 'dodged' && who === hero) with_(9); if (type === 'repel' && who === hero) with_(14); if (type === 'damage' && who === hero && /^Guard/.test(hero.n.current)) with_(4); if (type === 'damage' && who.side && d > 1) { add(-Math.min(14, 4 + d * 0.12)); hud.pop(motion); }
      }
    },
    // 'won', 'lost' or nothing
    step(dt) {
      if (over) return; t += dt; rest -= dt; const f = fight.first, left = (spec.time || 0) - t;
      if (lasting) f.hp = Math.min(f.full || 1000, f.hp + dt * (K === 'hold' ? 26 : 60));       // nobody falls here, so their bar comes back
      if (EASE[K] && !hero.dead && !(K === 'hold' && fight.gang)) mend(EASE[K] * dt);          // these last longer than a knockout, so the player's bar comes back a little too
      if (K === 'hype') { hud.set(clock(left), meter / (spec.need || 100), left < 10); if (meter >= (spec.need || 100)) { sound.play('cheer'); return 'won'; } }
      if (K === 'trap') {
        for (const q of [...marks]) { q.m.rotation.y += dt * 3; q.m.position.y = 0.8 + 0.1 * Math.sin(t * 4 + q.p.x); if (!hero.down && Math.hypot(hero.pos.x - q.p.x, hero.pos.z - q.p.z) < 1.2 && hero.pos.y < 1.5) lay(q); } circle.step(dt);
        if (shut > 0) { hero.safe = 0.4; for (const o of fight.gang ? fight.gang.living : [f]) o.freeze = 0.2; f.pos.x *= 1 - Math.min(1, dt * 5); f.pos.z *= 1 - Math.min(1, dt * 5); f.n.speed = 1; return (shut -= dt) <= 0 ? 'won' : undefined; }
        const share = f.hp / (f.full || 1000), tired = share <= weak; if (marks.length) { hud.set('The trap'); hud.dots(got, STUFFS.length); } else { hud.set(tired ? 'Into the trap!' : 'Wear it down', Math.max(0, (share - weak) / (1 - weak)), tired); hud.dots(0, 0); if (tired && !f.away && Math.hypot(f.pos.x, f.pos.z) < 2.3 && f.pos.y < 1.5) snap(f); }
      }
      if (K === 'spring') {
        circle.step(dt); beam.visible = ring.on; beam.position.copy(spot); beam.scale.setScalar(1 + 0.15 * Math.sin(t * 6)); hud.set('Lure!'); hud.dots(got, spec.n); if (ring.held > 0) { f.freeze = 0.2; f.n.speed = 1; f.pos.x += (spot.x - f.pos.x) * Math.min(1, dt * 6); f.pos.z += (spot.z - f.pos.z) * Math.min(1, dt * 6); if (got >= spec.n) hero.safe = 0.4; if ((ring.held -= dt) <= 0) { if (got >= spec.n) return 'won'; circle.catch(null); circle.set(0, 0); f.freeze = 0; ring.wait = 0.9; } }
        else if (!ring.on) { if ((ring.wait -= dt) <= 0) drawNew(f); } else if ((ring.age += dt) > 1.1) { if (inside(f) && !f.away) spring(f); else if (inside(hero) && ring.age > 1.5 && hero.safe <= 0) misfire(); }
      }
      if (K === 'round') {
        if (!f.n.form && !f.n.transforming) f.n.transform(50000, { instant: true }); maker.update(dt); circle.step(dt); beam.visible = coin.visible = got < spec.n; beam.position.copy(silver); coin.position.copy(silver).setY(0.8 + 0.1 * Math.sin(t * 4)); coin.rotation.y += dt * 3; hud.set('Silver'); hud.dots(got, spec.n);
        if (got < spec.n && !hero.down && hero.pos.y < 1.5 && Math.hypot(hero.pos.x - silver.x, hero.pos.z - silver.z) < 1.15) fetch(); if (got >= spec.n) return 'won';
        if (ring.held > 0) { const c = ring.who; c.freeze = 0.2; c.n.speed = 1; if ((ring.held -= dt) <= 0) { circle.catch(null); circle.set(0, 0); c.freeze = 0; ring.on = false; ring.wait = 2.2; } }
        else if (!ring.on) { if ((ring.wait -= dt) <= 0) build(); } else if ((ring.age += dt) > 1.35) { if (inside(f) && !f.away) shutOn(f, true); else if (inside(hero) && hero.safe <= 0) shutOn(hero, false); else { ring.on = false; ring.wait = 1.6; circle.set(0, 0); } }
      }
      if (K === 'quick') hud.set(clock(left), null, left < 10);
      if (K === 'hold') { hud.set(clock(left), t / spec.time, left < 10); if (left <= 0) return 'won'; }
      if (K === 'guard') { hud.set(spec.time ? `${spec.name} ${clock(left)}` : spec.name, ward.hp / ward.full, ward.hp < ward.full * 0.3); if (spec.time && left <= 0) return 'won'; }
      if (K === 'spare') { if (hero.pos.distanceTo(f.pos) < 2.6 && !hero.attacking) add(dt * 0.9); hud.set(spec.word || 'Mirae', meter / (spec.need || 100)); if (meter >= (spec.need || 100)) return 'won'; }
      if (K === 'steal') {
        const down = f.down; if (got < spec.n) { hud.set(spec.time ? clock(left) : spec.thing, null, spec.time && left < 10); hud.dots(got, spec.n); if (down && !wasDown && !piece && rest <= 0) drop(f); } wasDown = down;
        if (piece) {
          const p = piece.m.position; piece.t += dt; piece.m.rotation.y += dt * 4; p.y = 0.55 + 0.1 * Math.sin(piece.t * 5); const near = q => Math.hypot(q.pos.x - p.x, q.pos.z - p.z);
          if (piece.t > 0.35 && near(hero) < 1.15 && !hero.down) { got++; rest = 1.2; fx.boom(p.clone(), tones, 0.8); fx.ring(p.clone().setY(0.05), tones[0], { size: 2.6, life: 0.5 }); sound.play('appear'); sound.play('coins'); motion.burst(tones[0], 0.7); hero.gain(0.2); mend(120); lift(); hud.dots(got, spec.n); hud.pop(motion); say(got < spec.n ? `${spec.n - got} left` : spec.done || 'Got it!', 1); if (got >= spec.n) { if (!spec.floor) return 'won'; f.floor = 0; hud.hide(); } }
          else if (piece.t > 2.6 && near(f) < 1.1 && !f.down || piece.t > 9) { fx.flash(p.clone(), '#8a7aa0', 0.8); sound.play('down'); lift(); rest = 1.5; }
        }
      }
      if (spec.time && left <= 0 && K !== 'hold' && K !== 'guard') { over = true; return 'lost'; }
    },
    // the picture goes on after the last blow
    after(dt) { circle && circle.step(dt); },
    end() { over = true; lift(); circle && circle.off(); beam && beam.removeFromParent(); coin && coin.removeFromParent(); for (const q of marks) q.off(); geo.dispose(); mat.dispose(); rayG.dispose(); rayM.dispose(); hud.hide(); fight.first.floor = 0; },
  };
  return api;
}
