// Origins: everything about the player's ninja on one screen, with the way to change each thing, and the settings.
//   G.origins.show('gear')     opens it on a page: dna (the build, see dna.js), ninja, powers, gear, record or set. From the world it goes to the dojo first (game.js)
//   G.origins.close()          back to where it was opened: the home screen or the world
// It only shows and chooses what the ninja already has. Earning things stays where it was: training, fights, the shop.
// The other screens (Race, Forms, Fusion, the creator ...) open on top. It waits behind them, and is there again, up to date, when they close.
import { FORMS, statsFor } from './ninja-forms.js';
import { RACES, raceOf, formName } from './races.js';
import { blood, TIERS } from './race-fight.js';
import { hybridName } from './soul.js';
import { MARK, hue } from './ninja-techfx.js';
import { WEAPONS, TOOLS } from './ninja-weapons.js';
import { PRICE, NO_TOOL } from './armory.js';
import { LEGEND, STEPS, MATS } from './forge.js';
import { SKILLS } from './skills.js';
import { TECHS, SLOTS } from './techs.js';
import { ELS } from './fusion.js';
import { POSES } from './poses.js';
import { TITLES } from './bounty.js';
import { TOP } from './train.js';
import { finalName, trioOf } from './final.js';
import { makeDna } from './dna.js';
const $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids.filter(k => k !== null && k !== false && k !== undefined)); return e; };
const MINCHO = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif';
const ICON = {
  hair: 'M3 14 1 8l4 1-1-5 5 3 2-6 3 5 5-4-1 6 5 1-4 4 2 5-5-3c-2-2-6-2-8 0l-1 8Z', face: 'M2 8c7-3 13-3 20 0l-2 7-7 6h-2l-7-6Zm3 2 1 3 5 1Zm14 0-6 4 5-1Z', clothes: 'M8 2h8l6 4-2 6-3-1v11H7V11l-3 1-2-6Zm1 2 3 5 3-5Z', body: 'M12 1a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7ZM5 9h14l2 7-3 1-2-4v10h-3v-6h-2v6H8V13l-2 4-3-1Z', pose: 'M12 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM18 0h3v7l-5 5v11h-3v-6h-2v6H8V13l-4 4-2-2 6-6h5l5-4Z', path: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm0 2a4.500 4.500 0 0 0 0 9 4.500 4.500 0 0 1 0 9 9 9 0 0 0 0-18Z',
  ult: 'm12 0 3 7 8-3-4 7 5 5-8 0-1 8-4-6-7 4 2-8-6-4 8-2Z', fuse: TECHS.fuse.icon,
};
const PAGES = [['dna', 'DNA'], ['ninja', 'Ninja'], ['powers', 'Powers'], ['gear', 'Weapons'], ['record', 'Record'], ['set', 'Settings']], BUSY = ['making', 'racing', 'posing', 'fighting', 'first', 'saga', 'taling', 'world'];
const CSS = `#origins{display:none;position:fixed;inset:0;pointer-events:none;--a:#ff7a1f;--b:#ffe08a}body.origins #origins{display:block}body.origins :is(#home0,#dock,#side,#card){display:none!important}body.origins:is(${BUSY.map(c => '.' + c).join()}) #origins{display:none}
#origins button{pointer-events:auto}#ormark{position:absolute;left:1%;bottom:-9%;font:900 min(54cqh,240px)/1 ${MINCHO};color:var(--a);opacity:.28;animation:markin .5s backwards}
#orwho{position:absolute;left:20px;top:12px;width:33cqw;max-width:340px}#orpen{position:absolute;left:0;top:9px;width:44px;height:44px;min-height:0;padding:9px;border:0;background:none}#orpen svg{display:block;width:100%;height:100%;fill:#fff;stroke:#1a1238;stroke-width:4px;paint-order:stroke}#orname:focus+#orpen{visibility:hidden}#orname{pointer-events:auto;display:block;max-width:100%;height:58px;padding:0;border:0;background:none;color:#fff;font:400 50px/1.1 Bangers,Impact,sans-serif;letter-spacing:.02em;-webkit-text-stroke:7px #1a1238;paint-order:stroke fill;transform:rotate(-3deg);transform-origin:0 100%;-webkit-user-select:text;user-select:text;text-overflow:ellipsis;animation:slamin .34s cubic-bezier(.3,.8,.4,1) backwards}#orname.long{font-size:36px}#orname.longer{font-size:28px}#orname:focus{outline:0;border-bottom:4px solid var(--a)}
#orwho b{display:block;margin-top:5px;font-size:21px;line-height:1.1}#orwho span{display:block;font-size:17px;line-height:1.15}#orwho>:not(input,button){animation:fromleft .4s .06s cubic-bezier(.2,1.1,.4,1) backwards}
#orbox{position:absolute;right:0;top:0;bottom:0;width:min(600px,66%);padding:10px 14px 0 46px;display:flex;flex-direction:column;gap:9px;pointer-events:auto;animation:fromright .36s cubic-bezier(.2,1.1,.4,1) backwards}#orbox::before{content:"";position:absolute;inset:0 calc(-1*var(--r)) 0 0;z-index:-1;background:linear-gradient(100deg,var(--a) 0 8px,#1a1238f2 8px);clip-path:polygon(38px 0,100% 0,100% 100%,0 100%);transition:background .3s}
#ortabs{display:flex;gap:6px}#ortabs button{flex:1 1 auto;padding:0 7px;border-radius:3px;transform:skewX(-9deg);background:#33246b;min-height:44px}#ortabs button[aria-selected=true]{background:var(--a);color:#1a1238;font-weight:700}#ortabs #orout{flex:0 0 46px;padding:0;font-size:30px;line-height:1;background:#d22b3c}
#orpage{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;display:grid;gap:9px;align-content:start;padding:3px 7px 14px;line-height:1.15}#orpage::-webkit-scrollbar{display:none}
.orow{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:8px}.orow>*{animation:popin .28s cubic-bezier(.2,1.5,.4,1) backwards}#orpage.calm *{animation:none!important}
.otile{--c:var(--a);--part:0;position:relative;display:flex;align-items:center;gap:9px;min-height:58px;padding:4px 10px;text-align:left;border:3px solid #0f0a24;border-radius:3px;transform:skewX(-7deg);overflow:hidden;background:linear-gradient(90deg,var(--c) 0 5px,#33246b 5px)}.otile::after{content:"";position:absolute;left:5px;right:0;bottom:0;height:5px;background:linear-gradient(90deg,var(--c) calc(var(--part)*100%),#0f0a24 0)}.otile.flat::after{display:none}.otile:not(.flat){padding-bottom:8px!important}
.otile svg{flex:none;width:27px;height:27px;fill:var(--c)}.otile>em{flex:none;font:900 30px/1 ${MINCHO};color:var(--c)}.otile>div{min-width:0;flex:1}.otile span,.otile b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.otile span{font-size:15px;color:#cfc4f5}.otile b{font-size:18px;line-height:1.12}.otile.locked{filter:grayscale(.8);color:#ffffff90}.otile.locked svg{opacity:.45}.otile.slim{flex-direction:column;gap:1px;padding:7px 4px;text-align:center}
.obars{display:grid;grid-template-columns:auto 1fr auto;gap:5px 11px;align-items:center;font-size:17px}.obars i{display:block;height:12px;background:#0f0a24;transform:skewX(-20deg);padding:2px}.obars u{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,var(--a))}.obars.flat3{grid-template-columns:repeat(3,auto 1fr auto);gap:5px 8px}.obars b{text-align:right;font-variant-numeric:tabular-nums}
.oels{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}.oels button{min-height:44px;padding:0;border:3px solid #0f0a24;border-radius:3px;transform:skewX(-9deg);background:linear-gradient(135deg,var(--x),color-mix(in srgb,var(--x) 45%,#1a1238));font:900 23px/1 ${MINCHO};-webkit-text-stroke:4px #1a1238;paint-order:stroke fill}.oels .locked{background:linear-gradient(0deg,color-mix(in srgb,var(--x) 38%,#120c2c) calc(var(--part)*100%),#120c2c 0);color:var(--x);-webkit-text-stroke:0}.oels .locked s{text-decoration:none;opacity:.5}.oels [aria-pressed=true]{color:#fff!important;border-color:#fff;box-shadow:0 0 14px var(--x);z-index:1}#ornote{align-self:center;justify-self:center;font:400 20px/1 Bangers,Impact,sans-serif;letter-spacing:.02em;white-space:nowrap}#orsay{position:absolute;left:20px;bottom:16px;max-width:32cqw;font:400 27px/1.02 Bangers,Impact,sans-serif;letter-spacing:.02em;-webkit-text-stroke:6px #1a1238;paint-order:stroke fill;transform:rotate(-3deg);transform-origin:0 100%}#orsay:empty{display:none}
#orpage .skill{height:62px;margin:0}#orpage .skill:not(.max){background:#33246b!important}#orpage .skill .glyph svg{height:36px;width:32px}#orslots .skill{height:58px;padding:3px}#orslots .glyph svg{height:46px;width:36px}
.orack{display:grid;grid-template-columns:repeat(auto-fill,minmax(60px,1fr));gap:7px}.orack .tile{width:auto;height:64px;min-height:0}.orack canvas{object-fit:contain}.orack .locked canvas{filter:brightness(.28) saturate(.3)}.orack .tile em{position:absolute;left:0;top:0;padding:0 6px;font:400 17px/1.25 Bangers,Impact,sans-serif;background:#ffd23f;color:#1a1238}
.oline{display:flex;align-items:center;gap:12px;min-height:44px}.oline h3{flex:1;margin:0;font:400 25px/1 Bangers,Impact,sans-serif;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.oline .mats{display:flex;align-items:center;gap:5px;font-weight:700}.oline button,.oset button{border-radius:3px;transform:skewX(-9deg);background:#33246b;min-height:44px}.oline .go{background:#ffd23f}
.ofact{padding:6px 12px;background:linear-gradient(90deg,var(--c,var(--a)) 0 4px,#33246b 4px);transform:skewX(-7deg)}.ofact b{display:block;font:400 25px/1 Bangers,Impact,sans-serif;letter-spacing:.02em;white-space:nowrap}.ofact span{font-size:15px;color:#cfc4f5;white-space:nowrap}
.otitles{display:flex;gap:4px}.otitles i{flex:1;height:15px;background:#0f0a24;transform:skewX(-20deg);overflow:hidden}.otitles u{display:block;height:100%;background:#ffd23f}
.oset{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.oset button{padding:0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.oset button[aria-pressed=true]{background:#fff;color:#1a1238}.oset .go{background:linear-gradient(90deg,var(--a) 0 6px,#0f0a24 6px);color:#fff}
#orgo{position:relative;overflow:hidden;pointer-events:auto;background:linear-gradient(100deg,var(--glow),color-mix(in srgb,var(--glow) 40%,#1a1238))!important;font:400 25px/1 Bangers,Impact,sans-serif!important;letter-spacing:.04em;padding:0 22px!important;min-height:50px!important;border-color:#fff!important;-webkit-text-stroke:5px #1a1238;paint-order:stroke fill}body.nopower #orgo{display:none}
body:not(.nopower) :is(#hskills,#hpose,#hfuse,#hult,#acct,#import),body.raced #hrace{display:none!important}
@container(max-width:780px){#orbox{padding-left:38px;gap:7px}#ortabs{gap:4px}#ortabs button{padding:0 5px;font-size:16px}#ortabs #orout{flex-basis:42px}.otile{padding:4px 7px;gap:6px}.otile b{font-size:16px}#orname{font-size:42px}}
@container(max-height:430px){#orbox{gap:6px}#orpage{gap:7px;padding-bottom:9px}.orow{gap:7px}.otile{min-height:48px;padding-block:2px}.otile.slim{padding-block:5px}.otile.slim svg{width:23px;height:23px}.oels button{min-height:41px}#orpage .skill{height:52px;padding:3px 3px 13px}#orpage .skill .glyph svg{height:30px;width:28px}#orslots .skill{height:46px;padding:2px}#orslots .glyph svg{height:38px;width:32px}.ofact{padding-block:4px}.ofact b{font-size:22px}}
@container(max-height:350px){#orname{height:46px}#orpen{top:3px}}
@container(orientation:portrait){#orbox{width:100%;top:44%;padding-left:16px}#orbox::before{clip-path:none}#orwho{width:90%}}`;

export function makeOrigins(G, { toWorld, press }) {
  const { hero, sound, motion, training: T, armory: A, kin: K, grind: R } = G; document.head.append(el('style', { textContent: CSS }));
  const mark = el('div', { id: 'ormark', ariaHidden: 'true' }), input = el('input', { id: 'orname', maxLength: 16, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', ariaLabel: 'Name' }), pen = el('button', { id: 'orpen', ariaLabel: 'Change the name' }), say = el('div', { id: 'orsay', ariaLive: 'polite' }), title = el('b'), line = el('span'), coins = el('div', { className: 'coins soft' }, el('i'), el('span')), tabs = el('div', { id: 'ortabs', role: 'tablist' }), page = el('div', { id: 'orpage' });
  const root = el('div', { id: 'origins' }, mark, el('div', { id: 'orwho', className: 'soft' }, input, pen, title, line, coins), say, el('div', { id: 'orbox' }, tabs, page)); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Origins'); G.game.insertBefore(root, $('load'));
  let on = false, from = '', tab = 'dna', was = false, dialog = false, looked = ''; const ruler = document.createElement('canvas').getContext('2d');

  // ---------- pieces of the pages
  const svg = d => { const s = el('span'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`; return s.firstChild; };
  // a thing about the ninja, and the press that leads to changing it
  const tile = (id, face, name, value, act, { part = null, color = '', at = 0, slim = false } = {}) => { const b = el('button', { className: `otile${part === null ? ' flat' : ''}${at ? ' locked' : ''}${slim ? ' slim' : ''}` }, typeof face === 'string' && face.length < 3 ? el('em', { textContent: face, ariaHidden: 'true' }) : face && svg(face), el('div', {}, el('span', { textContent: name }), value && el('b', { textContent: at ? `Level ${at}` : value }))); b.dataset.to = id; if (color) b.style.setProperty('--c', color); if (part !== null) b.style.setProperty('--part', part); b.onclick = () => { if (!at) return act(); sound.play('guard'); motion.jolt(b, 0.8); }; return b; };
  const row = (n, ...kids) => { const r = el('div', { className: 'orow' }, ...kids); r.style.setProperty('--n', n); [...r.children].forEach((c, i) => { c.style.animationDelay = `${i * 25}ms`; }); return r; }, line_ = (...kids) => el('div', { className: 'oline' }, ...kids);
  const bar = (name, k, text) => { const i = el('i', {}, el('u')); i.firstChild.style.width = `${Math.min(100, Math.max(0, k) * 100)}%`; return [el('span', { textContent: name }), i, el('b', { textContent: text })]; };
  const glyph = d => el('span', { className: 'glyph' }, svg(d)), pips = (n, of = 5) => el('span', { className: 'pips' }, ...Array.from({ length: of }, (_, i) => el('i', { className: i < n ? 'on' : '' })));

  const P = {};
  P.ninja = () => {
    const race = raceOf(K.race), soul = K.soul, way = K.path, S = K.state, s = blood({ kin: K.fight(), n: { form: null }, hp: 1000 }, T.stats()), top = statsFor('Dragon', 1), make = t => () => G.maker.show({ tab: t }).catch(e => { console.error(e); G.busy('The clothes did not load. Check your connection and try again.', 4); });
    return [row(4, tile('body', ICON.body, 'Body', '', make('body'), { slim: true }), tile('hair', ICON.hair, 'Hair', '', make('hair'), { slim: true }), tile('face', ICON.face, 'Face', '', make('look'), { slim: true }), tile('clothes', ICON.clothes, 'Clothes', '', make('top'), { slim: true })),
      row(2, tile('race', race?.mark || '\u8840', 'Race', race?.name || 'Choose', () => K.page('race'), { color: race?.glow[0] }), tile('souls', soul ? raceOf(soul.race).mark : '\u9b42', `Souls eaten ${K.souls.length}`, soul && race ? hybridName(K.race, soul) : 'None yet', () => K.page('souls'), { color: soul ? raceOf(soul.race).glow[0] : '' }),
        tile('path', ICON.path, `Light ${S.light}, dark ${S.dark}`, way ? `${['', 'Light', 'Dark'][way]} path ${K.tier}/${TIERS.length}` : 'No path yet', () => K.page('path'), { color: ['', '#ffd45a', '#ff4a6a'][way] }), tile('reborn', '\u8ee2', `Body ${K.stage}/4`, K.born ? `Reborn ${K.born}/5` : 'Never reborn', () => K.page('path')),
        tile('pose', ICON.pose, 'Win pose', POSES.find(p => p.id === G.poses.id)?.name, () => press('hpose')), G.demon.stage ? tile('demon', '\u9b54', `Demon ${G.demon.stage}/5`, G.demon.name, () => K.page('souls'), { color: G.demon.colors[0] }) : tile('title', '\u540d', 'Title', G.hunt.title, () => turn('record'))),
      el('div', { className: 'obars' }, ...[['Power', 'power'], ['Speed', 'speed'], ['Toughness', 'tough']].flatMap(([n, k]) => bar(n, s[k] / top[k] / 1.15, Math.round(s[k] * 100))))];
  };
  P.powers = () => {
    const f = FORMS[G.level - 1], kin = K.race && K.progress(), F = G.fusion.power, U = G.ultimate.recipe, ranks = G.skills.ranks(), info = el('b', { id: 'ornote', textContent: `${T.level}/${TOP}` });
    const els = el('div', { className: 'oels' }, ...ELS.map(e => { const own = T.owns(e), b = el('button', { className: own ? '' : 'locked' }, own ? MARK[e] : el('s', { textContent: MARK[e] })); b.dataset.el = e; b.style.setProperty('--x', hue(e)[0]); b.style.setProperty('--part', R.pieces(e) / 20); b.setAttribute('aria-label', own ? e : `${e}, locked, ${R.pieces(e)} of 20`); b.setAttribute('aria-pressed', e === T.element);
      b.onclick = () => { if (!own) { const i = ELS.indexOf(e), who = G.explore.rings.find(r => r.i === i)?.name; say.textContent = `${G.beaten.has(i) ? e : `Beat ${who || e}`} ${R.pieces(e)}/20`; sound.play('guard'); return motion.slam(say); } say.textContent = ''; if (e === T.element) return; G.dojo.go(ELS.indexOf(e) * 20 + f.rank); G.save(); head(); paint(); }; return b; }));
    const slot = (id, i) => { const b = el('button', { className: 'skill' }, id && glyph(TECHS[id].icon)); b.dataset.slot = i; b.setAttribute('aria-label', `Power button ${i + 1}${id ? `, ${TECHS[id].name}` : ''}`); b.onclick = () => G.skills.show(`t:${id || 'infuse'}`); return b; };
    const move = k => { const b = el('button', { className: 'skill' + (ranks[k] >= 5 ? ' max' : '') }, glyph(SKILLS[k].icon), pips(ranks[k])); b.dataset.move = k; b.setAttribute('aria-label', `${SKILLS[k].name}, rank ${ranks[k]}`); b.onclick = () => G.skills.show(k); return b; };
    els.append(info); const slots = row(SLOTS, ...G.techs.list.concat(null, null, null).slice(0, SLOTS).map(slot)); slots.id = 'orslots';
    return [els, row(K.race ? 3 : 2, tile('form', MARK[T.element] || '\u6c17', `Form ${f.rank}`, f.name, () => press('pick'), { part: T.part, color: f.glow[0] }), tile('raceform', raceOf(K.race)?.mark || '\u8840', kin ? `Race form ${kin.use}/${kin.level}` : 'Race form', kin ? formName(K.race, kin.use, K.path) : 'Choose', () => K.page(kin ? 'forms' : 'race'), { part: kin ? kin.part : 0, at: R.open('awaken') ? 0 : R.at('awaken'), color: raceOf(K.race)?.glow[0] }), K.race && tile('final', '\u6975', 'Final form', K.final.dna ? finalName(K.final.dna) : 'None', () => K.page('final'), { color: K.final.dna ? trioOf(K.final.dna)[0] : '' }),
      tile('fusion', ICON.fuse, F ? F.els.join(' + ') : 'Fusion', F?.name || 'Fuse', () => press('hfuse'), { at: R.open('fuse') ? 0 : R.at('fuse'), color: F && hue(F.els[0])[0] }), tile('ult', ICON.ult, 'Ultimate', U.name, () => press('hult'), { at: R.open('ult') ? 0 : R.at('ult'), color: hue(U.el)[0] })), slots, row(9, ...Object.keys(SKILLS).map(move))];
  };
  P.gear = () => {
    const now = A.weapon, seen = WEAPONS.find(w => w.id === looked) || TOOLS.find(t => t.id === looked) || now, owns = id => id === 'none' || A.owned.has(id), weapon = WEAPONS.includes(seen), w = weapon ? A.infoOf(seen) : null, m = A.mats;
    const face = x => { const c = el('canvas', { width: 148, height: 156 }), own = owns(x.id), on_ = x === now || x === (A.tool || NO_TOOL), step = A.step(x.id), b = el('button', { className: `tile${own ? '' : ' locked'}` }, c, !own && el('span', { textContent: PRICE[x.id] }), own && step > 0 && el('span', { textContent: '\u2605'.repeat(step) }), x === A.second && el('em', { textContent: '2' })); A.paint(c, x.id); b.dataset.id = x.id; b.setAttribute('aria-pressed', on_); b.setAttribute('aria-label', `${own ? A.nameOf(x) : x.name}${own ? '' : `, ${PRICE[x.id]} coins`}`);
      b.onclick = () => { looked = x.id; if (own) { if (!on_) { A.use(x.id); if (WEAPONS.includes(x)) { hero.rest = 'Idle'; if (A.armed) { hero.play('Flourish'); A.drawn(); } else hero.combo(); } else sound.play('appear'); } else sound.play('dodge'); } else sound.play('guard'); paint(); }; return b; };
    const shop = el('button', { id: 'orshop', className: 'go', textContent: 'Weapon shop' }); shop.onclick = () => press('toshop');
    return [line_(el('h3', { textContent: owns(seen.id) ? A.nameOf(seen) : seen.name }), el('span', { className: 'mats' }, ...MATS.flatMap(k => [el('i', { className: k }), `${m[k]}`])), shop),
      w ? el('div', { className: 'obars flat3' }, ...bar('Power', w.power / 2, Math.round(w.power * 100)), ...bar('Speed', w.speed / 1.4, Math.round(w.speed * 100)), ...bar('Reach', w.reach / 1, Math.round(w.reach * 100))) : null, el('div', { className: 'orack' }, ...WEAPONS.map(face)), el('div', { className: 'orack' }, ...[NO_TOOL, ...TOOLS].map(face))].filter(Boolean);
  };
  P.record = () => {
    const H = G.hunt.state, ko = R.total, i = TITLES.filter(([n]) => ko >= n).length - 1, next = TITLES[i + 1], k = G.keep(), won = L => (L || []).filter(x => x?.[0] > 0).length, [places, allPlaces, scrolls, allScrolls] = G.explore.seen, tales = G.story.told;
    const fact = (name, v, c) => { const f = el('div', { className: 'ofact' }, el('b', { textContent: v }), el('span', { textContent: name })); if (c) f.style.setProperty('--c', c); return f; };
    return [line_(el('h3', { textContent: G.hunt.title }), el('b', { textContent: next ? `${ko}/${next[0]} K.O.` : `${ko} K.O.` })), el('div', { className: 'otitles' }, ...TITLES.slice(1).map(([n], j) => { const e = el('i', {}, el('u')), a = TITLES[j][0]; e.firstChild.style.width = `${Math.min(1, Math.max(0, (ko - a) / (n - a))) * 100}%`; return e; })),
      row(4, fact('Knockouts', ko, '#ff4a6a'), fact('Wins in a row', H.run, '#ff8a3d'), fact('Best row', H.best, '#ff8a3d'), fact('Bounties', H.done, '#ffd23f'), fact('Rivals', `${G.beaten.size}/${G.explore.rings.length}`, '#c04dff'), fact('Camps', `${won(k.camps)}/${G.explore.camps.list.length}`, '#ff4a3a'), fact('Titans', `${won(k.titans)}/${G.explore.titans.list.length}`, '#ffb52e'), fact('Souls eaten', K.souls.length, '#4dffc8'), fact('Episodes', `${tales[0]}/${tales[1]}`, '#8f7bff'), fact('Places', `${places}/${allPlaces}`, '#35c8ff'), fact('Scrolls', `${scrolls}/${allScrolls}`, '#5fd35a'), fact('Coins earned', A.earned, '#ffd23f')),
      row(10, ...RACES.map(r => { const f = el('div', { className: 'ofact' }, el('b', { textContent: r.mark, style: `font:900 21px/1.15 ${MINCHO};color:${r.glow[0]}` }), el('span', { textContent: R.soul(r.id) })); f.style.cssText = `--c:${r.glow[0]};padding:5px 2px 5px 9px`; f.setAttribute('role', 'img'); f.setAttribute('aria-label', `${r.name} soul, ${R.soul(r.id)} pieces`); return f; }))];
  };
  P.set = () => {
    const b = (id, text, act, on_, go) => { const e = el('button', { textContent: text, className: go ? 'go' : '' }); e.dataset.to = id; if (on_ !== undefined) e.setAttribute('aria-pressed', on_); e.onclick = act; return e; }, tap = (q, again = true) => () => { document.querySelector(q).click(); if (again) paint(); }, word = q => document.querySelector(q).textContent, quiet = word('#side .mute');
    const L = [b('sound', quiet, tap('#side .mute'), quiet === 'Sound on'), b('blood', G.gore?.on ? 'Blood on' : 'Blood off', () => { G.gore.on = !G.gore.on; sound.play(G.gore.on ? 'cut' : 'down'); G.save(); paint(); }, !!G.gore?.on), b('bare', K.state.bare ? 'Race hidden' : 'Race shown', () => { K.state.bare = !K.state.bare; K.wear(); G.save(); sound.play('dodge'); paint(); }, !K.state.bare)];
    const hard = ['Easy', 'Normal', 'Hard'].map((t, i) => b(`d${i}`, t, () => { G.difficulty = i; G.save(); sound.play('dodge'); paint(); }, G.difficulty === i)), app = !$('install').hidden;
    return [el('div', { className: 'oset' }, ...L, ...hard, b('account', word('#acct'), tap('#acct', false)), b('save', 'Bring my save', tap('#import', false)), app ? b('app', 'Get the app', tap('#install', false)) : b('forms', 'All forms', () => G.pickForm())),
      el('div', { className: 'oset' }, b('bounties', 'Bounties', tap('#hboard', false)), b('skills', 'Powers', () => G.skills.show()), b('story', 'Story', () => press('hstory'), undefined, true), b('training', 'Dojo training', () => press('drills'), undefined, true), b('shop', 'Weapon shop', () => press('toshop'), undefined, true), b('practice', 'Practice fight', () => press('fight'), undefined, true), ...(getComputedStyle($('wnet')).display === 'none' ? [] : [b('online', 'Play online', () => press('online'), undefined, true)]), b('map', 'World map', () => press('enter', () => $('mini').click()), undefined, true))];
  };

  const D = makeDna(G, { el, tile, row, press, paint: f => paint(f), turn: k => turn(k) }); P.dna = D.page; root.insertBefore(D.corner, say.nextSibling);

  // ---------- the screen itself
  // the pencil stands right behind the name
  const fitName = () => { const s = getComputedStyle(input); ruler.font = `400 ${s.fontSize} Bangers, Impact, sans-serif`; const w = Math.ceil(ruler.measureText(input.value).width + input.value.length * parseFloat(s.fontSize) * 0.02) + 8; input.style.width = `${w}px`; pen.style.left = `min(${w}px, 100% - 26px)`; };
  const head = () => {
    const r = raceOf(K.race), c = r ? r.glow : G.glow, name = G.maker.name; root.style.setProperty('--a', c[0]); root.style.setProperty('--b', c[1]); mark.textContent = r?.mark || MARK[T.element] || ''; if (document.activeElement !== input) input.value = name; input.className = name.length > 12 ? 'longer' : name.length > 8 ? 'long' : ''; fitName(); title.textContent = G.hunt.title; line.textContent = [K.race && hybridName(K.race, K.soul), `${T.element} level ${T.level}`].filter(Boolean).join(', '); coins.lastChild.textContent = A.coins;
  };
  const paint = (fresh = false) => { root.classList.toggle('dna', tab === 'dna'); const y = page.scrollTop, at = document.activeElement?.closest?.('#orpage') ? [...page.querySelectorAll('button')].indexOf(document.activeElement) : -1; page.classList.toggle('calm', !fresh); page.replaceChildren(...P[tab]()); page.scrollTop = fresh ? 0 : y; if (at >= 0) page.querySelectorAll('button')[at]?.focus({ preventScroll: true }); for (const b of tabs.children) if (b.dataset.tab) b.setAttribute('aria-selected', b.dataset.tab === tab); };
  const turn = k => { if (tab === k) return; tab = k; looked = say.textContent = ''; sound.play('dodge'); paint(true); frame(); };
  const out = el('button', { id: 'orout', textContent: '\u00d7', ariaLabel: 'Close' }); tabs.append(...PAGES.map(([k, t]) => { const b = el('button', { textContent: t }); b.dataset.tab = k; b.setAttribute('role', 'tab'); b.onclick = () => turn(k); return b; }), out);
  pen.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 2l6 6L9 21l-7 1 1-7Z"/></svg>'; pen.onclick = () => { input.focus(); input.select(); }; input.onfocus = () => { input.style.width = '100%'; };
  input.onchange = () => { G.maker.rename(input.value); head(); }; input.onblur = () => { input.value = G.maker.name; head(); scrollTo(0, 0); }; input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); }; input.onkeyup = e => e.stopPropagation();
  const frame = () => { G.framing = tab === 'dna' ? 0.31 : 0.27; G.dojo.home(); }, tidy = () => { G.framing = 0; G.dojo.lean(null); G.dojo.home(); };
  const busy = () => !!G.trying || !!G.duel?.on || BUSY.some(c => document.body.classList.contains(c));
  const gone = () => { on = false; D.close(); G.build.paint(); document.body.classList.remove('origins'); G.framing = 0; };
  const leave = () => { if (!on) return; if (from === 'world') return toWorld(gone); gone(); tidy(); };
  out.onclick = () => leave();

  const api = {
    get on() { return on; }, get tab() { return tab; },
    show(page_ = tab, where = '') { if (!G.power) return $('gift').click(); from = where; tab = P[page_] ? page_ : 'dna'; looked = say.textContent = ''; on = true; G.build.begin(); was = busy(); dialog = false; document.body.classList.add('origins'); if (!was) { frame(); if (!hero.transforming) { hero.rest = 'Idle'; hero.play(A.armed ? 'Flourish' : 'Idle'); } } head(); paint(true); sound.play('bigswing'); },
    close: () => leave(),
    // another screen has opened or closed over this one
    step(dt = 0) {
      if (!on) return; if (document.body.classList.contains('world')) return gone(); const b = busy(), d = !!document.querySelector('dialog[open]');
      if (b !== was) { was = b; if (b) { if (G.duel?.on && G.framing) { G.framing = 0; G.dojo.place(); } } else { frame(); head(); paint(true); } } else if (dialog && !d && !b) { head(); paint(); } dialog = d; D.step(dt, tab === 'dna' && !b && !d);
    }, dna: D,
  };
  $('orgo').onclick = () => api.show('dna'); G.build.paint(); return api;
}
