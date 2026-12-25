// Which exclusive outfits (honors.js) the player has earned. Deeds are read from what the game already keeps, so nothing new can get lost with a save.
//   has(id)              earned, and still held for the ones that can be lost
//   progress(id)         [now, needed]
//   fit(outfit)          the outfit as it may be worn today, with the Gang and the place written on its living piece. The stored outfit stays whole, so a lost place that is won back brings the clothes back
//   refresh()            asks the server for the place on the leaderboard and the Gang; the server checks both again before anybody else sees them (api/online.js)
import { HONORS, bossOf, fit, honor, placeIn, plainRegal } from './honors.js';
import { call } from './account.js';
import { holds } from './saves.js';
const KEY = 'ninja-honors-v1', OLD = 20000, EVERY = 300000;
export function makeHonors(G) {
  let kept = {}, asked = 0, seen = 0, told = ''; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  // by the name of the account, so that two players on one phone do not share what they hold
  const session = () => G.account?.session() || null, who = () => G.account ? session()?.name || '' : kept.last || '', mine = () => { const w = `@${who()}`; return kept[w] && typeof kept[w] === 'object' ? kept[w] : kept[w] = {}; }, store = () => { if (!holds()) return; if (G.account) kept.last = who(); try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch {} };
  const held = () => who() ? mine().held || {} : {}, titans = () => (G.explore?.titans.list.map(t => t.done) || (G.titansKept || []).map(t => t?.[0])).filter(n => n > 0).length;
  const COUNT = { level: () => G.power ? G.training.level : 0, kos: () => G.grind.total, titans, crowns: () => G.kings.won.size, waves: () => (G.online?.waves.best || G.wavesKept)?.waves || 0, souls: () => G.kin.souls.length, boss: () => held().size || 0, place: () => held().place || 0 };
  const now = h => COUNT[h.kind]?.() || 0, has = id => { const h = honor(id), n = h && now(h); return !!h && (G.grind.all || (h.kind === 'place' ? n > 0 && n <= h.need : n >= h.need)); };
  const written = id => { const H = held(); return id === 'boss' ? { id, ...(H.boss || {}) } : id === 'ten' ? { id, place: H.place } : { id }; };
  const api = {
    has, progress: id => { const h = honor(id); return [now(h), h.need]; }, count: () => HONORS.filter(h => has(h.id)).length,
    fit(o, all = has) { const q = fit(o, all); return q?.regal ? { ...q, regal: plainRegal(written(q.regal.id)) } : q; }, written: id => plainRegal(written(id)),
    async refresh(force = false) {
      const s = session(); if (!s || (!force && Date.now() - asked < OLD)) return; asked = Date.now();
      try { const [b, d] = await Promise.all([call('nw_board', { p_token: s.token }), call('nw_social', { p_token: s.token })]); if (session()?.token !== s.token || d.error) return; const was = JSON.stringify(mine().held || {}); mine().held = { place: placeIn(b), boss: bossOf(d.crew), size: d.crew?.mine ? d.crew.members.length : 0 }; if (JSON.stringify(mine().held) !== was) store(); } catch (e) { console.warn(e.message); }
    },
    // a set that was just earned is announced once, when nothing else is going on
    look() {
      const c = document.body.classList; if (G.grind.all || G.fresh || !G.online || document.hidden || G.duel?.on || document.querySelector('dialog[open]') || ['fighting', 'making', 'racing', 'first', 'taling', 'saga', 'shopping'].some(k => c.contains(k)) || G.explore?.titans.on) return;
      const m = mine(), old = new Set(Array.isArray(m.told) ? m.told : []), L = HONORS.filter(h => has(h.id) && !old.has(h.id)); if (!L.length) return; m.told = [...old, ...L.map(h => h.id)]; store();
      const name = L.length > 1 ? `${L.length} exclusive outfits` : L[0].name; if (c.contains('world')) G.explore.banner(name, L.length > 1 ? 'Unlocked' : 'Exclusive outfit unlocked'); else G.busy(`${name} unlocked`, 5); G.sound.play('gong'); G.motion.burst(L[0].glow, 1); 
    },
  };
  const plain = () => !G.duel?.on && !G.story?.on && !['fighting', 'taling', 'saga'].some(k => document.body.classList.contains(k));
  setInterval(() => { api.look(); if (document.hidden) return; if (plain()) G.maker?.refit(); const w = session()?.name || ''; if (w !== told) { told = w; asked = 0; } if (w && Date.now() - (seen || 0) > EVERY) { seen = Date.now(); api.refresh(); } }, 3000);
  return api;
}
