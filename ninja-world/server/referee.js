// The referee of a duel online. Each phone still decides what its own ninja feels, because only it knows without delay whether a blow landed or was dodged.
// The referee follows both sides and does not let a phone get away with what cannot be:
//   health goes down with every blow and comes back only as fast as healing can; a phone that says more is not believed
//   the attacker's phone tells what it saw land. A phone that takes next to nothing of all that is refusing to get hurt
//   nobody strikes faster than a ninja can
//   whoever has no health left has lost, also when their phone does not say so
//   const side = newSide(now); state(side, s, now) => { hp, down }   s is the row of the phone (ninja-fight.js, state()), corrected in place
//   claim(side, other, dmg, now) => true when `side` has refused too much of what `other` landed
export const FULL = 1000;
// MEND: healing at once, and per second after that. OWED: how much of the blows seen may go missing. PART: how much of a blow seen has to arrive; the rest is what the line's delay makes of it
export const RULES = { mend: 450, mendRate: 60, owed: 500, part: 0.5, forgive: 6, blows: 9, blowRate: 7, landed: 700, landRate: 170, down: 1500 };
const CALM = /^(Hurt|Stagger|Guard|Knock|Launch|Juggle|GetUp|Idle|Run|Walk|Fly|Dash|Slip|Hop|Vanish|Appear|PowerUp|Win_|Eat)/;
const fill = (b, max, rate, now) => { b.n = Math.min(max, b.n + (now - b.at) / 1000 * rate); b.at = now; return b; };

export const newSide = now => ({ hp: FULL, mend: { n: RULES.mend, at: now }, blows: { n: RULES.blows, at: now }, landed: { n: RULES.landed, at: now }, owed: 0, owedAt: now, zero: 0, count: -1, move: 'Idle', safe: false, seen: 0, hidden: 0, lifted: 0, most: 0 });

export function state(side, s, now) {
  const said = Number.isFinite(s[0]) ? Math.min(FULL, Math.max(0, s[0])) : side.hp, mend = fill(side.mend, RULES.mend, RULES.mendRate, now);
  if (said > side.hp) { const got = Math.min(said - side.hp, mend.n); mend.n -= got; side.lifted += said - side.hp - got; side.hp += got; } else { side.owed = Math.max(-RULES.owed / 2, side.owed - (side.hp - said)); side.hp = said; }
  s[0] = Math.round(side.hp * 10) / 10;
  // a new move, unless they come faster than anybody can strike: then the other phone keeps seeing the last one
  if (s[5] !== side.count) { const b = fill(side.blows, RULES.blows, RULES.blowRate, now); if (CALM.test(String(s[6]))) { side.count = s[5]; side.move = s[6]; } else if (b.n >= 1) { b.n--; side.count = s[5]; side.move = s[6]; } else { s[5] = side.count; s[6] = side.move; } }
  // out of reach is a moment, not a way to fight
  side.seen++; side.safe = !!(s[9] & 3); if (side.safe) side.hidden++;
  if (side.hp > 0) side.zero = 0; else side.zero ||= now; return { hp: side.hp, down: side.zero > 0 && now - side.zero > RULES.down };
}

export function claim(side, other, dmg, now) {
  if (!Number.isFinite(dmg) || dmg <= 0) return false; const can = fill(other.landed, RULES.landed, RULES.landRate, now), n = Math.min(dmg, can.n); can.n -= n;
  if (side.safe && side.hidden < 0.5 * side.seen) return false;
  side.owed = Math.max(Math.min(0, side.owed), side.owed - (now - side.owedAt) / 1000 * RULES.forgive); side.owedAt = now;
  side.owed += n * RULES.part; side.most = Math.max(side.most, side.owed); return side.owed > RULES.owed;
}
