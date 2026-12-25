// Exclusive outfits: worn by those who earned them, and never for sale. This is the list, shared by the game (ninja-creator.js, honors-room.js) and the server (api/online.js).
//   HONORS                  every set: what it takes, its colours, and what belongs to it. `living` is what its moving piece is called. `own` names the pieces nobody else can wear; the rest of `slots` are pieces everybody has
//   setOf(piece)            the set a piece of clothing belongs to, or undefined
//   fit(outfit, has)        the same outfit without anything its wearer has not earned. has(id) says whether they earned a set
//   shownAs(outfit)         the set somebody wears, or null: the living piece says so, or else three of its own pieces
// Two kinds: a deed done once is for good (level, knockouts, titans, crowns, waves, souls). `held` ones last only as long as the place does: the leader of a Gang and
// the best of the world leaderboard. The server checks those with the database, so nobody can wear them by editing a save.
// In an outfit the living piece (regalia.js) is `regal`: { id }, and for held ones what is written on it: { id: 'boss', tag, c1, c2 }, { id: 'ten', place }.
const S = (id, living, name, title, kind, need, glow, colors, own, slots) => ({ id, living, name, title, kind, need, glow, colors, own, slots: { ...own, ...slots }, held: kind === 'boss' || kind === 'place' });
export const HONORS = [
  S('champion', 'Golden dragon', 'World Champion', 'World Champion', 'place', 1, '#ffd23f', ['#17141f', '#c8921e', '#ffd76a'], { head: 'Champion laurels', top: 'Champion war plate', belt: 'World title belt', back: 'Champion cape' }, { arms: 'Layered plate gauntlets', legs: 'Ninja trousers', feet: 'Dragon plate boots' }),
  S('ten', 'Seal of ten', 'World Ten', 'World Ten', 'place', 10, '#8fd8ff', ['#eef1f7', '#1b2a55', '#c3cede'], { top: 'World Ten coat', shoulder: 'World Ten mantle' }, { arms: 'Fingerless gloves', belt: 'Champion belt', legs: 'Slim trousers', feet: 'Knee high armour boots' }),
  S('boss', 'Gang banners', 'Gang Boss', 'Gang Boss', 'boss', 3, '#ffd23f', ['#1a1a22', '#7a1020', '#f0b440'], { face: 'Boss shades', neck: 'Boss gold chains', top: 'Boss coat' }, { shoulder: 'Fur mantle', arms: 'Iron knuckle gloves', belt: 'Double belt', legs: 'Slim trousers', feet: 'Pointed boots' }),
  S('ascended', 'Own sun', 'Ascended', 'Ascended', 'level', 20, '#fff0a0', ['#f7f4ea', '#3f7bff', '#f0b440'], { head: 'Ascended diadem', top: 'Ascended coat', shoulder: 'Ascended blades' }, { arms: 'Gold ring bracers', belt: 'Rope belt', legs: 'Dragon hakama', feet: 'Cloud walkers' }),
  S('reaper', 'Blood moon', 'Night Reaper', 'Night Reaper', 'kos', 500, '#ff2a48', ['#15131c', '#5a0a18', '#b0b6c6'], { head: 'Reaper hood', face: 'Reaper skull', back: 'Reaper cape' }, { top: 'Twin layer war robe', arms: 'Full arm wraps', belt: 'Chain belt', legs: 'Ragged layer skirt', feet: 'Pointed boots' }),
  S('titan', 'Titan hearts', 'Titan Slayer', 'Titan Slayer', 'titans', 4, '#ff7a1f', ['#4a4550', '#2a2630', '#d98a3a'], { top: 'Titan core plate', shoulder: 'Titan crags', arms: 'Titan fists' }, { belt: 'Champion belt', legs: 'Plated trousers', feet: 'Banded greaves' }),
  S('kings', 'Ten crowns', 'King of Kings', 'King of Kings', 'crowns', 10, '#c77bff', ['#3c1466', '#8e1540', '#f0b440'], { head: 'Crown of ten kings', neck: 'Royal chain', back: 'Robe of ten kings' }, { top: 'Royal tabard', arms: 'Gold ring bracers', belt: 'Champion belt', legs: 'Ninja trousers', feet: 'Tall tabi' }),
  S('demon', 'Broken demon', 'Demon Breaker', 'Demon Breaker', 'waves', 15, '#ff4a2a', ['#8e1418', '#17141c', '#f0b440'], { head: 'Oni lord helmet', face: 'Oni lord mask', shoulder: 'Oni lord guards' }, { top: 'Lamellar cuirass', arms: 'Layered plate gauntlets', belt: 'Four panel war belt', legs: 'Ninja trousers', feet: 'Dragon plate boots' }),
  S('soul', 'Captive souls', 'Soul Emperor', 'Soul Emperor', 'souls', 25, '#3ff0d0', ['#10202c', '#0d5a5c', '#bff7ea'], { head: 'Soul flame crown', top: 'Soul emperor robe' }, { arms: 'Wrist wraps', belt: 'Bead belt', legs: 'Hakama', feet: 'Wrapped sandals' }),
];
export const honor = id => HONORS.find(h => h.id === id) || null;
const MINE = new Map(HONORS.flatMap(h => Object.values(h.own).map(n => [n, h]))), INSTEAD = { top: 'Training vest', legs: 'Ninja trousers' };
// what it takes, in a few words
export const TAKES = { level: n => `Training level ${n}`, kos: n => `${n} knockouts`, titans: n => `Beat all ${n} titans`, crowns: n => `Win ${n} race king crowns`, waves: n => `Reach demon wave ${n}`, souls: n => `Eat ${n} souls`, boss: n => `Lead a Gang of ${n}`, place: n => n > 1 ? `World top ${n}` : 'World number 1' };
export const setOf = n => MINE.get(n);
export function fit(o, has) {
  if (!o?.slots || typeof o.slots !== 'object') return o; let out = o; const own = () => { if (out === o) out = { ...o, slots: { ...o.slots } }; return out; };
  if (o.regal && !(honor(o.regal.id) && has(o.regal.id))) delete own().regal;
  for (const [s, q] of Object.entries(o.slots)) { const h = MINE.get(q?.n); if (!h || has(h.id)) continue; if (INSTEAD[s]) own().slots[s] = { ...q, n: INSTEAD[s] }; else delete own().slots[s]; }
  return out;
}
export const shownAs = o => { if (!o?.slots) return null; if (o.regal) return honor(o.regal.id); const n = {}; for (const q of Object.values(o.slots)) { const h = MINE.get(q?.n); if (h && (n[h.id] = (n[h.id] || 0) + 1) >= Math.min(3, Object.keys(h.own).length)) return h; } return null; };
// what is written on the living piece, or '' when somebody sent something else
export const plainRegal = r => { const h = honor(r?.id); if (!h) return null; const o = { id: h.id }; if (h.kind === 'boss') { if (!/^[A-Z0-9]{2,4}$/.test(r.tag) || !/^#[0-9a-f]{6}$/.test(r.c1) || !/^#[0-9a-f]{6}$/.test(r.c2)) return o; Object.assign(o, { tag: r.tag, c1: r.c1, c2: r.c2 }); } if (h.id === 'ten' && Number.isInteger(r.place) && r.place > 0 && r.place <= 10) o.place = r.place; return o; };
// the best place somebody has on any of the four leaderboards, 0 for none. b: the answer of nw_board for them
export const placeIn = b => ['wins', 'best', 'souls', 'waves'].reduce((k, w) => { const n = b?.[w]?.me?.k; return n > 0 && (!k || n < k) ? n : k; }, 0);
export const bossOf = c => c?.mine && Array.isArray(c.members) && c.members.length >= honor('boss').need ? { tag: c.tag, c1: c.c1, c2: c.c2 } : null;
