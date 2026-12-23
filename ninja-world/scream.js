// The yell of a ninja powering up: it begins in the throat, opens up while the body strains, breaks out with the form and dies away.
//   sound.yell(ninja, stage, form)   stages: gather, strain, burst, finish, done, down (from onStage), charge while gathering energy, beast and turn for the giant beast
//   sound.yell(ninja, '')            the breath runs out now;  sound.hush() everybody at once
// The voices are real yells out of the public domain, stretched by tools/sounds/screams.py; its head says how to add a new one. ninja.voice picks a fighter's voice.
export const FILE = 'screams.bin';
// how many samples each voice has, in the order of the file
export const VOICES = {"man": 79394, "rough": 79338, "young": 73252, "woman": 79508, "fierce": 79308};
// The player's own voice. Set it to a new recording's name and it is used everywhere, repitched for every race and form
export const PLAYER = { take: 'man', pitch: 1 };
// Everybody else gets one of these by name, so Kaji always sounds like Kaji
const CAST = [['rough', 0.92], ['young', 1.08], ['woman', 1], ['rough', 0.78], ['fierce', 0.94], ['man', 1.12], ['young', 0.9], ['woman', 1.14], ['man', 0.82], ['fierce', 1.08]];
// What the blood does to a voice. pitch: higher or deeper, rough: 0 clean to 1 growling, under: a second voice below it, wide: two throats slightly apart, air: breath
const BLOOD = {
  kitsora: { pitch: 1.14, rough: 0.35, under: 0.1, wide: 0, air: 0.10 }, onikai: { pitch: 0.80, rough: 0.95, under: 0.65, wide: 0.3, air: 0.05 }, ryuuka: { pitch: 0.74, rough: 0.7, under: 0.8, wide: 0.2, air: 0.25 }, tengari: { pitch: 1.24, rough: 0.55, under: 0, wide: 0.45, air: 0.15 }, volfen: { pitch: 0.90, rough: 0.8, under: 0.35, wide: 0, air: 0.10 },
  abyssan: { pitch: 0.82, rough: 0.35, under: 0.5, wide: 0.7, air: 0.30 }, gorum: { pitch: 0.64, rough: 0.75, under: 0.7, wide: 0, air: 0.05 }, novan: { pitch: 1.08, rough: 0.2, under: 0.3, wide: 0.9, air: 0.05 }, yureth: { pitch: 0.96, rough: 0.15, under: 0.4, wide: 1, air: 0.60 }, kumora: { pitch: 1.05, rough: 0.7, under: 0.45, wide: 0.6, air: 0.35 },
};
const seedOf = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 9973; };
// a fighter in a form: which take, how high, how rough and how big, all fixed for that fighter and that form
export function voiceOf(ninja, form, player) {
  const [take, own] = player ? [PLAYER.take, PLAYER.pitch] : CAST[seedOf(ninja?.voice || 'Kaji') % CAST.length], B = BLOOD[form?.race] || { pitch: 1, rough: 0.15, under: 0, wide: 0, air: 0.05 }, rank = Math.min(30, form?.rank || 1), k = (form?.race ? 0.45 : 0) + rank / 30 * (form?.race ? 0.55 : 0.5), odd = (seedOf(form ? form.name : take) % 100) / 100 - 0.5;
  return { take: take in VOICES ? take : 'man', pitch: own * B.pitch * (1 + 0.14 * odd), rough: Math.min(1, B.rough + 0.35 * k), under: B.under * (0.5 + 0.5 * k), wide: B.wide, air: B.air, size: k };
}
export { BLOOD };
