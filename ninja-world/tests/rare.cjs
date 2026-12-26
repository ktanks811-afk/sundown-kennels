// Rare mixes (rare.js), the mutation scene (feast.js, name-slam.js) and the souls that fight for control (surge.js).   PART=1..3 TOUCH=1 node run.cjs rare.cjs 844 390
module.exports = async ({ p }) => {
  const only = +process.env.PART || 0; let bad = 0; const ok = (what, yes, more) => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); };
  await p.evaluate(() => {
    const G = window.G = __g.G; G.grind.all = true; G.power = 'Void'; G.kin.join({ kin: { race: 'kitsora', points: { kitsora: 40000 } } }); G.training.paint(); window.go = n => { for (let i = 0; i < n; i++) __g.step(1 / 30); };
    window.begin = () => { G.duel.offer({ title: 'x', text: '', name: 'Raika', level: 30, difficulty: 1, worth: [1, 1, 1], purse: [0, 0, 0], weapon: 'fists', onEnd: () => '' }); document.getElementById('begin').click(); const F = window.F = G.duel.fight; F.horror.off = true; F.demon.hunger = 0; F.surge.off = true; F.think = () => ({ move: F.rival.pos.clone().set(0, 0, 0), guard: false, charge: false }); go(110); F.hero.pos.set(0, 0, -0.7); F.rival.pos.set(0, 0, 0.7); F.hero.energy = 1; };
  });
  if (!only || only === 1) {
    const r = await p.evaluate(async () => {
      const { RARES, rareOf } = await import('./rare.js'), { strainOf } = await import('./strain.js'), { formWith } = await import('./soul.js'), { SPECIALS, SIGNATURES } = await import('./ninja-specials.js');
      const mixes = RARES.map(m => { const s = strainOf(m.need.map((race, i) => ({ race, el: i }))), two = strainOf(m.need.slice(1).map((race, i) => ({ race, el: i }))), f = formWith(5, s); return { id: m.id, wakes: rareOf(s)?.id, two: rareOf(two), name: f.name.includes(m.name), worn: !!f.regalia, move: SIGNATURES[f.sig] === m.move && !!SPECIALS[f.sig] }; });
      G.kin.eat({ race: 'novan', el: 2, who: 'Rok' }); G.kin.eat({ race: 'kumora', el: 3, who: 'Ayu' }); begin(); const told = []; G.onMutate = (n, s) => told.push(['mutate', s.last, n === F.hero.n]); G.onEaten = (q, s) => told.push(['eaten', q.race, s.list.length]);
      F.rival.hp = 0; G.duel.consume({ race: 'volfen', el: 1, who: 'Raika' }, () => {}); let hazy = false, crack = 0, name = '', under = ''; const before = F.hero.n.build.want; let twisted = false; for (let i = 0; i < 700 && F.feast; i++) { __g.step(1 / 30); crack = Math.max(crack, F.hero.n.layer?.now.crack || 0); const e = document.getElementById('newname'); if (!e && !told.length && F.hero.n.build.want.broad === 0.55) twisted = true; if (e) { hazy ||= [...e.querySelectorAll('p b')].some(b => /\d+px \d+px [1-9.]\S*px/.test(getComputedStyle(b).textShadow)); name = e.querySelector('p').getAttribute('aria-label'); under = e.querySelector('span').textContent; } }
      go(20); return { mixes, told, hazy, crack, name, under, twisted, left: { crack: F.hero.n.layer.now.crack, dom: !!document.getElementById('newname'), wanted: F.hero.n.build.want.broad < 0.5 }, tree: G.kin.tree().map(q => q.woke?.id || '') };
    });
    for (const m of r.mixes) ok(`${m.id}: three bloods wake it, two do not, it has its own name, body and special`, m.wakes === m.id && m.two?.id !== m.id && m.name && m.worn && m.move, m);
    ok('the body cracks and twists before it changes', r.crack > 0.8 && r.twisted, r); ok('the new name slams in, and it is the name of the rare mix', r.name === 'Paradox' && !!r.under, r); ok('no letter has a glow of its own, it would cover the letters before it', !r.hazy, r.hazy); ok('others are told of the change once', r.told.filter(t => t[0] === 'mutate').length === 1 && r.told[0][1] === 'volfen' && r.told[0][2], r.told); ok('nothing of the scene stays', r.left.crack < 0.05 && !r.left.dom && r.left.wanted, r.left);
    ok('the family tree knows which soul woke it', r.tree.join() === ',,zero', r.tree);
    const q = await p.evaluate(() => { document.getElementById('quit').click(); G.kin.page('souls'); return { got: [...document.querySelectorAll('.mix.got')].map(e => e.getAttribute('aria-label')), all: document.querySelectorAll('.mix').length, hidden: ![...document.querySelectorAll('.mix:not(.got)')].some(e => /[A-Z][a-z]+/.test(e.textContent)) }; }); ok('the Souls page shows the found mix and keeps the others secret', q.got.join() === 'Paradox, awake' && q.all === 8 && q.hidden, q);
  }
  if (!only || only === 2) {
    const r = await p.evaluate(() => {
      const o = {}; begin(); F.surge.off = false; F.hero.surgeAt = 0.01; go(30); o.empty = F.hero.surging; document.getElementById('quit').click(); for (const [race, el] of [['volfen', 4], ['volfen', 4], ['yureth', 9], ['gorum', 1]]) G.kin.eat({ race, el, who: 'x' }); const kids = () => F.hero.n.object.parent.children.length; begin(); F.hero.n.transform(F.hero.level, { instant: true }); go(2);
      const n0 = kids(), s0 = F.hero.stats.speed, want0 = F.hero.n.build.want; F.surge.off = false; F.hero.surgeAt = 0.01; go(20); o.first = F.hero.surging?.race; o.shade = kids() - n0; o.quicker = F.hero.stats.speed / s0; o.body = F.hero.n.build.want !== want0; o.flags = F.surge.flags(F.hero); o.state = F.hero.state()[9] & 0x1e00;
      let hits = 0; F.tap = (t, w) => { if (t === 'damage' && w === F.rival) hits++; }; F.press('heavy'); go(26); o.heavy = hits; F.hero.energy = 1; F.hero.surging.life += 4; F.rival.hp = 1000; go(20); F.press('special'); o.special = F.hero.n.current; go(60); o.rivalHurt = F.rival.hp < 990; F.hero.surging.life = F.hero.surging.t + 6;
      F.hero.safe = 0; F.hero.take(F.rival, { dmg: 10, react: 'KnockDown', freeze: 0.02, heavy: true, skill: 'heavy' }); go(6); o.next = F.hero.surging?.race; for (let i = 0; i < 400 && F.hero.surging; i++) __g.step(1 / 30); go(4); o.over = { lean: F.hero.surging, kids: kids() - n0, home: Math.abs(F.hero.n.build.want.broad - want0.broad) < 1e-6 };
      // what the other phone says
      F.rival.kin = { ...F.hero.kin }; F.surge.hear(F.rival, o.flags); o.heard = F.rival.surging?.race; go(2); F.surge.hear(F.rival, 0); go(40); o.unheard = F.rival.surging; F.surge.hear(F.rival, 15 * 512); o.nonsense = F.rival.surging;
      F.hero.n.special(); o.long = F.hero.n.current; o.sent = F.hero.state()[6]; F.surge.begin(F.hero, 'gorum'); document.getElementById('quit').click(); o.left = [F.hero.surging, kids() - n0]; return o;
    });
    ok('without a soul nobody surges', !r.empty, r.empty); ok('the strongest soul takes control and stands there', r.first === 'volfen' && r.shade === 1, r); ok('the fighter leans its way', r.quicker > 1.2 && r.body, r); ok('the other phone is told who', r.flags === 5 * 512 && r.state === r.flags, r); ok('a heavy blow lands twice', r.heavy >= 2, r); ok('the special is that of the soul', r.special === 'Sigvolfen' && r.rivalHurt, r);
    ok('knocked down, the next soul tears control away', r.next && r.next !== 'volfen', r); ok('it ends, and body and stage are as before', !r.over.surging && r.over.kids === 0 && r.over.home, r.over); ok('the other phone shows it, and drops it', r.heard === 'volfen' && !r.unheard && !r.nonsense, r); ok('a long special goes over the line as a short word', r.long.length > 23 ? r.sent === 'Sig*' : r.sent === r.long, r); ok('leaving clears it', !r.left[0] && r.left[1] <= 0, r.left);
  }
  if (!only || only === 3) {
    // inside the mind one press of Attack is one swing, whatever the body was doing, and the giant has no ultimate to hold the player still with
    const r = await p.evaluate(() => {
      const o = {}, G = window.G; G.armory.join({ owned: ['twin', 'katana'] }); for (const w of ['twin', 'katana', 'fists']) {
        if (G.duel.on) G.duel.leave(); G.armory.use(w); begin(); const F = window.F, h = F.hero, S = F.soulmind; F.rival.hp = 200; go(2); h.rest = 0.9; h.doom = 0.4; if (!S.bite()) return { no: w }; for (let i = 0; i < 200 && S.state.phase !== 'mind'; i++) go(1); F.rival.pos.set(0, 0, 3.4);
        const swings = set => { h.n.play('Idle'); go(12); Object.assign(h, { want: null, rest: 0, hp: 700, safe: 0 }); set(); const n = h.n.starts, seen = []; F.press('attack'); for (let i = 0; i < 60; i++) { go(1); seen.push(h.n.current); } return h.n.starts > n && seen.some(m => /^(Jab|Cross|W_)/.test(m)); };
        o[w] = { free: swings(() => {}), rest: swings(() => { h.rest = 0.9; }), hurt: swings(() => { h.n.play('HurtB'); }), down: swings(() => { h.n.play('KnockDown'); h.n.rest = 'GetUp'; go(20); }) };
        F.rival.ultimate ||= { shape: 'orb', el: 'Ember', pose: 'palm', finish: 'blast', name: 'x' }; F.rival.ult = 1; F.rival.hp = 100; let ultra = false; for (let i = 0; i < 240; i++) { h.hp = 700; F.rival.ult = 1; go(1); if (F.ultra) ultra = true; } o[w].ultra = ultra;
      } G.duel.leave(); return o;
    });
    for (const w of ['twin', 'katana', 'fists']) ok(`in the mind every press swings: ${w}`, r[w] && r[w].free && r[w].rest && r[w].hurt && r[w].down && !r[w].ultra, r);
  }
  console.log(bad ? `${bad} FAILED` : 'all good');
};
