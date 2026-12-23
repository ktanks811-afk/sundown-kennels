// "Love don't live here": Oren, a guard who stopped guarding, has an empty house and a lamp he leaves off, until a child runs in. An original story, written like story-script.js.
// Here it is never about the knockout alone: somebody has to be protected, a minute has to be bought, and the one in the white mask must not be hurt.
import { face, body, over, two, around, free } from './story-scene.js';
const STEEL = ['#8fc4ff', '#eef6ff'], RED = ['#ff4a3a', '#ffd0a0'], ROSE = ['#ff9ac0', '#fff0f6'], WARM = '#ffc56a';

export const HOUSE = [
  // ------------------------------------------------------------ 1
  { title: 'Nobody lives here', mark: '灯', songs: { scene: 'love', fight: 'wild' }, ring: 4, stars: 1, steps: [
    { scene: () => ({ cast: { oren: 'hero', soldier: 'rival', pip: 0, s2: 1 }, wear: { s2: 'soldier' }, sky: [0.86, 0], score: 'sad', begin(S) { S.a.oren.put(0, 0, 20).play('S_look'); S.a.pip.put(-6, -8, 40).show(false); S.a.soldier.put(0, 9, 180).show(false); S.a.s2.put(1.8, 9.6, 180).show(false); }, shots: [
      { d: 4.6, cam: free([-5, 4, -12], [-3, 2.2, -8], [0, 5, 14], [0, 1.6, 2], { fov: 44 }) },
      { say: ['oren', 'I leave the lamp off. Nobody\u2019s coming home to it.'], cam: face('oren', { a: 26, d: 2.3, up: -0.05, fov: 24 }) },
      { say: ['pip', 'Mister! Mister! Are you a soldier?'], cam: free([-2.6, 1.1, -5.0], [-2.0, 1.1, -4.4], [-5, 0.8, -6], [-1.6, 0.8, -1.6], { fov: 38 }), on(S) { S.a.pip.show(true).to(-1.3, -1.3, { clip: 'Run', v: 4.6 }); S.a.oren.look([-2, -2]).play('S_stand'); } },
      { say: ['oren', 'No.'], cam: face('oren', { a: -18, d: 1.9, up: -0.08, fov: 21 }) },
      { say: ['pip', 'You\u2019ve got a sword.'], cam: face('pip', { a: 20, d: 1.8, up: 0.2, fov: 23 }), on(S) { S.a.pip.look('oren').play('S_point'); } },
      { say: ['oren', 'I\u2019ve got a house. It\u2019s different.'], cam: over('pip', 'oren', { side: 0.6, d: 1.6, up: 0.1, fov: 34 }) },
      { say: ['pip', 'They took everybody on our street. They said the lady in the white mask wants me next.'], cam: face('pip', { a: -22, d: 1.6, up: 0.16, fov: 21, push: 0.2 }), on(S) { S.a.pip.play('S_fist'); } },
      { say: ['soldier', 'There you are, little mouse. Step aside, old man.'], cam: free([1.4, 1.2, -3.6], [1.0, 1.2, -3.0], [0, 1.5, 5], [0, 1.5, 4], { fov: 36 }), on(S) { S.music('dread'); S.a.soldier.show(true).to(0, 3.4, { v: 1.9 }); S.a.s2.show(true).to(1.7, 4.0, { v: 1.9 }); S.a.pip.to(-0.6, -2.2, { clip: 'Run', v: 4, face: 0 }); S.a.oren.turn(0); } },
      { say: ['oren', 'There\u2019s nobody living here.'], cam: face('oren', { a: 12, d: 1.7, up: -0.08, fov: 19, push: 0.35 }), at: [[1.3, S => { S.a.oren.play('PowerUp'); S.sfx('roar', { depth: 0.9, level: 160 }); S.lines(STEEL[0]); S.cut('oren', STEEL[0]); S.shake(1); }]] }] }) },
    { fight: () => ({ who: 'soldier', off: -2, sky: [0.86, 0], line: 'Grab the kid!', gang: { who: ['soldier'], name: 'Soldier', hp: 170, boss: 380, more: 2 }, task: { kind: 'guard', who: 'pip', hp: 460, slam: 'Protect Pip!' } }) },
    { scene: () => ({ cast: { oren: 'hero', pip: 0, vask: 'rival' }, sky: [0.93, 0], score: 'calm', begin(S) { S.a.oren.put(0.5, 0, 180).play('S_stand'); S.a.pip.put(-0.9, -0.9, 60).play('S_stand'); S.a.vask.show(false); }, shots: [
      { say: ['pip', 'You said nobody lives here.'], cam: two('oren', 'pip', { d: 2.7, h: 0.9, look: 0.95, fov: 34 }) },
      { say: ['oren', 'Go to sleep, kid.'], cam: face('oren', { a: -20, d: 2.0, up: -0.04, fov: 22 }), on(S) { S.a.oren.look('pip'); } },
      { say: ['pip', 'Who\u2019s in the picture? The lady who\u2019s laughing.'], cam: face('pip', { a: 24, d: 1.7, up: 0.15, fov: 22 }), on(S) { S.a.pip.play('S_point'); } },
      { say: ['oren', 'Somebody who used to laugh at my cooking.'], cam: face('oren', { a: 30, d: 1.7, fov: 19, push: 0.25 }), on(S) { S.music('sad'); S.a.oren.turn(110); } },
      { say: ['pip', 'Is it bad?'], cam: face('pip', { a: -14, d: 1.6, up: 0.14, fov: 21 }) },
      { say: ['oren', 'It\u2019s terrible.'], cam: body('oren', { a: 200, d: 4.0, h: 0.6, look: 1.4, push: -0.8, fov: 36 }) },
      { say: ['vask', 'A guard. After all these years, one of them still picks up a sword. Bring me the boy, and the man.'], cam: body('vask', { a: 20, d: 3.8, h: -0.05, look: 1.4, push: 0.7, fov: 33, roll: -4 }), wipe: true, on(S) { S.music('dread'); S.a.oren.show(false); S.a.pip.show(false); S.a.vask.put(0, 0, 180).show(true).play('S_cross'); S.sky.drift('ember', 1); } }] }) },
  ] },
  // ------------------------------------------------------------ 2
  { title: 'Light the tower', mark: '塔', songs: { scene: 'wild', fight: 'love' }, ring: 1, stars: 0.5, steps: [
    { scene: () => ({ cast: { oren: 'hero', vask: 'rival', pip: 0 }, sky: [0.9, 0.5], score: 'dread', air: { ash: 0.6 }, begin(S) { S.a.oren.put(0.4, -2, 0); S.a.pip.put(-0.9, -2.4, 20); S.a.vask.put(0, 8, 180).show(false); }, shots: [
      { d: 3.8, cam: free([3, 2, -9], [1.6, 1.4, -7], [0, 16, 40], [0, 4, 14], { fov: 46 }) },
      { say: ['pip', 'If I light the fire up there, the whole valley will see it. They\u2019ll all come.'], cam: face('pip', { a: 22, d: 1.8, up: 0.12, fov: 23 }), on(S) { S.a.pip.play('S_point'); } },
      { say: ['oren', 'How long do you need?'], cam: face('oren', { a: -22, d: 2.0, fov: 22 }), on(S) { S.a.oren.look('pip'); } },
      { say: ['pip', 'A minute? I\u2019ve got short legs.'], cam: over('oren', 'pip', { side: -0.6, d: 1.9, up: 0.1, fov: 34 }), on(S) { S.a.pip.look('oren').play('S_stand'); } },
      { d: 1.5, cam: body('pip', { a: 170, d: 3.6, h: 0.4, look: 0.8, fov: 40 }), on(S) { S.a.pip.to(-6, 7, { clip: 'Run', v: 5 }); S.sfx('dash'); } },
      { say: ['vask', 'You had a commander once, guard. You knelt when he spoke.'], cam: body('vask', { a: -20, d: 4.2, h: -0.1, look: 1.4, push: 0.8, fov: 34, roll: 4 }), on(S) { S.a.pip.show(false); S.a.oren.turn(0); S.a.vask.show(true).put(0, 6.5, 180).to(0, 3.2, { v: 1.3 }); } },
      { say: ['oren', 'My knees aren\u2019t what they were.'], cam: face('oren', { a: 14, d: 1.7, up: -0.06, fov: 19, push: 0.35 }), at: [[1.5, S => { S.a.oren.play('PowerUp'); S.sfx('roar', { depth: 1, level: 200 }); S.lines(STEEL[0]); S.cut('oren', STEEL[0]); S.shake(1.1); }]] }] }) },
    { fight: () => ({ who: 'vask', off: -1, sky: [0.9, 0.5], line: 'I have all night.', task: { kind: 'hold', time: 60, slam: 'Buy time!' } }) },
    { scene: () => ({ cast: { oren: 'hero', vask: 'rival', masked: 0 }, sky: [0.92, 0.2], score: 'hope', air: { ember: 0.7 }, begin(S) { S.a.oren.put(0, -1.4, 0).play('S_kneel'); S.a.vask.put(0, 2.6, 180); S.a.masked.show(false); }, shots: [
      { d: 3.0, solid: 1.0, cam: free([-1.5, 0.9, -6], [-1.2, 0.8, -6.4], [0, 3, 8], [0, 17, 34], { fov: 48 }), at: [[0.8, S => { S.bag.fire = S.sky.lamp(S.at(0, 26, 44), 16, '#ff9a3c'); S.sfx('burst', { level: 220 }); S.flash('#ffd98a', 0.6); S.shake(1.2); S.sfx('bell', { at: 0.4 }); }]] },
      { say: ['oren', 'Short legs. Good lungs.'], cam: face('oren', { a: 20, d: 2.1, up: 0.05, fov: 23 }) },
      { say: ['vask', 'Light all the fires you like. I\u2019ve got something of yours, guard.'], cam: face('vask', { a: -16, d: 2.0, up: -0.14, fov: 21, push: 0.3 }), on(S) { S.music('dread'); } },
      { d: 2.4, solid: 0.8, cam: free([1.8, 1.1, -2.6], [1.3, 1.1, -2.0], [-1.6, 1.4, 3.4], [-1.5, 1.4, 3.2], { fov: 36 }), on(S) { S.come('masked', -1.5, 3.0, 180, 0, '#cfe0ff'); S.a.masked.play('S_stand'); S.sfx('freeze'); } },
      { d: 1.8, cam: face('oren', { a: -10, d: 1.5, up: 0.02, fov: 17, push: 0.3 }), on(S) { S.a.oren.play('S_stand'); S.sfx('eye'); S.music('sad'); } },
      { say: ['oren', 'Mirae?'], cam: face('oren', { a: -10, d: 1.3, fov: 16, push: 0.1 }) },
      { say: ['vask', 'She doesn\u2019t remember the name. She doesn\u2019t remember yours, either. I\u2019m told it\u2019s peaceful.'], cam: two('vask', 'masked', { d: 2.6, h: 0.9, look: 1.3, fov: 33 }), on(S) { S.a.vask.play('S_laugh'); } },
      { d: 2.0, cam: body('oren', { a: 26, d: 3.4, h: 0.7, look: 1.0, push: 0.5, fov: 32 }), on(S) { S.a.oren.play('S_beaten'); }, at: [[0.4, S => { S.gone('masked', '#cfe0ff'); S.gone('vask', RED[0]); }]] }] }) },
  ] },
  // ------------------------------------------------------------ 3
  { title: 'The white mask', mark: '面', songs: { scene: 'wrongs', fight: 'wrongs' }, ring: 7, stars: 0.9, steps: [
    { scene: () => ({ cast: { oren: 'hero', masked: 'rival' }, sky: [0.72, 0], score: 'sad', air: { petal: 1 }, begin(S) { S.a.oren.put(0, -8, 0).to(0, -2.0, { v: 1.0 }); S.a.masked.put(0, 3.0, 0).play('S_stand'); }, shots: [
      { d: 4.4, cam: around([0, 1.2, 0], { a: 170, d: 9, h: 2.4, turn: 30, push: 2.6, fov: 42 }) },
      { say: ['masked', 'You are standing in my way.'], cam: face('masked', { a: 150, d: 2.6, up: 0.05, turn: -18, fov: 26 }) },
      { say: ['oren', 'I stood in your way under these trees once before. You said exactly that.'], cam: face('oren', { a: 22, d: 2.1, fov: 23 }) },
      { say: ['oren', 'Then you married me.'], cam: face('oren', { a: -16, d: 1.7, fov: 19, push: 0.25 }) },
      { say: ['masked', 'I don\u2019t know you.'], cam: face('masked', { a: -14, d: 1.8, fov: 20, push: 0.3 }), on(S) { S.a.masked.turn(180); } },
      { say: ['oren', 'That\u2019s all right. I\u2019ve got time.'], cam: over('masked', 'oren', { side: 0.75, d: 1.9, fov: 32 }) },
      { d: 1.6, solid: 0.5, cam: body('masked', { a: 16, d: 3.4, h: 0.1, look: 1.35, push: 0.8, fov: 33 }), on(S) { S.a.masked.play('PowerUp'); S.sfx('freeze'); S.lines('#cfe0ff'); S.cut('masked', '#cfe0ff'); } }] }) },
    { fight: () => ({ who: 'masked', off: -1, might: 0.8, sky: [0.72, 0], air2: { petal: 1 }, line: 'Draw your sword.', task: { kind: 'spare', need: 100, word: 'Remember', slam: 'Don\u2019t hurt her!' } }) },
    { scene: () => ({ cast: { oren: 'hero', masked: 'rival', vask: 0 }, sky: [0.76, 0], score: 'sad', air: { petal: 1 }, begin(S) { S.a.oren.put(-0.75, 0, 90).play('S_stand'); S.a.masked.put(0.85, 0, -90).play('S_stand'); S.a.vask.show(false); }, shots: [
      { say: ['masked', 'Why won\u2019t you hit me?'], cam: face('masked', { a: 20, d: 1.9, fov: 21 }) },
      { say: ['oren', 'Because you always win the argument afterwards.'], cam: face('oren', { a: -20, d: 1.9, fov: 21 }) },
      { d: 2.4, solid: 1.2, cam: face('masked', { a: -8, d: 1.6, fov: 19, push: 0.25 }), at: [[0.9, S => { S.sfx('shatter'); S.flash('#ffffff', 0.5); S.dye('masked', 'mirae'); S.a.masked.play('S_stand'); if (!S.quiet) S.G.fx.spray(S.bone('masked', 'Head'), ['#ffffff', '#cfe0ff'], { n: 34, speed: 4 }); S.music('hope'); }]] },
      { say: ['mirae', '...You burned the rice.'], cam: face('masked', { a: 16, d: 1.7, fov: 19, push: 0.2 }) },
      { say: ['oren', 'Every single time.'], cam: face('oren', { a: 14, d: 1.6, fov: 18, push: 0.2 }) },
      { d: 3.0, cam: two('oren', 'masked', { d: 2.0, h: 1.2, look: 1.25, fov: 32, turn: 26 }), on(S) { S.a.oren.to(-0.42, 0, { v: 0.6, face: 90, then: 'S_offer' }); S.a.masked.to(0.45, 0, { v: 0.6, face: -90, then: 'S_offer' }); S.sfx('bell'); } },
      { say: ['vask', 'How sweet. I\u2019ll bury you in the same garden.'], cam: free([1.6, 1.1, -3.6], [1.2, 1.1, -3.0], [0, 1.5, 5], [0, 1.5, 5], { fov: 36 }), on(S) { S.music('dread'); S.come('vask', 0, 5, 180, 0, RED[0]); S.a.oren.turn(0).play('S_stand'); S.a.masked.turn(0).play('S_kneel'); S.sky.drift('ember', 1); } },
      { d: 1.8, cam: face('oren', { a: 10, d: 1.6, up: -0.06, fov: 18, push: 0.35 }), on(S) { S.a.oren.play('S_fist'); S.lines(STEEL[0]); S.sfx('eye'); } }] }) },
  ] },
  // ------------------------------------------------------------ 4
  { title: 'Somebody\u2019s home', mark: '帰', songs: { scene: 'heart', fight: 'perfect' }, ring: 4, stars: 1, steps: [
    { scene: () => ({ cast: { oren: 'hero', vask: 'rival', mirae: 0, soldier: 1 }, sky: [0.9, 0], score: 'dread', air: { ember: 0.9 }, begin(S) { S.a.oren.put(0, -2.2, 0); S.a.mirae.put(-1.0, -3.6, 10).play('S_kneel'); S.a.vask.put(0, 4.4, 180).play('S_cross'); S.a.soldier.put(2.2, 5.0, 185); }, shots: [
      { d: 3.4, cam: free([4, 3, -9], [2.6, 1.8, -7], [0, 1.6, 3], [0, 1.4, 1], { fov: 44 }) },
      { say: ['vask', 'Three of my towers are burning. Do you know what that costs?'], cam: body('vask', { a: 18, d: 3.8, h: -0.05, look: 1.4, push: 0.7, fov: 33 }) },
      { say: ['mirae', 'Oren. My legs won\u2019t hold. Go.'], cam: face('mirae', { a: 22, d: 2.0, up: 0.1, fov: 23 }) },
      { say: ['oren', 'I did that once. I didn\u2019t like it.'], cam: face('oren', { a: -18, d: 1.9, up: -0.04, fov: 21 }), at: [[1.9, S => { S.a.oren.play('PowerUp'); S.sfx('roar', { depth: 1, level: 220 }); S.lines(STEEL[0]); S.shake(1); }]] }] }) },
    { fight: () => ({ who: 'soldier', off: 0, sky: [0.9, 0], air2: { ember: 1 }, line: 'For the commander!', gang: { who: ['soldier'], name: 'Soldier', hp: 180, boss: 360, more: 3 }, task: { kind: 'guard', who: 'mirae', hp: 520, slam: 'Protect Mirae!' } }) },
    { scene: () => ({ cast: { oren: 'hero', vask: 'rival' }, sky: [0.94, 0], score: 'dread', air: { ember: 1 }, begin(S) { S.a.oren.put(0, -1.8, 0); S.a.vask.put(0, 4.2, 180).to(0, 2.0, { v: 1.4 }); }, shots: [
      { say: ['vask', 'Enough. I\u2019ll do it myself.'], cam: face('vask', { a: 16, d: 2.0, up: -0.15, fov: 21, push: 0.4 }) },
      { say: ['oren', 'You should have knocked.'], cam: face('oren', { a: -12, d: 1.6, up: -0.08, fov: 18, push: 0.3 }), at: [[0.9, S => { S.lines(STEEL[0]); S.cut('oren', STEEL[0]); S.sfx('burst', { level: 240 }); S.shake(1.3); S.a.vask.play('PowerUp'); }]] }] }) },
    { fight: () => ({ who: 'vask', off: 0, final: true, sky: [0.94, 0], air2: { ember: 1 }, line: 'Kneel, guard.' }) },
    { scene: () => ({ cast: { oren: 'hero', mirae: 'rival', pip: 0 }, sky: [0.975, 0], score: 'hope', air: { light: 1 }, begin(S) { S.a.oren.put(0.2, -0.4, 180); S.a.mirae.put(1.5, -0.2, 200).play('S_stand'); S.a.pip.put(-6, -6, 45).show(false); }, shots: [
      { d: 3.4, cam: free([0, 1.6, -9], [0, 1.4, -5.4], [0, 1.8, 2], [0.4, 1.3, 0], { fov: 40 }) },
      { say: ['pip', 'They came! All of them! There\u2019s like a hundred people, and somebody brought soup!'], cam: free([-2.6, 1.0, -4.4], [-2.2, 1.0, -4.0], [-4, 0.8, -4], [-1.2, 0.8, -1.4], { fov: 38 }), on(S) { S.a.pip.show(true).to(-1.1, -1.2, { clip: 'Run', v: 5 }); S.a.oren.look([-2, -2]); } },
      { say: ['mirae', 'Good. Then he won\u2019t have to cook.'], cam: face('mirae', { a: 20, d: 1.9, fov: 22 }), on(S) { S.a.mirae.look('oren').play('S_talk'); } },
      { say: ['oren', 'Hey.'], cam: face('oren', { a: -20, d: 1.8, fov: 21 }), on(S) { S.a.oren.look('mirae'); } },
      { say: ['pip', 'So who lives here now?'], cam: face('pip', { a: 16, d: 1.6, up: 0.14, fov: 21 }), on(S) { S.a.pip.look('oren'); } },
      { d: 3.4, solid: 1.4, cam: over('pip', 'oren', { side: 0.6, d: 2.0, up: 0.3, fov: 36, push: -0.5 }), on(S) { S.a.oren.turn(180).play('S_raise'); }, at: [[1.2, S => { S.bag.home = S.sky.lamp(S.at(0.1, 2.35, -0.6), 1.7, WARM); S.sfx('bell'); S.flash('#ffe6b0', 0.4); }]] },
      { say: ['oren', 'Set the table, kid. For three.'], cam: two('oren', 'pip', { d: 2.9, h: 1.0, look: 1.1, fov: 35, turn: 12 }), on(S) { S.a.oren.play('S_stand'); } },
      { d: 4.6, cam: free([0, 1.3, -5.0], [0, 3.0, -11], [0.2, 1.6, 0], [0, 3.4, 6], { fov: 42 }), on(S) { S.a.oren.put(0.2, 0, 180); S.a.mirae.put(1.2, 0.1, 195); S.a.pip.put(-0.8, -0.2, 170).play('S_laugh'); for (let i = 0; i < 9; i++) S.later(0.3 + i * 0.22, () => S.sky.lamp(S.at(-7 + i * 1.75, 1.0 + (i % 3) * 0.7, 6 + (i % 4)), 0.8, WARM)); } }] }) },
  ] },
];
