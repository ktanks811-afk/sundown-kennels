// "Lions & Tigers": a lion raised in the tiger house fights in the pit of Don Kiba, who sells fighters by the seat. An original story, written like story-script.js.
// Temba has to win in a different way every time: the crowd, a tunnel full of fighters, his own sister before the bell, and a belt made of everybody who lost.
import { face, body, over, two, around, free } from './story-scene.js';
const GOLD = ['#ffd23f', '#fff1b8'], FIRE = ['#ff8a1f', '#ffd98a'], TIGER = ['#ff7a1f', '#ffe11f'];
const crowd = (S, k = 1) => { S.sfx('cheer'); if (k > 1) S.sfx('cheer', { at: 0.35 }); for (let i = 0; i < 7; i++) S.later(i * 0.07, () => { if (!S.quiet) S.G.fx.spray(S.at(Math.sin(i * 0.9 - 2.7) * 8, 0.5, Math.cos(i * 0.9 - 2.7) * 8), GOLD, { n: 10, speed: 5, gravity: 5, life: 1.1 }); }); };
const punch = (S, on, colors, k = 1) => { S.sfx('heavy'); S.hit(S.bone(on, 'Chest'), colors, k); };

export const LIONS = [
  // ------------------------------------------------------------ 1
  { title: 'Nobody pays to see a cub', mark: '客', songs: { scene: 'exotic', fight: 'lions' }, ring: 14, stars: 1, steps: [
    { scene: () => ({ cast: { temba: 'hero', kiba: 'rival', saya: 0, boro: 1 }, sky: [0.44, 0], score: 'dread', air: { ash: 0.35 }, begin(S) { S.a.temba.put(0, -8, 0).to(0, -2.4, { v: 1.2 }); S.a.boro.put(0, 3.6, 180).play('S_cross'); S.a.kiba.put(-3.2, 6.2, 165, 0).play('S_cross'); S.a.saya.put(-1.9, -4.6, 40); }, shots: [
      { d: 4.4, cam: free([9, 12, -15], [5, 6, -12], [0, 2, 4], [0, 1.4, 1], { fov: 46 }), at: [[0.5, S => crowd(S)]] },
      { say: ['boro', 'That\u2019s the new one? I\u2019ve had bigger breakfasts.'], cam: face('boro', { a: -26, d: 2.6, up: -0.2, fov: 26 }), on(S) { S.a.boro.play('S_laugh'); } },
      { say: ['temba', 'Did your breakfast hit back?'], cam: face('temba', { a: 22, d: 2.1, fov: 23, push: 0.35 }) },
      { say: ['kiba', 'Forty thousand seats, and every one of them is yawning. You know what I do with boring fighters?'], cam: body('kiba', { a: 20, d: 4.4, h: 0.2, look: 1.35, push: 0.9, fov: 34 }), on(S) { S.a.kiba.play('S_talk'); } },
      { say: ['kiba', 'I stop feeding them.'], cam: face('kiba', { a: -18, d: 1.9, up: -0.12, fov: 20, push: 0.3 }) },
      { say: ['saya', 'Hey. Look at me. Winning isn\u2019t enough in here. Make them love you.'], cam: over('temba', 'saya', { side: 0.7, d: 1.8, fov: 30 }), on(S) { S.a.temba.put(-0.4, -2.6, 215).play('S_stand'); S.a.saya.put(-1.5, -4.0, 38).play('S_talk'); } },
      { say: ['temba', 'And if they don\u2019t?'], cam: face('temba', { a: -20, d: 1.9, fov: 22 }) },
      { say: ['saya', 'Then hit him harder, little brother.'], cam: face('saya', { a: 24, d: 1.9, fov: 22 }), on(S) { S.a.saya.play('S_fist'); } },
      { d: 1.8, solid: 0.6, cam: two('temba', 'boro', { d: 2.8, h: 0.5, fov: 36, turn: -14 }), on(S) { S.a.temba.put(-0.2, -1.6, 0).play('PowerUp'); S.a.boro.put(0, 1.8, 180).play('PowerUp'); S.a.saya.show(false); S.sfx('roar', { depth: 0.8, level: 160 }); S.lines(GOLD[0]); S.cut('temba', GOLD[0]); S.shake(1); } }] }) },
    { fight: () => ({ who: 'boro', off: -3, line: 'Smile, cub. It\u2019s your last show.', task: { kind: 'hype', need: 75, time: 80, slam: 'Win the crowd!', lost: 'They walked out' } }) },
    { scene: () => ({ cast: { temba: 'hero', kiba: 'rival', saya: 0, boro: 1 }, sky: [0.5, 0], score: 'hope', air: { light: 0.8 }, begin(S) { S.a.temba.put(-0.9, 0, 90).play('S_raise'); S.a.boro.put(1.1, 0.2, -90).play('S_beaten'); S.a.kiba.put(0, 7, 180).show(false); S.a.saya.put(-3.4, -2.4, 50); }, shots: [
      { d: 2.8, solid: 0.8, cam: body('temba', { a: 200, d: 4.6, h: 0.15, look: 1.6, push: 1.1, turn: 30, fov: 40 }), at: [[0.2, S => crowd(S, 2)], [1.3, S => crowd(S)]] },
      { say: ['boro', 'You hear that? That\u2019s your name. Nine years down here, and they never even asked for mine.'], cam: face('boro', { a: 28, d: 2.4, up: 0.1, fov: 25 }), on(S) { S.a.boro.play('S_kneel'); } },
      { say: ['temba', 'So tell me.'], cam: two('temba', 'boro', { d: 2.7, h: 1.0, look: 1.05, fov: 34 }), on(S) { S.a.temba.look('boro').play('S_offer'); } },
      { say: ['boro', 'Boro. It\u2019s Boro.'], cam: face('boro', { a: -16, d: 2.0, up: 0.08, fov: 22 }), at: [[0.5, S => { S.a.boro.play('S_offer'); S.sfx('catch'); }]] },
      { say: ['kiba', 'Beautiful. I could cry. The cub has teeth after all.'], cam: free([1.4, 1.2, -3.4], [1.0, 1.2, -2.8], [0, 1.5, 6], [0, 1.5, 6], { fov: 34 }), on(S) { S.music('dread'); S.a.kiba.put(0, 8, 180).show(true).to(0, 4.4, { v: 1.2 }); S.a.temba.turn(0).play('S_stand'); } },
      { say: ['kiba', 'Tomorrow you walk the tunnel. Nobody has come out of it since your mother.'], cam: face('kiba', { a: 16, d: 1.8, up: -0.12, fov: 20, push: 0.35 }), on(S) { S.a.kiba.play('S_point'); } },
      { d: 2.4, cam: face('temba', { a: -28, d: 1.8, fov: 19, push: 0.35 }), on(S) { S.a.temba.play('S_fist'); S.sfx('eye'); } },
      { say: ['saya', '...'], cam: face('saya', { a: 40, d: 2.2, fov: 22 }), on(S) { S.a.saya.turn(120); } }] }) },
  ] },
  // ------------------------------------------------------------ 2
  { title: 'The tunnel', mark: '骨', songs: { scene: 'wild', fight: 'cuh' }, ring: 13, stars: 0.7, steps: [
    { scene: () => ({ cast: { temba: 'hero', brakk: 'rival', small: 0, tall: 1 }, wear: { small: 'cub', tall: 'saya' }, sky: [0.92, 0], score: 'dread', air: { ash: 0.8 }, begin(S) { S.a.temba.put(0, -9, 0).to(0, -2.6, { v: 1.2 }); S.a.brakk.put(0, 4.8, 180).show(false); S.a.small.show(false); S.a.tall.show(false); }, shots: [
      { d: 4.2, cam: free([-6, 7, -14], [-3, 3, -11], [0, 8, 14], [0, 2, 4], { fov: 48 }), on(S) { S.sfx('fall', { level: 60 }); } },
      { say: ['temba', 'She walked in here on her own two feet. So can I.'], cam: face('temba', { a: 24, d: 2.2, up: -0.08, fov: 23 }) },
      { d: 2.6, wipe: true, cam: free([2.2, 1.2, -4.0], [1.6, 1.0, -3.4], [0, 0.8, 0], [0, 0.8, 0], { fov: 36 }), on(S) { S.ui.memory(true); S.music('sad'); S.a.temba.show(false); S.a.small.put(0, 0, 160).show(true).play('S_beaten'); S.a.tall.put(-0.3, -4, 0).show(true).to(-0.1, -1.5, { v: 1.3 }); } },
      { say: ['tall', 'Who left you out here in the rain? Come on. Up.'], cam: over('small', 'tall', { side: 0.7, d: 1.8, up: 0.35, fov: 32 }), on(S) { S.a.tall.play('S_offer'); S.a.small.turn(180).play('S_stand'); } },
      { say: ['small', 'Are you a tiger?'], cam: face('small', { a: -18, d: 1.7, up: 0.05, fov: 23 }) },
      { say: ['tall', 'And you\u2019re a lion. Father says we don\u2019t raise lions. So we won\u2019t tell him.'], cam: face('tall', { a: 24, d: 2.0, up: -0.12, fov: 23 }) },
      { d: 1.5, wipe: true, cam: body('temba', { a: 14, d: 3.6, h: 0.3, look: 1.3, push: 0.8, fov: 32 }), on(S) { S.ui.memory(false); S.music('dread'); S.a.small.show(false); S.a.tall.show(false); S.a.temba.put(0, -2.2, 0).show(true).play('S_fist'); } },
      { say: ['brakk', 'Six of us. One of you. And the door locks from our side.'], cam: free([1.7, 0.9, -3.4], [1.2, 0.9, -2.8], [0, 1.6, 4], [0, 1.5, 4], { fov: 36 }), on(S) { S.a.brakk.put(0, 7.5, 180).show(true).to(0, 3.4, { v: 1.4 }); S.sfx('thud'); } },
      { say: ['temba', 'Then you\u2019re locked in here with me.'], cam: face('temba', { a: -20, d: 1.8, up: -0.1, fov: 20, push: 0.4 }), at: [[1.5, S => { S.sfx('roar', { depth: 0.9, level: 200 }); S.lines(FIRE[0]); S.a.temba.play('PowerUp'); S.cut('temba', FIRE[0]); S.shake(1.2); }]] }] }) },
    { fight: () => ({ who: 'brakk', off: -1, sky: [0.92, 0], line: 'Get him!', gang: { who: ['thug', 'thug'], name: 'Pit fighter', hp: 165, boss: 460, more: 3 } }) },
    { scene: () => ({ cast: { temba: 'hero', kiba: 'rival', saya: 0 }, sky: [0.95, 0], score: 'sad', air: { ash: 0.5 }, begin(S) { S.a.temba.put(0, -1.0, 0).play('S_beaten'); S.a.saya.put(-4, -5, 40).show(false); S.a.kiba.put(0, 6, 180).show(false); }, shots: [
      { d: 2.4, cam: body('temba', { a: 24, d: 3.8, h: 0.7, look: 0.9, push: 0.6, fov: 32 }) },
      { say: ['temba', 'There\u2019s writing on the wall. By the way out.'], cam: face('temba', { a: -24, d: 2.0, fov: 23 }), on(S) { S.a.temba.play('S_stand'); } },
      { say: ['temba', '\u201cI walked out. If you can read this, so can you.\u201d'], cam: free([-0.9, 1.7, -3.2], [-0.5, 1.6, -2.2], [0.4, 1.5, 4], [0.2, 1.5, 4], { fov: 36 }), on(S) { S.a.temba.play('S_offer'); S.bag.lamp = S.sky.lamp(S.at(0.15, 1.5, 3.4), 1.3, '#ffb52e'); S.sfx('bell'); } },
      { say: ['saya', 'That\u2019s her hand. She won, Temba. Kiba sold it as a funeral, because funerals pay better.'], cam: over('temba', 'saya', { side: -0.75, d: 1.8, fov: 32 }), on(S) { S.a.saya.put(-2.4, -2.8, 45).show(true).play('S_stand'); S.a.temba.look('saya').play('S_stand'); } },
      { say: ['temba', 'You knew.'], cam: face('temba', { a: 14, d: 1.6, fov: 19, push: 0.3 }) },
      { say: ['saya', 'I knew. I thought if you hated the pit instead of missing her, you\u2019d live longer.'], cam: face('saya', { a: -26, d: 1.9, up: 0.04, fov: 22 }), on(S) { S.a.saya.turn(100); } },
      { say: ['kiba', 'Oh, this is good. Brother against sister. I\u2019ll have to print more tickets.'], cam: body('kiba', { a: 20, d: 4.0, h: -0.1, look: 1.4, push: 0.8, fov: 34, roll: -4 }), on(S) { S.music('dread'); S.a.kiba.put(0, 5.4, 180).show(true).play('S_laugh'); } }] }) },
  ] },
  // ------------------------------------------------------------ 3
  { title: 'Tiger, tiger', mark: '虎', songs: { scene: 'perfect', fight: 'uh' }, ring: 8, stars: 1, steps: [
    { scene: () => ({ cast: { temba: 'hero', saya: 'rival', kiba: 0 }, sky: [0.74, 0], score: 'sad', air: { petal: 0.4 }, begin(S) { S.a.temba.put(-1.7, 0, 90); S.a.saya.put(1.7, 0, -90); S.a.kiba.put(0, 6.6, 180).play('S_cross'); }, shots: [
      { d: 4.0, cam: around([0, 1.2, 0], { a: 200, d: 9, h: 3.2, turn: -34, push: 2.5, fov: 40 }) },
      { say: ['kiba', 'One minute and a half on the clock. If you are both still standing at the bell, I close the gates. On both of you.'], cam: body('kiba', { a: -20, d: 4.2, h: 0.1, look: 1.4, push: 0.8, fov: 34 }), on(S) { S.a.kiba.play('S_point'); } },
      { say: ['temba', 'I\u2019ll fall. You walk out.'], cam: face('temba', { a: -22, d: 2.0, fov: 22 }) },
      { say: ['saya', 'I taught you to walk, idiot. I didn\u2019t teach you to lie down.'], cam: face('saya', { a: 24, d: 1.9, fov: 21, push: 0.35 }) },
      { d: 1.6, cam: two('temba', 'saya', { d: 2.6, h: 0.8, fov: 34, turn: 12 }), on(S) { S.a.saya.play('S_fist'); } },
      { say: ['saya', 'Fourteen years I let you win. Today you have to take it.'], cam: over('temba', 'saya', { side: 0.75, d: 2.0, fov: 32, push: 0.5 }), on(S) { S.a.saya.play('S_stand'); }, at: [[2.1, S => { S.a.saya.play('PowerUp'); S.sfx('roar', { depth: 0.35, level: 220 }); S.lines(TIGER[0]); S.cut('saya', TIGER[0]); S.shake(1); }]] }] }) },
    { fight: () => ({ who: 'saya', off: -1, line: 'Don\u2019t you dare go easy.', task: { kind: 'quick', time: 90, slam: 'Before the bell!', lost: 'The bell rang' } }) },
    { scene: () => ({ cast: { temba: 'hero', saya: 'rival', kiba: 0, boro: 1 }, sky: [0.8, 0], score: 'hope', air: { petal: 0.5, light: 0.4 }, begin(S) { S.a.temba.put(-0.9, 0, 90); S.a.saya.put(1.0, 0, -90).play('S_beaten'); S.a.kiba.put(0, 6.6, 180); S.a.boro.put(-7, -4, 60).show(false); }, shots: [
      { d: 2.0, solid: 0.6, cam: body('saya', { a: -30, d: 3.4, h: 0.6, look: 0.9, push: 0.7, fov: 32 }), on(S) { S.sfx('bell'); } },
      { say: ['saya', 'Ha. Ow. That one was real.'], cam: face('saya', { a: 22, d: 2.0, up: 0.08, fov: 23 }), on(S) { S.a.saya.play('S_kneel'); } },
      { say: ['temba', 'So was the first one. When I was six.'], cam: face('temba', { a: -20, d: 2.0, fov: 22 }) },
      { say: ['saya', 'You bit me when you were six.'], cam: two('temba', 'saya', { d: 2.6, h: 0.95, look: 1.0, fov: 34 }), on(S) { S.a.temba.play('S_offer'); }, at: [[0.8, S => { S.a.saya.play('S_offer'); S.sfx('catch'); }]] },
      { say: ['kiba', 'Touching. Close the gates.'], cam: face('kiba', { a: -16, d: 2.0, up: -0.15, fov: 21 }), on(S) { S.music('dread'); S.sfx('gong'); } },
      { say: ['boro', 'Can\u2019t, boss. Somebody broke them.'], cam: free([-3.6, 1.3, -1.6], [-3.2, 1.3, -1.4], [-6, 1.6, -3], [-4, 1.6, -2], { fov: 38 }), on(S) { S.a.boro.show(true).to(-3.8, -2.2, { v: 1.6, then: 'S_cross' }); S.a.temba.look([-4, -2.4]); S.sfx('crash'); S.shake(1.4); } },
      { say: ['boro', 'It was me. I broke them. Name\u2019s Boro, by the way.'], cam: face('boro', { a: 20, d: 2.2, up: -0.12, fov: 23 }) },
      { say: ['saya', 'See that belt? Every plate on it is somebody he used up. One of them is hers. Go and take it apart.'], cam: over('temba', 'saya', { side: 0.7, d: 1.8, fov: 30 }), on(S) { S.a.saya.play('S_stand').look('temba'); S.a.temba.look('saya').play('S_stand'); } },
      { d: 2.0, cam: face('temba', { a: 16, d: 1.7, up: -0.06, fov: 19, push: 0.35 }), on(S) { S.a.temba.look('kiba').play('S_fist'); S.lines(GOLD[0]); S.sfx('eye'); } }] }) },
  ] },
  // ------------------------------------------------------------ 4
  { title: 'The king of nothing', mark: '王', songs: { scene: 'exotic', fight: 'lions' }, ring: 14, stars: 1, steps: [
    { scene: () => ({ cast: { temba: 'hero', kiba: 'rival', saya: 0, boro: 1 }, sky: [0.9, 0], score: 'dread', air: { ember: 0.7 }, begin(S) { S.a.temba.put(0, -7.5, 0).to(0, -2.0, { v: 1.3 }); S.a.kiba.put(0, 3.2, 180).play('S_cross'); S.a.saya.put(-2.8, -4.4, 20); S.a.boro.put(2.8, -4.6, -20).play('S_cross'); }, shots: [
      { d: 3.8, cam: free([0, 1.0, -11], [0, 1.7, -7], [0, 2.2, 4], [0, 1.5, 3], { fov: 44 }), at: [[0.6, S => crowd(S, 2)]] },
      { say: ['kiba', 'Do you know why I never lost? Because I never let anyone go home and tell it differently.'], cam: body('kiba', { a: 24, d: 4.0, h: -0.05, look: 1.35, push: 0.9, fov: 34, roll: -3 }), on(S) { S.a.kiba.play('S_talk'); } },
      { say: ['kiba', 'Your mother\u2019s plate is the third from the left. It\u2019s my favourite.'], cam: face('kiba', { a: -20, d: 1.7, up: -0.14, fov: 19, push: 0.3 }) },
      { say: ['temba', 'I\u2019m not here for the title.'], cam: face('temba', { a: 20, d: 1.9, fov: 21 }) },
      { say: ['temba', 'I\u2019m here for the belt.'], cam: face('temba', { a: -8, d: 1.5, fov: 18, push: 0.35 }), at: [[0.9, S => { S.a.temba.play('PowerUp'); S.sfx('roar', { depth: 1, level: 280 }); S.lines(GOLD[0]); S.cut('temba', GOLD[0]); S.shake(1.6); S.flash(GOLD[1], 0.25); }]] },
      { d: 1.6, solid: 0.6, cam: two('temba', 'kiba', { d: 3.2, h: 0.35, fov: 38, turn: -16 }), on(S) { S.a.kiba.play('PowerUp'); S.cut('kiba', GOLD[0]); } }] }) },
    { fight: () => ({ who: 'kiba', off: -1, might: 0.72, final: true, sky: [0.9, 0], line: 'The crowd needs a king, cub.', task: { kind: 'steal', n: 3, floor: 230, thing: 'The belt', color: '#ffd23f', slam: 'Break the belt!', done: 'Now finish it!' } }) },
    { scene: () => ({ cast: { temba: 'hero', kiba: 'rival', saya: 0, boro: 1 }, sky: [0.98, 0], score: 'hope', air: { light: 1 }, begin(S) { S.a.temba.put(-0.8, 0, 90); S.a.kiba.put(1.2, 0.2, -90).play('S_beaten'); S.a.saya.put(-3.0, -2.8, 45).show(false); S.a.boro.put(3.2, -2.8, -45).show(false); S.carry('temba', S.sky.lamp(S.bone('temba'), 0.7, '#ffd23f')); }, shots: [
      { d: 2.2, solid: 0.7, cam: body('kiba', { a: -24, d: 3.6, h: 0.8, look: 0.9, push: 0.7, fov: 32 }) },
      { say: ['kiba', 'Go on, then. Put it on. You\u2019ll sit where I sat. They always do.'], cam: face('kiba', { a: 22, d: 2.2, up: 0.1, fov: 24 }), on(S) { S.a.kiba.play('S_kneel'); } },
      { d: 2.4, cam: body('temba', { a: -24, d: 3.2, h: 0.4, look: 1.4, push: 0.6, fov: 32 }), on(S) { S.a.temba.turn(180).play('S_raise'); }, at: [[1.0, S => crowd(S, 2)]] },
      { say: ['temba', 'You all paid to see somebody not get up.'], cam: face('temba', { a: 18, d: 1.9, up: -0.1, fov: 21 }) },
      { d: 2.2, solid: 1.2, cam: face('temba', { a: -28, d: 2.4, up: 0.05, fov: 26, push: 0.7 }), on(S) { S.a.temba.play('S_crush'); }, at: [[1.0, S => { S.bag.held.end = 0.02; S.sfx('shatter'); S.flash('#fff6d0', 0.3); S.shake(1.4); if (!S.quiet) { S.G.fx.spray(S.bone('temba'), GOLD, { n: 50, speed: 5 }); for (let i = 0; i < 5; i++) S.sky.rise(S.bone('temba'), '#ffd23f'); } }]] },
      { say: ['temba', 'Show\u2019s over. Everybody walks out tonight.'], cam: free([0, 1.5, -4.8], [0, 1.9, -6.2], [0, 1.5, 0], [0, 1.9, 0], { fov: 38 }), on(S) { S.music('hope'); S.a.temba.put(0, 0, 180).play('S_stand'); S.a.kiba.show(false); } },
      { say: ['saya', 'No king, no champion. So what do we call you?'], cam: over('temba', 'saya', { side: 0.7, d: 1.8, fov: 31 }), on(S) { S.a.saya.put(-1.3, -1.9, 35).show(true).play('S_talk'); S.a.boro.put(1.8, -2.0, -40).show(true).play('S_cross'); S.a.temba.look('saya'); } },
      { say: ['temba', 'Late for dinner.'], cam: face('temba', { a: -16, d: 1.9, fov: 22 }) },
      { d: 4.2, cam: free([0, 1.1, -5.2], [0, 2.6, -9], [0, 1.4, 3], [0, 5, 14], { fov: 42 }), on(S) { S.a.temba.put(0, -1, 0).to(0, 7, { v: 1.2 }); S.a.saya.put(-1.2, -1.2, 0).to(-1.2, 7, { v: 1.2 }); S.a.boro.put(1.4, -1.3, 0).to(1.4, 7, { v: 1.2 }); } }] }) },
  ] },
];
