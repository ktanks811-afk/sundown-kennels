// Rare mixes: three bloods that wake something when they meet in one body. The game never says which three.
//   rareOf(strain)          the mix that is awake in this blood, or null. When there are several, the one whose three bloods are the biggest; at a tie the one the last soul belongs to
//   foundIn(strain)         every mix this blood holds, awake or asleep
//   RARES                   { id, name, mark, need: three races, glow: two colours, hair, move: the name of its own special }
// A mix is worked out from the strain alone, so it needs no save and no word on the line. The body of each is in rare-gear.js, its special in rare-art.js, and soul.js puts both on a form.
export const RARES = [
  { id: 'eclipse', name: 'Eclipse', mark: '\u8755', need: ['tengari', 'novan', 'yureth'], glow: ['#ffb02e', '#6a3dff'], hair: ['#0b0712', '#ffcf5a'], aura: 6, move: 'Last Eclipse' },
  { id: 'maw', name: 'Leviathan', mark: '\u9be8', need: ['abyssan', 'ryuuka', 'kumora'], glow: ['#18e0d0', '#7a5cff'], hair: ['#062a3a', '#6bffe8'], aura: 7, move: 'World Swallower' },
  { id: 'gate', name: 'Cerberus', mark: '\u7344', need: ['volfen', 'onikai', 'kitsora'], glow: ['#ff4a1c', '#ffd23f'], hair: ['#1c0808', '#ff7a2e'], aura: 0, move: 'Three Gates' },
  { id: 'titan', name: 'Titanheart', mark: '\u5de8', need: ['gorum', 'novan', 'ryuuka'], glow: ['#ff8a1e', '#8dffb0'], hair: ['#2a2420', '#ffb35c'], aura: 3, move: 'Falling Moon' },
  { id: 'doll', name: 'Marionette', mark: '\u64cd', need: ['kumora', 'yureth', 'kitsora'], glow: ['#ff4fb4', '#c8fff0'], hair: ['#f4eef6', '#ff8ad0'], aura: 4, move: 'Final Performance' },
  { id: 'storm', name: 'Stormcrown', mark: '\u5d50', need: ['volfen', 'tengari', 'abyssan'], glow: ['#4aa8ff', '#e8f6ff'], hair: ['#10204a', '#bfe6ff'], aura: 1, move: 'Eye of the Storm' },
  { id: 'moon', name: 'Bloodmoon', mark: '\u5203', need: ['onikai', 'yureth', 'gorum'], glow: ['#ff1f45', '#ffd9c8'], hair: ['#16060c', '#ff4a5e'], aura: 6, move: 'Red Harvest' },
  { id: 'zero', name: 'Paradox', mark: '\u96f6', need: ['novan', 'kumora', 'volfen'], glow: ['#e6d8ff', '#3df0ff'], hair: ['#20183a', '#ffffff'], aura: 5, move: 'Zero Hour' },
];
export const rareBy = id => RARES.find(r => r.id === id);
export const foundIn = s => s?.list ? RARES.filter(r => r.need.every(q => s.list.some(o => o.race === q))) : [];
export function rareOf(s) {
  const size = r => s.list.reduce((n, o) => n + (r.need.includes(o.race) ? o.n : 0), 0) + (r.need.includes(s.last) ? 0.5 : 0); let best = null, top = 0; for (const r of foundIn(s)) { const n = size(r); if (n > top) { top = n; best = r; } } return best;
}
