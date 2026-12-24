// The 150 great powers: ten giant attacks (arts.js) in fifteen elements. Only names and numbers, so that anything may read them.
//   ARTLIST[n]                  { id: 'j0' to 'j149', n, el, way, name, cost, cool, at, dmg, icon }
//   artOf('j12')                the same by id
//   artOf('m1893')              two of them fused into one: 150 * first + second, 22,350 in all. It has the same fields, and mix: [first, second]
const WAYS = [
  ['array', 'A hundred blades hang in the air, then all fly at once', 34, 11, 'M4 1l2 10H2Zm8 0 2 14h-4Zm8 0 2 10h-4ZM1 13h6v2H1Zm16 0h6v2h-6ZM9 17h6v2H9Zm2 3h2v4h-2Z'],
  ['swarm', 'A swarm closes in from every side and bursts', 34, 11, 'M12 7c2-6 10-7 11-3s-3 8-9 9c5 1 7 5 4 8s-6-2-6-6c0 4-3 9-6 6s-1-7 4-8C4 12 0 8 1 4s9-3 11 3Z'],
  ['fist', 'A colossal fist comes out of the ground', 36, 12, 'M4 9V5a2 2 0 0 1 4 0V3a2 2 0 0 1 4 0v0a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v9c0 4-3 6-4 6v4H8v-4c-3-2-6-5-6-9a2 2 0 0 1 2-2Z'],
  ['tree', 'A tree the size of a house erupts under their feet', 38, 12, 'M10 23c1-3 1-5 0-7-4 1-8-1-8-5 0-3 2-4 3-5C6 2 9 1 12 1s6 1 7 5c1 1 3 2 3 5 0 4-4 6-8 5-1 2-1 4 0 7Z'],
  ['drums', 'War drums circle them, and every beat hits', 40, 13, 'M12 3c6 0 11 2 11 5v8c0 3-5 5-11 5S1 19 1 16V8c0-3 5-5 11-5Zm0 2C7 5 3 7 3 8s4 3 9 3 9-2 9-3-4-3-9-3Z'],
  ['mirror', 'The air around them freezes into glass and breaks', 42, 14, 'M3 1h18v22H3Zm2 2v7l5 2-1-5 4 6 2-9H5Zm12 0-1 9 3-2V3ZM5 13v8h5l1-6Zm9 0-1 8h6v-7Z'],
  ['clock', 'A giant clock counts them down and leaves them slow', 44, 15, 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm0 2a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-1 2h2v6l5 4-1 2-6-5Z'],
  ['sword', 'One sword as tall as a tower falls from the sky', 46, 16, 'M12 24 8 15V6H4V3h6V0h4v3h6v3h-4v9Z'],
  ['moon', 'A whole planet comes down on them', 50, 18, 'M12 4a8 8 0 0 1 8 6c3 0 4 1 4 2s-3 3-5 4a8 8 0 0 1-14 0c-3 1-5 1-5 0s1-3 4-5a8 8 0 0 1 8-7ZM5 13c5 2 10 0 14-3l-1-1c-4 3-9 4-13 3Z'],
  ['hole', 'Everything falls into a black hole', 55, 20, 'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM1 12C2 5 8 1 14 2 8 3 4 7 4 12Zm22 0c-1 7-7 11-13 10 6-1 10-5 10-10Z'],
];
const NAMES = {
  Ember: 'Thousand Torches,Cinder Moths,Furnace Fist,Burning Orchard,War Drums of Ash,Heat Mirage,Last Candle,Sunforged Blade,Falling Ember,Black Furnace',
  Storm: 'Hundred Bolts,Spark Locusts,Fist of Thunder,Lightning Tree,Choir of Thunder,Broken Sky,Storm Hour,Rod of Heaven,Static Moon,Eye of the Storm',
  Tide: 'Rain of Harpoons,Koi Migration,Kraken Knuckle,Drowned Forest,Deep Sea Drums,Still Water,High Tide Hour,Abyss Trident,Moon That Pulls,Whirlpool Heart',
  Frost: 'Icicle Legion,Snow Moths,Glacier Fist,Frozen Pine,Winter March,Black Ice,Frozen Second,First Snow Blade,Hailstone World,Cold Vacuum',
  Gale: 'Razor Flock,Paper Cranes,Typhoon Fist,Windblown Willow,Cloud Drums,Silent Air,Weathervane,Skycutter,Runaway Moon,Hungry Cyclone',
  Stone: 'Spear Quarry,Gravel Hornets,Fist of the Mountain,Petrified Oak,Earthquake Parade,Shattered Canyon,Fossil Time,Buried King,Boulder World,Sinkhole',
  Venom: 'Needle Nest,Plague Wasps,Toad King Fist,Nightshade Tree,Viper Rattle,Toxic Reflection,Slow Poison,Basilisk Fang,Sick Moon,Acid Abyss',
  Blossom: 'Thorn Volley,Petal Butterflies,Gardener Fist,Thousand Year Cherry,Spring Festival,Glass Garden,Four Seasons,Rose Guillotine,Flower Moon,Devouring Bloom',
  Lunar: 'Crescent Rain,Moon Moths,Midnight Fist,Silver Birch,Drums at Midnight,Moonlit Mirror,Thirteenth Hour,Crescent Executioner,Second Moon,New Moon',
  Solar: 'Dawn Lances,Sun Scarabs,Noon Fist,Golden Bough,Daybreak Drums,Blinding Glass,High Noon,Pillar of Dawn,Star That Fell,Dead Sun',
  Void: 'Unseen Blades,Shadow Moths,Hand From Nowhere,Hollow Tree,Heartbeat of Nothing,Torn Reality,Stopped Heart,Sword of Absence,Dark Planet,Event Horizon',
  Crystal: 'Prism Barrage,Glass Butterflies,Diamond Fist,Crystal Canopy,Chandelier Song,Hall of Mirrors,Quartz Hour,Diamond Verdict,Geode World,Prism Collapse',
  Crimson: 'Blood Needles,Red Butterflies,Butcher Fist,Vein Tree,Pulse of War,Red Mirror,Bleeding Hour,Executioner Oath,Blood Moon,Heart Eater',
  Spirit: 'Ghost Arsenal,Lantern Souls,Fist of Ancestors,Graveyard Willow,Funeral Drums,The Other Side,Borrowed Time,Sword of the Departed,Ghost Moon,Gate of No Return',
  Dragon: 'Thousand Fangs,Wyrmling Flight,Dragon King Fist,Dragonbone Tree,Drums of the Roar,Eye of the Dragon,Ancient Hour,First Dragon Tooth,World Egg,Throat of the Dragon',
};
export const ARTELS = Object.keys(NAMES);
// what the element leaves on whoever is hit: read by leave() in arts.js
export const AFTER = { Ember: 'Sets them on fire', Storm: 'Shocks them stiff', Tide: 'Washes energy to you', Frost: 'Slows them down', Gale: 'You can strike again at once', Stone: 'Breaks their guard', Venom: 'Poisons them', Blossom: 'Heals you', Lunar: 'Hits harder on the last blow', Solar: 'Burns bright', Void: 'Eats their energy', Crystal: 'Cuts a second time', Crimson: 'Drinks their health', Spirit: 'A ghost strikes again', Dragon: 'Burns and hits harder' };
export const ARTLIST = ARTELS.flatMap((el, e) => NAMES[el].split(',').map((name, way) => { const [key, text, cost, cool, icon] = WAYS[way]; return { id: `j${e * 10 + way}`, n: e * 10 + way, el, way, key, name, text, cost, cool, icon, at: 1 + way * 2, dmg: 145 + way * 10, need: 10, now: () => text, 3: text, 5: AFTER[el] }; }));
export const artOf = id => typeof id !== 'string' ? undefined : /^j\d+$/.test(id) ? ARTLIST[+id.slice(1)] : /^m\d{1,5}$/.test(id) ? mixed(id) : undefined;

// ---------- two of them fused. The first one starts, the second grows out of it
const COUNT = ARTLIST.length, mixes = {}, last = s => s.split(' ').at(-1), first = s => s.split(' ').find(w => !/^(the|of|from)$/i.test(w));
// an icon drawn smaller and somewhere else: only what is written in capitals knows where it stands
const small = (d, k, x, y) => d.replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, c, t) => { const n = (t.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number), abs = c !== c.toLowerCase(), C = c.toUpperCase(); return c + n.map((v, i) => { if (C === 'A') { const j = i % 7; return j > 1 && j < 5 ? v : +(v * k + (abs && j > 4 ? j === 5 ? x : y : 0)).toFixed(2); } return +(v * k + (!abs ? 0 : C === 'H' ? x : C === 'V' ? y : i % 2 ? y : x)).toFixed(2); }).join(' '); });
export const mixId = (a, b) => { const x = artOf(a), y = artOf(b); return x && y && !x.mix && !y.mix && x !== y ? `m${x.n * COUNT + y.n}` : ''; };
// a name for it until the player gives one; another turn gives another
export const mixName = (a, b, turn = 0) => { const x = `${first(a.name)} ${last(b.name)}`, y = `${a.el} ${last(b.name)}`, long = / (of|that|from|at) /i.test(a.name + b.name), L = [long ? y : x, long ? x : y, `${first(b.name)} ${last(a.name)}`, `${b.el} ${last(a.name)}`, `${first(a.name)} ${first(b.name)}`].filter((s, i, A) => new Set(s.split(' ')).size === 2 && A.indexOf(s) === i); return L[turn % L.length] || `${a.el} ${b.el}`; };
function mixed(id) {
  if (mixes[id]) return mixes[id]; const n = +id.slice(1), a = ARTLIST[Math.floor(n / COUNT)], b = ARTLIST[n % COUNT]; if (!a || a === b || id !== `m${n}`) return undefined;
  const text = `${a.text}. Then, out of it: ${b.text[0].toLowerCase()}${b.text.slice(1)}`;
  return mixes[id] = { id, n, mix: [a, b], el: a.el, way: Math.max(a.way, b.way), key: a.key, name: mixName(a, b), text, cost: Math.min(75, Math.round((a.cost + b.cost) * 0.62)), cool: Math.max(a.cool, b.cool) + 5, icon: small(a.icon, 0.6, 0, 0) + small(b.icon, 0.6, 9.6, 9.6), at: Math.max(a.at, b.at), dmg: Math.round((a.dmg + b.dmg) * 0.66), need: 10, now: () => text, 3: AFTER[a.el], 5: AFTER[b.el] };
}
export const WAYKEYS = WAYS.map(w => w[0]);
