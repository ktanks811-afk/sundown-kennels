// The recorded hit sounds: which one belongs to which blow. The sounds are in hits.bin, made by tools/sounds/bank.py out of public domain recordings.
//   contact(from, foe, S, guard)   what a blow sounds like: a list of [sound, { gain, rate, room, sub }], or null for energy, which keeps its made up sound
//   dummy(weapon, big)             the same for the straw dummies in the dojo
export const RATE = 32000, FILE = 'hits.bin';
// how many samples each version of a sound has, in the order of the file
export const SIZES = {"punch":[3892,4695,4518,4681,4959,4686],"kick":[5677,6292,5832,5644,6494],"heavy":[10738,11265,9327,9391,9532],"block":[4091,3558,3235,4211,3517],"slice":[6525,6456,6365,6480,6058,6279],"cleave":[11470,9659,9984,9628],"stick":[5975,5488,5504,6281,5934],"club":[10766,9734,10785,9821],"clang":[23043,22958,21649,22726,22954,21466],"wood":[5547,5489,5616,5020],"swing":[8639,8610,8313,5734,8093],"bigswing":[14571,14652,14571,14571],"slash":[6149,6069,6115,6068],"fall":[9323,9349,8863,9494],"straw":[6943,7756,7774,6994,7794],"strawbig":[11710,9745,10950,9655],"strawcut":[6703,6533,6451,6512],"bone":[9896,10542,9475,9909],"gush":[17275,15118,17936],"palm":[4963,4561,5087],"links":[11168,11529,11674]};
// names the rest of the game already uses, that have a recording now
export const REAL = { hit: 'punch', heavy: 'heavy', cut: 'slice', clang: 'clang', swing: 'swing', bigswing: 'bigswing', slash: 'slash', catch: 'palm', chain: 'links', bone: 'bone', gush: 'gush' };
// how much of the arena is heard behind a sound, and how much deep push it gets under it
export const FEEL = { heavy: { room: 0.22, sub: 0.5 }, cleave: { room: 0.22, sub: 0.45 }, club: { room: 0.26, sub: 0.6 }, clang: { room: 0.30 }, bone: { room: 0.25, sub: 0.6 }, strawbig: { room: 0.14, sub: 0.35 }, fall: { room: 0.10, sub: 0.3 }, kick: { room: 0.10, sub: 0.15 }, punch: { room: 0.06 }, slice: { room: 0.08 }, stick: { room: 0.08 }, wood: { room: 0.14 }, block: { room: 0.05 } };

const KICK = /Kick|house|Sweep|Knee|Tornado|Dive|Stomp/, WOOD = /^(staff|chucks)$/, stuff = w => (w.energy ? 'energy' : w.id === 'club' ? 'club' : WOOD.test(w.id) ? 'wood' : 'steel');

export function contact(from, foe, S, guard) {
  if (S.special && !S.metal || S.skill === 'shot' || S.skill === 'special') return null;
  const W = S.metal ? from.weapon : null, thrown = S.metal && !S.skill && !S.special, mine = W && (thrown ? 'steel' : stuff(W)), big = S.heavy || S.final, light = S.dmg < 16 ? 0.75 : 1;
  if (mine === 'energy') return null;
  if (guard) {
    if (!W) return [['block', { gain: big ? 1.35 : light, rate: big ? 0.82 : 1 }], ...(big ? [['kick', { gain: 0.35, rate: 0.9 }]] : [])];
    if (!foe.armed) return [['block', { gain: big ? 1.3 : 1, rate: big ? 0.8 : 0.95 }]];
    const his = stuff(foe.weapon); if (his === 'energy') return null;
    if (mine === 'steel' && his === 'steel') return [['clang', { gain: big ? 1.15 : 0.9, rate: big ? 0.84 : 1 }]];
    return [['wood', { gain: big ? 1.2 : 1, rate: mine === 'club' || his === 'club' ? 0.68 : big ? 0.85 : 1 }], ...(mine === 'steel' || his === 'steel' ? [['clang', { gain: 0.25, rate: 1.2 }]] : [])];
  }
  if (!W) {
    if (S.final) return [['heavy', { gain: 1.1, rate: 0.94 }]];
    if (KICK.test(S.by || '')) return [['kick', { gain: big ? 1.2 : light, rate: big ? 0.92 : 1.06 }]];
    return big ? [['heavy', { gain: 0.95 }]] : [['punch', { gain: light, rate: S.dmg < 24 ? 1.08 : 0.97 }]];
  }
  if (thrown) return [['slice', { gain: 0.7, rate: 1.22 }]];
  if (mine === 'club') return [['club', { gain: big ? 1.1 : 0.9, rate: S.final ? 0.9 : 1 }]];
  if (mine === 'wood') return [['stick', { gain: light, rate: big ? 0.86 : 1 }], ...(big ? [['heavy', { gain: 0.5 }]] : [])];
  return big ? [['cleave', { gain: S.final ? 1.15 : 0.95, rate: W.id === 'great' ? 0.88 : W.id === 'twin' ? 1.12 : 1 }]] : [['slice', { gain: light, rate: { great: 0.8, naginata: 0.94, twin: 1.12, sickle: 1.08 }[W.id] || 1 }]];
}

// two weapons meet in mid swing
export function meeting(a, b) { const L = [stuff(a), stuff(b)]; if (L.includes('energy')) return null; return L[0] === 'steel' && L[1] === 'steel' ? [['clang', { gain: 1.2 }]] : [['wood', { gain: 1.2, rate: L.includes('club') ? 0.7 : 0.95 }], ...(L.includes('steel') ? [['clang', { gain: 0.35, rate: 1.1 }]] : [])]; }

export function dummy(weapon, big) {
  const m = weapon.id === 'fists' ? '' : stuff(weapon); if (m === 'energy') return null;
  if (m === 'steel') return [['strawcut', { gain: big ? 1.25 : 1, rate: weapon.heavy || big ? 0.85 : 1 }], ...(big ? [['strawbig', { gain: 0.6 }]] : [])];
  return [[big ? 'strawbig' : 'straw', {}], ...(m ? [['wood', { gain: big ? 0.9 : 0.65, rate: m === 'club' ? 0.7 : 1 }]] : [])];
}
