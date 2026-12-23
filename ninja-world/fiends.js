// The demons of the waves: a ninja's body under black flesh, with horns, a grin and burning eyes (demon-body.js), in five kinds and five lords.
//   fiend(ninja, name, scene)      dresses it as that demon; any other name makes it an ordinary ninja again
//   ninja.fiend?.step(dt)          every frame, after ninja.update()
//   KINDS[name]                    { stage, c: [glow, second], cloth, hair, arms, weapon }; lord: comes every fifth wave
// Which of them come, and how strong they are, is up to the server: server/waves.js.
import { DemonBody } from './demon-body.js';
export const KINDS = {
  Imp: { stage: 1, c: ['#ff5a2c', '#ffd23f'], cloth: ['#3a1c22', '#6a2a2a', '#8a7a60'], arms: ['fists'] },
  Stalker: { stage: 2, c: ['#b04dff', '#ff7ad9'], cloth: ['#1d1730', '#4a2f6a', '#6a5a80'], arms: ['fists', 'twin'] },
  Ripper: { stage: 2, c: ['#ff1f3d', '#ffb3a0'], cloth: ['#3a0f18', '#7a1c2c', '#c9a98a'], arms: ['sickle', 'katana', 'twin'] },
  Brute: { stage: 3, c: ['#7dff5a', '#f0ff9a'], cloth: ['#22301c', '#4a5a2c', '#8a7a60'], arms: ['club', 'great'] },
  'Gate Warden': { stage: 4, lord: true, c: ['#ff8a1f', '#ffe27a'], cloth: ['#3a2416', '#8a4a1c', '#d9b98a'], arms: ['great'] },
  'Ash Mother': { stage: 5, lord: true, c: ['#d9d0e6', '#ff5a7a'], cloth: ['#2b2a33', '#6a6675', '#d9d0e6'], arms: ['naginata'] },
  'Bone King': { stage: 5, lord: true, c: ['#8fffe0', '#efe4c8'], cloth: ['#28312c', '#5a6a58', '#efe4c8'], arms: ['club'] },
  'Night Eater': { stage: 5, lord: true, c: ['#5a7dff', '#c04dff'], cloth: ['#11142e', '#2a2f7a', '#8a90d0'], arms: ['twin'] },
  'Red Emperor': { stage: 5, lord: true, c: ['#ff1f3d', '#ffd23f'], cloth: ['#5a0a18', '#b3202c', '#ffd23f'], arms: ['naginata', 'great'] },
};
export const paletteOf = K => ({ cloth: K.cloth, hair: ['#0c0a12', K.c[0]], glow: K.c[0] });

export function fiend(n, name, scene) {
  const K = Object.hasOwn(KINDS, name) ? KINDS[name] : null, B = n.fiend; if (!K) { if (B?.name) { B.off(); B.name = ''; } return null; }
  const D = B || (n.fiend = new DemonBody(n, scene)); if (D.name === name) return K; D.name = name; D.dress({ stage: K.stage, souls: K.c, own: K.c[0] }); n.repaint(paletteOf(K));
  D.want = { flesh: 1, maw: K.stage > 1 ? 1 : 0, arms: K.lord ? 1 : 0, eyes: K.lord ? 1 : 0.3, gear: 1 }; D.jump(); D.gape = K.lord ? 0.35 : 0.1; return K;
}
