// "Runnin'": Nix carries parcels across the island, fast. This one hums, has no real address, and the Collector is right behind. An original story, written like story-script.js.
// It plays differently from the others: two races through the open world (story-run.js), a stand of one minute, and a parcel to steal back.
import { face, body, over, two, around, free } from './story-scene.js';
const MINT = ['#4dffd2', '#eafff8'], DUSK = ['#a88bff', '#efe8ff'], PINK = ['#ff4f8a', '#ffd0e4'];
// the parcel: a small light that hums in somebody's hand
const parcel = (S, who, size = 0.6) => S.carry(who, S.sky.lamp(S.bone(who), size, '#4dffd2'), 0.1);
const hum = S => { S.sfx('eye'); S.sfx('bell', { at: 0.15 }); };

export const RUNNIN = [
  // ------------------------------------------------------------ 1
  { title: 'Don\u2019t stop', mark: '箱', songs: { scene: 'kobe', fight: 'wild' }, ring: 2, stars: 1, steps: [
    { scene: () => ({ cast: { nix: 'hero', dealer: 'rival', morrow: 0 }, sky: [0.3, 0], score: 'calm', air: { light: 0.4 }, begin(S) { S.a.nix.put(6, -5, -60).to(-0.8, 0, { clip: 'Run', v: 5.5, face: 90 }); S.a.dealer.put(0.9, 0.2, -90).play('S_stand'); S.a.morrow.show(false); }, shots: [
      { d: 2.4, cam: free([-6, 1.4, -6], [-4.4, 1.3, -4.6], [3, 1.4, -2], [0, 1.3, 0], { fov: 42 }), on(S) { S.sfx('dash'); S.lines(MINT[0], 0.5); } },
      { say: ['dealer', 'Eleven seconds late.'], cam: face('dealer', { a: 24, d: 2.2, fov: 24 }) },
      { say: ['nix', 'Eleven seconds stylish.'], cam: face('nix', { a: -22, d: 2.0, fov: 23 }), on(S) { S.a.nix.look('dealer').play('S_cross'); } },
      { say: ['dealer', 'One box. Don\u2019t shake it, don\u2019t open it, don\u2019t stop.'], cam: over('nix', 'dealer', { side: 0.7, d: 1.8, fov: 31 }), on(S) { S.a.dealer.play('S_offer'); parcel(S, 'dealer'); hum(S); } },
      { say: ['nix', 'There\u2019s no address. It just says \u201chome\u201d.'], cam: face('nix', { a: 20, d: 1.8, up: 0.04, fov: 21 }), on(S) { S.bag.held.end = 0.01; parcel(S, 'nix'); S.a.nix.play('S_fist'); } },
      { say: ['dealer', 'That\u2019s what they paid for, sugar. Start with the blossom woods.'], cam: face('dealer', { a: -20, d: 2.0, fov: 23 }), on(S) { S.a.dealer.play('S_talk'); } },
      { d: 2.0, cam: free([-0.4, 1.2, -5.5], [-0.4, 1.2, -5.2], [0, 6, 20], [0, 2, 8], { fov: 44 }), on(S) { S.music('dread'); S.sfx('curse'); S.a.morrow.put(0, 9, 180, 4.5).show(true).play('S_float').lift(0.2, 2.0); S.stars(0.4); } },
      { say: ['morrow', 'That parcel was going to be mine, little courier.'], cam: body('morrow', { a: 22, d: 4.4, h: -0.1, look: 1.35, push: 0.8, fov: 34, roll: -5 }) },
      { say: ['nix', 'Got a receipt?'], cam: face('nix', { a: 10, d: 1.7, up: -0.06, fov: 20, push: 0.35 }), on(S) { S.a.nix.look('morrow'); } },
      { d: 1.3, solid: 0.6, cam: body('nix', { a: 150, d: 4.2, h: 0.3, fov: 42 }), on(S) { S.a.nix.to(-9, -9, { clip: 'Run', v: 12 }); S.sfx('dash'); S.lines(MINT[0], 1); S.cut('nix', MINT[0]); } }] }) },
    { run: () => ({ who: 'morrow', word: 'Don\u2019t stop', path: [[-4300, 560, 60], [-3700, 1300, 90], [-2700, 1500, 120], [-1900, 700, 60], [-2300, -300, 70], [-3000, -900, 110], [-2300, -1500, 90], [-1500, -900, 60], [-950, -1000, 40]], pace: 114, lead: 5.5, sky: [0.32, 0] }) },
    { scene: () => ({ cast: { nix: 'hero', morrow: 'rival' }, sky: [0.5, 0], score: 'calm', air: { petal: 1 }, begin(S) { S.move(7); S.a.nix.put(0, -5, 0).to(0, 0, { clip: 'Run', v: 5 }); S.a.morrow.show(false); parcel(S, 'nix', 0.5); }, shots: [
      { d: 2.2, cam: free([4, 1.6, -6], [2.6, 1.3, -3.6], [0, 1.2, -3], [0, 1.1, 0], { fov: 40 }) },
      { say: ['nix', 'Lost them. Ha. Too slow, hat man.'], cam: face('nix', { a: 24, d: 2.2, up: 0.05, fov: 24 }), on(S) { S.a.nix.play('S_kneel'); } },
      { say: ['nix', 'You\u2019re humming louder. Why are you humming louder?'], cam: face('nix', { a: -30, d: 1.7, up: 0.1, fov: 21 }), on(S) { S.a.nix.play('S_fist'); hum(S); } },
      { say: ['morrow', 'Everything you carry belongs to somebody else. Aren\u2019t you tired?'], cam: free([1.8, 1.1, -3.2], [1.3, 1.1, -2.8], [0, 1.6, 3], [0, 1.6, 3], { fov: 36 }), on(S) { S.music('dread'); S.come('morrow', 0.6, 4.2, 180, 0, DUSK[0]); S.a.nix.turn(0).play('S_stand'); } },
      { say: ['nix', 'Of what? Winning?'], cam: face('nix', { a: 16, d: 1.8, fov: 21 }) },
      { say: ['morrow', 'Of never being the one who gets the parcel.'], cam: face('morrow', { a: -18, d: 1.8, up: -0.14, fov: 20, push: 0.3 }) },
      { d: 2.2, cam: face('nix', { a: -24, d: 1.6, fov: 18, push: 0.3 }), on(S) { S.gone('morrow', DUSK[0]); S.music('sad'); } }] }) },
  ] },
  // ------------------------------------------------------------ 2
  { title: 'One minute out', mark: '囲', songs: { scene: 'runnin', fight: 'uh' }, ring: 10, stars: 0.6, steps: [
    { scene: () => ({ cast: { nix: 'hero', hound: 'rival', h2: 0, h3: 1 }, wear: { h2: 'hound', h3: 'hound' }, sky: [0.86, 0], score: 'dread', air: { ash: 0.8 }, begin(S) { S.a.nix.put(0, 0, 160).play('S_kneel'); S.a.hound.put(0, 9, 180).show(false); S.a.h2.put(-8, 2, 100).show(false); S.a.h3.put(8, 2, -100).show(false); parcel(S, 'nix', 0.7); }, shots: [
      { d: 4.0, cam: around([0, 1, 0], { a: 190, d: 12, h: 5.5, turn: 26, push: 4, rise: -2.4, fov: 42 }) },
      { say: ['nix', 'Opal. It\u2019s Nix. Tell me the ferry\u2019s close.'], cam: face('nix', { a: 24, d: 2.1, up: 0.08, fov: 23 }) },
      { say: ['dealer', 'One minute out, sugar. Whatever happens, do not let go of that box.'], cam: face('nix', { a: -26, d: 1.8, up: 0.05, fov: 21 }), on(S) { S.sfx('bell'); } },
      { d: 1.8, cam: free([-2.4, 0.6, -4.0], [-1.6, 0.6, -3.6], [0, 1.3, 4], [0, 1.3, 4], { fov: 42 }), on(S) { S.a.hound.show(true).to(0, 3.4, { v: 3.2, clip: 'Run' }); S.a.h2.show(true).to(-3.2, 1.4, { v: 3.4, clip: 'Run' }); S.a.h3.show(true).to(3.2, 1.4, { v: 3.4, clip: 'Run' }); S.a.nix.turn(0).play('S_stand'); S.sfx('eye'); } },
      { say: ['hound', 'The Collector says you may keep your legs. If you\u2019re quick.'], cam: face('hound', { a: -20, d: 2.0, up: -0.12, fov: 22 }) },
      { say: ['nix', 'Everyone wants to be quick around me. It never works out.'], cam: face('nix', { a: 14, d: 1.8, up: -0.05, fov: 20, push: 0.4 }), at: [[2.4, S => { S.a.nix.play('PowerUp'); S.sfx('burst', { level: 140 }); S.lines(MINT[0]); S.cut('nix', MINT[0]); S.shake(1); }]] }] }) },
    { fight: () => ({ who: 'hound', off: -1, sky: [0.86, 0], line: 'Take the box!', gang: { who: ['hound', 'hound'], name: 'Hound', hp: 150, boss: 300, more: 40 }, task: { kind: 'hold', time: 60, slam: 'Hold out!', endless: true } }) },
    { scene: () => ({ cast: { nix: 'hero', morrow: 'rival' }, sky: [0.88, 0], score: 'dread', air: { ash: 0.6 }, begin(S) { S.a.nix.put(0, -1.2, 0).play('S_kneel'); S.a.morrow.show(false); parcel(S, 'nix', 0.7); }, shots: [
      { say: ['nix', 'Fifty-nine. Sixty. Where\u2019s my ferry, Opal?'], cam: body('nix', { a: 26, d: 3.4, h: 0.6, look: 0.9, push: 0.6, fov: 32 }) },
      { d: 1.8, solid: 0.8, cam: free([-2.8, 0.8, -4.2], [-2.6, 0.9, -4.0], [0, 9, 8], [0, 1.5, 2.6], { fov: 44 }), on(S) { S.a.morrow.put(0, 2.6, 180, 9).show(true).play('S_float').lift(0.15, 9); S.sfx('fall', { level: 160 }); }, at: [[0.95, S => { S.sfx('impact', { level: 200 }); S.shake(2); S.ring('morrow', DUSK[0], 6); }]] },
      { say: ['morrow', 'There is no ferry. There\u2019s only ever me, at the end.'], cam: face('morrow', { a: 16, d: 1.9, up: -0.16, fov: 21, push: 0.3 }) },
      { d: 1.2, solid: 0.7, cam: over('nix', 'morrow', { side: -0.7, d: 2.0, fov: 36, push: 0.6 }), on(S) { S.a.nix.to(0, 1.4, { clip: 'Run', v: 9, then: 'Hook' }); S.sfx('dash'); } },
      { d: 1.6, slow: 0.5, cam: two('nix', 'morrow', { d: 2.8, h: 0.6, fov: 36 }), on(S) { S.a.morrow.play('S_stop'); }, at: [[0.12, S => { S.sfx('impact', { level: 140 }); S.hit(S.bone('nix', 'Chest'), DUSK, 1.2); S.a.nix.fly(0, -3.4, 0.9, 'Launch', 1.3); S.bag.held.end = 0.01; }]] },
      { say: ['morrow', 'Shh. I\u2019ll keep it safe. I keep everything safe.'], cam: body('morrow', { a: -22, d: 3.4, h: 0.0, look: 1.35, push: 0.6, fov: 32 }), on(S) { S.a.morrow.play('S_fist'); parcel(S, 'morrow', 0.8); hum(S); } },
      { d: 1.6, cam: free([0.8, 0.5, -5.0], [0.6, 0.5, -4.8], [0, 1.4, 3], [0, 1.4, 3], { fov: 38 }), on(S) { S.a.nix.put(-1.3, -2.6, 0).play('S_beaten'); }, at: [[0.4, S => { S.gone('morrow', DUSK[0]); S.bag.held.end = 0.02; }]] },
      { say: ['nix', 'I\u2019ve never dropped one. Not one. Nine years.'], cam: face('nix', { a: 20, d: 1.9, up: 0.12, fov: 21, push: 0.3 }), on(S) { S.a.nix.put(0, -2.8, 0).play('S_beaten'); S.music('sad'); } }] }) },
  ] },
  // ------------------------------------------------------------ 3
  { title: 'The Collector', mark: '蒐', songs: { scene: 'runnin', fight: 'kobe' }, ring: 11, stars: 0.8, steps: [
    { scene: () => ({ cast: { nix: 'hero', morrow: 'rival' }, sky: [0.9, 0], score: 'calm', air: { light: 0.7 }, begin(S) { S.a.nix.put(0, -9, 0).to(0, -2.2, { v: 1.1 }); S.a.morrow.put(0, 3.4, 0).play('S_look'); S.bag.shelf = Array.from({ length: 16 }, (_, i) => S.sky.lamp(S.at(Math.sin(i * 2.4) * (4 + i * 0.35), 2.2 + (i % 5) * 0.9, 5 + Math.cos(i * 1.7) * 3), 0.7 + (i % 3) * 0.25, ['#a88bff', '#ff9ac8', '#4dffd2', '#ffd98a'][i % 4])); }, shots: [
      { d: 4.6, cam: free([-5, 3.4, -11], [-2, 2.2, -8], [0, 3, 8], [0, 2.4, 5], { fov: 46 }), on(S) { hum(S); } },
      { say: ['morrow', 'A letter nobody opened. A ring that came back. A song somebody was too shy to send.'], cam: body('morrow', { a: 200, d: 4.2, h: 0.5, look: 1.9, push: 0.8, turn: 22, fov: 40 }), on(S) { S.a.morrow.play('S_raise'); } },
      { say: ['morrow', 'I keep what people stop running for.'], cam: face('morrow', { a: 24, d: 1.9, up: -0.1, fov: 21 }), on(S) { S.a.morrow.turn(180).play('S_stand'); } },
      { say: ['nix', 'You don\u2019t keep them. You just don\u2019t let them arrive.'], cam: face('nix', { a: -20, d: 1.9, fov: 21, push: 0.3 }) },
      { d: 1.6, cam: face('morrow', { a: -30, d: 2.2, fov: 23 }), on(S) { S.music('dread'); } },
      { say: ['morrow', 'And this one? You don\u2019t even know what it is.'], cam: over('nix', 'morrow', { side: 0.75, d: 1.9, fov: 32 }), on(S) { S.a.morrow.play('S_offer'); parcel(S, 'morrow', 0.8); } },
      { say: ['nix', 'Don\u2019t need to know. I said I\u2019d carry it.'], cam: face('nix', { a: 12, d: 1.6, up: -0.05, fov: 19, push: 0.35 }), at: [[1.7, S => { S.a.nix.play('PowerUp'); S.sfx('burst', { level: 200 }); S.lines(MINT[0]); S.cut('nix', MINT[0]); S.shake(1.1); }]] }] }) },
    { fight: () => ({ who: 'morrow', off: -2, might: 0.78, sky: [0.9, 0], line: 'You\u2019ll run out before I do.', task: { kind: 'steal', n: 3, thing: 'The box', color: '#4dffd2', slam: 'Steal it back!' } }) },
    { scene: () => ({ cast: { nix: 'hero', morrow: 'rival' }, sky: [0.94, 0], score: 'sad', air: { light: 0.5 }, begin(S) { S.a.nix.put(-1.2, 0, 90); S.a.morrow.put(1.4, 0.2, -90).play('S_kneel'); parcel(S, 'nix', 0.8); S.bag.shelf = Array.from({ length: 10 }, (_, i) => S.sky.lamp(S.at(Math.sin(i * 2.4) * (4 + i * 0.4), 2.2 + (i % 4), 5 + Math.cos(i * 1.7) * 3), 0.8, ['#a88bff', '#ff9ac8', '#ffd98a'][i % 3])); }, shots: [
      { d: 2.4, solid: 0.6, cam: body('nix', { a: 28, d: 3.6, h: 0.4, look: 1.25, push: 0.7, fov: 33 }), on(S) { S.a.nix.play('S_fist'); hum(S); } },
      { say: ['morrow', 'Go on. Turn it over. Read the bottom.'], cam: face('morrow', { a: 24, d: 2.1, up: 0.05, fov: 23 }) },
      { say: ['nix', 'It\u2019s smudged. It says... that\u2019s an N.'], cam: face('nix', { a: -24, d: 1.8, up: 0.08, fov: 20 }) },
      { d: 1.8, cam: face('nix', { a: 8, d: 1.4, fov: 17, push: 0.25 }), on(S) { S.sfx('eye'); S.music(''); } },
      { say: ['nix', 'It\u2019s got my name on it.'], cam: face('nix', { a: 8, d: 1.2, fov: 16, push: 0.1 }) },
      { say: ['morrow', 'It always did. Why do you think I wanted it? Nobody has ever run that hard from their own front door.'], cam: over('nix', 'morrow', { side: -0.75, d: 1.9, up: 0.25, fov: 32 }), on(S) { S.music('dread'); S.a.morrow.play('S_stand'); } },
      { d: 1.6, solid: 0.5, cam: body('nix', { a: 160, d: 4.0, h: 0.3, fov: 42 }), on(S) { S.a.nix.to(-8, -8, { clip: 'Run', v: 11 }); S.sfx('dash'); S.lines(MINT[0], 1); } }] }) },
  ] },
  // ------------------------------------------------------------ 4
  { title: 'Home', mark: '鍵', songs: { scene: 'runnin', fight: 'runnin' }, ring: 0, stars: 1, steps: [
    { run: () => ({ who: 'morrow', word: 'Run home', path: [[1300, -2700, 80], [600, -1900, 130], [900, -900, 90], [250, -100, 60], [-700, 200, 80], [-800, 1300, 110], [-1700, 2100, 90], [-2600, 2300, 80], [-2200, 1750, 45]], pace: 165, lead: 4.5, sky: [0.04, 0] }) },
    { scene: () => ({ cast: { nix: 'hero', morrow: 'rival' }, sky: [0.03, 0], score: 'dread', air: { light: 0.5 }, begin(S) { S.a.nix.put(0, -7, 0).to(0, -1.6, { clip: 'Run', v: 5 }); S.a.morrow.show(false); }, shots: [
      { d: 2.0, cam: free([3.4, 1.0, -5.4], [2.4, 1.1, -4.2], [0, 1.2, -4], [0, 1.2, -1.6], { fov: 42 }) },
      { say: ['nix', 'I know this street. I know that door.'], cam: face('nix', { a: 22, d: 2.1, fov: 23 }) },
      { say: ['morrow', 'If you open it, it\u2019s over. No more running. Is that what you want?'], cam: free([1.5, 1.1, -4.0], [1.1, 1.1, -3.4], [0, 1.6, 3], [0, 1.6, 3], { fov: 36 }), on(S) { S.come('morrow', 0, 3.0, 180, 0, DUSK[0]); } },
      { say: ['nix', 'I want you to get off my porch.'], cam: face('nix', { a: -14, d: 1.7, up: -0.06, fov: 19, push: 0.35 }), at: [[1.4, S => { S.a.nix.play('PowerUp'); S.sfx('burst', { level: 240 }); S.lines(PINK[0]); S.cut('nix', PINK[0]); S.shake(1.2); }]] }] }) },
    { fight: () => ({ who: 'morrow', off: 0, final: true, sky: [0.03, 0], line: 'Then I\u2019ll keep you, too.' }) },
    { scene: () => ({ cast: { nix: 'hero', morrow: 'rival', dealer: 0 }, sky: [0.08, 0], score: 'hope', air: { light: 1 }, begin(S) { S.a.nix.put(-0.8, 0, 90); S.a.morrow.put(1.3, 0.2, -90).play('S_beaten'); S.a.dealer.put(-5, -5, 50).show(false); }, shots: [
      { d: 2.0, solid: 0.6, cam: body('morrow', { a: -26, d: 3.6, h: 0.7, look: 0.95, push: 0.6, fov: 32 }) },
      { say: ['dealer', 'You paid for that box yourself, sugar. Nine years ago. First job you ever booked.'], cam: free([0.9, 1.5, 1.6], [0.5, 1.45, 1.1], [-4, 1.2, -4], [-2.6, 1.2, -2.0], { fov: 38 }), on(S) { S.a.dealer.show(true).to(-2.6, -1.9, { v: 1.6, then: 'S_talk' }); S.a.nix.look([-2.8, -2]); } },
      { say: ['dealer', 'You said: bring it to me when I\u2019ve forgotten.'], cam: face('dealer', { a: 20, d: 2.0, fov: 23 }) },
      { d: 2.6, solid: 1.2, cam: face('nix', { a: -22, d: 2.0, up: 0.05, fov: 22, push: 0.4 }), on(S) { S.a.nix.play('S_offer'); parcel(S, 'nix', 0.9); hum(S); }, at: [[1.1, S => { S.bag.held.end = 0.02; S.sfx('shatter'); S.sfx('bell', { at: 0.2 }); S.flash('#eafff8', 0.5); S.sky.rise(S.bone('nix'), '#4dffd2'); }]] },
      { say: ['nix', 'It\u2019s a key.'], cam: face('nix', { a: 14, d: 1.6, up: 0.1, fov: 19 }), on(S) { S.a.nix.play('S_fist'); } },
      { say: ['nix', 'The address was never a place. It\u2019s wherever I stop.'], cam: body('nix', { a: 24, d: 3.2, h: 0.35, look: 1.3, push: 0.5, fov: 32 }), on(S) { S.a.nix.turn(180).play('S_stand'); } },
      { say: ['morrow', 'And the others? The ones on my shelf?'], cam: face('morrow', { a: 20, d: 2.1, up: 0.05, fov: 23 }), on(S) { S.a.morrow.play('S_kneel'); } },
      { say: ['nix', 'Got their addresses? I know a courier.'], cam: two('nix', 'morrow', { d: 2.7, h: 1.0, look: 1.1, fov: 34 }), on(S) { S.a.nix.look('morrow').play('S_offer'); }, at: [[1.3, S => { S.a.morrow.play('S_offer'); S.sfx('catch'); }]] },
      { say: ['nix', 'Tomorrow, though. Today I\u2019m home.'], cam: face('nix', { a: -18, d: 1.9, fov: 22 }) },
      { d: 4.0, cam: free([0, 1.2, -4.4], [0, 2.6, -8.4], [0, 1.5, 3], [0, 6, 18], { fov: 42 }), on(S) { S.a.nix.put(0, 0, 0).play('S_look'); S.a.morrow.put(1.8, 0.4, -10).play('S_look'); S.a.dealer.put(-1.7, 0.3, 10).play('S_stand'); for (let i = 0; i < 6; i++) S.later(0.4 + i * 0.35, () => S.sky.rise(S.at(-3 + i * 1.2, 0.8, 5 + i % 2), ['#a88bff', '#ff9ac8', '#4dffd2', '#ffd98a'][i % 4])); } }] }) },
  ] },
];
