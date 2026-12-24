// "Trap Alchemy": Rin, Mira and Kaito against the demons that turn people into hybrids. The words of the first scene and the recording of it are Kimari Tanks's own.
// The first scene is cut to that recording: `from` of a shot and the times in LINES are seconds in it. A line belongs to whoever says it, whatever is on the screen.
import { face, body, over, two, around, free } from './story-scene.js';
import { Snare, STUFFS } from './story-snare.js';
import { RATE, MOUTH } from './voice-first.js';
import { BROTHERS } from './book-trap2.js';
import { ROUND } from './book-trap3.js';
const HELL = ['#ff2a2a', '#3a0a14'], GREEN = ['#4dffb0', '#eafff6'];

export const LINES = [
  [0.02, 1.95, 'rin', 'The demons are everywhere, Mira!'], [2.1, 3.62, 'rin', 'Last night I saw a villager...'], [3.72, 6.0, 'rin', 'half his face was already horns.'],
  [6.2, 7.5, 'mira', 'Hybrids.'], [7.72, 10.6, 'mira', 'Demon blood fused with human flesh.'], [10.93, 14.12, 'mira', 'The more they feed, the less of the person remains.'],
  [14.2, 17.0, 'kaito', 'Then we stop them before the change finishes.'], [17.3, 19.7, 'kaito', 'Every one of them was somebody\u2019s brother,'], [19.92, 21.2, 'kaito', 'somebody\u2019s child.'],
  [21.42, 24.72, 'rin', 'But how do we fight something that\u2019s still half human?'],
  [24.92, 26.45, 'mira', 'With traps, Rin.'], [26.52, 27.4, 'mira', 'Alchemy!'], [27.6, 29.7, 'mira', 'Silver, salt, and soulfire,'], [29.92, 31.75, 'mira', 'bound into a snare no demon can break.'],
  [33.58, 35.3, 'kaito', 'Then let\u2019s set the trap.'], [35.5, 36.8, 'rin', 'We can beat them!'], [37.02, 38.0, 'rin', 'Together!'],
];
// who is there, and who is not in this picture
const only = (S, ...ids) => { for (const id in S.a) S.a[id].show(ids.includes(id)); };
const NIGHT = [0.682, 0], camp = S => { S.G.explore.sky.hold(...NIGHT); only(S, 'rin', 'mira', 'kaito'); S.a.rin.put(-0.05, -1.0, 172).play('S_stand'); S.a.mira.put(0.85, -2.6, -28).play('S_stand'); S.a.kaito.put(-1.0, -2.75, 28).play('S_cross'); };
const memory = (S, ...ids) => { S.G.explore.sky.hold(0.645, 0); only(S, ...ids); S.flash('#ffe2b0', 0.25); };
const snare = (S, r, n = 0, k = 0) => { const s = new Snare(S.G.stage.scene, { r }).set(k, n, true); s.at(S.at(0, 0, 0)); S.sky.add(s.parts, dt => { s.step(dt); }); return S.bag.snare = s; };
const chest = (S, id) => out => S.bone(id, 'Chest', out);
const spark = (S, who, bone, colors, n = 18) => { if (!S.quiet) S.G.fx.spray(S.bone(who, bone), colors, { n, speed: 3 }); };

const FIRST = { cast: { rin: 'hero', mira: 'rival', kaito: 0, hybrid: 1 }, sky: NIGHT, stars: 0.8, score: '', air: { ember: 0.6 }, lines: LINES, mouth: MOUTH, rate: RATE, end_: 45.4,
  begin(S) { camp(S); S.bag.fire = S.sky.lamp(S.at(0.1, 0.35, -3.6), 0.9, '#ff8a2e', '#fff1c4'); }, shots: [
  // Rin
  { from: 0, cam: body('rin', { a: 14, d: 3.3, h: 0.9, look: 1.25, fov: 34, push: 0.9, turn: 10 }), on(S) { only(S, 'rin'); S.a.rin.put(-0.05, 9.3, 180).to(-0.05, -0.9, { clip: 'Run', v: 4.9, then: 'S_shout' }); } },
  { from: 2.08, cam: over('mira', 'rin', { side: -0.55, d: 1.5, up: 0.14, fov: 30, push: 0.35 }), on(S) { camp(S); S.a.rin.play('S_shout'); S.a.mira.turn(-20); S.gaze('rin', 'mira'); } },
  { from: 3.7, cam: free([0.3, 1.66, -2.0], [0.02, 1.70, -1.55], [0, 1.72, 0], [0, 1.74, 0], { fov: 30 }), on(S) { memory(S, 'hybrid'); S.sky.drift('ember', 0.2); S.a.hybrid.put(0, 0, -84).play('S_stand').turn(174, 1.55); }, at: [[1.0, S => { S.sfx('eye'); spark(S, 'hybrid', 'Head', HELL); }], [1.5, S => { S.a.hybrid.play('S_prowl'); S.shake(0.9); }]] },
  // Mira
  { from: 6.12, cam: face('mira', { a: -24, d: 1.7, up: -0.03, fov: 23, push: 0.3 }), on(S) { camp(S); S.a.mira.play('S_grim'); S.gaze('mira', [0.3, 4]); S.gaze('kaito', 'mira'); } },
  { from: 7.66, cam: body('hybrid', { a: -18, d: 3.4, h: 0.9, look: 1.35, fov: 36, push: 0.8, turn: 26 }), on(S) { memory(S, 'hybrid'); S.a.hybrid.put(0, 0, 178).play('S_clutch'); S.ring('hybrid', HELL[0], 3); }, at: [0.5, 1.0, 1.5, 2.0, 2.5].map(t => [t, S => { spark(S, 'hybrid', t % 1 ? 'RightLowerArm' : 'Head', HELL, 14); S.shake(0.5); }]) },
  { from: 10.88, cam: body('hybrid', { a: 10, d: 3.1, h: 0.4, look: 1.4, fov: 42, push: 1.0, roll: -5 }), on(S) { S.a.hybrid.put(0, 1.6, 180).to(0, 0, { clip: 'S_prowl', v: 1.0, then: 'S_prowl' }); S.lines(HELL[0], 0.5); } },
  { from: 12.3, cam: face('mira', { a: 26, d: 1.9, up: 0.05, fov: 23, push: 0.35 }), on(S) { camp(S); S.a.mira.play('S_vow'); S.gaze('mira', 'kaito'); S.gaze('rin', 'mira'); S.face('mira').smile(-0.6); } },
  // Kaito
  { from: 14.16, cam: body('kaito', { a: -20, d: 3.3, h: 1.0, look: 1.5, fov: 34, push: 0.7 }), on(S) { only(S, 'kaito', 'mira'); S.a.kaito.put(-1.35, -3.1, 26).to(-0.95, -2.3, { v: 0.6, face: 40, then: 'S_vow' }); S.gaze('kaito', 'mira'); S.gaze('mira', 'kaito'); }, at: [[1.3, S => S.a.kaito.play('S_vow')]] },
  { from: 17.24, cam: face('kaito', { a: 20, d: 1.85, up: -0.05, fov: 23, push: 0.35 }), on(S) { S.a.kaito.play('S_grim'); only(S, 'kaito', 'mira', 'rin'); S.gaze('kaito', 'rin'); } },
  { from: 19.88, cam: free([0.9, 1.5, -4.4], [0.5, 1.2, -3.4], [0, 0.75, 0], [0, 0.8, 0], { fov: 34 }), on(S) { S.dye('hybrid', 'pip'); memory(S, 'hybrid'); S.sky.drift('petal', 1); S.a.hybrid.put(0, 0, 150).play('S_look').turn(182, 2.2); } },
  // Rin doubts
  { from: 21.38, cam: body('rin', { a: 24, d: 2.5, h: 1.0, look: 1.18, fov: 32, push: 0.5 }), on(S) { S.sky.drift('petal', 0); S.sky.drift('ember', 0.6); S.dye('hybrid', 'hybrid'); camp(S); S.a.rin.play('S_doubt'); S.face('rin').smile(-0.8); S.gaze('mira', 'rin'); S.gaze('kaito', 'rin'); } },
  { from: 23.02, cam: face('rin', { a: -20, d: 1.65, up: 0.04, fov: 23, push: 0.3 }), on(S) { S.gaze('rin', 'mira'); } },
  // Mira knows how
  { from: 24.86, cam: body('mira', { a: 22, d: 3.0, h: 1.1, look: 1.4, fov: 34, push: 0.5 }), on(S) { S.face('rin').smile(0); only(S, 'mira'); S.a.mira.play('S_offer'); S.face('mira').smile(0.8); S.gaze('mira', 'rin'); S.carry('mira', S.sky.lamp(S.bone('mira'), 0.42, GREEN[0], GREEN[1]), 0.14); S.sfx('appear'); } },
  { from: 26.5, cam: body('mira', { a: -12, d: 3.3, h: 0.25, look: 1.55, fov: 40, push: 1.1, roll: 6 }), on(S) { only(S, 'mira'); S.a.mira.play('S_flare'); S.lines(GREEN[0], 1); S.flash(GREEN[1], 0.35); S.ring('mira', GREEN[0], 5); S.shake(1.2); S.music(''); spark(S, 'mira', 'RightFingers1', GREEN, 34); } },
  { from: 27.58, cam: around([0.85, 1.35, -2.6], { a: 172, d: 3.4, h: 1.0, turn: 46, push: 0.6, rise: 0.3, fov: 36 }), on(S) { S.bag.held?.out(0.3); S.a.mira.put(0.85, -2.6, 180).play('S_open'); only(S, 'mira'); },
    at: [0.08, 0.62, 1.16].map((t, i) => [t, S => { const c = STUFFS[i].color, w = [-0.95, 0, 0.95][i], p = S.at(0.85 + w, 1.55 + (i === 1 ? 0.75 : 0.1), -2.75); (S.bag.lamps ||= []).push(S.sky.lamp(p, 0.72, c, '#ffffff')); if (!S.quiet) { S.G.fx.flash(p.clone(), c, 0.7); S.G.fx.spray(p.clone(), [c, '#ffffff'], { n: 20, speed: 3 }); S.sfx('bell', { level: 0.5 }); } S.shake(0.5); }]) },
  { from: 29.88, cam: around([0, 0.35, 0], { a: 168, d: 5.6, h: 2.3, turn: 34, push: 0.8, rise: 1.3, fov: 40 }), on(S) { for (const l of S.bag.lamps || []) l.out(0.5); S.bag.lamps = []; S.a.mira.put(0, -0.2, 180).play('S_slam'); snare(S, 2.3); }, at: [[0.34, S => { S.bag.snare.set(1, 3); S.sfx('heavy', { level: 0.5 }); S.shake(1.3); S.flash(GREEN[1], 0.2); if (!S.quiet) S.G.fx.ring(S.at(0, 0.05, 0), GREEN[0], { size: 6, life: 0.7 }); }]] },
  // Kaito laughs
  { from: 31.55, cam: body('kaito', { a: -24, d: 3.1, h: 1.3, look: 1.55, fov: 34, push: 0.5 }), on(S) { S.sky.clear(); S.sky.drift('ember', 0.6); camp(S); S.a.kaito.play('S_laugh'); S.face('kaito').smile(1); S.gaze('rin', 'kaito'); S.gaze('mira', 'kaito'); } },
  { from: 33.52, cam: body('kaito', { a: 26, d: 3.4, h: 0.6, look: 1.55, fov: 38, push: 1.1, turn: -14 }), on(S) { only(S, 'kaito'); S.a.kaito.n.arms?.equip('great', { quiet: true }); S.a.kaito.play('S_draw'); S.gaze('kaito', 'rin'); S.sfx('bigswing'); S.lines('#9cc0e8', 0.5); } },
  // all three
  { from: 35.42, cam: body('rin', { a: -16, d: 3.0, h: 0.5, look: 1.25, fov: 38, push: 1.0, turn: 14 }), on(S) { only(S, 'rin'); S.a.rin.play('PowerUp'); S.face('rin').smile(1); S.gaze('rin', [-0.05, -9]); S.lines('#ff9a3c', 0.9); S.ring('rin', '#ff9a3c', 5); S.shake(1.1); } },
  { from: 36.96, cam: free([0.1, 0.75, -5.4], [0, 0.9, -4.2], [0, 1.4, 0], [0, 1.35, 0], { fov: 40 }), on(S) { only(S, 'rin', 'mira', 'kaito'); S.a.rin.put(0, -0.7, 180).play('S_flare'); S.a.mira.put(1.25, 0.1, 172).play('S_flare'); S.a.kaito.put(-1.35, 0.1, 188).play('S_draw'); for (const id of ['rin', 'mira', 'kaito']) { S.face(id).smile(1); S.gaze(id, null); } S.flash('#fff', 0.3); S.lines('#ffd45a', 1); S.shake(1.6); S.ring('rin', '#ffd45a', 7); } },
  // no more words: they come, and the trap is waiting
  { from: 38.05, cam: free([0.9, 0.7, -4.0], [0.4, 0.95, -2.8], [0, 1.5, 6], [0, 1.4, 2], { fov: 40, roll: -5 }), on(S) { S.dye('mira', 'hybrid2'); S.dye('kaito', 'hybrid3'); only(S, 'hybrid', 'mira', 'kaito'); S.sky.drift('ember', 0.3); S.sky.drift('ash', 1); S.a.hybrid.put(0, 8.4, 180).to(0, -0.4, { clip: 'Run', v: 5.2 }); S.a.mira.put(-2.0, 10, 180).to(-1.5, 1.4, { clip: 'Run', v: 5.2 }); S.a.kaito.put(2.1, 10.6, 180).to(1.6, 2.0, { clip: 'Run', v: 5.2 }); S.shake(1); } },
  { from: 39.75, cam: body('mira', { a: 28, d: 3.2, h: 0.3, look: 0.95, fov: 38, push: 0.8 }), on(S) { S.dye('mira', 'mira'); S.dye('kaito', 'kaito'); S.a.kaito.n.arms?.equip('great', { quiet: true }); only(S, 'mira', 'rin'); S.sky.drift('ash', 0); snare(S, 2.6, 0); S.a.mira.put(0, -3.4, 0).play('S_slam'); S.a.rin.put(-1.5, -4.3, 0).play('Idle'); }, at: [[0.34, S => { S.bag.snare.set(1, 3); S.shake(1.4); S.flash(GREEN[1], 0.2); S.ring('mira', GREEN[0], 5); }]] },
  { from: 41.1, cam: around([0, 1.0, 0], { a: 205, d: 6.2, h: 1.1, turn: -40, push: 1.7, rise: 0.7, fov: 40 }), on(S) { only(S, 'rin', 'mira', 'kaito', 'hybrid'); S.bag.snare.set(1, 3, true); S.a.hybrid.put(0, 5.2, 180).to(0, 0, { clip: 'Run', v: 8, then: 'S_caught' }); S.a.mira.put(2.9, -1.4, -60).play('S_flare'); S.a.rin.put(-2.9, -1.2, 62).play('Idle'); S.a.kaito.put(0.4, 3.6, 184).play('S_draw'); },
    at: [[0.64, S => { S.bag.snare.catch(chest(S, 'hybrid')); S.hit(S.at(0, 1, 0), GREEN, 1.6); S.shake(2.4); S.lines(GREEN[0], 1); }]] },
  { from: 42.95, cam: around([0, 1.5, 0], { a: 180, d: 9, h: 0.9, turn: 8, push: 1.2, rise: 0.2, fov: 40 }), on(S) { only(S, 'rin', 'mira', 'kaito', 'hybrid'); S.a.rin.put(0, -3.0, 0).play('S_stand'); S.a.mira.put(1.7, -2.6, -8).play('S_stand'); S.a.kaito.put(-1.8, -2.6, 8).play('S_stand'); S.flash('#fff', 0.3); }, at: [[0.55, S => { S.title('Trap Alchemy', '\u932c\u91d1', '#4dffb0', 'logo'); S.shake(1.4); }]] }] };

export const TRAP = [
  { title: 'Half human', mark: '\u534a', songs: { scene: 'wrongs', fight: 'uh' }, ring: 0, stars: 0.8, steps: [
    { voice: 'voice/first.m4a', scene: () => FIRST },
    { fight: () => ({ who: 'hybrid', sky: NIGHT, air2: { ember: 1 }, line: '...help... me...', gang: { who: ['hybrid2', 'hybrid3'], name: 'Hybrid', hp: 140, boss: 480 }, task: { kind: 'trap', slam: 'Set the trap!' } }) },
    // no words, because none were recorded: what the trap is for
    { scene: () => ({ cast: { rin: 'hero', mira: 'rival', kaito: 0, hybrid: 1 }, sky: [0.24, 0], stars: 0.5, score: 'hope', air: { light: 0.7 }, begin(S) { S.bag.snare = snare(S, 2.4, 3, 1); S.bag.snare.catch(chest(S, 'hybrid')); S.a.hybrid.put(0, 0, 180).play('S_caught'); S.a.rin.put(-1.6, -3.1, 28).play('Idle'); S.a.mira.put(2.5, -2.0, -50).play('S_flare'); S.a.kaito.put(-2.9, 0.5, 100).play('S_cross'); }, shots: [
      { d: 3.0, solid: 0.6, cam: around([0, 1.0, 0], { a: 196, d: 7, h: 1.4, turn: -26, push: 1.4, fov: 40 }), at: [[0.3, S => S.shake(1.4)], [1.4, S => S.shake(1)]] },
      { d: 3.4, solid: 1.6, cam: face('hybrid', { a: 8, d: 1.9, up: -0.05, fov: 26, push: 0.5 }), at: [[0.6, S => { spark(S, 'hybrid', 'Head', HELL); S.shake(0.8); }], [1.5, S => { S.flash('#fff', 0.6); S.dye('hybrid', 'villager'); S.a.hybrid.play('S_kneel'); S.bag.snare.catch(null); S.sfx('shatter'); S.sfx('bell', { at: 0.2 }); S.lines('#ffffff', 0.8); for (const b of ['Head', 'RightLowerArm']) spark(S, 'hybrid', b, ['#3a1c22', '#ff2a2a', '#4dffb0'], 30); }]] },
      { d: 3.2, cam: two('rin', 'hybrid', { d: 2.5, h: 0.95, look: 0.85, fov: 34 }), on(S) { S.bag.snare.set(0, 0); S.a.kaito.n.arms?.equip('fists', { quiet: true }); S.a.rin.put(-0.3, -1.9, 8).to(-0.12, -1.3, { v: 0.9, then: 'S_offer' }); S.gaze('hybrid', 'rin'); S.gaze('rin', 'hybrid'); S.gaze('mira', 'hybrid'); S.gaze('kaito', 'hybrid'); S.face('rin').smile(1); }, at: [[1.6, S => S.sfx('catch')]] },
      { d: 2.4, cam: face('kaito', { a: -22, d: 2.0, fov: 24 }), on(S) { S.face('kaito').smile(1); S.a.kaito.play('S_stand'); } },
      // one is saved, and the hills are full of them
      { d: 2.0, cam: face('mira', { a: 24, d: 1.8, fov: 22, push: 0.35 }), on(S) { S.music('dread'); S.G.explore.sky.hold(...NIGHT); S.a.mira.put(1.6, -2.4, 0).play('S_grim'); S.gaze('mira', null); S.sfx('eye'); S.sky.drift('light', 0); } },
      { d: 3.8, solid: 1.2, cam: free([0.9, 1.9, -7.6], [0.6, 2.3, -6.4], [0, 1.8, 10], [0, 2.4, 10], { fov: 42 }), on(S) { S.stars(0.1, true); S.G.explore.sky.hold(0.78, 0.2); S.a.rin.put(-0.4, -2.5, 0).play('S_stand'); S.a.kaito.put(-1.9, -2.2, 6).play('S_stand'); S.a.mira.put(1.4, -2.4, -4).play('S_stand'); S.a.hybrid.show(false); },
        at: Array.from({ length: 9 }, (_, i) => [0.4 + i * 0.22, S => { const w = (i * 0.618 % 1 - 0.5) * 26, z = 26 + (i * 7 % 5) * 3, h = 1.5 + (i % 3) * 0.7; for (const s of [-0.34, 0.34]) S.sky.lamp(S.at(w + s, h, z), 0.8, '#ff2a2a', '#ffd0a0'); S.sfx('eye', { level: 0.4 }); }]) }] }) }] },
  BROTHERS,
  ROUND,
];
