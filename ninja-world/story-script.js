// "Starless": the eight episodes of the story mode, what is said in them and what happens. An original story.
//   EPISODES[i]  { title, mark, ring, sky, stars, steps }   ring: number of the duel ring it plays at (rivals.js). stars: how much of the night sky is still lit
//   A step is { scene(ctx) } => what story-scene.js plays, { fight(ctx) } => what duel.js needs, { titan } or { fork: true }, where the two endings part.
//   ctx: { path: 0 none 1 light 2 dark, kept: what the player chose in earlier episodes, name: the player's ninja }
// The villain: Zaon once saved the world by swallowing the night that was eating the stars. The price was that everybody forgot him.
import * as THREE from 'three';
import { face, body, over, two, around, free } from './story-scene.js';
import { CAST, crown, pieces } from './story-cast.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), VIOLET = ['#8f7bff', '#e8e0ff'], FIRE = ['#ff8a1f', '#ffe08a'], GOLD = ['#ffd45a', '#fffbe6'];
const punch = (S, who, on, colors, k = 1, bone = 'Chest') => { S.sfx('heavy'); S.hit(S.bone(on, bone), colors, k); };
// somebody is struck by a star of Zaon's and falls
const palm = (S, on, x, z, clip = 'Launch') => { S.sfx('impact', { level: 200 }); S.hit(S.bone(on, 'Chest'), VIOLET, 1.3); S.a[on].fly(x, z, 0.8, clip, 1.4); };
const hop = (S, who, x, z, face) => { S.gone(who); S.later(0.16, () => S.come(who, x, z, face)); };

export const EPISODES = [
  // ------------------------------------------------------------ 1
  { title: 'The night a star fell', mark: '星', songs: { fight: 'perfect' }, ring: 0, stars: 1, steps: [
    { scene: () => ({ cast: { hero: 'hero', kaji: 'rival' }, sky: [0.8, 0], score: 'calm', air: { light: 0.7 }, begin(S) { S.a.hero.put(-0.75, 0.6, 0).play('S_look'); S.a.kaji.put(0.75, 0.6, 0).play('S_look'); S.bag.lamp = S.sky.lamp(S.at(26, 62, 150), 9); }, shots: [
      { d: 4.6, cam: free([0, 3, -9], [0, 1.5, -7.5], [2, 34, 60], [0, 8, 30], { fov: 46 }) },
      { say: ['kaji', 'My gran says every star up there is a promise somebody kept.'], cam: around([0, 1.5, 0.6], { a: 172, d: 5.2, h: 0.55, turn: 14, fov: 38 }) },
      { say: ['kaji', 'See the big one? That one\u2019s mine. I\u2019m going to beat you under it one day.'], cam: face('kaji', { a: -32, d: 2.4, up: -0.3, push: 0.3, fov: 25 }), at: [[0.9, S => S.a.kaji.play('S_point')]] },
      { d: 1.9, cam: face('hero', { a: 20, d: 2.0, fov: 22 }), on(S) { S.a.hero.play('S_stand').look('kaji', 5); } },
      { say: ['kaji', 'What? Today counts as one day.'], cam: over('hero', 'kaji', { side: 0.7 }), on(S) { S.a.kaji.look('hero', 9).play('S_cross'); } },
      { d: 1.5, cam: two('hero', 'kaji', { d: 2.6, h: 0.7, fov: 34, turn: -10 }), on(S) { S.a.hero.play('PowerUp'); S.a.kaji.play('PowerUp'); S.sfx('ready'); S.lines(FIRE[0]); S.cut('kaji', FIRE[0]); } }] }) },
    { fight: () => ({ who: 'kaji', off: -1, look: 'forest', line: 'Under my own star. You\u2019ve got no chance.' }) },
    { scene: ctx => ({ cast: { hero: 'hero', kaji: 'rival', zaon: 0 }, sky: [0.8, 0], score: 'calm', stars: 0.9, begin(S) { S.a.hero.put(-1.0, 0, 90); S.a.kaji.put(1.0, 0, -90).play('S_beaten'); S.a.zaon.show(false); S.bag.lamp = S.sky.lamp(S.at(26, 62, 150), 9); }, shots: [
      { say: ['kaji', 'Ow. All right. Another day, then.'], cam: face('kaji', { a: 30, d: 2.5, up: -0.05, fov: 26 }) },
      { d: 2.0, cam: two('hero', 'kaji', { d: 2.7, h: 1.05, look: 1.05, fov: 34 }), on(S) { S.a.hero.play('S_offer'); }, at: [[1.1, S => { S.a.kaji.play('S_offer'); S.sfx('catch'); }]] },
      { d: 3.0, cam: free([-1, 1.1, -6], [-0.6, 1.0, -5.6], [18, 45, 100], [18, 44, 100], { fov: 34 }), on(S) { S.a.hero.play('S_look').turn(0); S.a.kaji.play('S_look').turn(0); S.music(''); }, at: [[0.8, S => { S.sfx('curse'); S.bag.lamp.out(1.3); }], [1.6, S => S.stars(0.7)]] },
      { say: ['kaji', 'My star. It just... went out.'], cam: face('kaji', { a: -24, d: 1.9, fov: 20, push: 0.35 }), on(S) { S.music('dread'); } },
      { d: 1.8, solid: 1.2, cam: free([-2, 0.8, -7], [-2, 0.9, -7], [40, 90, 120], [4, 6, 60], { fov: 48, linear: true }), on(S) { S.sfx('fall', { level: 300 }); S.bag.c = S.sky.comet(S.at(120, 190, 260), S.at(3, 1, 52), 1.55, '#ffd98a', { size: 6, tail: 90 }); }, at: [[1.55, S => { S.sfx('impact', { level: 300 }); S.sfx('burst', { level: 260 }); S.flash('#fff6d8', 0.9); S.shake(3); S.G.fx.boom(S.at(3, 2, 52), GOLD, 20); }]] },
      { d: 2.8, cam: free([0, 1.0, -4.5], [0, 1.2, -5.2], [0, 1.6, 6], [0, 2.2, 6], { fov: 40 }), on(S) { S.sky.drift('ember', 1); S.a.hero.turn(0).play('S_stand'); S.a.kaji.turn(0).play('S_stand'); S.a.zaon.put(0, 9.2, 180, 5.5).show(true).play('S_float').lift(0.35, 1.9); S.sfx('eye'); }, at: [[1.5, S => S.shake(0.4)]] },
      { say: ['zaon', 'So small. And still it shines. They always do, right up to the end.'], cam: body('zaon', { a: 24, d: 4.6, h: -0.15, look: 1.2, push: 0.8, fov: 34, roll: -4 }), on(S) { S.a.zaon.play('S_fist'); S.carry('zaon', S.sky.lamp(S.bone('zaon'), 0.55)); } },
      { say: ['kaji', 'Hey! That\u2019s MINE!'], cam: face('kaji', { a: 14, d: 1.7, fov: 24, push: 0.5, roll: 7 }), on(S) { S.lines(FIRE[0]); } },
      { d: 0.95, solid: 0.6, cam: free([-3.4, 0.6, 2.2], [-3.0, 0.8, 3.0], [0.6, 1.1, 1], [0, 1.4, 6.5], { fov: 42, linear: true }), on(S) { S.a.kaji.to(0.1, 7.7, { clip: 'Run', v: 10, then: 'Cross' }); S.sfx('dash'); } },
      { d: 1.5, slow: 0.55, cam: face('zaon', { a: 38, d: 3.0, up: -0.1, fov: 26, push: 0.6 }), on(S) { S.a.zaon.play('S_stop'); }, at: [[0.12, S => palm(S, 'kaji', 1.6, -1.6)]] },
      { say: ['zaon', 'Tell them to look up while they can.'], cam: face('zaon', { a: 10, d: 1.9, up: -0.12, fov: 20, push: 0.3 }), on(S) { S.a.zaon.play('S_raise'); } },
      { d: 2.2, solid: 1.0, cam: face('zaon', { a: -30, d: 2.3, up: 0.12, fov: 26, push: 0.7 }), on(S) { S.a.zaon.play('S_crush'); }, at: [[1.0, S => { S.bag.held.end = 0.02; S.sfx('shatter'); S.sfx('curse'); S.G.fx.spray(S.bone('zaon'), ['#ffe9a8', '#8f7bff'], { n: 40, speed: 4 }); S.stars(0.55); S.shake(1); }]] },
      { d: 1.1, solid: 0.7, cam: over('hero', 'zaon', { side: -0.7, d: 2.2, fov: 40, push: 1 }), on(S) { S.a.hero.to(-0.1, 7.6, { clip: 'Run', v: 9, then: 'Hook' }); S.sfx('dash'); S.lines('#35e0e6'); } },
      { d: 1.2, cam: face('zaon', { a: -46, d: 2.6, fov: 28 }), at: [[0.1, S => { S.gone('zaon'); }]] },
      { say: ['zaon', 'You\u2019ll forget I was here. Everybody does.'], cam: free([1.5, 0.9, 5.4], [1.2, 0.8, 5.2], [-0.6, 1.4, 9], [-0.6, 1.6, 9], { fov: 36 }), on(S) { S.a.hero.turn(20).play('S_look'); S.a.zaon.show(false); } },
      { say: ['kaji', 'Who was that? I was looking right at him... and I can\u2019t remember his face.'], cam: face('kaji', { a: 26, d: 2.3, up: 0.1, fov: 24 }), on(S) { S.a.kaji.put(1.4, 0, 0).play('S_kneel'); S.a.hero.put(0.2, 0.9, 130); S.music('sad'); } },
      { d: 3.2, cam: free([0, 1.2, -4.6], [0, 2.6, -8.5], [0.4, 1.6, 4], [2, 20, 60], { fov: 42 }), on(S) { S.a.hero.play('S_look').turn(0); S.a.kaji.play('S_look').turn(0); } }] }) },
  ] },
  // ------------------------------------------------------------ 2
  { title: 'Nobody\u2019s bandits', mark: '岩', songs: { fight: 'cuh' }, ring: 5, stars: 0.6, steps: [
    { scene: () => ({ cast: { hero: 'hero', garan: 'rival', raider: 0, digger: 1 }, sky: [0.5, 0], score: 'dread', air: { ash: 0.6 }, begin(S) { S.a.hero.put(0, -9, 0).to(0, -2.2, { v: 1.35 }); S.a.garan.put(0, 5.4, 180).play('S_cross'); S.a.raider.put(-2.4, 3.6, 165).play('S_stand'); S.a.digger.put(2.4, 3.6, -165).play('S_stand'); }, shots: [
      { d: 4.4, cam: free([5, 9, -15], [3, 5, -11], [0, 6, 20], [0, 2, 8], { fov: 46 }) },
      { say: ['raider', 'Turn round. The boss doesn\u2019t want your money.'], cam: face('raider', { a: -28, d: 2.3, up: -0.15, fov: 26 }) },
      { say: ['digger', 'Doesn\u2019t want ours, either. It\u2019s creepy, honestly.'], cam: face('digger', { a: 26, d: 2.3, up: 0, fov: 26 }), on(S) { S.a.digger.play('S_talk'); } },
      { say: ['garan', 'Quiet. Listen.'], cam: body('garan', { a: 18, d: 4.6, h: 0.25, look: 1.3, fov: 34, push: 1 }) },
      { say: ['garan', 'My people sat down to wait for a friend. Nine thousand years we waited.'], cam: face('garan', { a: -30, d: 2.6, up: -0.25, fov: 24 }), on(S) { S.a.garan.play('S_stand'); } },
      { say: ['garan', 'Then a stranger put a black star on my shoulder and told me I could stop.'], cam: face('garan', { a: 62, d: 1.7, up: 0.02, side: 0.10, fov: 22 }) },
      { d: 1.7, cam: face('hero', { a: -22, d: 2.0, fov: 22 }), on(S) { S.a.hero.play('S_fist'); } },
      { say: ['garan', 'You are still waiting for somebody. I can tell. Let me help you stop.'], cam: over('hero', 'garan', { side: -0.8, d: 2.2, fov: 34, push: 0.6 }), on(S) { S.a.garan.play('S_talk'); }, at: [[2.2, S => { S.sfx('roar', { depth: 1, level: 200 }); S.lines('#e8a050'); S.a.garan.play('PowerUp'); S.a.raider.play('PowerUp'); S.a.digger.play('PowerUp'); S.cut('garan', '#e8a050'); S.shake(1); }]] }] }) },
    { fight: () => ({ who: 'garan', off: 0, gang: true, look: 'canyon', line: 'Sit down. It\u2019s so much easier.' }) },
    { scene: () => ({ cast: { hero: 'hero', garan: 'rival', kaji: 0 }, sky: [0.6, 0], score: 'sad', begin(S) { S.a.hero.put(-1.2, 0, 90); S.a.garan.put(1.2, 0.2, -90).play('S_beaten'); S.a.kaji.put(-6, -5, 60).show(false); }, shots: [
      { d: 3.0, solid: 0.6, cam: body('garan', { a: -26, d: 3.6, h: 0.9, look: 0.95, push: 0.8, fov: 30 }), at: [[0.7, S => { S.freed('garan'); S.stars(0.66); }]] },
      { d: 2.6, cam: free([1, 1.1, -5], [1, 0.8, -5.5], [1, 3, 4], [4, 24, 34], { fov: 44 }), on(S) { S.a.garan.play('S_kneel'); S.a.hero.play('S_look'); } },
      { say: ['garan', 'Oh. Oh, that\u2019s heavy. I\u2019d forgotten how heavy hoping is.'], cam: face('garan', { a: 24, d: 2.3, up: 0.05, fov: 24 }) },
      { say: ['garan', 'His name is Zaon. He puts out a star, and somewhere somebody lets go of a promise.'], cam: over('hero', 'garan', { side: 0.7, d: 1.9, up: 0.1 }), on(S) { S.a.garan.play('S_stand').look('hero'); S.a.hero.play('S_stand'); } },
      { say: ['garan', 'North of here, a girl at the monastery sings to them. He\u2019ll want her next.'], cam: two('hero', 'garan', { d: 2.8, h: 1.1, turn: 10 }), on(S) { S.a.garan.play('S_talk'); } },
      { say: ['kaji', 'Wait! WAIT! Did you just fight three people without me?'], cam: free([-3, 1.2, -2.6], [-2.6, 1.2, -2.2], [-6, 1.3, -5], [-3, 1.2, -1.6], { fov: 36 }), on(S) { S.a.kaji.show(true).to(-3.0, -1.4, { clip: 'Run', v: 4.4 }); S.a.hero.look([-3, -1.4], 5); S.music('calm'); } },
      { d: 1.8, cam: face('hero', { a: 18, d: 2.1, fov: 23 }) },
      { say: ['kaji', 'Right. Next time I go first. Promise?'], cam: face('kaji', { a: -20, d: 2.1, up: 0, fov: 24, push: 0.35 }), on(S) { S.a.kaji.look('hero'); } }] }) },
  ] },
  // ------------------------------------------------------------ 3
  { title: 'The frozen song', mark: '氷', songs: { scene: 'wrongs', fight: 'love' }, ring: 3, stars: 0.6, steps: [
    { scene: () => ({ cast: { hero: 'hero', shiori: 'rival', zaon: 0 }, sky: [0.68, 0], score: 'sad', begin(S) { S.a.hero.put(0, -8.6, 0).to(0, -2.4, { v: 1.15 }); S.a.shiori.put(0, 3.2, 0).play('S_look'); S.a.zaon.show(false); }, shots: [
      { d: 4.8, cam: free([-9, 6, -12], [-5, 3.4, -10], [0, 4, 14], [0, 1.6, 4], { fov: 44 }), on(S) { for (let i = 0; i < 4; i++) S.later(0.6 + i * 0.95, () => S.sfx('bell')); } },
      { say: ['shiori', 'It used to answer me. The star above this roof. I sang, and it rang.'], cam: face('shiori', { a: 148, d: 2.8, up: 0.1, turn: -22, fov: 26 }) },
      { say: ['shiori', 'Then one night it rang a little quieter. Do you know what that\u2019s like? Hearing something begin to end?'], cam: face('shiori', { a: 30, d: 2.2, up: -0.05, fov: 23 }), on(S) { S.a.shiori.play('S_fist'); } },
      { d: 2.4, cam: free([2.2, 1.5, 1.2], [1.6, 1.5, 1.6], [-1.2, 1.4, 5], [-1.0, 1.5, 5], { fov: 36 }), on(S) { S.ui.memory(true); S.come('zaon', -1.0, 4.6, 180); S.a.zaon.play('S_offer'); S.a.shiori.turn(-20).play('S_look'); S.sfx('curse'); } },
      { say: ['zaon', 'Give it to me now, while it\u2019s still beautiful. Then you\u2019ll never have to hear it stop.'], cam: face('zaon', { a: -24, d: 2.0, up: -0.1, fov: 22 }) },
      { say: ['shiori', 'So I froze it. It\u2019s perfect now. It will never end, because it will never sound.'], cam: body('shiori', { a: -20, d: 3.6, h: 0.5, look: 1.25, fov: 32 }), wipe: true, on(S) { S.ui.memory(false); S.a.zaon.show(false); S.a.shiori.put(0, 3.2, 180).play('S_stand'); S.a.hero.put(0, -1.8, 0); } },
      { d: 1.6, cam: face('hero', { a: -26, d: 1.9, fov: 21 }), on(S) { S.a.hero.play('S_stand'); } },
      { say: ['shiori', 'Don\u2019t look at me like that. You breathe so loudly.'], cam: over('hero', 'shiori', { side: 0.8, d: 2.0, fov: 32, push: 0.5 }), at: [[1.9, S => { S.a.shiori.play('PowerUp'); S.voice('Frost'); S.lines('#a8ecff'); S.ring('shiori', '#a8ecff', 5); S.cut('shiori', '#7fe0ff'); }]] }] }) },
    { fight: () => ({ who: 'shiori', off: 0, look: 'snow', line: 'Hold still. You\u2019ll last longer.' }) },
    { scene: () => ({ cast: { hero: 'hero', shiori: 'rival' }, sky: [0.74, 0], score: 'sad', begin(S) { S.a.hero.put(-1.1, 0, 90); S.a.shiori.put(1.1, 0, -90).play('S_beaten'); }, shots: [
      { d: 2.0, cam: body('shiori', { a: 30, d: 3.4, h: 0.5, look: 0.9, fov: 30 }) },
      { say: ['shiori', 'You cracked it. I can hear it again. It\u2019s going to end one day, and I\u2019m going to hear it.'], cam: face('shiori', { a: -22, d: 2.2, up: 0.1, fov: 23 }) },
      { say: ['shiori', 'What are you going to do with me?'], cam: over('hero', 'shiori', { side: -0.7, d: 1.9, up: 0.3 }), choice: [{ text: 'Give her the song back', way: 1 }, { text: 'Take her ice', way: 2 }], pick: (S, way) => way === 1 ? [
        { d: 3.4, solid: 0.6, cam: two('hero', 'shiori', { d: 2.2, h: 0.9, look: 0.95 }), on(S) { S.a.hero.play('S_offer'); S.music('hope'); }, at: [[1.1, S => { S.freed('shiori'); S.stars(0.7); S.sky.drift('light', 1); }], [1.7, S => S.a.shiori.play('S_look')]] },
        { say: ['shiori', 'It\u2019s louder than I remember. I was so afraid of the last note that I missed all the others.'], cam: face('shiori', { a: 26, d: 2.1, up: -0.1, fov: 22 }), on(S) { for (let i = 0; i < 3; i++) S.later(0.4 + i * 1.1, () => S.sfx('bell')); } },
        { say: ['shiori', 'When you meet him, sing something. He used to like it. I don\u2019t know how I know that.'], cam: body('shiori', { a: 34, d: 3.4, h: 0.7, look: 1.25, fov: 30 }), on(S) { S.a.shiori.play('S_talk').look('hero'); } }] : [
        { d: 3.0, solid: 1.2, cam: two('hero', 'shiori', { d: 2.4, h: 0.6, look: 1.0, roll: 5 }), on(S) { S.a.hero.play('S_stop'); S.music('dread'); S.sfx('curse'); }, at: [[0.4, S => { const from = S.bone('shiori', 'Chest'), to = () => S.bone('hero'); for (let i = 0; i < 9; i++) S.G.fx.later(i * 0.09, () => { const p = from.clone().lerp(to(), i / 8); S.G.fx.spray(p, ['#a8ecff', '#e0123a'], { n: 8, speed: 1.6 }); S.G.fx.flash(p, '#a8ecff', 0.3); }); }], [1.3, S => { S.freed('shiori'); S.a.hero.play('PowerUp'); S.ring('hero', '#e0123a', 4); S.sfx('roar', { level: 120, depth: 0.7 }); S.shake(1); }]] },
        { say: ['shiori', 'Then you carry it. It\u2019s heavier than it looks. You\u2019ll see.'], cam: face('shiori', { a: 24, d: 2.2, up: 0.12, fov: 22 }), on(S) { S.a.shiori.play('S_kneel'); } },
        { d: 1.8, cam: face('hero', { a: -14, d: 1.8, up: -0.1, fov: 20 }), on(S) { S.a.hero.play('S_fist'); } }] },
      { d: 3.0, cam: free([0, 2, -6], [0, 4.5, -10], [0, 1.4, 2], [0, 9, 20], { fov: 42 }), on(S) { S.a.hero.turn(0).play('S_look'); } }] }) },
  ] },
  // ------------------------------------------------------------ 4
  { title: 'The mountain wakes', mark: '山', songs: { scene: 'wild', fight: 'uh' }, ring: 1, stars: 0.6, steps: [
    { scene: () => ({ cast: { hero: 'hero', kaji: 'rival', garan: 0, zaon: 1 }, wear: {}, sky: [0.42, 0.25], score: 'dread', air: { ash: 0.8 }, begin(S) { S.a.hero.put(-0.8, -0.4, 60); S.a.kaji.put(0.9, 0.4, -90).play('S_talk'); S.a.garan.put(4.6, -6, -40).show(false); S.a.zaon.put(0, 12, 180, 9).show(false); pieces(S.a.garan.n).star.visible = false; }, shots: [
      { d: 3.4, cam: free([-4, 1.0, -8], [-3, 1.6, -6.5], [2, 6, 30], [0, 1.6, 4], { fov: 44 }) },
      { say: ['kaji', 'Everybody\u2019s packing up. The whole outpost. The ground\u2019s been humming since dawn.'], cam: face('kaji', { a: -28, d: 2.3, fov: 25 }) },
      { d: 1.2, solid: 0.5, cam: two('hero', 'kaji', { d: 3.2, h: 0.5 }), on(S) { S.sfx('thunder', { level: 120 }); S.sfx('crash'); S.shake(3); S.G.fx.dust(S.at(0, 0.1, 0), 3); S.a.kaji.play('Stagger'); } },
      { say: ['garan', 'It\u2019s not the ground! It\u2019s Gorogan! The oldest of us, the first one who sat down!'], cam: free([0.2, 1.3, 0.8], [0.4, 1.3, 0.4], [4.6, 1.4, -6], [2.2, 1.5, -2.6], { fov: 38 }), on(S) { S.a.garan.show(true).to(2.2, -2.6, { clip: 'Run', v: 4.4 }); S.a.hero.look([2.2, -2.6]); S.a.kaji.play('S_stand').look([2.2, -2.6]); } },
      { say: ['garan', 'Somebody put out the star he was waiting under.'], cam: face('garan', { a: 24, d: 2.4, up: -0.1, fov: 24 }), on(S) { S.a.garan.play('S_talk').look('hero'); } },
      { say: ['zaon', 'Nine thousand years of patience. I only told him nobody was coming.'], cam: free([0.6, 0.7, -5.5], [0.4, 0.6, -5.0], [0, 9, 12], [0, 9.6, 12], { fov: 26, roll: -5 }), on(S) { S.a.zaon.show(true).play('S_float'); S.sfx('eye'); for (const w of ['hero', 'kaji', 'garan']) S.a[w].play('S_look').turn(0); } },
      { say: ['zaon', 'You break my stars free one at a time. How sweet. Let\u2019s see you carry a mountain.'], cam: face('zaon', { a: 18, d: 2.4, up: -0.35, fov: 24, roll: 5 }), at: [[2.4, S => S.a.zaon.play('S_open')]] },
      { say: ['kaji', 'I\u2019ll get the people out. You get the... that. I\u2019m going first next time!'], cam: over('hero', 'kaji', { side: 0.75, d: 1.9, fov: 32 }), on(S) { S.gone('zaon'); S.a.kaji.look('hero'); S.a.hero.look('kaji'); }, at: [[3.1, S => S.a.kaji.to(6, -9, { clip: 'Run', v: 6 })]] },
      { d: 1.7, cam: face('hero', { a: 16, d: 1.9, up: -0.15, fov: 21 }), on(S) { S.a.hero.turn(0).play('S_fist'); S.sfx('roar', { depth: 1, level: 300 }); S.shake(1.6); S.cut('hero'); } }] }) },
    { titan: 0, instead: () => ({ who: 'garan', off: 2, look: 'canyon', line: 'The mountain is in my head! Knock it out of me!' }) },
    { scene: () => ({ cast: { kaji: 'rival', zaon: 0 }, sky: [0.655, 0], score: 'sad', air: { ash: 1 }, stars: 0.5, begin(S) { S.a.kaji.put(0, 0, 180).play('S_beaten'); S.a.zaon.put(-1.6, 2.6, 150).show(false); S.a.kaji.n.batter(0.7, 0.9, true); }, shots: [
      { d: 3.4, cam: free([0, 6, -9], [0, 2.2, -6], [0, 1, 6], [0, 0.9, 0], { fov: 40 }) },
      { say: ['kaji', 'Eleven people. I carried eleven people down that road.'], cam: face('kaji', { a: 28, d: 2.4, up: 0.05, fov: 24 }) },
      { say: ['kaji', 'And you know what they\u2019re all shouting? Your name.'], cam: face('kaji', { a: 40, d: 1.8, up: 0.05, fov: 22, roll: 4 }) },
      { d: 1.4, cam: body('kaji', { a: 200, d: 3.6, h: 0.35, look: 1.0, fov: 34, turn: 0 }), on(S) { S.music('dread'); S.come('zaon', 0, -2.6, 0); } },
      { say: ['zaon', 'I counted all eleven.'], cam: over('kaji', 'zaon', { side: 0.8, d: 1.8, up: -0.1, fov: 32 }), on(S) { S.a.kaji.play('S_kneel'); } },
      { say: ['zaon', 'I had a friend like yours, once. I won every fight for him. Ask me if he remembers.'], cam: face('zaon', { a: -20, d: 2.1, up: -0.15, fov: 22 }) },
      { say: ['kaji', 'I don\u2019t want to hate him.'], cam: face('kaji', { a: 12, d: 1.6, up: -0.05, fov: 20 }) },
      { say: ['zaon', 'You won\u2019t. You won\u2019t feel anything at all.'], cam: two('zaon', 'kaji', { d: 2.0, h: 0.8, look: 1.05, fov: 30 }), on(S) { S.a.zaon.play('S_offer'); } },
      { d: 3.2, solid: 1.0, cam: face('kaji', { a: 0, d: 1.9, up: 0, fov: 24, push: 0.6 }), at: [[0.8, S => { S.sfx('curse'); S.sfx('eye'); S.flash('#1a0f34', 0.9); S.shake(1.4); S.stars(0.42); S.dye('kaji', 'fallen'); }], [1.3, S => { S.a.kaji.play('S_stand'); S.cut('kaji', '#8f7bff'); }]] }] }) },
  ] },
  // ------------------------------------------------------------ 5
  { title: 'The friend who fell', mark: '影', songs: { scene: 'wrongs', fight: 'runnin' }, ring: 7, stars: 0.4, steps: [
    { scene: () => ({ cast: { hero: 'hero', kaji: 'rival' }, wear: { kaji: 'fallen' }, sky: [0.66, 1], score: 'sad', air: { petal: 1 }, begin(S) { S.a.hero.put(0, -8.4, 0).to(0, -2.4, { v: 1.2 }); S.a.kaji.put(0, 3, 0).play('S_stand'); }, shots: [
      { d: 4.4, cam: free([-6, 1.2, -12], [-3.5, 1.4, -9.5], [0, 3, 10], [0, 1.6, 3], { fov: 42 }) },
      { say: ['kaji', 'We used to race here. A thousand gates. You always won.'], cam: face('kaji', { a: 155, d: 2.9, up: 0.05, turn: -18, fov: 26 }) },
      { say: ['kaji', 'I used to count how many gates it took before you looked back to see if I was there.'], cam: two('hero', 'kaji', { d: 4.0, h: 0.8, turn: 10, fov: 34 }) },
      { d: 1.9, cam: face('hero', { a: 24, d: 1.9, fov: 21 }), on(S) { S.a.hero.play('S_stand'); } },
      { say: ['kaji', 'A thousand. Every time. A thousand.'], cam: face('kaji', { a: 18, d: 2.0, up: -0.08, fov: 21, push: 0.4 }), on(S) { S.a.kaji.turn(180, 3); S.music('dread'); }, at: [[1.0, S => { S.G.explore.sky.glare(0.8); S.sfx('thunder', { level: 300 }); }]] },
      { say: ['kaji', 'I told you I\u2019d go first next time. So here I am. First.'], cam: over('hero', 'kaji', { side: -0.75, d: 2.1, fov: 34, push: 0.7, roll: -5 }), at: [[2.5, S => { S.a.kaji.play('PowerUp'); S.a.hero.play('PowerUp'); S.sfx('roar', { depth: 0.6, level: 220 }); S.lines('#8f7bff'); S.shake(1.4); S.cut('kaji', '#8f7bff'); }]] }] }) },
    { fight: () => ({ who: 'fallen', off: 1, look: 'forest', line: 'Don\u2019t hold back. You never do.' }) },
    { scene: () => ({ cast: { hero: 'hero', kaji: 'rival' }, wear: { kaji: 'fallen' }, sky: [0.7, 1], score: 'sad', air: { petal: 1 }, begin(S) { S.a.hero.put(-1.2, 0, 90); S.a.kaji.put(1.2, 0, -90).play('S_beaten'); S.a.kaji.n.batter(0.8, 0.8, true); }, shots: [
      { d: 2.2, cam: body('kaji', { a: 34, d: 3.6, h: 0.35, look: 0.85, fov: 30 }) },
      { say: ['kaji', 'Go on, then. Walk off. I\u2019ll count.'], cam: face('kaji', { a: -20, d: 2.0, up: 0.08, fov: 22 }) },
      { d: 60, cam: over('kaji', 'hero', { side: 0.7, d: 1.8, up: 0.0, fov: 30, push: 0 }), on(S) { S.a.hero.look('kaji'); }, choice: [{ text: 'Hold out your hand', way: 1 }, { text: 'Take his fire', way: 2 }], pick: (S, way) => way === 1 ? [
        { d: 2.0, cam: face('hero', { a: 16, d: 2.0, up: -0.08, fov: 22 }), on(S) { S.a.hero.play('S_offer'); } },
        { d: 3.2, solid: 0.8, cam: two('hero', 'kaji', { d: 2.0, h: 0.8, look: 0.95, fov: 30, turn: 14 }), on(S) { S.music('hope'); S.a.hero.play('S_offer'); }, at: [[1.0, S => { S.a.kaji.play('S_offer'); S.sfx('catch'); }], [1.5, S => { S.freed('kaji'); S.dye('kaji', 'kaji'); S.stars(0.55); S.G.explore.sky.hold(0.7, 0.2); S.flash('#fff1c4', 0.5); S.a.kaji.play('S_stand'); }]] },
        { say: ['kaji', 'You looked back.'], cam: face('kaji', { a: 22, d: 1.9, up: -0.05, fov: 21 }) },
        { say: ['kaji', 'I saw him, in there. Zaon. He\u2019s not angry. He\u2019s just so tired of being the only one who remembers.'], cam: over('hero', 'kaji', { side: 0.7, d: 1.8, fov: 30 }), on(S) { S.a.kaji.play('S_talk'); } }] : [
        { d: 3.0, solid: 1.3, cam: two('hero', 'kaji', { d: 2.3, h: 0.5, look: 1.0, fov: 32, roll: 6 }), on(S) { S.a.hero.play('S_stop'); S.music('dread'); S.sfx('curse'); }, at: [[0.4, S => { const from = S.bone('kaji', 'Chest'); for (let i = 0; i < 10; i++) S.G.fx.later(i * 0.08, () => { const p = from.clone().lerp(S.bone('hero'), i / 9); S.G.fx.spray(p, ['#ff8a1f', '#e0123a'], { n: 9, speed: 1.8 }); S.G.fx.flash(p, '#ff8a1f', 0.35); }); }], [1.4, S => { S.freed('kaji'); S.a.hero.play('PowerUp'); S.ring('hero', '#e0123a', 5); S.sfx('roar', { level: 200, depth: 0.8 }); S.sfx('burst', { level: 120 }); S.shake(1.6); S.lines('#e0123a'); }]] },
        { say: ['kaji', 'Huh. So that\u2019s how you win every time.'], cam: face('kaji', { a: 20, d: 2.0, up: 0.1, fov: 21 }), on(S) { S.a.kaji.play('S_kneel'); } },
        { say: ['kaji', 'I saw him, in there. Zaon. You should meet him. You\u2019d get along.'], cam: over('kaji', 'hero', { side: -0.7, d: 1.8, up: -0.05, fov: 30 }), on(S) { S.a.hero.play('S_fist'); } }] },
      { say: ['kaji', 'Go to Crater Zero. There\u2019s a man who stands there every night. He knows why.'], cam: face('kaji', { a: -26, d: 2.2, fov: 23 }) },
      { d: 3.0, cam: free([-0.8, 1.2, -6], [-1.6, 3.4, -10], [0, 1.3, 1], [0, 7, 16], { fov: 42 }), on(S) { S.a.hero.play('S_look').turn(0); } }] }) },
  ] },
  // ------------------------------------------------------------ 6
  { title: 'Two fighters met here once', mark: '絆', songs: { scene: 'love', fight: 'kobe' }, ring: 10, stars: 0.35, steps: [
    { scene: () => ({ cast: { hero: 'hero', kuro: 'rival' }, sky: [0.8, 0], score: 'dread', begin(S) { S.a.hero.put(0, -8, 0).to(0, -2.3, { v: 1.2 }); S.a.kuro.put(0, 2.8, 0).play('S_look'); }, shots: [
      { d: 4.6, cam: free([9, 7, -14], [5, 4, -10], [0, 8, 24], [0, 2, 5], { fov: 46 }) },
      { say: ['kuro', 'Two fighters met here once. I was one.'], cam: face('kuro', { a: 150, d: 2.9, up: 0.05, turn: -20, fov: 26 }) },
      { say: ['kuro', 'I remember every blow. The ground breaking. The sky coming down. I remember that I lost.'], cam: body('kuro', { a: -30, d: 3.8, h: 0.4, look: 1.25, fov: 32 }), on(S) { S.a.kuro.play('S_fist').turn(180, 4); } },
      { say: ['kuro', 'I don\u2019t remember who I was fighting.'], cam: face('kuro', { a: 14, d: 1.9, up: -0.1, fov: 20, push: 0.35 }) },
      { d: 1.5, cam: face('hero', { a: -24, d: 2.0, fov: 22 }), on(S) { S.a.hero.play('S_stand'); } },
      { say: ['kuro', 'You hit like him. Hit me. Hard. Maybe it will come back.'], cam: over('hero', 'kuro', { side: 0.8, d: 2.0, fov: 32, push: 0.6 }), at: [[2.4, S => { S.a.kuro.play('PowerUp'); S.voice('Void'); S.lines('#b04dff'); S.cut('kuro', '#b04dff'); S.shake(1); }]] }] }) },
    { fight: () => ({ who: 'kuro', off: 1, look: 'dark', line: 'Harder. I almost had his name.' }) },
    { scene: () => ({ cast: { hero: 'hero', kuro: 'rival', zaon: 0, before: 1 }, wear: { zaon: 'young' }, sky: [0.8, 0], score: 'sad', begin(S) { S.a.hero.put(-1.2, 0, 90); S.a.kuro.put(1.2, 0, -90).play('S_kneel'); S.a.zaon.show(false); S.a.before.show(false); }, shots: [
      { say: ['kuro', 'There. THERE. I can see him.'], cam: face('kuro', { a: 20, d: 1.9, fov: 21, push: 0.5 }), at: [[1.5, S => { S.sfx('eye'); S.cut('kuro', '#ffd45a'); }]] },
      { d: 3.0, wipe: true, cam: free([5, 1.0, -7], [3.4, 1.4, -6.4], [0, 5, 20], [0, 3, 14], { fov: 44 }), on(S) { S.ui.memory(true); S.a.hero.show(false); S.a.kuro.show(false); S.a.zaon.put(-1.0, 1.5, 0).show(true).play('S_look'); S.a.before.put(1.2, 1.0, -30).show(true).play('S_stand'); S.sky.blackSun(S.at(0, 70, 220), 62, 1); S.stars(0.12); S.shake(1); } },
      { say: ['before', 'It has eaten half the sky. If you swallow it, it stops. I know. But everybody will forget you. That\u2019s the price.'], cam: over('zaon', 'before', { side: -0.8, d: 1.9, fov: 32 }), on(S) { S.a.before.play('S_talk'); S.a.zaon.look('before', 5); } },
      { say: ['zaon', 'Everybody\u2019s a lot of people.'], cam: face('zaon', { a: 24, d: 2.0, fov: 22 }), on(S) { S.a.zaon.play('S_stand'); } },
      { say: ['before', 'EVEN ME, you idiot!'], cam: face('before', { a: -16, d: 1.7, fov: 23, push: 0.5, roll: -7 }), on(S) { S.a.before.play('S_point'); S.lines('#b98cff'); S.shake(0.8); } },
      { d: 0.9, cam: two('zaon', 'before', { d: 2.8, h: 0.7, fov: 34 }), on(S) { S.a.before.to(-0.1, 1.2, { clip: 'Run', v: 5, then: 'Hook' }); S.sfx('dash'); }, at: [[0.42, S => punch(S, 'before', 'zaon', GOLD, 1)], [0.44, S => S.a.zaon.play('HurtA')]] },
      { d: 0.8, cam: two('zaon', 'before', { d: 2.2, h: 1.5, from: 150, fov: 36, roll: 6 }), on(S) { S.a.zaon.play('Kick'); }, at: [[0.3, S => { punch(S, 'zaon', 'before', GOLD, 1.3); S.a.before.fly(3.4, -0.8, 0.8, 'Launch', 1); }]] },
      { say: ['zaon', 'Then remember that we fought. That much I\u2019ll leave you.'], cam: face('zaon', { a: -22, d: 2.1, up: -0.1, fov: 22 }), on(S) { S.a.zaon.play('S_stand').look('before'); } },
      { d: 3.8, solid: 1.4, cam: free([0.5, 0.5, -4.6], [0.3, 0.35, -3.6], [0, 6, 20], [-0.6, 2.4, 6], { fov: 44 }), on(S) { S.a.zaon.turn(0).play('S_open').lift(0.8, 0.3); S.music('dread'); S.sfx('fall', { level: 300 }); S.sky.sun.grow(0, 0.7); }, at: [[1.6, S => { S.sfx('burst', { level: 300 }); S.flash('#fff6d8', 0.8); S.shake(2.4); S.stars(1); }], [2.6, S => S.dye('zaon', 'zaon')]] },
      { say: ['zaon', 'There. Look how many we saved... Kuro? Why are you looking at me like that?'], cam: over('before', 'zaon', { side: 0.7, d: 1.9, up: 0.1, fov: 30 }), on(S) { S.a.before.put(1.2, 0.4, 0).play('S_kneel'); S.a.zaon.put(-0.6, 2.2, 160).play('S_offer'); S.music('sad'); } },
      { say: ['before', 'Sorry. Do I know you?'], cam: face('before', { a: 10, d: 1.8, fov: 20 }) },
      { d: 2.4, cam: face('zaon', { a: -14, d: 2.0, up: -0.05, fov: 21, push: 0.5 }), on(S) { S.a.zaon.play('S_stand'); } },
      { say: ['kuro', 'He was my best friend. I\u2019ve stood here every night since, waiting for a man I couldn\u2019t name.'], wipe: true, cam: face('kuro', { a: 24, d: 2.1, fov: 22 }), on(S) { S.ui.memory(false); S.sky.sun.grow(0, 9); S.stars(0.35); S.a.zaon.show(false); S.a.before.show(false); S.a.hero.show(true); S.a.kuro.show(true).play('S_stand'); } },
      { say: ['kuro', 'He thinks nobody is left who would come for him. Anyone can beat him. That was never the hard part.'], cam: over('hero', 'kuro', { side: 0.7, d: 1.9, up: 0.12 }), on(S) { S.a.kuro.play('S_talk'); } },
      { d: 3.0, solid: 0.8, cam: free([0, 0.9, -5], [0, 0.7, -5.4], [0, 2, 4], [0, 22, 60], { fov: 44 }), on(S) { S.a.hero.play('S_look').turn(0); S.a.kuro.play('S_look').turn(0); S.sfx('curse'); }, at: [[1.1, S => { S.stars(0.2); S.sfx('thunder', { level: 200 }); S.sky.blackSun(S.at(60, 90, 220), 34, 0).grow(1, 1.2); S.shake(1.4); }]] }] }) },
  ] },
  // ------------------------------------------------------------ 7
  { title: 'Crimson sky', mark: '紅', songs: { scene: 'runnin', fight: 'exotic' }, ring: 12, stars: 0.18, sun: [[0, 200, 255], 84], steps: [
    { scene: () => ({ cast: { hero: 'hero', yomi: 'rival' }, sky: [0.67, 0.35], score: 'dread', air: { ember: 1 }, begin(S) { S.a.hero.put(0, -8, 0).to(0, -2.4, { v: 1.4 }); S.a.yomi.put(0, 3.4, 180).play('S_laugh'); S.sky.blackSun(S.at(0, 200, 255), 84); }, shots: [
      { d: 4.6, cam: free([-10, 2, -13], [-6, 1.6, -11], [0, 46, 70], [0, 18, 40], { fov: 52 }), on(S) { S.sfx('curse'); } },
      { say: ['yomi', 'No more morning! No more counting days! Do you know how HUNGRY the dark is? It\u2019s wonderful!'], cam: body('yomi', { a: 24, d: 3.8, h: 0.15, look: 1.3, fov: 36, roll: -6 }) },
      { say: ['yomi', 'I spent my whole life being careful. Little bites. Polite little bites.'], cam: face('yomi', { a: -26, d: 1.9, up: -0.1, fov: 22 }), on(S) { S.a.yomi.play('S_talk'); } },
      { say: ['yomi', 'He says when the last star goes, nobody has to be good any more.'], cam: face('yomi', { a: 34, d: 1.7, up: 0.05, fov: 21, roll: 5 }), on(S) { S.a.yomi.play('S_fist'); } },
      { d: 1.5, cam: face('hero', { a: 20, d: 2.0, up: -0.1, fov: 22 }), on(S) { S.a.hero.play('S_stand'); } },
      { say: ['yomi', 'Oh, don\u2019t frown. Come up here and be hungry with me!'], cam: free([1.4, 0.6, -5], [1.0, 0.5, -4.4], [0, 1.4, 3], [0, 4.2, 3], { fov: 40 }), at: [[1.6, S => { S.a.yomi.play('S_float').lift(3.2, 4); S.ring('yomi', '#ff2540', 5); S.sfx('burst', { level: 90 }); S.shake(1); }], [2.4, S => { S.cut('yomi', '#ff2540'); S.lines('#ff2540'); S.voice('Crimson'); }]] }] }) },
    { fight: () => ({ who: 'yomi', off: 2, air: true, look: 'dark', line: 'First one to be full loses!' }) },
    { scene: () => ({ cast: { hero: 'hero', yomi: 'rival', zaon: 0 }, sky: [0.7, 0.35], score: 'sad', air: { ember: 1 }, begin(S) { S.a.hero.put(-1.2, 0, 90); S.a.yomi.put(1.2, 0, -90).play('S_beaten'); S.a.zaon.show(false); S.sky.blackSun(S.at(0, 200, 255), 84); }, shots: [
      { say: ['yomi', 'It doesn\u2019t stop. I ate and ate and it doesn\u2019t stop. He said it would stop.'], cam: face('yomi', { a: 24, d: 2.2, up: 0.08, fov: 23 }) },
      { say: ['yomi', 'Do it, then. Everyone\u2019s always wanted to.'], cam: over('hero', 'yomi', { side: 0.7, d: 1.9, up: 0.25 }), choice: [{ text: 'Let her go home', way: 1 }, { text: 'Take her hunger', way: 2 }], pick: (S, way) => way === 1 ? [
        { d: 3.0, solid: 0.6, cam: two('hero', 'yomi', { d: 2.3, h: 0.8, look: 0.95 }), on(S) { S.a.hero.play('S_offer'); S.music('hope'); }, at: [[1.0, S => { S.freed('yomi'); S.stars(0.26); }]] },
        { say: ['yomi', 'I\u2019m still hungry. ...I could eat soup. When did I last want SOUP?'], cam: face('yomi', { a: -22, d: 2.0, fov: 22 }), on(S) { S.a.yomi.play('S_kneel'); } }] : [
        { d: 3.0, solid: 1.3, cam: two('hero', 'yomi', { d: 2.3, h: 0.5, look: 1.0, roll: -6 }), on(S) { S.a.hero.play('S_stop'); S.music('dread'); S.sfx('curse'); }, at: [[0.4, S => { const from = S.bone('yomi', 'Chest'); for (let i = 0; i < 10; i++) S.G.fx.later(i * 0.08, () => { const p = from.clone().lerp(S.bone('hero'), i / 9); S.G.fx.spray(p, ['#ff2540', '#7a2ad0'], { n: 9, speed: 1.8 }); S.G.fx.flash(p, '#ff2540', 0.35); }); }], [1.4, S => { S.freed('yomi'); S.a.hero.play('PowerUp'); S.ring('hero', '#e0123a', 5); S.sfx('roar', { level: 260, depth: 0.9 }); S.shake(1.6); S.lines('#e0123a'); }]] },
        { say: ['yomi', 'It\u2019s quiet. Oh, it\u2019s so quiet. ...You poor thing.'], cam: face('yomi', { a: 22, d: 2.0, up: 0.05, fov: 22 }), on(S) { S.a.yomi.play('S_kneel'); } }] },
      { d: 2.6, solid: 0.8, cam: free([0, 0.8, -5.4], [0, 0.6, -5.8], [0, 4, 10], [0, 40, 70], { fov: 48 }), on(S) { S.music('dread'); S.a.hero.play('S_look').turn(0); S.sfx('fall', { level: 300 }); S.shake(1.4); S.sky.sun.grow(1.6, 0.7); } },
      { say: ['zaon', 'That was the last of my friends. Thank you. It\u2019s easier this way.'], cam: free([0.8, 0.5, -3.4], [0.6, 0.45, -3.0], [0, 5.4, 9], [0, 5.6, 9], { fov: 24, roll: -4 }), on(S) { S.come('zaon', 0, 9, 180, 5).play('S_float'); } },
      { d: 4.0, solid: 2.2, cam: free([0, 1.2, -7], [0, 1.0, -7.6], [0, 30, 60], [0, 44, 60], { fov: 62 }), on(S) { S.a.zaon.play('S_open'); S.sfx('eye'); }, at: [[1.0, S => { for (let i = 0; i < 12; i++) S.later(i * 0.12, () => { S.sky.comet(S.at((i * 47 % 200) - 100, 150 - (i * 31 % 70), 160 + (i * 13 % 60)), S.at(0, 150, 250), 0.7, '#fff1c4', { size: 5, tail: 40 }); S.sfx('vanish'); }); S.stars(0); }], [2.8, S => { S.sfx('impact', { level: 300 }); S.flash('#05030c', 1.2); S.shake(2.5); }]] },
      { say: ['zaon', 'Come to where it started. Nobody should be alone at the end.'], cam: face('zaon', { a: 8, d: 2.0, up: -0.12, fov: 21 }), on(S) { S.a.zaon.play('S_float'); S.music('sad'); } }] }) },
  ] },
  // ------------------------------------------------------------ 8
  { title: 'Starless', mark: '無', songs: { fight: 'lions' }, ring: 10, stars: 0, sun: [[0, 120, 230], 110], steps: [
    { scene: ctx => ({ cast: { hero: 'hero', zaon: 'rival', kaji: 0 }, sky: [0.8, 0], score: 'dread', air: { ash: 0.7 }, begin(S) { S.a.hero.put(0, -9, 0).to(0, -2.6, { v: 1.2 }); S.a.zaon.put(0, 3.4, 0).play('S_look'); S.a.kaji.put(1.6, -10, 0).to(1.5, -5, { v: 1.1 }); S.sky.blackSun(S.at(0, 120, 230), 110); }, shots: [
      { d: 5.0, cam: free([-7, 1.4, -13], [-4, 1.2, -10.5], [0, 40, 80], [0, 14, 40], { fov: 54 }) },
      { say: ['kaji', () => ctx.kept[5] === 2 ? 'I can\u2019t fight. You\u2019ve got my fire. I came anyway. Somebody should see this.' : 'You first this time. I\u2019ll be right here. Look back whenever you like.'], cam: face('kaji', { a: 24, d: 2.2, fov: 23 }) },
      { say: ['zaon', 'You came. I wondered whether I\u2019d put something out by leaving the door open. Hope, maybe.'], cam: face('zaon', { a: 152, d: 2.8, up: 0, turn: -22, fov: 25 }), on(S) { S.a.hero.play('S_stand'); } },
      { say: ['zaon', 'I was you. This road. That friend. I saved every one of them, and they thanked the weather.'], cam: body('zaon', { a: -22, d: 4.0, h: 0.35, look: 1.3, fov: 34 }), on(S) { S.a.zaon.turn(180, 3).play('S_talk'); } },
      { say: ['zaon', 'A star is a promise that somebody will remember. So I took them back. All of them. Now nobody has to break one.'], cam: face('zaon', { a: 18, d: 2.0, up: -0.12, fov: 21, push: 0.4 }) },
      { d: 1.7, cam: face('hero', { a: -18, d: 1.9, up: -0.1, fov: 20 }), on(S) { S.a.hero.play('S_fist'); } },
      { say: ['zaon', 'Two fighters met here once. Let\u2019s make it twice.'], cam: two('hero', 'zaon', { d: 3.4, h: 0.5, look: 1.35, fov: 36, turn: 12 }), on(S) { S.a.hero.play('S_stand'); S.a.zaon.play('S_float').lift(0.4); }, at: [[2.0, S => { S.voice('Void'); S.lines('#9b84ff'); S.cut('zaon', '#9b84ff'); S.shake(1.4); S.a.hero.play('PowerUp'); }]] }] }) },
    { fight: () => ({ who: 'zaon', off: 1, breakAt: 0.45, look: 'dark', line: 'Show me what they\u2019ll forget.' }) },
    { scene: ctx => ({ cast: { hero: 'hero', zaon: 'rival', kaji: 0, kuro: 1 }, sky: [0.8, 0.2], score: 'dread', air: { ash: 1 }, begin(S) { S.a.hero.put(0, -1.8, 0); S.a.zaon.put(0, 2.4, 180).play('S_kneel'); S.a.kaji.put(1.8, -5.6, 0); S.a.kuro.put(-2.2, -5.8, 10); S.a.kuro.show(false); S.sky.blackSun(S.at(0, 120, 230), 110); }, shots: [
      { say: ['zaon', 'Good. You\u2019re good. You really might have been remembered.'], cam: face('zaon', { a: 20, d: 2.1, up: 0.05, fov: 22 }) },
      { say: ['zaon', 'I swallowed the night once and gave it all back. This time I\u2019ll keep it.'], cam: body('zaon', { a: -16, d: 4.0, h: 0.2, look: 1.3, fov: 36, push: 0.8 }), on(S) { S.a.zaon.play('S_stand'); }, at: [[1.4, S => S.a.zaon.play('S_open')]] },
      { d: 2.8, solid: 1.6, cam: free([0, 0.8, -5], [0, 0.6, -4.4], [0, 30, 60], [0, 2.6, 4], { fov: 56 }), on(S) { S.sfx('fall', { level: 300 }); S.sky.sun.grow(0, 0.9); S.a.zaon.lift(1.6, 0.8); for (let i = 0; i < 10; i++) S.later(0.3 + i * 0.14, () => { S.sky.comet(S.at((i * 37 % 60) - 30, 60 + (i * 17 % 30), 100), S.at(0, 2.9, 2.4), 0.6, '#8f7bff', { size: 3, tail: 24 }); S.shake(0.7); }); } },
      { d: 6.2, solid: 1.0, cam(S, u, t, c) { const n = S.a.zaon.n, k = n.current; (k.startsWith('Gather') ? body('zaon', { a: 40, d: 4.6, h: 0.1, look: 1.2, fov: 36 }) : k.startsWith('Strain') ? face('zaon', { a: -30, d: 2.1, up: -0.15, fov: 24, roll: 6 }) : body('zaon', { a: 24, d: 6.6, h: 0.1, look: 1.7, fov: 44, push: 1.2 }))(S, u, t, c); if (S.bag.k !== k) { S.bag.k = k; c.fresh = true; } }, on(S) { S.a.zaon.n.transform(S.eclipse(ctx)); S.a.zaon.pace = 1; S.a.hero.play('S_look'); }, at: [[0.1, S => S.sfx('curse')]] },
      { d: 1.5, solid: 0.6, cam: two('hero', 'zaon', { d: 3.6, h: 0.5, look: 1.3, fov: 40, roll: 7 }), on(S) { S.a.zaon.play('S_stop'); }, at: [[0.12, S => palm(S, 'hero', 0, -5.2, 'KnockDown')]] },
      { say: ['zaon', 'Stay down. Please. It\u2019s so quiet down there.'], cam: free([1.7, 1.0, -8.9], [1.5, 0.95, -8.4], [0, 1.0, -2], [0, 1.7, 2], { fov: 38 }), on(S) { S.a.hero.play('S_beaten'); } },
      ...(ctx.path === 2 ? [
        { d: 2.4, cam: face('hero', { a: 14, d: 2.0, up: 0.05, fov: 22 }), on(S) { S.sfx('eye'); } },
        { say: ['zaon', 'Those aren\u2019t your lights. Ice. Fire. Hunger. You took them. You\u2019re doing what I did.'], cam: body('hero', { a: 24, d: 4.2, h: 0.2, look: 1.2, fov: 34 }), on(S) { S.a.hero.play('PowerUp'); S.music('battle'); ['#7fe0ff', '#ff8a1f', '#ff2540'].forEach((c, i) => S.later(0.4 + i * 0.5, () => { S.ring('hero', c, 3 + i); S.G.fx.flash(S.bone('hero', 'Chest'), c, 0.8); S.G.fx.spray(S.bone('hero', 'Chest'), [c, '#1a0512'], { n: 26, speed: 4 }); S.sfx('gather', { level: 100 + i * 80 }); S.shake(0.8); })); } },
        { say: ['zaon', 'No. You\u2019re doing it better.'], cam: face('zaon', { a: 18, d: 2.6, up: -0.3, fov: 24 }), on(S) { S.lines('#e0123a'); S.cut('hero', '#e0123a'); } },
      ] : [
        { say: ['kaji', 'HEY! Look back!'], cam: face('kaji', { a: 16, d: 1.9, fov: 24, push: 0.4, roll: -5 }), on(S) { S.music('hope'); S.lines('#ffd45a'); } },
        { say: ['kuro', 'All of them, up there, went out. So we brought our own.'], cam: free([0, 1.0, -8.6], [0, 1.1, -8.0], [0, 1.4, -4], [0, 1.6, -4], { fov: 44 }), on(S) { S.come('kuro', -1.8, -5.6, 10, 0, '#ffd45a'); S.a.kuro.play('S_raise'); S.a.kaji.play('S_raise'); S.sky.drift('light', 1); S.sky.drift('ash', 0); }, at: [[0.9, S => { S.bag.one = S.sky.lamp(S.bone('kaji').add(V(0, 0.2, 0)), 0.9, '#ff8a1f'); S.bag.two = S.sky.lamp(S.bone('kuro').add(V(0, 0.2, 0)), 0.9, '#b04dff'); S.sfx('bell'); }]] },
        { d: 3.6, solid: 1.2, cam: free([0, 7, -14], [0, 12, -20], [0, 1, 0], [0, 2, 10], { fov: 52 }), on(S) { const C = [...(ctx.kept[3] !== 2 ? ['#7fe0ff', '#c8f6ff'] : []), ...(ctx.kept[7] !== 2 ? ['#ff6a7c'] : []), '#e8a050', '#ffd45a', '#fff1c4', '#ffd45a', '#fff1c4', '#ffb040', '#fff1c4']; for (let i = 0; i < 26; i++) S.later(i * 0.06, () => { const a = i * 2.4, r = 14 + (i * 7 % 26), l = S.sky.lamp(S.at(Math.cos(a) * r, 1.5 + (i % 4), Math.sin(a) * r), 1.6 + (i % 3) * 0.5, C[i % C.length]); (S.bag.all ||= []).push(l); if (i % 5 === 0) S.sfx('bell'); }); } },
        { d: 3.0, solid: 1.4, cam: body('hero', { a: 22, d: 4.4, h: 0.15, look: 1.1, fov: 36, push: 0.9 }), on(S) { for (const [i, l] of [...(S.bag.all || []), S.bag.one, S.bag.two].entries()) l?.out?.(0.9 + (i % 6) * 0.12, out => S.bone('hero', 'Chest', out)); }, at: [[1.2, S => { S.a.hero.play('PowerUp'); S.sfx('burst', { level: 260 }); S.sfx('win'); S.flash('#fff1c4', 0.7); S.ring('hero', '#ffd45a', 6); S.shake(1.6); S.lines('#ffd45a'); S.cut('hero', '#ffd45a'); }]] },
        { say: ['zaon', 'They... remembered you. They\u2019re standing right there and they remember you.'], cam: face('zaon', { a: -16, d: 2.6, up: -0.25, fov: 24 }) },
      ])] }) },
    { fight: ctx => ({ who: 'zaon', off: 2, form: true, look: 'dark', final: true, line: ctx.path === 2 ? 'Then take it. Take all of it.' : 'Make them remember this.' }) },
    { fork: true },
  ] },
];

// ---------- how it ends
export const ENDINGS = {
  // they say his name, and the sky comes back
  1: ctx => ({ cast: { hero: 'hero', zaon: 'rival', kaji: 0, kuro: 1 }, sky: [0.8, 0], stars: 0, score: 'sad', begin(S) { S.a.hero.put(0, -1.3, 0); S.a.zaon.put(0, 1.2, 180).play('S_beaten'); S.a.kaji.put(1.7, -3.4, -10); S.a.kuro.put(-1.8, -3.6, 15); }, shots: [
    { say: ['zaon', 'Go on. Finish it. By morning you won\u2019t remember there was anyone here.'], cam: face('zaon', { a: 22, d: 2.2, up: 0.1, fov: 23 }) },
    { d: 2.6, cam: two('hero', 'zaon', { d: 2.4, h: 0.8, look: 0.95, fov: 32, turn: 12 }), at: [[0.5, S => { S.a.hero.play('S_offer'); S.music('hope'); }]] },
    { say: ['zaon', '...Why?'], cam: over('hero', 'zaon', { side: 0.6, d: 1.7, up: 0.2, fov: 28 }) },
    { say: ['kaji', 'Zaon. That\u2019s your name, right? Zaon. There. I said it. I\u2019m going to say it every day until I\u2019m a hundred.'], cam: face('kaji', { a: -20, d: 2.0, fov: 22 }), on(S) { S.a.kaji.play('S_talk'); } },
    { say: ['kuro', 'Zaon. You owe me a rematch, you idiot.'], cam: face('kuro', { a: 20, d: 2.0, fov: 21, push: 0.35 }), on(S) { S.a.kuro.play('S_stand'); } },
    { d: 2.2, cam: face('zaon', { a: 8, d: 1.8, up: 0, fov: 20, push: 0.35 }), at: [[0.8, S => { S.a.zaon.play('S_kneel'); S.sfx('bell'); }]] },
    { d: 3.4, solid: 1.6, cam: body('zaon', { a: -58, d: 4.2, h: 0.4, look: 1.2, fov: 34, push: 0.6 }), on(S) { S.a.zaon.play('S_look'); S.sky.drift('light', 1); }, at: [[0.9, S => { S.dye('zaon', 'young'); S.flash('#fff1c4', 0.6); S.sfx('shatter'); S.sfx('win'); S.ring('zaon', '#ffd45a', 5); }], [1.5, S => { for (let i = 0; i < 16; i++) S.later(i * 0.11, () => { S.sky.rise(S.bone('zaon', 'Head').add(V((i % 5 - 2) * 0.2, 0.2, (i % 3 - 1) * 0.2)), i % 3 ? '#ffe9a8' : '#ffffff', 2.4 + (i % 4) * 0.3); if (i % 3 === 0) S.sfx('bell'); }); S.stars(1); }]] },
    { d: 4.6, cam: free([0, 1.0, -6], [0, 1.2, -7], [0, 3, 6], [0, 34, 50], { fov: 58 }), on(S) { for (const w of ['hero', 'kaji', 'kuro']) S.a[w].turn(0).play('S_look'); } },
    { say: ['zaon', 'So that\u2019s what they look like from down here.'], cam: face('zaon', { a: 18, d: 2.0, up: -0.15, fov: 22 }), on(S) { S.a.zaon.play('S_look').turn(170); } },
    { d: 3.6, solid: 1.2, cam: free([0, 1.0, -4.5], [0, 1.2, -5.5], [0, 1.4, 1.2], [4, 26, 40], { fov: 46 }), at: [[0.5, S => { const at = S.bone('zaon', 'Chest'); S.sfx('appear'); S.G.fx.boom(at, GOLD, 1.6); S.gone('zaon', '#ffd45a'); S.sky.rise(at, '#ffd45a', 2.8); S.sfx('burst', { level: 60 }); }], [3.0, S => { S.bag.new = S.sky.lamp(S.at(26, 62, 150), 13, '#ffe9a8'); S.sfx('bell'); }]] },
    { say: ['kaji', 'Hey. My star\u2019s back. And look, there\u2019s a new one right next to it.'], wipe: true, cam: around([0, 1.5, 0], { a: 176, d: 5.0, h: 0.6, turn: 10, fov: 38 }), on(S) { S.a.hero.put(-0.75, 0, 0).play('S_look'); S.a.kaji.put(0.75, 0, 0).play('S_look'); S.a.kuro.show(false); S.sky.lamp(S.at(12, 58, 150), 9); } },
    { say: ['kaji', 'Race you home. ...No. Let\u2019s walk.'], cam: two('hero', 'kaji', { d: 2.6, h: 1.0, fov: 32 }), on(S) { S.a.kaji.look('hero').play('S_stand'); S.a.hero.look('kaji').play('S_stand'); } },
    { d: 5.0, cam: free([0, 1.6, 3.6], [0, 5, 7], [0, 1.3, 0], [0, 3, -12], { fov: 44 }), on(S) { S.a.hero.put(-0.6, 0, 180).to(-0.6, -8, { v: 1.05 }); S.a.kaji.put(0.6, 0.1, 180).to(0.6, -8, { v: 1.05 }); } }] }),
  // the crown changes heads
  2: ctx => ({ cast: { hero: 'hero', kaji: 0 }, sky: [0.8, 0], stars: 0, score: 'dread', air: { ash: 1 }, begin(S) { crown(S.a.hero.n); S.a.hero.put(0, 1.0, 0); S.a.kaji.put(0.6, -4.4, 0); const l = S.bag.last = S.sky.lamp(S.at(-14, 60, 150), 8); l; S.sky.blackSun(S.at(0, 120, 230), 110, 0.02).grow(0.02); }, shots: [
    { d: 3.4, cam: body('hero', { a: 180, d: 5.4, h: 0.3, look: 1.4, fov: 38, turn: 14, push: 1.2 }) },
    { say: ['kaji', 'You did it. It\u2019s over. ...It\u2019s over, right?'], cam: face('kaji', { a: 20, d: 2.2, fov: 23 }) },
    { say: ['kaji', 'The stars. You can put them back now.'], cam: over('kaji', 'hero', { side: 0.7, d: 1.9, fov: 32 }) },
    { d: 2.6, cam: face('hero', { a: 150, d: 2.4, up: 0, turn: -118, fov: 24, push: 0.4 }), on(S) { S.sfx('eye'); } },
    { d: 2.6, cam: free([0.6, 0.7, -2.4], [0.4, 0.6, -2.0], [-4, 18, 40], [-5, 22, 50], { fov: 40 }), on(S) { S.a.hero.play('S_raise'); }, at: [[1.4, S => { S.bag.last.out(1.5, out => S.bone('hero', 'RightFingers1', out)); S.sfx('curse'); S.sfx('fall', { level: 160 }); }]] },
    { say: ['kaji', 'Wait. That one\u2019s mine. That one\u2019s MINE!'], cam: face('kaji', { a: -16, d: 1.7, fov: 22, push: 0.5, roll: 7 }), on(S) { S.a.kaji.play('S_point'); } },
    { d: 2.4, solid: 1.2, cam: face('hero', { a: 24, d: 2.2, up: 0.05, fov: 24, push: 0.5 }), on(S) { S.a.hero.turn(180, 9).play('S_crush'); }, at: [[1.0, S => { S.sfx('shatter'); S.sfx('impact', { level: 300 }); S.G.fx.spray(S.bone('hero'), ['#ffe9a8', '#e0123a'], { n: 44, speed: 5 }); S.shake(2); S.flash('#1a0512', 0.9); S.cut('hero', '#e0123a'); }]] },
    { d: 4.4, solid: 1.0, cam: body('hero', { a: 14, d: 4.8, h: 0.1, look: 1.6, fov: 42, push: 0.8 }), on(S) { S.a.hero.play('S_float').lift(1.2, 0.7); S.sky.sun.grow(1.5, 1.1); S.sfx('burst', { level: 300 }); S.ring('hero', '#e0123a', 7); S.shake(1.6); }, at: [[0.9, S => S.lines('#e0123a')]] },
    { say: ['kaji', 'I came here with somebody. I know I did.'], cam: face('kaji', { a: 24, d: 2.0, up: -0.05, fov: 21 }), on(S) { S.a.kaji.play('S_stand'); S.music('sad'); } },
    { say: ['kaji', 'Sorry... what was your name again?'], cam: over('hero', 'kaji', { side: -0.8, d: 2.6, up: 0.3, fov: 34 }), on(S) { S.a.kaji.play('S_look'); } },
    { d: 4.6, cam: free([0, 1.2, -9], [0, 2.6, -16], [0, 3, 6], [0, 26, 60], { fov: 56 }) }] }),
};
export const ENDNAMES = { 1: ['Remembered', '憶'], 2: ['The new night', '闇'] };

// ---------- the opening, cut to the player's own song: it is played from OPENING.from, sixteen beats before the drums come in, and the picture changes on the beat
const BEAT = 0.4591, RUNNERS = { garan: ['岩', '#e8a050'], shiori: ['氷', '#7fe0ff'], yomi: ['紅', '#ff2540'], kuro: ['影', '#b04dff'], kaji: ['炎', '#ff8a1f'] };
// n beats of one picture; name: [text, sign, colour, side] slams over it
const beats = (n, cam, on, name, more) => ({ d: n * BEAT, cam, on(S) { S.title(...(name || [])); on?.(S); }, ...more });
// one of the others: into their own place, and a move of theirs
const meet = (who, ring, clip, cam, night = 0.8) => beats(4, cam, S => { S.move(ring); S.G.explore.sky.hold(night, 0); if (who === 'kaji') S.a.kaji.put(0, 0, 180); else { S.dye('other', who); S.a.other.put(0, 0, 180).show(true); } for (const id of ['hero', 'zaon', who === 'kaji' ? 'other' : 'kaji']) S.a[id].show(false); const A = S.a[who === 'kaji' ? 'kaji' : 'other']; A.show(true).play(clip); S.lines(RUNNERS[who][1], 0.6); S.flash('#fff', 0.2); S.G.fx.ring(A.n.object.position.clone().setY(0.05), RUNNERS[who][1], { size: 5, life: 0.7 }); S.G.fx.spray(S.bone(who === 'kaji' ? 'kaji' : 'other', 'Chest'), [RUNNERS[who][1], '#ffffff'], { n: 36, speed: 6 }); }, [CAST[who].name, RUNNERS[who][0], RUNNERS[who][1], cam.side]);
const from = (side, cam) => Object.assign(cam, { side });
export const OPENING = { from: 22.6, make: ({ name }) => ({ cast: { hero: 'hero', zaon: 'rival', kaji: 0, other: 1 }, wear: { other: 'garan' }, sky: [0.8, 0], stars: 1, air: { light: 0.5 }, score: '', begin(S) { S.move(0); S.a.zaon.show(false); S.a.other.show(false); S.a.kaji.put(0.75, 0.6, 0).play('S_look'); S.a.hero.put(-0.75, 0.6, 0).play('S_look'); S.bag.lamp = S.sky.lamp(S.at(10, 40, 120), 9); }, shots: [
  // before the drums: a sky full of stars, and somebody who puts them out
  beats(8, free([0, 2.4, -7.5], [0, 1.0, -5.2], [6, 46, 70], [2, 11, 40], { fov: 46 })),
  beats(4, face('hero', { a: 26, d: 2.3, up: -0.1, fov: 24, push: 0.5 }), S => { S.bag.lamp.out(1.2); S.stars(0.3); }),
  beats(3, body('zaon', { a: 178, d: 6.4, h: 0.1, look: 1.7, fov: 42, push: 1.6, turn: 4 }), S => { S.move(10); S.stars(0, true); S.G.explore.sky.hold(0.8, 0.3); S.sky.blackSun(S.at(0, 70, 190), 90, 0.9); S.a.hero.show(false); S.a.kaji.show(false); S.a.zaon.put(0, 0, 0, 0.5).show(true).play('S_float'); }),
  beats(1, face('zaon', { a: 8, d: 1.5, up: 0.02, fov: 17, push: 0.2 }), S => S.a.zaon.put(0, 0, 180, 0.5).play('S_look')),
  // the drums: the name of the story over a run
  beats(3, body('hero', { a: 30, d: 5.2, h: 0.35, look: 1.2, fov: 40, push: 2.0, turn: 34 }), S => { S.move(0); S.stars(1, true); S.G.explore.sky.hold(0.66, 0); S.a.zaon.show(false); S.a.hero.put(0, 9, 180).show(true).to(0, -8.5, { clip: 'Run', v: 4.8 }); S.flash('#fff6d8', 0.5); S.lines('#ffd45a', 1); S.shake(1.6); }),
  beats(5, free([0, 2, -8], [0, 5, -11], [4, 30, 60], [3, 36, 60], { fov: 50 }), S => { S.a.hero.show(false); S.flash('#fff', 0.3); S.shake(2); S.lines('#ffd45a', 1); }, ['Starless', '無星', '#ffd45a', 'logo']),
  beats(4, body('hero', { a: -24, d: 4.0, h: 0.25, look: 1.15, fov: 34, push: 1.0 }), S => { S.a.hero.put(0, 0, 180).show(true).play('PowerUp'); S.lines('#35e0e6'); S.ring('hero', '#35e0e6', 5); }, [name, '星', '#35e0e6', '']),
  meet('kaji', 0, 'Uppercut', from('right', body('kaji', { a: 28, d: 3.6, h: 0.3, look: 1.15, fov: 34, push: 0.8, side: 0.5 })), 0.66),
  meet('garan', 5, 'S_cross', from('', body('other', { a: -20, d: 4.4, h: 0.1, look: 1.35, fov: 34, push: 1.1, side: -0.6 })), 0.5),
  meet('shiori', 3, 'SpinKick', from('right', body('other', { a: 34, d: 3.9, h: 0.5, look: 1.1, fov: 34, push: 0.7, side: 0.6 })), 0.82),
  meet('yomi', 12, 'S_laugh', from('', face('other', { a: -26, d: 2.6, up: -0.2, fov: 28, push: 0.6, roll: -7, side: -0.25 })), 0.7),
  meet('kuro', 10, 'S_raise', from('right', body('other', { a: 22, d: 4.4, h: 0.15, look: 1.3, fov: 34, push: 1.0, side: 0.6 })), 0.8),
  // the two of them, a blow on every other beat
  beats(2, two('hero', 'zaon', { d: 5.0, h: 0.6, fov: 40, push: 2, turn: 12 }), S => { S.stars(0.1, true); S.sky.blackSun(S.at(0, 70, 190), 90); S.sky.drift('ember', 1); S.a.other.show(false); S.a.kaji.show(false); S.a.zaon.put(0, 4.6, 180).show(true).to(0, 0.75, { clip: 'Run', v: 5.6, then: 'Cross' }); S.a.hero.put(0, -4.6, 0).show(true).to(0, -0.75, { clip: 'Run', v: 5.6, then: 'Hook' }); S.lines('#fff'); }),
  beats(2, face('hero', { a: 40, d: 2.4, up: -0.1, fov: 28, roll: 9 }), S => { S.a.hero.put(0, -0.7, 0).play('Hook'); S.a.zaon.put(0, 0.75, 180).play('HurtA'); }, null, { at: [[0.2, S => S.hit(S.bone('zaon', 'Chest'), ['#35e0e6', '#d8ffff'], 1.2)]] }),
  beats(2, two('hero', 'zaon', { d: 3.0, h: 0.4, fov: 38, from: 170, roll: -8 }), S => { S.a.hero.put(0, -0.8, 0).play('S_stand'); S.a.zaon.put(0, 0.8, 180).play('Roundhouse'); }, null, { at: [[0.3, S => palm(S, 'hero', 0, -5, 'Stagger')]] }),
  beats(2, body('hero', { a: 20, d: 4.2, h: 0.2, look: 1.2, fov: 38, push: 1.4 }), S => { S.a.hero.put(0, -5, 0).to(0, -0.8, { clip: 'Run', v: 7, then: 'Launcher' }); S.a.zaon.put(0, 0.8, 180).play('S_cross'); S.lines('#35e0e6'); }),
  beats(1, face('hero', { a: 6, d: 1.3, fov: 18, push: 0.3 }), S => S.a.hero.put(0, -0.8, 0).play('S_stand')),
  beats(1, face('zaon', { a: -6, d: 1.3, fov: 18, push: 0.3 }), S => S.a.zaon.put(0, 0.8, 180).play('S_stand')),
  beats(6, around([0, 1.2, 0], { a: 200, d: 4.2, h: 0.5, turn: 60, push: -4, rise: 3.4, fov: 44 }), S => { S.a.hero.put(0, -0.75, 0).play('Cross'); S.a.zaon.put(0, 0.75, 180).play('Cross'); }, null, { slow: 0.4, at: [[0.35, S => { S.hit(S.at(0, 1.3, 0), ['#35e0e6', '#8f7bff'], 2); S.G.fx.ring(S.at(0, 0.05, 0), '#ffffff', { size: 9, life: 0.9 }); S.flash('#fff', 0.5); S.shake(2.4); }]] }),
  // and the picture everything comes back to: one star, held up
  beats(8, free([0.6, 0.5, -5.6], [0.4, 0.4, -4.4], [-0.2, 2.0, 0], [-0.2, 3.4, 6], { fov: 44 }), S => { S.stars(1); S.a.zaon.show(false); S.sky.sun.grow(0.02, 0.5); S.a.hero.put(0, 0, 0).play('S_raise'); S.sky.drift('ember', 0); S.sky.drift('light', 1); S.carry('hero', S.sky.lamp(S.bone('hero'), 1.7), 0.2); }, ['Starless', '無星', '#ffd45a', '']),
] }) };
