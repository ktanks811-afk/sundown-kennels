// "Trap Alchemy", episode 2, "Two brothers": Rin wants to give up, and hears about OG DOM P and KT5. The words and the recording are Kimari Tanks's own, and so are the brothers.
// The first scene is cut to the recording, like in book-trap.js: `from` of a shot and the times in LINES are seconds in it. From 20 seconds on, Kaito's body plays KT5 until the story is told.
import { face, body, over, two, around, free } from './story-scene.js';
// PAUSED by Kimari on 2026-12-23, not in the game yet. To go on: import BROTHERS in book-trap.js and add it to TRAP, and add domp and kt5 to `wear` in story-books.js. Still to do: hide the others in Rin's shots at 6.3 and 11.25 and in Mira's at 46.25, a close shot of the horde at 38.4, the training after the scene, a closing scene, pictures and tests.
import { Snare } from './story-snare.js';
import { Horde } from './story-horde.js';
import { RATE, MOUTH } from './voice-second.js';
const HELL = ['#ff2a2a', '#3a0a14'], GREEN = ['#4dffb0', '#eafff6'], GOLD = ['#ffc83a', '#fff3c4'], BLUE = ['#46d8ff', '#eafaff'], FULL = 50000;

export const LINES = [
  [0.2, 1.9, 'mira', 'Rin, you\u2019re not ready.'], [2.15, 4.9, 'mira', 'One misfired trap and you\u2019d be demon bait.'], [5.1, 6.25, 'mira', 'We train at dawn.'],
  [7.35, 8.05, 'rin', 'Dawn?'], [8.45, 11.3, 'rin', 'Mira, I barely survived last night.'], [13.0, 13.75, 'rin', 'Fine.'], [14.1, 15.75, 'rin', 'Who even taught you all this?'],
  [15.82, 16.95, 'kaito', 'Nobody taught her.'], [17.25, 18.6, 'kaito', 'She heard the stories,'], [18.66, 19.6, 'kaito', 'same as I did.'], [19.95, 21.3, 'kaito', 'About two brothers.'], [21.6, 22.7, 'kaito', 'OG DOM P,'], [22.76, 23.68, 'kaito', 'the older one,'], [23.75, 25.05, 'kaito', 'and KT5,'], [25.3, 26.0, 'kaito', 'the younger.'],
  [26.15, 27.15, 'rin', 'The brothers?'], [27.45, 29.0, 'rin', 'I thought they were just a legend.'],
  [29.1, 30.15, 'mira', 'They\u2019re real!'], [30.4, 32.2, 'mira', 'OG DOM P builds the traps,'], [32.22, 33.9, 'mira', 'and KT5 springs them.'], [34.25, 35.0, 'mira', 'Together,'], [35.02, 36.85, 'mira', 'they mastered trap alchemy.'],
  [36.95, 38.43, 'kaito', 'They say the two of them wiped out'], [38.44, 40.03, 'kaito', 'an entire demon horde'], [40.06, 41.7, 'kaito', 'with a single snare.'],
  [42.0, 44.3, 'rin', 'Then I\u2019ll train until I\u2019m as good as they are.'], [44.75, 46.0, 'rin', 'Show me the first rune.'],
  [47.08, 48.7, 'mira', 'Now that\u2019s the spirit.'], [48.86, 49.95, 'mira', 'Grab your silver.'], [50.0, 51.0, 'mira', 'We begin now.'],
];
const only = (S, ...ids) => { for (const id in S.a) S.a[id].show(ids.includes(id)); };
export const LATE = [0.985, 0], MORNING = [0.12, 0]; const DUSK = [0.645, 0], BLACK = [0.75, 0.35];
const sky = (S, t) => S.G.explore.sky.hold(...t);
const camp = S => { sky(S, LATE); only(S, 'rin', 'mira', 'kaito'); S.a.rin.put(-0.05, -1.0, 172).play('S_stand'); S.a.mira.put(0.85, -2.6, -28).play('S_stand'); S.a.kaito.put(-1.0, -2.75, 28).play('S_cross'); };
const snare = (S, r, n = 0, k = 0, at = [0, 0]) => { const s = new Snare(S.G.stage.scene, { r }).set(k, n, true); s.at(S.at(at[0], 0, at[1])); S.sky.add(s.parts, dt => { s.step(dt); }); return S.bag.snare = s; };
const spark = (S, who, bone, colors, n = 18, speed = 3) => { if (!S.quiet) S.G.fx.spray(S.bone(who, bone), colors, { n, speed }); };
const boom = (S, x, y, z, colors, k = 1) => { if (S.quiet) return; const p = S.at(x, y, z); S.G.fx.boom(p.clone(), colors, k); S.G.fx.spray(p, colors, { n: 26, speed: 5 * k }); };
// a brother wakes everything that is in his blood: max level, final form
const wake = (S, id, C) => { S.a[id].n.transform(FULL, { instant: true }); S.a[id].play('S_flare'); S.flash(C[1], 0.4); S.lines(C[0], 1); S.shake(2.6); S.ring(id, C[0], 8); S.sfx('burst'); S.sfx('heavy'); boom(S, S.a[id].p.x, 1.2, S.a[id].p.z, C, 1.6); };
const legend = S => { S.dye('kaito', 'kt5'); only(S, 'domp', 'kaito'); };
const full = S => { for (const id of ['domp', 'kaito']) if (!S.a[id].n.form) S.a[id].n.transform(FULL, { instant: true }); };
const horde = (S, o) => { const h = new Horde(S, o); S.sky.add(h.parts, dt => { h.step(dt); }); return S.bag.horde = h; };

const SECOND = { cast: { rin: 'hero', mira: 'rival', kaito: 0, domp: 1 }, sky: LATE, stars: 0.7, score: '', air: { ember: 0.6 }, lines: LINES, mouth: MOUTH, rate: RATE, end_: 53.4,
  begin(S) { camp(S); S.bag.fire = S.sky.lamp(S.at(0.1, 0.35, -3.6), 0.9, '#ff8a2e', '#fff1c4'); }, shots: [
  // Mira will not have it
  { from: 0, cam: over('rin', 'mira', { side: 0.6, d: 1.5, up: 0.12, fov: 30, push: 0.45 }), on(S) { camp(S); S.a.mira.play('S_scold'); S.a.rin.play('Idle'); S.gaze('mira', 'rin'); S.gaze('rin', 'mira'); S.gaze('kaito', 'rin'); S.face('mira').smile(-0.5); } },
  // what she sees coming: a circle drawn wrong
  { from: 2.12, cam: free([1.9, 0.75, -3.6], [1.2, 0.95, -2.9], [0, 0.75, 0], [0, 1.0, 0.7], { fov: 38, roll: 4 }), on(S) { sky(S, BLACK); only(S, 'rin'); S.flash('#ffe2b0', 0.2); snare(S, 1.7, 2, 0.35).set(0.8, 2); S.a.rin.put(0, -0.4, 150).play('S_slam'); S.gaze('rin', null); },
    at: [[0.75, S => { spark(S, 'rin', 'RightFingers1', HELL, 22); S.shake(1); S.sfx('eye'); }], [1.12, S => { S.bag.snare.set(0, 0, true); boom(S, 0, 0.4, 0, HELL, 1.7); boom(S, 0, 0.4, 0, ['#ffb13d', '#3a2a2a'], 1.2); S.flash(HELL[0], 0.3); S.shake(2.6); S.sfx('heavy'); S.lines(HELL[0], 1); S.a.rin.turn(180).fly(0.1, 2.5, 0.8, 'Launch', 1.0); }], ...[0, 1, 2, 3].map(i => [1.6 + i * 0.17, S => { for (const s of [-0.13, 0.13]) S.sky.lamp(S.at([-2.4, 2.5, -1.0, 1.4][i] + s, 1.6 + i % 2 * 0.35, 6 + i * 0.6), 0.36, HELL[0], '#ffd0a0'); S.sfx('eye', { level: 0.4 }); }])] },
  { from: 5.02, cam: face('mira', { a: -22, d: 1.7, up: 0.02, fov: 23, push: 0.35 }), on(S) { S.sky.clear(); S.sky.drift('ember', 0.6); S.bag.fire = S.sky.lamp(S.at(0.1, 0.35, -3.6), 0.9, '#ff8a2e', '#fff1c4'); camp(S); S.a.mira.play('S_point'); S.face('mira').smile(-0.3); } },
  // Rin groans
  { from: 6.3, cam: body('rin', { a: 20, d: 2.7, h: 1.0, look: 1.2, fov: 33, push: 0.4 }), on(S) { S.a.rin.play('S_groan'); S.gaze('rin', null); S.face('rin').smile(-1); S.gaze('mira', 'rin'); }, at: [[1.0, S => S.gaze('rin', 'mira')]] },
  { from: 8.4, cam: over('mira', 'rin', { side: -0.55, d: 1.5, up: 0.14, fov: 29, push: 0.4 }), on(S) { S.a.rin.play('S_doubt'); S.a.mira.play('S_cross'); S.a.mira.turn(-20); S.gaze('rin', 'mira'); } },
  { from: 11.25, cam: body('rin', { a: -24, d: 2.8, h: 1.15, look: 1.12, fov: 33, push: 0.5 }), on(S) { S.a.rin.play('S_slump'); S.gaze('rin', null); S.a.kaito.play('S_cross'); }, at: [[1.65, S => { S.a.rin.play('S_stand'); S.gaze('rin', 'mira'); S.face('rin').smile(-0.3); }]] },
  { from: 14.0, cam: face('rin', { a: 22, d: 1.8, up: 0.03, fov: 24, push: 0.3 }), on(S) { S.a.rin.play('S_talk'); S.face('rin').smile(0.2); } },
  // Kaito knows
  { from: 15.78, cam: face('kaito', { a: -20, d: 1.95, up: -0.05, fov: 23, push: 0.3 }), on(S) { S.a.kaito.play('S_cross'); S.gaze('kaito', 'rin'); S.gaze('mira', 'kaito'); S.gaze('rin', 'kaito'); S.face('kaito').smile(0.5); } },
  { from: 17.15, cam: two('kaito', 'mira', { d: 2.2, h: 1.35, look: 1.4, from: 200, fov: 34, push: 0.4 }), on(S) { S.a.kaito.play('S_talk').turn(70); S.a.mira.play('S_look'); S.gaze('kaito', 'mira'); S.gaze('mira', 'kaito'); S.face('mira').smile(0.6); } },
  { from: 18.62, cam: face('kaito', { a: 24, d: 1.75, up: 0, fov: 22, push: 0.4 }), on(S) { S.a.kaito.turn(28).play('S_vow'); S.gaze('kaito', [0.1, -4]); S.face('kaito').smile(0.2); } },
  // two brothers
  { from: 19.9, cam: around([0, 1.2, 0], { a: 196, d: 6.6, h: 0.5, turn: -40, push: 1.8, rise: 0.4, fov: 38 }), on(S) { S.sky.clear(); sky(S, DUSK); legend(S); S.flash('#ffe2b0', 0.3); S.a.domp.put(-0.62, 0, 214).play('S_cross'); S.a.kaito.put(0.62, 0, 146).play('S_cross'); S.sky.drift('light', 1); S.sfx('appear'); }, at: [[0.75, S => { S.a.domp.play('PowerUp'); S.a.kaito.play('PowerUp'); S.ring('domp', GOLD[0], 5); S.ring('kaito', BLUE[0], 5); S.lines('#fff', 0.5); S.shake(1.2); S.sfx('charge'); }]] },
  { from: 21.55, cam: body('domp', { a: 14, d: 4.6, h: 0.35, look: 1.45, fov: 40, push: 1.0, turn: -20, roll: -4 }), on(S) { only(S, 'domp'); S.a.domp.put(0, 0, 180).play('PowerUp'); S.ring('domp', GOLD[0], 4); S.lines(GOLD[0], 0.6); }, at: [[0.12, S => spark(S, 'domp', 'Chest', GOLD, 30, 5)], [0.42, S => wake(S, 'domp', GOLD)]] },
  { from: 22.72, cam: face('domp', { a: -18, d: 2.7, up: -0.12, fov: 25, push: 0.5 }), on(S) { S.a.domp.play('S_cross'); S.gaze('domp', null); S.sky.drift('light', 1); } },
  { from: 23.7, cam: body('kaito', { a: -14, d: 4.6, h: 0.3, look: 1.4, fov: 40, push: 1.0, turn: 20, roll: 4 }), on(S) { only(S, 'kaito'); S.a.kaito.put(0, 0, 180).play('PowerUp'); S.ring('kaito', BLUE[0], 4); S.lines(BLUE[0], 0.6); }, at: [[0.12, S => spark(S, 'kaito', 'Chest', BLUE, 30, 5)], [0.42, S => wake(S, 'kaito', BLUE)]] },
  { from: 25.05, cam: face('kaito', { a: 20, d: 2.6, up: -0.1, fov: 25, push: 0.5 }), on(S) { S.a.kaito.play('S_fist'); } },
  // only a legend?
  { from: 26.08, cam: face('rin', { a: -20, d: 1.75, up: 0.04, fov: 23, push: 0.25 }), on(S) { S.sky.clear(); S.sky.drift('ember', 0.6); S.bag.fire = S.sky.lamp(S.at(0.1, 0.35, -3.6), 0.9, '#ff8a2e', '#fff1c4'); sky(S, LATE); only(S, 'rin', 'mira'); S.a.rin.put(-0.05, -1.0, 172).play('S_look'); S.a.mira.put(0.85, -2.6, -28).play('S_stand'); S.gaze('rin', [-1, -2.75]); S.gaze('mira', 'rin'); S.face('rin').smile(0.3); } },
  { from: 27.4, cam: over('mira', 'rin', { side: -0.55, d: 1.5, up: 0.1, fov: 30, push: 0.4 }), on(S) { S.a.rin.play('S_doubt'); S.gaze('rin', 'mira'); } },
  { from: 29.05, cam: body('mira', { a: 20, d: 2.7, h: 1.1, look: 1.35, fov: 34, push: 0.7 }), on(S) { S.a.mira.play('S_glee'); S.face('mira').smile(1); S.gaze('mira', 'rin'); S.lines(GREEN[0], 0.5); S.sfx('bell', { level: 0.4 }); } },
  // one builds
  { from: 30.32, cam: around([0, 0.7, 0], { a: 160, d: 6.0, h: 1.5, turn: 40, push: 0.6, rise: 1.4, fov: 42 }), on(S) { S.sky.clear(); sky(S, DUSK); only(S, 'domp'); full(S); S.sky.drift('light', 1); S.flash('#ffe2b0', 0.25); S.a.domp.put(0, 0, 180).play('S_slam'); snare(S, 3.4); }, at: [[0.34, S => { S.bag.snare.set(1, 3); S.shake(2.2); S.flash(GOLD[1], 0.2); S.ring('domp', GOLD[0], 9); S.sfx('heavy'); boom(S, 0, 0.3, 0, GOLD, 1.3); }]] },
  // the other springs it
  { from: 32.18, cam: around([0, 1.2, 0], { a: 214, d: 6.6, h: 0.5, turn: -34, push: 1.2, rise: 0.5, fov: 42, roll: -5 }), on(S) { only(S, 'kaito', 'domp'); S.a.domp.put(-3.3, 2.4, 150).play('S_cross'); S.bag.snare.set(1, 3, true); S.a.kaito.put(-9, -1.5, 80).to(0, 0, { clip: 'Run', v: 26, then: 'S_flare', face: 180 }); S.lines(BLUE[0], 1); S.sfx('dash'); }, at: [[0.36, S => { S.bag.snare.catch(o => S.at(0, 3.4, 0, o)); S.shake(2.4); S.flash(BLUE[1], 0.2); S.ring('kaito', BLUE[0], 9); S.sfx('shatter'); boom(S, 0, 1, 0, BLUE, 1.6); }]] },
  // together
  { from: 34.15, cam: free([0.3, 0.45, -6.4], [0, 0.6, -4.6], [0, 1.6, 0], [0, 1.65, 0], { fov: 42 }), on(S) { S.sky.clear(); S.sky.drift('light', 1); only(S, 'domp', 'kaito'); S.a.domp.put(-1.0, 0, 172).play('S_flare'); S.a.kaito.put(1.0, 0, 188).play('S_flare'); S.flash('#fff', 0.25); S.lines('#fff', 0.9); S.shake(1.6); S.ring('domp', GOLD[0], 7); S.ring('kaito', BLUE[0], 7); }, at: [[0.9, S => { S.a.domp.play('S_cross'); S.a.kaito.play('S_fist'); spark(S, 'domp', 'Chest', GOLD, 24, 4); spark(S, 'kaito', 'Chest', BLUE, 24, 4); }]] },
  // the horde
  { from: 36.88, cam: free([0.6, 1.5, -4.6], [0.2, 2.1, -6.6], [0, 1.6, 6], [0, 1.4, 8], { fov: 46 }), on(S) { S.sky.clear(); sky(S, BLACK); S.stars(0.2, true); S.sky.drift('ash', 1); S.a.domp.put(-0.85, -0.6, 0).play('S_stand'); S.a.kaito.put(0.85, -0.6, 0).play('S_stand'); horde(S, { n: 72, from: 24, to: 6.0 }).rush(3.4); S.sfx('eye'); S.shake(1); } },
  { from: 38.38, cam: around([0, 0.8, 0], { a: 150, d: 12, h: 6.5, turn: 50, push: 1.5, rise: -2.6, fov: 48 }), on(S) { S.bag.horde.near(0.45).rush(11); S.shake(1.6); S.lines(HELL[0], 0.8); S.sfx('roar', { depth: 1 }); S.a.domp.put(-0.6, 0, 250).play('PowerUp'); S.a.kaito.put(0.6, 0, 110).play('S_flare'); }, at: [[0.8, S => S.shake(1.4)]] },
  { from: 40.0, cam: around([0, 0.6, 0], { a: 200, d: 13, h: 2.2, turn: -30, push: -3, rise: 4.6, fov: 48 }), on(S) { S.bag.horde.near(1); snare(S, 10.5, 3, 0.55).set(1, 3); S.a.domp.put(0, 0, 180).play('S_slam'); S.a.kaito.put(0.95, 0.2, 170).play('S_flare'); },
    at: [[0.32, S => { S.bag.snare.set(1, 3, true); S.bag.snare.catch(o => S.at(0, 6, 0, o)); S.bag.horde.hold(); S.shake(3); S.flash(GREEN[1], 0.35); S.sfx('heavy'); S.sfx('shatter'); S.ring('domp', GREEN[0], 20); S.lines(GREEN[0], 1); }], [0.95, S => { S.bag.horde.burst(0.5); S.shake(3); S.sfx('burst'); }], [1.5, S => S.flash('#fff', 0.5)]] },
  // Rin makes up her mind... and so does the morning
  { from: 41.92, cam: face('rin', { a: 16, d: 2.0, up: -0.04, fov: 24, push: 0.6 }), on(S) { S.sky.clear(); S.stars(0.7, true); S.sky.drift('ember', 0.6); S.dye('kaito', 'kaito'); S.dye('domp', 'domp'); camp(S); S.bag.fire = S.sky.lamp(S.at(0.1, 0.35, -3.6), 0.9, '#ff8a2e', '#fff1c4'); S.a.rin.play('S_fist'); S.face('rin').smile(-0.2); S.gaze('rin', 'mira'); S.gaze('mira', 'rin'); S.gaze('kaito', 'rin'); } },
  { from: 44.6, cam: body('rin', { a: -18, d: 3.0, h: 0.6, look: 1.25, fov: 36, push: 0.9, turn: 12 }), on(S) { S.a.rin.play('S_vow'); S.face('rin').smile(0.8); S.lines('#ff9a3c', 0.6); S.ring('rin', '#ff9a3c', 4); } },
  { from: 46.25, cam: body('mira', { a: 22, d: 2.8, h: 1.1, look: 1.4, fov: 33, push: 0.5 }), on(S) { S.a.mira.play('S_laugh'); S.face('mira').smile(1); S.a.kaito.play('S_stand'); S.face('kaito').smile(0.6); } },
  { from: 48.78, cam: body('mira', { a: -16, d: 2.9, h: 0.8, look: 1.4, fov: 35, push: 0.7 }), on(S) { S.a.mira.play('S_offer'); S.carry('mira', S.sky.lamp(S.bone('mira'), 0.42, '#bcd8ff', '#ffffff'), 0.14); S.sfx('bell', { level: 0.5 }); S.shake(0.4); } },
  { from: 49.96, cam: around([0, 0.8, -0.6], { a: 172, d: 6.4, h: 0.9, turn: 26, push: -1.4, rise: 1.5, fov: 40 }), on(S) { S.bag.held?.out(0.25); S.a.mira.put(0.7, 0.4, 190).play('S_slam'); S.a.rin.put(-1.7, -1.6, 50).play('Idle'); S.a.kaito.put(2.7, 1.0, 230).play('S_cross'); snare(S, 2.2); S.stars(0.1); S.music(''); }, tick(S, dt, t) { S.G.explore.sky.hold(LATE[0] + (1 + MORNING[0] - LATE[0]) * Math.min(1, t / 2.6), 0); },
    at: [[0.34, S => { S.bag.snare.set(1, 1); S.shake(1.4); S.flash('#fff1c4', 0.3); S.ring('mira', '#bcd8ff', 6); S.sfx('heavy', { level: 0.6 }); }], [1.5, S => { S.title('Two brothers', '\u5144\u5f1f', '#ffc83a'); S.shake(1); }]] }] };

export const BROTHERS = { title: 'Two brothers', mark: '\u5144\u5f1f', songs: { scene: 'heart', fight: 'kobe' }, ring: 0, stars: 0.7, steps: [
  { voice: 'voice/second.m4a', scene: () => SECOND },
] };
