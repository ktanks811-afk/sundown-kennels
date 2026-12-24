// "Trap Alchemy", episode 3, "Round one": OG DOM P and KT5 step out of the trees and take over the training. The words and the recording are Kimari Tanks's own, and so are the brothers.
// Cut to the recording like the first two: `from` of a shot and the times in LINES are seconds in it. After the last words it goes on with a beat, two to the second from 39.05: the brothers wake their final forms on it.
// Kaito's body plays KT5 as soon as Kaito has spoken, and Mira's plays the demon for one shot.
import { face, body, over, two, around, free } from './story-scene.js';
import { only, snare, chest, spark, boom, wake, full, horde, sky, HELL, GREEN, GOLD, BLUE, BLACK } from './book-trap2.js';
import { RATE, MOUTH } from './voice-third.js';

export const LINES = [
  [0.2, 1.1, 'kaito', 'Quiet.'], [1.25, 3.3, 'kaito', 'Someone is watching us from the treeline.'],
  [3.45, 5.62, 'kt5', 'Took you long enough to notice, old man.'], [5.75, 7.55, 'kt5', 'The name\u2019s KT5.'],
  [7.8, 9.4, 'domp', 'Easy, little brother.'], [9.75, 12.15, 'domp', 'We heard a girl was training a kid out here.'], [12.5, 14.3, 'domp', 'Figured we\u2019d see it for ourselves.'],
  [14.6, 15.2, 'rin', 'You\u2019re...'], [15.35, 16.5, 'rin', 'the brothers?'], [16.52, 18.95, 'rin', 'OG DOM P and KT5?'], [19.0, 20.0, 'rin', 'For real?'],
  [20.05, 23.2, 'mira', 'I\u2019ve studied your snare designs for years.'],
  [23.35, 24.8, 'domp', 'Then you know the first rule.'], [24.92, 26.8, 'domp', 'A trap is a promise,'], [27.0, 29.45, 'domp', 'and a demon always keeps it.'],
  [31.15, 31.88, 'kt5', 'Translation,'], [31.9, 33.35, 'kt5', 'we\u2019re about to wreck your training.'], [33.5, 35.1, 'kt5', 'Rin, grab your silver.'], [35.15, 37.05, 'kt5', 'Round one starts now!'],
  [37.12, 38.6, 'rin', 'Let\u2019s do this!'],
];
const EVENING = [0.632, 0], SILVER = ['#bcd8ff', '#ffffff'];
const trees = S => { for (const [x, c] of [[-1.2, GOLD], [1.1, BLUE]]) for (const s of [-0.16, 0.16]) S.sky.lamp(S.at(x + s, x < 0 ? 2.35 : 2.0, 15), 0.42, c[0], c[1]); S.sfx('eye'); };
// where everybody stands once the brothers are there
const met = S => { sky(S, EVENING); only(S, 'rin', 'mira', 'kaito', 'domp'); S.a.rin.put(-0.3, -1.4, 0).play('S_stand'); S.a.mira.put(1.3, -1.9, -8).play('S_stand'); S.a.kaito.put(0.85, 2.4, 188).play('S_cross'); S.a.domp.put(-0.9, 2.7, 172).play('S_stand'); };

const THIRD = { cast: { rin: 'hero', mira: 'rival', kaito: 0, domp: 1 }, sky: EVENING, stars: 0.3, score: '', air: { ember: 0.5 }, lines: LINES, mouth: MOUTH, rate: RATE, end_: 46.4,
  begin(S) { only(S, 'rin', 'mira', 'kaito'); snare(S, 1.7, 1, 1); }, shots: [
  // Kaito hears something
  { from: 0, cam: body('kaito', { a: 18, d: 3.0, h: 1.1, look: 1.5, fov: 32, push: 0.6 }), on(S) { S.a.rin.put(0.2, -0.5, 200).play('S_slam'); S.a.mira.put(1.7, -0.9, 250).play('S_look'); S.a.kaito.put(-1.5, -1.4, 60).play('S_stop'); S.gaze('kaito', null); S.gaze('rin', 'kaito'); S.gaze('mira', 'kaito'); } },
  { from: 1.18, cam: face('kaito', { a: -20, d: 1.8, up: -0.02, fov: 22, push: 0.35 }), on(S) { S.a.kaito.turn(10).play('S_grim'); S.face('kaito').smile(-0.5); S.gaze('kaito', [-0.5, 14]); } },
  { from: 2.35, cam: free([0.4, 1.5, -3.8], [0.1, 1.7, 1.0], [0, 1.9, 15], [0, 2.1, 15], { fov: 34 }), on(S) { only(S, 'rin', 'mira', 'kaito'); trees(S); S.shake(0.5); } },
  // KT5 comes flying out of the trees
  { from: 3.36, cam: free([1.6, 0.7, -1.6], [1.2, 1.0, -1.0], [0.3, 1.6, 5], [0.4, 1.35, 2.4], { fov: 38, roll: -5 }), on(S) { S.sky.clear(); S.sky.drift('ember', 0.5); S.dye('kaito', 'kt5'); met(S); only(S, 'kaito'); S.a.kaito.put(0.2, 11, 180, 4.2).to(0.85, 2.4, { clip: 'Backflip', v: 11.5, y: 0, face: 188, then: 'S_laugh' }); S.face('kaito').smile(1); S.lines(BLUE[0], 0.9); S.sfx('dash'); }, at: [[0.86, S => { S.shake(2); S.ring('kaito', BLUE[0], 5); S.sfx('thud'); boom(S, 0.85, 0.2, 2.4, BLUE, 0.9); }]] },
  { from: 5.64, cam: face('kaito', { a: 18, d: 1.8, up: -0.06, fov: 23, push: 0.4 }), on(S) { S.a.kaito.play('S_fist'); S.face('kaito').smile(1); S.gaze('kaito', 'rin'); } },
  // OG DOM P walks
  { from: 7.62, cam: body('domp', { a: 14, d: 3.6, h: 0.5, look: 1.6, fov: 34, push: 0.4 }), on(S) { only(S, 'domp', 'kaito'); S.a.domp.put(-0.9, 6.2, 176).to(-0.9, 2.9, { v: 1.75, face: 172, then: 'S_stop' }); S.sfx('appear'); S.sky.drift('light', 0.8); }, at: [[1.1, S => { S.gaze('kaito', 'domp'); }]] },
  { from: 9.6, cam: face('domp', { a: -20, d: 2.1, up: -0.06, fov: 23, push: 0.35 }), on(S) { met(S); S.a.domp.play('S_talk'); S.gaze('domp', 'mira'); S.gaze('mira', 'domp'); S.gaze('rin', 'domp'); } },
  { from: 12.35, cam: free([0.6, 0.8, -1.9], [0.2, 1.0, -1.4], [0, 1.45, 2.6], [0, 1.5, 2.6], { fov: 36 }), on(S) { only(S, 'kaito', 'domp'); S.a.domp.play('S_cross'); S.a.kaito.play('S_stand'); S.gaze('domp', 'rin'); S.gaze('kaito', 'rin'); S.face('domp').smile(0.5); } },
  // Rin cannot believe it
  { from: 14.38, cam: face('rin', { a: -16, d: 2.2, up: 0.02, fov: 24, push: 0.75 }), on(S) { met(S); S.a.rin.play('S_doubt'); S.gaze('rin', 'domp'); S.face('rin').smile(-0.2); } },
  { from: 16.5, cam: body('rin', { a: 20, d: 2.8, h: 0.9, look: 1.2, fov: 34, push: 0.6 }), on(S) { S.a.rin.play('S_glee'); S.face('rin').smile(1); S.lines('#ff9a3c', 0.4); S.gaze('rin', 'domp'); }, at: [[1.2, S => S.gaze('rin', 'kaito')]] },
  { from: 18.94, cam: over('kaito', 'rin', { side: -0.6, d: 1.6, up: 0.1, fov: 30, push: 0.6 }), on(S) { S.a.kaito.play('S_cross'); } },
  // so does Mira
  { from: 20.02, cam: face('mira', { a: 20, d: 1.9, up: 0, fov: 23, push: 0.3 }), on(S) { S.a.mira.play('S_offer'); S.face('mira').smile(0.8); S.gaze('mira', 'domp'); S.gaze('rin', 'mira'); S.gaze('domp', 'mira'); } },
  { from: 21.35, cam: body('mira', { a: -16, d: 3.6, h: 1.5, look: 1.0, fov: 38, push: 0.6, turn: 18 }), on(S) { only(S, 'mira'); S.a.mira.play('S_open'); snare(S, 1.7, 0, 0, [1.3, -1.9]).set(1, 3); S.sfx('bell', { level: 0.5 }); S.lines(GREEN[0], 0.4); } },
  // the first rule
  { from: 23.28, cam: body('domp', { a: 20, d: 3.0, h: 0.9, look: 1.6, fov: 33, push: 0.6 }), on(S) { S.bag.snare.set(0, 0, true); only(S, 'domp', 'kaito'); S.a.domp.play('S_point'); S.face('domp').smile(0.2); S.gaze('domp', 'mira'); } },
  { from: 24.86, cam: around([0, 0.7, 0], { a: 168, d: 5.4, h: 0.6, turn: 30, push: 0.8, rise: 1.3, fov: 40 }), on(S) { only(S, 'domp'); S.a.domp.put(0, 0.3, 180).play('S_slam'); snare(S, 2.5); }, at: [[0.34, S => { S.bag.snare.set(1, 3); S.shake(1.8); S.ring('domp', GOLD[0], 8); S.sfx('heavy'); boom(S, 0, 0.3, 0, GOLD, 1.1); S.lines(GOLD[0], 0.6); }]] },
  { from: 26.92, cam: around([0, 1.1, 0], { a: 200, d: 5.6, h: 0.7, turn: -30, push: 1.6, rise: 0.5, fov: 38, roll: -5 }), on(S) { sky(S, BLACK); S.dye('mira', 'hybrid'); only(S, 'mira'); S.flash('#ffe2b0', 0.2); S.bag.snare.set(1, 3, true); S.a.mira.put(0, 5.5, 180).to(0, 0, { clip: 'Run', v: 9, then: 'S_caught' }); S.sfx('roar', { depth: 1 }); }, at: [[0.62, S => { S.bag.snare.catch(chest(S, 'mira')); S.hit(S.at(0, 1, 0), GREEN, 1.5); S.shake(2.4); S.sfx('shatter'); }], ...[1.1, 1.6, 2.1].map(t => [t, S => { spark(S, 'mira', 'Head', HELL, 14); S.shake(0.8); }])] },
  // KT5 explains
  { from: 29.48, cam: body('kaito', { a: -18, d: 3.0, h: 1.0, look: 1.4, fov: 33, push: 0.5 }), on(S) { S.sky.clear(); S.sky.drift('ember', 0.5); S.dye('mira', 'mira'); met(S); only(S, 'kaito', 'domp'); S.a.kaito.play('S_laugh'); S.face('kaito').smile(1); S.a.domp.play('S_cross'); S.gaze('domp', 'kaito'); S.gaze('kaito', 'rin'); } },
  { from: 31.08, cam: face('kaito', { a: 20, d: 1.8, up: 0.02, fov: 23, push: 0.35 }), on(S) { S.a.kaito.play('S_talk'); } },
  { from: 33.42, cam: over('rin', 'kaito', { side: 0.6, d: 1.6, up: 0.1, fov: 32, push: 0.4 }), on(S) { met(S); S.a.kaito.play('S_offer'); S.gaze('rin', 'kaito'); S.gaze('kaito', 'rin'); S.carry('kaito', S.sky.lamp(S.bone('kaito'), 0.42, SILVER[0], SILVER[1]), 0.14); S.sfx('bell', { level: 0.5 }); }, at: [[1.15, S => { S.bag.held?.out(0.5, o => S.bone('rin', 'RightFingers1', o)); S.sfx('throw'); }]] },
  { from: 35.12, cam: body('kaito', { a: 10, d: 3.4, h: 0.25, look: 1.5, fov: 42, push: 1.2, roll: 6 }), on(S) { only(S, 'kaito'); S.a.kaito.play('S_flare'); S.face('kaito').smile(1); S.lines(BLUE[0], 1); S.shake(1.6); S.ring('kaito', BLUE[0], 6); S.sfx('gather', { level: 200 }); spark(S, 'kaito', 'Chest', BLUE, 26, 4); } },
  { from: 37.06, cam: body('rin', { a: -14, d: 3.0, h: 0.35, look: 1.3, fov: 40, push: 1.3, roll: -5 }), on(S) { only(S, 'rin'); S.a.rin.play('S_shout'); S.face('rin').smile(1); S.gaze('rin', null); S.lines('#ff9a3c', 1); S.ring('rin', '#ff9a3c', 6); S.shake(1.8); spark(S, 'rin', 'Chest', ['#ff9a3c', '#fff1c4'], 26, 4); S.sky.lamp(S.bone('rin'), 0.4, SILVER[0], SILVER[1]).out(1.4); } },
  // no more words, only the beat
  { from: 38.62, cam: free([3.6, 0.8, -5.0], [1.2, 0.9, -5.6], [0, 1.2, 0.6], [0, 1.3, 0.6], { fov: 44 }), on(S) { met(S); only(S, 'rin', 'kaito', 'domp'); S.a.rin.play('Idle'); S.a.kaito.play('S_fist'); S.a.domp.play('S_cross'); S.gaze('domp', 'rin'); S.gaze('kaito', 'rin'); S.gaze('rin', 'domp'); }, at: [[0.43, S => { S.shake(1.4); S.ring('rin', '#ff9a3c', 4); }], [0.95, S => { S.shake(1.4); S.ring('kaito', BLUE[0], 4); S.ring('domp', GOLD[0], 4); }]] },
  { from: 40.02, cam: body('domp', { a: 14, d: 4.6, h: 0.35, look: 1.45, fov: 40, push: 1.0, turn: -20, roll: -4 }), on(S) { only(S, 'domp'); S.a.domp.put(0, 0, 180).play('PowerUp'); S.lines(GOLD[0], 0.6); }, at: [[0.53, S => wake(S, 'domp', GOLD)], [1.03, S => S.shake(1.2)]] },
  { from: 41.58, cam: body('kaito', { a: -14, d: 4.6, h: 0.3, look: 1.4, fov: 40, push: 1.0, turn: 20, roll: 4 }), on(S) { only(S, 'kaito'); S.a.kaito.put(0, 0, 180).play('PowerUp'); S.lines(BLUE[0], 0.6); }, at: [[0.53, S => wake(S, 'kaito', BLUE)], [1.05, S => S.shake(1.2)]] },
  { from: 43.12, cam: free([0.5, 0.6, -6.4], [0, 0.9, -5.0], [0, 1.5, 1], [0, 1.6, 1], { fov: 44 }), on(S) { only(S, 'rin', 'domp', 'kaito'); full(S); S.a.rin.put(0, -2.6, 0).play('S_flare'); S.a.domp.put(-1.35, 2.2, 176).play('S_cross'); S.a.kaito.put(1.35, 2.2, 184).play('S_flare'); S.flash('#fff', 0.25); S.lines('#fff', 1); S.shake(2); S.ring('domp', GOLD[0], 7); S.ring('kaito', BLUE[0], 7); }, at: [[0.53, S => { S.title('Round one', '\u58f1', '#46d8ff'); S.shake(1.6); }], [1.0, S => S.shake(1.2)], [1.5, S => S.shake(1.2)]] }] };

// no words, because none were recorded: round one is over, and the woods are awake
const AFTER = { cast: { rin: 'hero', mira: 'rival', kaito: 0, domp: 1 }, sky: [0.66, 0], stars: 0.6, score: 'hope', air: { ember: 0.7 }, begin(S) { S.dye('kaito', 'kt5'); met(S); sky(S, [0.66, 0]); }, shots: [
  { d: 2.8, solid: 0.5, cam: body('rin', { a: 24, d: 3.2, h: 0.8, look: 0.8, fov: 34, push: 0.6 }), on(S) { only(S, 'rin'); S.a.rin.put(0, -0.8, 10).play('S_kneel'); S.gaze('rin', null); S.carry('rin', S.sky.lamp(S.bone('rin'), 0.5, SILVER[0], SILVER[1]), 0.12); S.face('rin').smile(0.6); } },
  { d: 2.8, cam: two('kaito', 'rin', { d: 2.4, h: 1.1, look: 1.1, fov: 34 }), on(S) { S.a.kaito.put(0.1, 1.6, 180).to(0.05, 0.55, { v: 0.9, then: 'S_offer' }); only(S, 'rin', 'kaito'); S.face('kaito').smile(1); S.gaze('kaito', 'rin'); S.gaze('rin', 'kaito'); }, at: [[1.5, S => { S.a.rin.play('S_fist'); S.face('rin').smile(1); S.sfx('catch'); S.ring('rin', SILVER[0], 3); }]] },
  { d: 2.2, cam: face('domp', { a: -18, d: 2.2, up: -0.05, fov: 24, push: 0.3 }), on(S) { S.bag.held?.out(0.3); only(S, 'domp'); S.a.domp.put(-1.2, 1.8, 160).play('S_laugh'); S.face('domp').smile(1); S.gaze('domp', 'rin'); } },
  { d: 1.7, cam: face('domp', { a: 16, d: 1.8, up: 0, fov: 22, push: 0.4 }), on(S) { S.music('dread'); sky(S, BLACK); S.a.domp.play('S_grim'); S.face('domp').smile(-0.8); S.gaze('domp', [6, 14]); S.sfx('eye'); } },
  { d: 4.4, solid: 1.4, cam: around([0, 1.1, 0], { a: 168, d: 6.4, h: 1.0, turn: 46, push: -5.5, rise: 5.6, fov: 46 }), on(S) { S.sky.drift('ember', 0); S.sky.drift('ash', 1); only(S, 'rin', 'mira', 'kaito', 'domp'); S.a.rin.put(0, -0.8, 180).play('Idle'); S.a.mira.put(0.95, 0, 90).play('S_flare'); S.a.kaito.put(0, 0.95, 0).play('S_fist'); S.a.domp.put(-0.95, 0, 270).play('S_fist'); for (const id in S.a) S.gaze(id, null); horde(S, { n: 78, from: 26, to: 8.5 }).rush(5.5); S.sfx('roar', { depth: 1 }); S.shake(1.6); },
    at: [[1.9, S => { full(S); S.a.domp.play('S_flare'); S.a.kaito.play('S_flare'); S.flash('#fff', 0.35); S.lines('#fff', 1); S.shake(2.6); S.sfx('burst', { level: 300 }); S.ring('domp', GOLD[0], 9); S.ring('kaito', BLUE[0], 9); }]] }] };

export const ROUND = { title: 'Round one', mark: '\u58f1', songs: { scene: 'perfect', fight: 'cuh' }, ring: 0, stars: 0.5, steps: [
  { voice: 'voice/third.m4a', scene: () => THIRD },
  { fight: () => ({ who: 'kt5', sky: EVENING, air2: { ember: 0.7 }, might: 0.4, line: 'Keep up, kid!', task: { kind: 'round', who: 'domp', n: 5, slam: 'Grab the silver!' } }) },
  { scene: () => AFTER },
] };
