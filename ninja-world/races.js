// The ten races: bloodlines of the game's own world. A race is a ninja's background, not their looks: skin, hair, face and clothes stay free for everybody.
//   raceOf('kitsora')            story, what somebody born to it already knows (gift), the powers their scroll leans to (likes), how it fights
//   raceForm(id, base)           one race form, described the same way as the 300 element forms in ninja-forms.js, plus `gear` drawn by race-gear.js
// Each race has 30 forms: ten steps (one tail, two tails, ...), each with a plain, a raging and a true version. The last one also exists in light and in dark.
// A race form keeps the element it was awakened from, so its number carries all of that: raceId({ race, rank, element, path }). Numbers above 1000 are race forms.
// The order of RACES is saved progress and goes over the line: only add at the end.
import * as THREE from 'three';
export const RANKS = 30, FIRST = 1000;
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), hsl = (c, h, s, l) => '#' + new THREE.Color(c).offsetHSL(h, s, l).getHexString();
const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// gear(t, m, k, c): t step 1 to 10, m 0 plain 1 raging 2 true, k 0 to 1 over all thirty, c the colours in use
export const RACES = [
  { id: 'kitsora', name: 'Kitsora', beast: 'Fox blood', mark: '狐', art: 'Ninefold Tail Storm', perk: 'Energy comes back faster',
    story: 'Long ago a fox carried the last fire of a dead village in its mouth and gave it to an orphan. That child\u2019s family still grows a tail for every fear they beat.',
    gift: { vanish: 3, shot: 2, 'w:sickle': 2 }, likes: ['Ember', 'Solar', 'Spirit', 'Blossom'], lean: [1, 1.03, 0.98], fx: { bits: 0, move: 0, aura: 0 },
    hair: ['#7a2408', '#ffa53a'], glow: ['#ff7a1f', '#ffe08a'], cloth: ['#40201c', '#ff8a2a', '#fff0cf'], peak: ['#d9b46a', '#fffdf0'],
    steps: ['One Tail', 'Two Tails', 'Three Tails', 'Four Tails', 'Five Tails', 'Six Tails', 'Seven Tails', 'Eight Tails', 'Nine Tails', 'Moonfire Fox'],
    gear: (t, m, k, c) => ({ strands: [{ bone: 'Hips', at: [0, 0.02, -0.11], count: Math.min(9, t), len: 0.95 + 0.055 * t + 0.08 * m, rad: 0.138 - 0.0085 * t + 0.006 * m, kind: 'fluff', fan: Math.min(1.5, 0.22 * t), lift: 0.15 + 0.05 * t, curl: 0.9, wave: 0.42 + 0.18 * m, speed: 2.2 + m, c: [c.fur, c.tip] }],
      ears: { kind: 'fox', size: 0.9 + 0.04 * t, c: [c.fur, c.tip] }, claws: t > 2 ? 0.5 + 0.06 * t : 0, whiskers: true, marks: { kind: 0, k: 0.25 + 0.07 * t }, cloak: t > 3 ? 0.35 + 0.06 * t + 0.12 * m : 0 }) },
  { id: 'onikai', name: 'Onikai', beast: 'Demon blood', mark: '鬼', art: 'Crimson Thorn Garden', perk: 'Every blow heals you a little',
    story: 'Their founder lost a duel with a demon and laughed so hard the demon let him keep half its heart. It still beats in all of them, and it is always hungry.',
    gift: { heavy: 3, charge: 2, 'w:club': 2 }, likes: ['Crimson', 'Void', 'Ember', 'Venom'], lean: [1.05, 1, 0.97], fx: { bits: 4, move: 0, aura: 0 },
    hair: ['#14060a', '#d8143a'], glow: ['#ff1f3d', '#ff9a7a'], cloth: ['#1a0d12', '#a80f2a', '#d9b06a'], peak: ['#f2e6e6', '#ff3355'],
    steps: ['First Mark', 'Red Horn', 'Twin Horn', 'Blood Claw', 'Thorn Heart', 'Hollow Eye', 'Six Fangs', 'Hell Gate', 'Demon Lord', 'King of Night'],
    gear: (t, m, k, c) => ({ horns: { kind: 'oni', pairs: 1 + (t > 6) + (t > 8), single: t === 2, size: 0.55 + 0.085 * t + 0.08 * m, c: [c.bone, c.glow] }, claws: 0.6 + 0.08 * t, marks: { kind: 1, k: 0.18 + 0.10 * t }, skin: { c: mix('#c9515a', '#e9dfe6', t > 7 ? 0.75 : 0), k: Math.min(0.75, 0.10 * t) }, fangs: t > 3,
      strands: t > 4 ? [{ bone: 'Chest', at: [0, 0.10, -0.15], count: 2 * Math.min(4, t - 4), len: 0.9 + 0.07 * t, rad: 0.032, kind: 'thorn', fan: 1.25, lift: 0.75, curl: -0.4, wave: 0.6 + 0.3 * m, speed: 2.8 + m, c: ['#5a0716', c.glow] }] : [], spikes: t > 5 ? { n: 3, size: 0.10 + 0.012 * t, c: c.bone } : null, cloak: t > 6 ? 0.45 + 0.05 * t + 0.1 * m : 0.18 * m, brand: t > 7 }) },
  { id: 'ryuuka', name: 'Ryuuka', beast: 'Dragon blood', mark: '竜', art: 'Skyfang Descent', perk: 'Specials and shots burn hotter',
    story: 'When the last dragon grew too old to fly, she poured her flight into seven children on a mountain. Their grandchildren still dream of wind every single night.',
    gift: { special: 3, guard: 2, 'w:great': 2 }, likes: ['Dragon', 'Ember', 'Tide', 'Gale'], lean: [1.03, 0.98, 1.03], fx: { bits: 1, move: 2, aura: 7 },
    hair: ['#0b4a3a', '#6dffb0'], glow: ['#1fe08a', '#ffe37a'], cloth: ['#0f3530', '#1f9a6a', '#ffd76a'], peak: ['#e0b84a', '#fffbe0'],
    steps: ['Hatchling', 'First Scale', 'Green Horn', 'Storm Tail', 'Broken Sky', 'Wing Bearer', 'River Dragon', 'Cloud Eater', 'Elder Dragon', 'Heaven Serpent'],
    gear: (t, m, k, c) => ({ horns: { kind: 'antler', pairs: 1, size: 0.6 + 0.08 * t, c: [c.tip, c.glow] }, strands: [{ bone: 'Hips', at: [0, 0.0, -0.10], count: 1, len: 0.95 + 0.10 * t, rad: 0.085 + 0.004 * t, kind: 'scale', fan: 0, lift: -0.25, curl: 0.95, wave: 0.7 + 0.2 * m, speed: 1.9 + 0.7 * m, c: [c.fur, c.tip] }], fins: t > 1 ? { size: 0.6 + 0.05 * t, c: [c.fur, c.tip] } : null,
      wings: t > 5 ? { kind: 'dragon', pairs: 1 + (t > 9), span: 0.75 + 0.09 * (t - 5) + 0.1 * m, c: [c.fur, c.tip] } : null, claws: 0.5 + 0.07 * t, marks: { kind: 2, k: 0.2 + 0.09 * t }, cloak: t > 6 ? 0.3 + 0.05 * t : 0, serpent: t > 6 || (t > 3 && m === 2) }) },
  { id: 'tengari', name: 'Tengari', beast: 'Crow blood', mark: '鴉', art: 'Thousand Black Feathers', perk: 'Dodges and teleports cost less',
    story: 'They were thrown from a cliff for telling the truth to a king, and never hit the ground. Tengari keep every secret except the one you most need to hear.',
    gift: { dodge: 3, vanish: 2, 'w:staff': 2 }, likes: ['Gale', 'Void', 'Lunar', 'Storm'], lean: [0.98, 1.06, 0.97], fx: { bits: 2, move: 3, aura: 4 },
    hair: ['#0a0a16', '#6f7cff'], glow: ['#7a6cff', '#d9d4ff'], cloth: ['#12121f', '#3a3490', '#c9c2e8'], peak: ['#e8e6f5', '#b8a8ff'],
    steps: ['Black Down', 'First Feather', 'Wing Bud', 'Night Glider', 'Crow Mask', 'Double Wing', 'Storm Crow', 'Hundred Eyes', 'Six Wings', 'Sky Judge'],
    gear: (t, m, k, c) => ({ wings: { kind: 'crow', pairs: 1 + (t > 5) + (t > 8), span: 0.42 + 0.085 * t + 0.09 * m, c: ['#15131f', c.tip], blades: 7 + Math.min(4, t >> 1) }, mask: t > 4 ? { kind: 'beak', c: ['#17141f', c.tip] } : null, claws: t > 3 ? 0.5 + 0.06 * t : 0, marks: { kind: 3, k: 0.15 + 0.07 * t }, crest: { n: 3 + (t >> 1), size: 0.10 + 0.014 * t, c: ['#15131f', c.tip] }, cloak: t > 7 ? 0.5 + 0.1 * m : 0,
      strands: t > 2 ? [{ bone: 'Hips', at: [0, 0.03, -0.11], count: 3 + 2 * (t > 6), len: 0.45 + 0.05 * t, rad: 0.075, kind: 'feather', fan: 0.55, lift: -0.55, curl: 0.35, wave: 0.18, speed: 2.4, c: ['#15131f', c.tip] }] : [] }) },
  { id: 'volfen', name: 'Volfen', beast: 'Thunder wolf blood', mark: '狼', art: 'Nine Bolt Hunt', perk: 'Faster on their feet and in their fists',
    story: 'A pack that outran lightning and bit it on the way past. No Volfen child is ever named until they have been out alone in a storm and come home laughing.',
    gift: { attack: 3, dodge: 2, 'w:twin': 2 }, likes: ['Storm', 'Frost', 'Lunar', 'Gale'], lean: [1.01, 1.05, 0.96], fx: { bits: 1, move: 4, aura: 1 },
    hair: ['#24406e', '#e8f7ff'], glow: ['#35b8ff', '#f0fbff'], cloth: ['#1b2540', '#3a86d8', '#f2e45a'], peak: ['#ffe45a', '#ffffff'],
    steps: ['Pup', 'Storm Pelt', 'Lone Fang', 'Pack Runner', 'Blue Howl', 'Thunder Mane', 'Lightning Eater', 'Alpha', 'Storm King', 'Sky Wolf'],
    gear: (t, m, k, c) => ({ ears: { kind: 'wolf', size: 0.9 + 0.05 * t, c: [c.fur, c.tip] }, strands: [{ bone: 'Hips', at: [0, 0.03, -0.11], count: 1 + (t > 5) + (t > 8), len: 0.75 + 0.05 * t, rad: 0.115, kind: 'fluff', fan: 0.5, lift: 0.05, curl: 0.55, wave: 0.35 + 0.15 * m, speed: 2.8 + m, c: [c.fur, c.tip] }, { bone: 'Chest', at: [0, 0.24, -0.10], count: 3 + t, len: 0.30 + 0.035 * t, rad: 0.030, kind: 'bolt', fan: 1.35, lift: 0.95, curl: -0.1, wave: 0.3, speed: 6, c: [c.glow, '#ffffff'] }],
      claws: 0.7 + 0.08 * t, fangs: true, marks: { kind: 4, k: 0.2 + 0.08 * t }, ruff: t > 3 ? { size: 0.8 + 0.05 * t, c: [c.fur, c.tip] } : null, cloak: t > 5 ? 0.35 + 0.05 * t : 0, bolts: 1 + t }) },
  { id: 'gorum', name: 'Gorum', beast: 'Titan blood', mark: '岩', art: 'Falling Mountain', perk: 'Shrugs off light hits',
    story: 'The mountains used to walk. The Gorum are what is left of the smallest one, who sat down to wait for a friend and has been patient for nine thousand years.',
    gift: { guard: 3, heavy: 2, 'w:club': 2 }, likes: ['Stone', 'Crystal', 'Solar', 'Frost'], lean: [1.03, 0.94, 1.10], fx: { bits: 4, move: 0, aura: 5 },
    hair: ['#3a2c26', '#ffb45a'], glow: ['#ff9a2e', '#ffe6b0'], cloth: ['#3a332e', '#8a5a34', '#ffb860'], peak: ['#bfe9ff', '#ffffff'],
    steps: ['Pebble Skin', 'Stone Fist', 'Granite Guard', 'Cliff Shoulder', 'Living Boulder', 'Magma Heart', 'Quake Bringer', 'Crystal Spine', 'Walking Mountain', 'World Titan'],
    gear: (t, m, k, c) => ({ rocks: { arms: Math.min(1, 0.45 + 0.07 * t), shoulders: t > 2 ? 0.5 + 0.06 * t : 0, legs: t > 4 ? 0.8 : 0, spine: t > 6 ? 3 + t - 6 : 0, c: ['#6d5a4e', c.glow] }, horns: t > 3 ? { kind: 'ram', pairs: 1, size: 0.6 + 0.06 * t, c: ['#8a7566', c.glow] } : null, marks: { kind: 5, k: 0.25 + 0.085 * t }, skin: { c: '#8a7566', k: Math.min(0.7, 0.09 * t) }, float: 2 + t + m, cloak: t > 5 ? 0.25 + 0.05 * t : 0 }) },
  { id: 'abyssan', name: 'Abyssan', beast: 'Deep sea blood', mark: '海', art: 'Grip of the Abyss', perk: 'Heals while guarding or charging',
    story: 'A drowned city that decided to go on living. The Abyssan came back up after a thousand years to see the stars, and stayed because nobody down there could cook.',
    gift: { charge: 3, special: 2, 'w:naginata': 2 }, likes: ['Tide', 'Frost', 'Venom', 'Spirit'], lean: [0.99, 1, 1.05], fx: { bits: 5, move: 2, aura: 2 },
    hair: ['#0a2a5e', '#4fe3ff'], glow: ['#1fa8ff', '#9ffcff'], cloth: ['#0d2a4e', '#2a7fb8', '#ff9ad0'], peak: ['#ff8ad8', '#e8ffff'],
    steps: ['Wet Hands', 'Two Arms', 'Coral Crown', 'Reef Walker', 'Four Arms', 'Ink Heart', 'Maelstrom', 'Six Arms', 'Eight Arms', 'Drowned God'],
    gear: (t, m, k, c) => ({ strands: [{ bone: 'Chest', at: [0, -0.02, -0.14], count: 2 * Math.min(4, Math.ceil(t / 2.4)), len: 0.95 + 0.075 * t, rad: 0.062, kind: 'arm', fan: 1.45, lift: 0.35, curl: 1.15, wave: 0.8 + 0.25 * m, speed: 1.7 + 0.6 * m, c: [c.fur, c.tip] }], fins: { size: 0.7 + 0.07 * t, c: [c.fur, c.tip], arms: t > 2 }, coral: t > 2 ? { n: 2 + (t >> 2), size: 0.7 + 0.06 * t, c: ['#ff7ab8', c.tip] } : null, marks: { kind: 6, k: 0.2 + 0.08 * t }, skin: { c: '#5fb4d8', k: Math.min(0.6, 0.07 * t) }, cloak: t > 5 ? 0.35 + 0.05 * t : 0 }) },
  { id: 'kumora', name: 'Kumora', beast: 'Spider blood', mark: '蛛', art: 'Silk Execution', perk: 'Their hits drain energy',
    story: 'Weavers who once mended a torn piece of the night sky, and kept the leftover thread. They say every friendship is a string, and they can feel you pulling.',
    gift: { shot: 3, guard: 2, 'w:chucks': 2 }, likes: ['Venom', 'Void', 'Crimson', 'Crystal'], lean: [1.01, 1.02, 0.99], fx: { bits: 1, move: 5, aura: 6 },
    hair: ['#1c0b2a', '#d86aff'], glow: ['#b03cff', '#f2c4ff'], cloth: ['#1d1229', '#6a2a9a', '#8dffb0'], peak: ['#f4f0ff', '#8dffb0'],
    steps: ['First Thread', 'Two Legs', 'Web Singer', 'Four Legs', 'Third Eye', 'Six Legs', 'Silk Widow', 'Eight Legs', 'Night Weaver', 'Mother of Webs'],
    gear: (t, m, k, c) => ({ legs: { count: 2 * Math.min(4, Math.ceil(t / 2)), size: 0.72 + 0.045 * t + 0.05 * m, c: ['#1f1529', c.glow] }, eyes: { n: Math.min(6, t), c: c.tip }, claws: t > 4 ? 0.5 + 0.05 * t : 0, marks: { kind: 7, k: 0.2 + 0.08 * t }, web: t > 2 ? 0.7 + 0.05 * t : 0, cloak: t > 7 ? 0.5 : 0, horns: t > 6 ? { kind: 'spike', pairs: 1, size: 0.6 + 0.06 * t, c: ['#1f1529', c.glow] } : null }) },
  { id: 'novan', name: 'Novan', beast: 'Star blood', mark: '星', art: 'Starfall', perk: 'Hits harder the closer they are to losing',
    story: 'They fell from a star that chose to burn out rather than hide. A Novan heart is a small sun, and it only ever shines its brightest right before the end.',
    gift: { power: 3, attack: 2, 'w:ki': 2 }, likes: ['Solar', 'Lunar', 'Storm', 'Dragon'], lean: [1.03, 1.03, 0.96], fx: { bits: 3, move: 0, aura: 0 },
    hair: ['#c98a00', '#fff6b0'], glow: ['#ffc21f', '#fffbe0'], cloth: ['#1f2450', '#ff7a2a', '#fff2c0'], peak: ['#8fd8ff', '#ffffff'],
    steps: ['Ember Star', 'Golden Rise', 'White Heat', 'Second Sun', 'Red Giant', 'Comet Heart', 'Nova', 'Supernova', 'Blue Star', 'Last Light'],
    gear: (t, m, k, c) => ({ crown: t > 2 ? { n: 5 + t, size: 0.7 + 0.06 * t, c: [c.glow, c.tip] } : null, strands: [{ bone: 'Chest', at: [0, 0.16, -0.14], count: 2 + 2 * (t > 4) + 2 * (t > 7), len: 0.55 + 0.10 * t, rad: 0.05 + 0.003 * t, kind: 'light', fan: 1.0, lift: 0.55, curl: -0.5, wave: 0.45 + 0.2 * m, speed: 4 + 2 * m, c: [c.glow, '#ffffff'] }], stars: 3 + t, marks: { kind: 4, k: 0.15 + 0.08 * t }, cloak: 0.3 + 0.07 * t + 0.1 * m, bolts: t > 5 ? t - 3 : 0 }) },
  { id: 'yureth', name: 'Yureth', beast: 'Ghost blood', mark: '霊', art: 'Court of the Dead', perk: 'Comes back once from a deadly blow',
    story: 'The first Yureth was buried by mistake and was too polite to complain. She made friends down there, and they still come when one of the family calls.',
    gift: { special: 2, vanish: 3, 'w:katana': 2 }, likes: ['Spirit', 'Lunar', 'Void', 'Frost'], lean: [1, 1.01, 1], fx: { bits: 0, move: 4, aura: 6 },
    hair: ['#2a5560', '#e6fff6'], glow: ['#4dffc8', '#eafff8'], cloth: ['#e4ebea', '#2f6e70', '#9a86d8'], peak: ['#b48aff', '#ffffff'],
    steps: ['Cold Breath', 'Grave Light', 'Half Mask', 'Chain Walker', 'Lantern Keeper', 'Pale Hands', 'Soul Eater', 'Death\u2019s Guest', 'Judge of Graves', 'Last Ancestor'],
    gear: (t, m, k, c) => ({ strands: [{ bone: 'Chest', at: [0, 0.18, -0.12], count: 2 + Math.min(6, t), len: 0.55 + 0.07 * t, rad: 0.055, kind: 'wisp', fan: 1.2, lift: 0.95, curl: 0.35, wave: 0.7 + 0.2 * m, speed: 2, c: [c.glow, '#ffffff'] }, ...(t > 3 ? [{ bone: 'Hips', at: [0, 0.05, -0.08], count: 2 + 2 * (t > 7), len: 1.0 + 0.05 * t, rad: 0.026, kind: 'chain', fan: 1.0, lift: -0.35, curl: 0.55, wave: 0.6, speed: 1.6, c: ['#6b7686', c.tip] }] : [])], mask: t > 2 ? { kind: t > 6 ? 'skull' : 'half', c: ['#f2f0ea', c.glow] } : null, hands: t > 5 ? 2 + 2 * (t > 8) : 0, lamps: 2 + (t >> 1), marks: { kind: 6, k: 0.15 + 0.08 * t }, skin: { c: '#bfe4e0', k: Math.min(0.75, 0.09 * t) }, cloak: 0.25 + 0.06 * t }) },
];
export const raceOf = id => RACES.find(r => r.id === id) || null, raceAt = i => RACES[i] || null;
const MOODS = ['', 'Raging ', 'True '], HAIRS = ['PowerUp', 'Wild', 'Swept', 'Mane', 'Flame', 'Crown'];
export const formName = (race, rank, path = 0) => { const R = typeof race === 'string' ? raceOf(race) : race, t = Math.floor((rank - 1) / 3); return (rank === RANKS && path ? ['', 'Radiant ', 'Eclipse '][path] : MOODS[(rank - 1) % 3]) + R.steps[t]; };

// el: element number 0 to 14, path: 0 none, 1 light, 2 dark
// line: 0 the old race, 1 to 12 one of the new ones that descend from it, from 13 on one that a player made (clans.js)
export const raceId = ({ race, rank, el, path = 0, line = 0 }) => FIRST + line * SPAN + ((el * 3 + path) * RACES_MAX + race) * RANKS + rank - 1;
const RACES_MAX = 10, SPAN = 45 * RACES_MAX * RANKS;
export const readId = id => { const all = id - FIRST, line = Math.floor(all / SPAN), n = all % SPAN, rank = n % RANKS + 1, a = Math.floor(n / RANKS), race = a % RACES_MAX, b = Math.floor(a / RACES_MAX); return { rank, race, path: b % 3, el: Math.floor(b / 3), line }; };
export const isRaceId = id => Number.isInteger(id) && id >= FIRST && id < FIRST + 46670 * SPAN && !!RACES[readId(id).race];

const PATHS = [null, { hair: ['#e0a83a', '#fffdf2'], glow: ['#ffc640', '#fff3c4'], cloth: ['#cfc6b4', '#d99a1e', '#fff0b8'] }, { hair: ['#050308', '#7a0f2a'], glow: ['#c8102e', '#5a1a8a'], cloth: ['#0b0810', '#3a0a18', '#8a6a7a'] }];
// base: the first form of the element, for its colours
export function raceForm(id, base) {
  const { rank, race, path, el } = readId(id), R = RACES[race], t = Math.floor((rank - 1) / 3) + 1, m = (rank - 1) % 3, k = (rank - 1) / (RANKS - 1), r = random(race * 977 + rank * 7919), last = rank === RANKS && path, P = last ? PATHS[path] : null;
  // the race sets the colours, its last steps drift to its peak, and the element it was awakened from burns at the edges
  const up = Math.max(0, (t - 7) / 3) ** 1.4, shade = c => m === 1 ? hsl(c, -0.012, 0.04, -0.035) : m === 2 ? hsl(c, 0.008, 0, 0.045) : c, hair = P ? P.hair : [mix(R.hair[0], R.peak[0], up * 0.8), mix(R.hair[1], R.peak[1], up)].map(shade);
  const glow = P ? P.glow : [mix(shade(R.glow[0]), base.glow[0], 0.22), mix(shade(R.glow[1]), base.glow[0], 0.34)], cloth = P ? P.cloth : R.cloth.map((c, i) => shade(i === 2 ? mix(c, base.glow[1], 0.25) : mix(c, base.cloth[i], 0.12)));
  const c = { fur: P ? P.hair[path === 1 ? 1 : 0] : mix(mix(R.hair[1], R.hair[0], 0.12), R.peak[1], up * 0.8), tip: P ? P.glow[0] : mix(R.glow[1], base.glow[1], 0.4), glow: glow[0], bone: path === 2 && last ? '#2a2228' : '#f2e6d0' }, g = R.gear(t, m, k, c);
  if (last) Object.assign(g, { cloak: 1, giant: 1 });
  const main = HAIRS[(race * 2 + t) % 6], second = HAIRS[(race * 2 + t + 1 + m) % 6];
  return {
    level: id, race: R.id, rank, step: t, mood: m, path, element: base.element, sig: R.id, name: formName(R, rank, path), phases: [`Gather${(rank * 3 + race) % 10}`, `Strain_${R.id}`, `Burst${(rank + race * 3) % 10}`, `Finish_${R.id}`], pace: 1 + 0.06 * m,
    // on top of what the ninja's own level gives
    boost: { power: +((1.07 + 0.17 * k + (last ? 0.03 : 0)) * R.lean[0]).toFixed(3), speed: +((1.02 + 0.06 * k) * R.lean[1]).toFixed(3), tough: +((1.04 + 0.13 * k + (last ? 0.03 : 0)) * R.lean[2]).toFixed(3), drain: +(1.35 + 0.35 * k).toFixed(2) }, stats: base.stats,
    hair, glow, cloth, hairShape: { [main]: 0.55 + 0.45 * k, [second]: 0.15 * (m + 1) },
    aura: { kind: last ? (path === 1 ? 0 : 6) : t % 4 === 3 ? (R.fx.aura + 2) % 8 : R.fx.aura, width: 0.9 + 0.35 * k + 0.1 * m, height: 0.95 + 0.35 * k + 0.08 * m, speed: 0.9 + 0.35 * m, detail: 0.8 + 0.6 * r(), twist: (r() - 0.5) * 3, layers: 1 + (t > 3) + (t > 8), strength: 0.55 + 0.30 * k },
    bits: { shape: R.fx.bits, move: m === 2 ? 1 : R.fx.move, count: Math.round(45 + 70 * k + 10 * m), size: 0.7 + 0.5 * r(), speed: 0.8 + 0.5 * m }, bolts: g.bolts || (m === 1 && t > 4 ? 2 : 0),
    sigil: { sides: 3 + (race * 2 + t) % 9, step: 1 + (t % 3), rings: 1 + (t % 4), spin: (rank % 2 ? 1 : -1) * (0.4 + 0.3 * m), size: 1.1 + 0.6 * k }, burst: [(race + t) % 6, (race + t + 1 + m) % 6],
    halo: last ? { kind: path === 1 ? 1 : 3, size: 0.42, spikes: 14, behind: true } : m === 2 && t > 4 ? { kind: (race + t) % 5, size: 0.28 + 0.012 * t, spikes: 6 + t, behind: true } : null,
    wings: last && !g.wings ? { kind: path === 1 ? 'feather' : 'dragon', pairs: 2, span: 1.25, blades: 6 } : null, horns: null, orbit: g.stars ? { kind: 'star', count: g.stars, radius: 0.78, tilt: 0.28, speed: 1.5, size: 0.9 } : g.lamps ? { kind: 'sphere', count: g.lamps, radius: 0.85, tilt: -0.12, speed: 0.7, size: 1.2 } : g.float ? { kind: 'cube', count: g.float, radius: 0.88, tilt: 0.10, speed: 0.6, size: 1.35 } : null, serpent: g.serpent ? { length: 40 + t, loops: 1.4 + 0.08 * t } : null, gear: { giant: t > 7 ? 0.45 + 0.09 * (t - 7) + 0.06 * m : 0, ...g },
  };
}

// The races of the named rivals. Somebody who is not here gets one by their name, so new rivals always have one.
const KNOWN = { Kaji: 'kitsora', Raika: 'volfen', 'Minato Reef': 'abyssan', Yukio: 'yureth', Hayate: 'tengari', Ganto: 'gorum', Dokumi: 'kumora', Hanae: 'kitsora', Tsukiyo: 'volfen', Asahi: 'novan', Kuro: 'tengari', Shardis: 'gorum', Akane: 'onikai', Reiko: 'yureth', Ryugan: 'ryuuka' };
export const rivalRace = name => KNOWN[name] || RACES[[...String(name || 'Rival')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % RACES.length].id;
// The race form a fighter awakens into, or 0. level: their element form 1 to 300
export const awakened = ({ race, rank, level, path = 0, line = 0 }) => { const i = RACES.findIndex(r => r.id === race); return i < 0 || !(rank >= 1) ? 0 : raceId({ race: i, rank: Math.min(RANKS, Math.round(rank)), el: Math.floor((Math.min(300, Math.max(1, level)) - 1) / 20), path: rank >= RANKS ? path : 0, line: line || 0 }); };
