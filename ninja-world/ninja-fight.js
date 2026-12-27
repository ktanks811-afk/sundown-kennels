// A one-on-one fight between two loaded fighters: movement, hits, guarding, health, energy, forms and a computer opponent.
//   const fight = new Fight({ hero, rival, fx, sound, onEvent });
//   fight.start({ level: 42, difficulty: 1 });      // the form the hero powers up into; 0 easy, 1 normal, 2 hard
//   fight.press('attack');                          // attack heavy shot dodge vanish special power, and ult, the self-made ultimate (ult-fight.js)
//   fight.update(dt, { move: Vector3, guard: bool, charge: bool });   // move is a world direction, length 0 to 1
//   fight.start({ ..., free });     // all over the map, see roam.js
//   fight.start({ ..., net: { stats, send(kind, state) } });      // against another player: `rival` follows what their phone reports
//   fight.hear(state);  fight.thrown('stagger');  fight.finish(won)   // what arrives from it, and who won
// Online, each phone decides what happens to its own ninja: the other one's hits are played here and land here. So both see their own guard
// and dodge at once, and a blow that seemed to land over there only counts when that phone agrees.
// start({ ranks, rivalRanks }) says how practised each one is: { attack: 1 to 5, ... }, see skills.js. Practice is reported as onEvent('skill', hero, { k, n }).
// start({ kins: [mine, theirs] }) gives each their race, see race-fight.js. Powering up again in a form awakens the race form on top of it.
// start({ build }) gives the player the attributes they chose, see build.js. net.build is the other player's.
// start({ team }) makes it two against two, see team.js: then fight.hero and fight.rival are whoever is in the ring right now, and fight.player stays the player's own ninja.
// start({ bonds: [mine, theirs] }) says which weapon each is bound to, { id, stage }, see bond.js. What every weapon can do on its own is there too.
// fight.hero and fight.rival hold hp, energy (0 to 1), form and combo for drawing the bars.
import { Gang } from './gang.js';
import { Team, TEAM_HP } from './team.js';
import { GAIN } from './forge.js';
import { meet as touch, swept } from './hitbox.js';
import * as THREE from 'three';
import { FORMS, formOf } from './ninja-forms.js';
import { isRaceId, raceOf, awakened } from './races.js';
import { CLAWS } from './demon-moves.js';
import { AWAKEN, blood, nextForm, cheaper, rested, meet, landed, survives, live, burst, cleanKin } from './race-fight.js';
import { trick } from './race-tricks.js';
import { ARTS, FAR, throwTool, cutMark, clash } from './ninja-armfx.js';
import { puff } from './ninja-tricks.js';
import { winMove, cheer, WIN } from './poses.js';
import { trickReset, note, trickPress, trickStart, trickStrike, trickTick, ward, spar } from './form-fight.js';
import * as T from './ninja-techs.js';
import { BLOWS, teachCombo, comboNext, comboPress, comboStart, inChain, isFinal, aloft } from './combo.js';
import { Sky } from './sky.js';
import { FINAL } from './final.js';
import { makeFinals } from './final-fight.js';
import { contact } from './hits.js';
import { bondReset, sharpen, through, struck, bondLive, bondHear, ready, reachOf, tie, AWAKE } from './bond.js';
import { meets } from './blade-lock.js';
import { clanReset } from './clans.js';
import { readBuild, hit as built, cheaper as thrift, live as thrive } from './build.js';

export const HP = 1000, COST = { shot: 7, vanish: 14, special: 45, power: 35, dodge: 0 }, ARENA = 8.5;
// damage, how the target reacts, reach from chest to chest, and energy gained
const STRIKES = {
  Jab: { dmg: 20, react: 'HurtA', reach: 1.45, freeze: 0.045 }, Cross: { dmg: 26, react: 'HurtB', reach: 1.5, freeze: 0.05 }, Hook: { dmg: 30, react: 'HurtA', reach: 1.45, freeze: 0.06 }, Uppercut: { dmg: 38, react: 'HurtUp', reach: 1.45, freeze: 0.08 },
  Roundhouse: { dmg: 44, react: 'Stagger', reach: 1.75, freeze: 0.09, heavy: true }, SpinKick: { dmg: 64, react: 'KnockDown', reach: 1.85, freeze: 0.13, heavy: true }, Kick: { dmg: 58, react: 'Stagger', reach: 1.8, freeze: 0.11, heavy: true, breaks: true }, Launcher: { dmg: 54, react: 'Launch', reach: 1.6, freeze: 0.12, heavy: true }, ...CLAWS, ...BLOWS,
};
const TOOL_COST = { kunai: 7, star: 9, bomb: 20, smoke: 14, wind: 16, food: 30 }, casts = n => n.startsWith('Sig') || n.startsWith('K_') || n === 'Art' || n === 'Blast' || /^T_(palm|breath|freeze|threads|realm|fuse|land|[jm]\d+)$/.test(n);
const DOWNED = new Set(['KnockDown', 'Launch', 'JuggleA', 'JuggleB', 'GetUp', 'KnockOut']), WALK = { WalkF: 1.07, WalkB: 0.93, StrafeL: 0.86, StrafeR: 0.86, Run: 3.25 }, V = () => new THREE.Vector3(), a = V(), b = V(), c = V();
const turnTo = (o, yaw, k) => { let d = yaw - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * k; };

const PLAIN = { power: 1, speed: 1, tough: 1, drain: 0 };
export class Fighter {
  constructor(game, ninja, side) { this.game = game; this.n = ninja; this.side = side; this.glow = ninja.color; }
  reset(z, level) {
    this.lift = 0; this.fell = false; this.dropD = null; this.climb = 0;
    const n = this.n; Object.assign(this, { hp: this.full || HP, shown: this.full || HP, energy: 0.45 + (this.build?.start || 0), winded: false, still: 0, hurtAt: 0, combo: 0, comboT: 0, net: null, seen: -1, guess: null, hold: 0, busy: 0, pace: 1, safe: 0, freeze: 0, cool: 0, want: null, level, wasDown: false, launcher: false, dead: false, chip: 0, rest: 0, blocks: 0, away: 0, spark: 0, struck: false, casting: null, reel: 0, dazed: 0, into: 0, risen: false, fed: 0, dashed: 0, stone: 0, links: 0, waits: null });
    this.ult = this.ultWant = 0; T.techReset(this); this.dirt = 0; n.batter(0, 0, true); n.powerDown(); n.show(true); n.rest = 'Idle'; n.play('Idle'); n.speed = 1; n.travel = true; n.object.position.set(0, 0, z); n.object.rotation.y = z < 0 ? 0 : Math.PI;
    n.onHit = h => this.strike(h); n.onStage = (s, f) => { this.stage?.(s, f); this.game.stage(this, s, f); };
    n.route = () => comboNext(this); n.flex.still(); n.flex.look = null; if (n.limbs) n.limbs.ground = n.limbs.target = null; Object.assign(this, { clean: false, book: null, page: 0, paged: false, ending: false, sure: false, doom: 0, stomped: false, tempo: 1, glide: V() });
    trickReset(this); bondReset(this); clanReset(this);
    this.game.wild?.reset(this);
    this.game.finals.reset(this);
    this.game.demon?.reset(this);
    this.game.horror?.reset(this);
    this.game.surge?.reset(this);
  }
  get pos() { return this.n.object.position; } get form() { return this.n.form; } get stats() { const s = { ...blood(this, T.techStats(this, this.n.form && (this.own || (this.n.form.race ? formOf(this.level) : this.n.form).stats) || PLAIN)) }, D = this.demon, X = this.hx, M = this.build; if (M) { s.speed *= M.speed; s.tough *= M.tough; s.drain *= M.drain * (M.on.form && this.hp > 0.7 * (this.full || HP) ? 0.5 : 1); } if (X) { s.power *= X.power; s.speed *= X.speed; s.tough *= X.tough; } const E = this.inMind; if (E) { s.power *= E.power; s.speed *= E.speed; s.tough *= E.tough; } const s1 = this.surging ? this.game.surge.feel(this, s) : s; return D ? { ...s1, power: s1.power * D.power, speed: s1.speed * D.speed, tough: s1.tough * D.tough, drain: 0 } : s1; }
  get colors() { return this.hue ? this.hue : this.surging ? this.surging.c : this.form ? this.form.glow : this.tint ? this.tint : this.side ? ['#ff3355', '#ffb3c0'] : ['#35e0e6', '#d8ffff']; }
  get down() { return DOWNED.has(this.n.current); } get free() { return this.n.free && !this.dead && !this.away; }
  get weapon() { return this.n.arms?.info; } get armed() { return !!this.n.arms && this.n.arms.id !== 'fists'; }
  get attacking() { return !!STRIKES[this.n.current] && !this.struck; }
  chest(out) { return this.n.bone('Chest', out); }
  yawTo(foe) { return Math.atan2(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z); }
  spend(k) { const e = this.cost(k); if (this.energy < e) { if (!this.side) { this.game.sound?.play('empty'); this.game.emit('empty', this, k); } return false; } this.energy -= e; if (k === 'special') this.cheap = false; return true; }
  rank(k) { return this.ranks?.[k === 'weapon' ? `w:${this.weapon?.id}` : k] || 1; }
  practise(k, n = 1) { if (!this.side && k !== 'ult') { if (k === 'weapon') { if (!this.armed) return; k = `w:${this.weapon.id}`; } this.game.emit('skill', this, { k, n }); } }
  cost(k) { return ((k === 'power' && this.form ? AWAKEN : COST[k]) * (k === 'special' && this.cheap ? 0.5 : 1) - cheaper(this, k) - thrift(this, k) - this.game.finals.cheaper(this, k) - (k === 'vanish' ? this.rank(k) - 1 : k === 'power' ? 2 * (this.rank(k) - 1) : k === 'special' && !(this.armed && !this.form) && this.rank(k) >= 3 ? 7 : 0) - (k === 'special' && !this.form && tie(this) >= 4 ? 15 : 0)) / 100; }
  gain(e) { if (this.build && e > 0) e *= this.build.gain; this.energy = Math.min(1, this.energy + e); }

  press(k) {
    if (this.game.ultra || this.game.mixshow?.on) return; if (!this.dead && !this.game.lock && this.game.sky.press(this, k)) return;
    if (this.game.soulmind?.press(this, k)) return; if (!this.dead && this.game.demon?.press(this, k)) return;                // the inner demon, see demon.js
    if (!this.dead && this.game.horror?.press(this, k)) return;                // berserk, see horror.js
    if (!this.dead && this.game.finals.press(this, k)) return;                 // three bloods become one, see final-fight.js
    if (!this.dead && this.game.wild?.press(this, k)) return;                 // the giant beast, see beast-duel.js
    const n = this.n, G = this.game.gang; if (G && !this.side && (k === 'attack' || k === 'heavy') && !this.attacking) G.aim(G.near(this.pos, this.move)); if (this.grunt && /^(special|power|vanish)$/.test(k)) return; const foe = this.foe, cur = n.current; if (this.dead || this.away) return; if (this.game.lock) { if (/attack|heavy/.test(k)) T.lockTap(this); return; } if (T.held(this)) return; if (n.transforming || this.game.net && this.dazed > 0) return;
    if (this.doom > 0) return; if (this.down && !(k === 'vanish' && aloft(this))) { if (k === 'attack' && !this.side) this.want = { k, t: 0.7 }; else if (k === 'attack' || k === 'dodge') this.want = null; return; }      // the player's swing comes as soon as they are back on their feet
    if (this.cue && trickPress(this, k)) return;
    if (k.startsWith('t:')) return void T.techPress(this, k); if (k === 'special' && T.starJump(this)) return;
    if (comboPress(this, k)) return; const chain = inChain(cur);
    if (k === 'vanish') { if (cur === 'Vanish' || cur === 'Appear' || cur === 'GuardHit' || casts(cur)) return; if (this.spend('vanish')) this.vanish(); return; }      // also escapes a beating
    if (k === 'attack' && chain && (cur !== 'SpinKick' || this.clean)) { n.attack(); return; }
    if (this.rest > 0 && (k === 'attack' || k === 'heavy')) { if (this.rest < 0.3 || !this.side) this.want = { k, t: this.side ? 0.35 : this.rest + 0.15 }; return; }
    if ((!this.free || this.rest > 0 && k === 'attack') && !(k === 'heavy' && chain)) { this.want = { k, t: this.side ? 0.35 : 0.55 }; return; }                   // a tap that came a little early still counts
    if (k === 'attack') this.swing(() => n.attack());
    if (k === 'heavy') { if (chain) { if (this.landed && cur !== 'Uppercut') { this.launcher = true; this.swing(() => n.play('Uppercut')); } else this.want = { k, t: 0.35 }; } else this.swing(() => n.play('Kick')); }
    if (k === 'shot' && this.tool) { const c = TOOL_COST[this.tool.id] / 100; if (this.energy < c) { if (!this.side) { this.game.sound?.play('empty'); } } else { this.energy -= c; this.face(1); n.play(this.tool.id === 'food' ? 'Eat' : 'Shot'); } } else if (k === 'shot' && this.spend('shot')) { this.face(1); n.play('Shot'); }
    if (k === 'dodge' && this.cool <= 0) this.dodge();
    if (k === 'special') { if (this.spend('special')) { this.face(1); if (this.armed && !this.form && !this.surging) { n.play('Art'); this.artHit = null; this.game.sound?.play('gather', { level: this.form?.level || 0 }); this.game.emit('art', this, this.weapon); } else { n.special(this.surging?.sig); this.windup(); } } }
    if (k === 'power') { const next = nextForm(this); if (next && this.energy >= this.cost('power')) { this.energy -= this.cost('power'); this.face(1); this.into = next; n.transform(next); this.game.emit('awaken', this, next); } else if (this.form) { n.powerDown(); this.game.sound?.play('down'); } else if (this.spend('power')) { this.face(1); this.into = this.level; n.transform(this.level); } }
  }
  swing(go) { this.launcher &&= this.n.current !== 'Uppercut'; this.landed = this.struck = this.clean = this.ending = false; this.face(1); go(); this.whoosh(); }
  whoosh(big = false) { const s = this.game.sound; if (!s) return; if (!this.armed) s.play(big ? 'bigswing' : 'swing'); else s.play(this.weapon.energy ? 'kiswing' : this.weapon.heavy || big ? 'bigswing' : this.weapon.edge ? 'slash' : 'swing'); }
  face(k) { turnTo(this.n.object, this.yawTo(this.foe), k); }
  dodge() {
    note(this, 'dodge');
    const m = this.move, n = this.n; this.cool = 0.5 * rested(this) * (this.build?.rest || 1); this.safe = Math.max(this.safe, 0.38 * (1 + 0.08 * (this.rank('dodge') - 1)) * (this.build?.safe || 1)); let name = 'HopBack';
    if (m && m.length() > 0.3) { a.set(0, 0, 1).applyQuaternion(n.object.quaternion); const f = a.dot(m) / m.length(); b.set(1, 0, 0).applyQuaternion(n.object.quaternion); const s = b.dot(m) / m.length(); name = Math.abs(s) > Math.abs(f) ? (s > 0 ? 'SlipL' : 'SlipR') : f > 0 ? 'Dash' : 'HopBack'; }
    this.game.sound?.play(name === 'Dash' ? 'dash' : 'dodge'); n.play(name); if (name === 'Dash') this.game.fx.dust(a.copy(this.pos).setY(0.05), 0.9);
  }
  vanish() { this.gone0 = this.pos.clone(); const n = this.n, T = n.arms?.tricks; if (T) { if (/^(Hurt|Stagger)/.test(n.current)) T.log(this.pos.clone()); else puff(this.game.fx, this.pos, 0.9); } this.safe = 0.7; this.want = null; n.play('Vanish'); this.glide.set(0, 0, 0); this.away = 0.0001; this.game.sound?.play('vanish'); this.game.fx.vanish(this.pos.clone(), this.colors[0]); n.show(false); }
  // back in sight; a practised one arrives with a blast
  arrive() {
    note(this, 'arrived', this.gone0); ready(this);
    const g = this.game, foe = this.foe, r = this.rank('vanish'); g.fx.vanish(this.pos.clone(), this.colors[0]); g.sound?.play('appear'); this.practise('vanish', 2); trick(this, 'vanish'); g.finals.arrive(this); if (r < 3 || g.state !== 'fight') return;
    g.fx.ring(this.pos.clone().setY(0.06), this.colors[0], { size: 2.2, life: 0.35, width: 0.14 }); g.fx.flash(this.chest(V()), this.colors[1], 0.9); if (this.pos.distanceTo(foe.pos) < 1.8 && !foe.away && !foe.dead && !foe.down && foe.safe <= 0) foe.take(this, { dmg: r >= 5 ? 45 : 25, react: r >= 5 ? 'Stagger' : 'HurtA', freeze: 0.05, skill: 'vanish' });
  }
  windup() {
    const n = this.n, m = n.moves[n.current], S = () => n.speed || 1, el = /^Sig(.+)/.exec(n.current)?.[1]; this.hue = el && (this.copying || el !== (this.form?.sig || this.form?.element)) ? raceOf(el) ? awakened({ race: el, rank: 10, level: 1, path: 0 }).glow : T.hue(el) : null; this.casting = el || 'None'; this.game.sound?.play('gather', { level: this.form?.level || 0 });
    if (el) this.game.fx.windup(out => { n.bone('LeftFingers1', a); n.bone('RightFingers1', b); out.copy(a).add(b).multiplyScalar(0.5); }, this.colors, m.hit / S()); this.safe = Math.max(this.safe, 0); this.game.emit('special', this, this.casting);
  }

  // The instant a move connects, reported by the animation
  strike({ move, position }) {
    const g = this.game, n = this.n, G = this.side ? null : g.gang; let foe = this.foe; if (g.state === 'idle') return;
    if (move === 'Eat') { if (!this.puppet) { this.hp = Math.min(this.full || HP, this.hp + 180); this.shown = Math.max(this.shown, this.hp); } g.sound?.play('eat'); g.fx.ring(this.pos.clone().setY(0.05), '#7dff8a', { size: 1.4, life: 0.5 }); g.fx.spray(this.chest(V()), ['#7dff8a', '#ffffff'], { n: 14, speed: 1.6, gravity: -3, life: 0.8, shape: 'dot', size: 0.035 }); g.emit('heal', this); return; }
    if (move.startsWith('K_')) return trickStrike(this, { move });
    if (move.startsWith('T_')) return T.techStrike(this, { move, position }); if (move === 'Shot' && this.tool) { g.finals.shot(this); return throwTool(this, foe, g); }
    if (move === 'Art') return ARTS[this.weapon.like || this.weapon.id](this, foe, g, n.beat, n.beats);
    if (move === 'Shot') this.game.finals.shot(this);
    if (move === 'Shot') { const away = g.sky.free ? this.pos.distanceTo(foe.pos) : 0, pace = 10.5 * Math.min(1.5, this.stats.speed) + away * 1.15, [c1] = this.colors, r = this.rank('shot'), many = r >= 5 ? 3 : r >= 3 ? 2 : 1, dmg = [0, 34, 21, 17][many]; g.sound?.play('shot'); g.fx.flash(position, c1, 0.3 + 0.1 * many); for (let i = 0; i < many; i++) g.fx.later(i * 0.09, () => { if (g.state !== 'idle') g.fx.shot(n.bone('RightFingers2', V()), () => foe.chest(V()), c1, 0.11 + Math.min(0.2, away * 0.005), pace, (() => { const last = V(); let fresh = true; return (p, d) => { if (g.mind?.swat(this, p, d)) return true; if (fresh) { fresh = false; last.copy(p); } const met = d < 3 + pace * 0.1 && !foe.away ? swept(foe, last, p, 0.16) : null; last.copy(p); if (!met && d > 0.3 || foe.away || foe.dead) return false; if (foe.safe > 0) return false; if (met) p.copy(met.at); g.fx.spray(p.clone(), this.colors, { n: 10, speed: 3.5 }); g.fx.flash(p.clone(), c1, 0.5); foe.take(this, { dmg, react: 'HurtA', freeze: 0.03, skill: 'shot' }); if (met) foe.n.flex.snap(met.bone, a.copy(foe.pos).sub(this.pos), 0.7); note(this, 'shot'); return true; }; })()); }); return; }
    if (n.moves[move].special || move === 'Blast') return this.release();
    let S = move === 'Uppercut' && this.launcher ? STRIKES.Launcher : STRIKES[move]; if (!S) return; this.struck = !(n.beats > n.beat); g.horror?.swipe(this); const skill = S === STRIKES.Launcher || move === 'Kick' ? 'heavy' : 'attack', r = this.rank(skill), blast = skill === 'attack' && r >= 5 && (this.combo + 1) % 5 === 0 && !S.final; S = { ...S, skill, by: move }; const sure = this.sure && !foe.dead && !foe.away; if (sure) foe.safe = 0; const flying = aloft(foe); if (S.final) S.move = move; if (g.sky.on && /^(Juggle|Launch)/.test(S.react)) S.react = S === STRIKES.Launcher ? S.react : 'HurtUp'; else if (flying && !DOWNED.has(S.react)) S.react = this.combo % 3 ? 'JuggleA' : 'JuggleB'; else if (/^Juggle/.test(S.react) && !flying) S.react = 'HurtUp'; if (skill === 'heavy' && r >= 3) S.reach *= 1.25; if (move === 'Kick' && (r >= 5 || g.sky.free && !foe.guarding(this))) S.react = 'KnockDown'; if (blast) S.dmg *= 1.6; if (this.tagIn) S = g.team.blow(this, S);
    const W = this.armed ? this.weapon : null, reach = W ? W.reach * reachOf(this) * (this.rank('weapon') >= 3 ? 1.12 : 1) * (/^c$/.test(n.moves[move].edge?.[0]?.[2]) ? 2.4 : 1) : 0; if (G && (foe.down || foe.away || foe.pos.distanceTo(this.pos) > S.reach + reach)) { const o = G.within(this, S.reach + reach); if (o) { G.aim(o); foe = o; } } a.copy(foe.pos).sub(this.pos); a.y = 0; const d = a.length(); a.normalize(); b.set(0, 0, 1).applyQuaternion(n.object.quaternion);
    if (sure && d > 1.6 + reach) this.pos.addScaledVector(a, d - 1.6 - reach); const box = foe.away ? null : touch(this.limbs(move, position), foe); if (!sure && (d > (S.reach + reach) * 1.06 || d > S.reach + reach && box?.gap > 0.6 || a.dot(b) < 0.35 || g.sky.on && Math.abs(foe.lift - this.lift) > 1.7 * Math.max(1, this.big || 1, foe.big || 1) || foe.away || (foe.down && !flying && !(S.floor && foe.n.current !== 'GetUp')))) { if (d < S.reach + reach + 1.3) note(foe, 'near'); a.copy(this.pos).addScaledVector(b, 1.0 + reach * 0.6); g.wreck?.swipe(a, b.clone(), !!W && (W.edge || W.energy)); return; }
    if (foe.safe > 0) { g.emit('dodged', foe); return; }
    if (W && foe.armed && foe.attacking && Math.abs(foe.n.time - foe.n.moves[foe.n.current].hit) < 0.24 && meets(this, foe)) { T.startLock(g, 'blade'); g.net?.send('clash', [4]); return; }      // both weapons are bound: they lock, see blade-lock.js
    if (W && !sure && !g.net && foe.armed && foe.attacking && foe.n.time > foe.n.moves[foe.n.current].hit - 0.13 && !(W.heavy && !foe.weapon.heavy)) return clash(this, foe, g);      // both blades meet
    position = box.at; this.box = box;      // sparks, wounds and the jolt start where the ray met the skin (hitbox.js)
    this.landed = true; const clean = !foe.guarding(this); this.clean = clean; if (n.beats > 1 || S.final) this.whoosh(S.final); if (blast) { g.fx.boom(foe.chest(V()), this.colors, 0.8); g.shake(0.8); } if (!foe.guarding(this)) { g.fx.flash(position, '#fff6d0', S.heavy ? 0.5 : 0.3, 0.12); if (W) cutMark(g.fx, position, this, S.heavy); } foe.take(this, W ? { ...S, dmg: S.dmg * W.power, react: W.heavy && S.react.startsWith('Hurt') && move !== 'Uppercut' ? 'Stagger' : S.react, freeze: S.freeze * (W.heavy ? 1.5 : 1), heavy: S.heavy || W.heavy, metal: true, cut: W.edge } : S, position); G?.splash(this, this.pos, S.reach + reach + 0.25, W ? { ...S, dmg: S.dmg * W.power, metal: true, cut: W.edge } : S, foe, true); this.freeze = S.freeze; this.combo++; this.comboT = 1.3; note(this, 'hit'); if (S.react === 'Launch') note(this, 'launched'); this.gain((S.heavy ? 0.055 : 0.04) + (skill === 'attack' && r >= 3 ? 0.02 : 0)); if (clean) { if (skill === 'heavy') trick(this, 'heavy'); else if (++this.links % 3 === 0) trick(this, 'chain'); g.finals.landed(this, skill); }
  }
  // what strikes: the stretch from the elbow or knee to the fist or foot, or the blade from its handle to its tip
  limbs(move, position) { const n = this.n, m = n.moves[move], A = n.arms; if (this.armed && A.model && A.tip && !m?.limb) return [A.R.getWorldPosition(V()), A.tip(V())]; const l = m?.limb || (/Kick|Round|Knee|Stomp/.test(move) ? 'RightFoot' : 'RightHand'), root = l.replace('Foot', 'LowerLeg').replace('Hand', 'LowerArm'); return [n.bone(root === l ? 'Chest' : root, V()), n.bone(l, V()) || position]; }
  release() {
    if (T.beamLock(this)) return; const no = this.shots, g = this.game, foe = this.foe, n = this.n, el = this.casting || 'None', from = V(); n.bone('LeftFingers1', a); n.bone('RightFingers1', b); from.copy(a).add(b).multiplyScalar(0.5); const to = foe.chest(V()), floor = foe.pos.clone().setY(0), total = 200; if (foe.down) to.y = Math.max(to.y, 0.4);
    g.sound?.special(el, 'cast'); g.shake(0.5); let caught = null;                 // a clean dodge or teleport at the start escapes the whole attack
    const hit = (k, last) => { if (this.shots !== no || g.state !== 'fight' && g.state !== 'over') return; if (last) g.wreck?.scar?.(caught === false ? floor : foe.pos, { size: 4, kind: 'beam', element: el, from: this }); if (caught === null) caught = !foe.away && !(foe.safe > 0) && foe.pos.distanceTo(floor) < 1.5; if (last || k > 0.35) { g.sound?.special(el, 'land'); g.shake(last ? 1.2 : 0.6); } if (!caught) { if (last) g.emit('dodged', foe); return; } if (foe.dead) return; this.combo++; this.comboT = 1.6; foe.take(this, { dmg: total * k, react: last ? 'KnockDown' : 'HurtLow', freeze: last ? 0.12 : 0.02, heavy: last, special: true, skill: 'special' }); if (!this.side) g.gang?.splash(this, foe.pos, 2.4, { dmg: total * k, react: last ? 'KnockDown' : 'HurtLow', heavy: last, special: true, skill: 'special' }, foe); if (last) { g.wreck?.blast(foe.pos, 1.6); g.finals.last(this, foe.pos); } if (last && this.rank('special') >= 5) g.fx.later(0.45, () => { if (g.state !== 'fight' || foe.dead || foe.away) return; g.fx.boom(foe.chest(V()), this.colors, 1.7); g.sound?.play('burst', { level: 60 }); g.shake(1); foe.take(this, { dmg: 40, react: 'KnockDown', freeze: 0.06, heavy: true, special: true, skill: 'special' }); }); };
    if (el === 'None') { n.reach = (Math.max(1, from.distanceTo(to) - 0.2)) / n.object.scale.z; [0.1, 0.24, 0.38, 0.55].forEach((t, i) => g.fx.later(t, () => { hit(i === 3 ? 0.4 : 0.2, i === 3); g.fx.spray(foe.chest(V()), this.colors, { n: 10, speed: 5 }); })); } else g.fx.special(el, { from, to, floor, colors: this.colors, trio: this.form?.gear?.trio?.T, hit });
  }
  // thrown through something: it hurts a little more
  crash(p) { const g = this.game; this.dirt = Math.min(1, this.dirt + 0.25); g.shake(1.1); g.slowmo(0.12); g.emit('crash', this, p); if (this.puppet || this.dead) return; const dmg = Math.min(this.hp - 1, 35); if (dmg > 0 && !(g.practice && this.side)) { this.hp -= dmg; this.chip = 0.5; g.emit('damage', this, dmg); } }
  guarding(from) { if (!(this.n.current === 'Guard' || this.n.current === 'GuardHit')) return false; a.copy(from.pos).sub(this.pos).setY(0).normalize(); b.set(0, 0, 1).applyQuaternion(this.n.object.quaternion); return a.dot(b) > 0.1; }
  take(from, S, at = null) {
    if (this.game.ultra && S.skill !== 'ult') return;                        // time stands still for everything else, see ult-fight.js
    if (this.game.horror?.still) return; if (this.wild) S = this.wild.hurt(S);
    if (this.demon) S = this.game.demon.struck(this, S); if (!S) return;
    const g = this.game, n = this.n; if (this.dead || this.gone) return; at ||= this.chest(V()); const skill = S.skill || (S.special && S.metal ? 'weapon' : 'shot'), art = skill === 'weapon', cut = art || S.metal && /attack|heavy/.test(skill); if (skill !== 'power' && (skill !== 'special' || S.heavy)) from.practise(skill, { heavy: 2, shot: 2, special: 5, vanish: 1 }[skill] || 1); if (cut && !art) from.practise('weapon');
    let dmg = (1 + 0.05 * (art ? 0 : from.rank(skill) - 1)) * (cut ? 1 + 0.04 * (from.rank('weapon') - 1) + (art && from.rank('weapon') >= 5 ? 0.25 : 0) : 1) * (cut ? GAIN[from.n.arms?.step || 0] : 1) * 0.85 * S.dmg * from.stats.power / this.stats.tough * (from.side ? g.might * (from.grunt ? 0.5 : g.gang ? 0.8 : 1) : 1); dmg *= Math.max(from.build?.least || 0.3, 1 - from.combo * (from.build?.fade || 0.035)); dmg = sharpen(from, this, built(from, this, dmg, S, skill, cut), S, cut); dmg = g.finals.meet(this, meet(from, this, dmg, S)); if (from.copying) dmg *= 1 + 0.05 * (from.rank('t:copy') - 1);
    if (this.frozen > 0 && !S.raw) return T.bank(this, from, S, at, dmg + T.proc(this, from, S, at, dmg)); if (S.raw) dmg = S.raw;
    if (from.puppet && !Number.isFinite(dmg)) return; dmg = this.puppet ? dmg : ward(this, dmg); const guard = !S.pierce && this.guarding(from), armour = n.transforming || casts(n.current) || this.stone > 0;
    if (!guard) dmg += T.proc(this, from, S, at, dmg); if (cut && !from.side && from.weapon.id === 'living') g.emit('fed', from, dmg);
    if (guard) { dmg *= through(from, cut, S.breaks ? 0.4 : S.special ? 0.35 : 0.14 - 0.02 * (this.rank('guard') - 1)); this.practise('guard'); this.gain(0.02); g.sound?.strike(contact(from, this, S, true), S.metal && this.armed ? 'clang' : 'guard'); if (S.metal && this.armed) g.fx.spray(at.clone(), ['#fff3b0', '#ffffff'], { n: 14, speed: 5, size: 0.03 }); n.bone('LeftHand', c); g.fx.shield(c.clone(), from.chest(V()), this.colors[0]); } else { this.gain(0.022); { const L = contact(from, this, S, false); g.sound?.strike(L, S.cut ? 'cut' : S.heavy ? 'heavy' : 'hit'); if (!L && S.cut && S.heavy) g.sound?.play('heavy', { energy: true }); } if (!S.special) { a.copy(this.pos).sub(from.pos).setY(0).normalize(); g.fx.spray(at.clone(), ['#fff3b0', from.colors[0]], { n: S.heavy ? 18 : 9, speed: S.heavy ? 5.5 : 3.6, dir: a.multiplyScalar(0.4).clone() }); } if (S.heavy) { g.fx.ring(at.clone(), '#fff3d0', { size: 1.1, life: 0.28, flat: false, dir: from.chest(V()) }); g.shake(0.55, a.copy(this.pos).sub(from.pos)); } }
    if (this.floor && dmg >= this.hp - this.floor) S = { ...S, spare: true };
    if (S.final && !guard) { if (!this.puppet && dmg >= this.hp - 0.001 && g.practice && this.side) S = { ...S, spare: true }; g.emit('combohit', from, { foe: this, move: S.move, weapon: from.armed ? from.weapon : null, hits: from.combo + 1, at: at.clone(), dir: this.pos.clone().sub(from.pos).setY(0).normalize(), cut: !!S.cut, fatal: dmg >= this.hp && !S.spare && !g.duo && !(this === g.player && g.horror?.saves) }); g.shake(1.2, a.copy(this.pos).sub(from.pos)); g.fx.boom(at.clone(), from.colors, 1.1); }
    if (!guard) { a.copy(this.pos).sub(from.pos).setY(0); n.flex.jolt(a, armour ? 0.25 : S.heavy ? 1 : 0.55); if (!armour && from.box && at === from.box.at) n.flex.snap(from.box.bone, a, S.heavy ? 1 : 0.6); }
    if (!from.side) g.gang?.anger(this);
    if (!guard) g.surge?.hit(from, this, dmg, S);
    struck(from, this, dmg, S, cut, guard); if (cut && !from.side) g.emit('tied', from, Math.min(dmg, this.hp));
    landed(from, this, dmg, guard, S); g.team?.scored(from, this, dmg); if (!guard) g.gore?.hit(from, this, dmg, S, at);
    if (this.puppet && !g.net.show && !from.puppet) g.landed = (g.landed || 0) + dmg;      // told to the referee, see report()
    if (this.puppet) { this.freeze = armour ? 0 : S.freeze; if (!guard && !armour && !this.down) { turnTo(n.object, this.yawTo(from), 1); this.expect(S.react); } if (!from.puppet) g.assist?.(this, dmg, S); return; }      // their phone has the last word
    if (dmg >= this.hp && survives(this)) { dmg = 0; S = { ...S, react: 'KnockDown' }; }
    if (dmg >= this.hp && g.demon?.refuse(this)) return void g.horror?.spent(); if (dmg >= this.hp && !this.floor && g.horror?.refuse(this, from)) return;                      // a starving demon does not let its body die
    if (guard) { note(this, 'blocked'); if (!S.trick) g.finals.blocked(this, from); }
    this.hp = Math.max(0, this.hp - dmg); this.freeze = armour ? 0 : S.freeze; this.chip = 0.5; g.emit('damage', this, dmg); g.ults?.blow(from, this, dmg, S); if (!guard) g.horror?.hurt(this, from, dmg, S, at);
    if (g.practice && (this.side || g.spar)) this.hp = Math.max(1, this.hp);
    if (g.duo) this.hp = Math.max(1, this.hp);
    if (this.floor) this.hp = Math.max(Math.min(this.floor, this.hp + dmg), this.hp);      // a story fight that is not about the knockout, see story-tasks.js
    note(this, 'lost', dmg);
    if (this.hp <= 0) { this.dead = true; turnTo(n.object, this.yawTo(from), 1); n.speed = 1; n.play('KnockOut'); this.want = null; if (g.gang?.fell(this) || g.team?.fell(this)) return; g.knockout(this); return; }
    if (armour && !(S.heavy && !n.transforming)) return; this.bound = 0;                             // transformations and lighter hits on a signature attack are not interrupted
    this.want = null; this.casting = null;
    if (guard && !S.breaks) {
      turnTo(n.object, this.yawTo(from), 1); n.play('GuardHit');
      if (!S.special && !S.scaled && ++this.blocks >= (this.rank('guard') >= 5 ? 2 : this.rank('guard') >= 3 ? 3 : 4)) { this.blocks = 0; g.fx.ring(this.pos.clone().setY(1), this.colors[0], { size: 1.6, life: 0.3 }); from.want = null; if (!from.dead && !from.down) { turnTo(from.n.object, from.yawTo(this), 1); if (from.puppet) { from.expect('Stagger'); g.net.send('stagger'); } else from.n.play('Stagger'); } g.emit('repel', this); }      // four blocks in a row throw the attacker off balance
      return;
    }
    if (this.down) { if (S.special && S.heavy) this.safe = 0.1; if (!aloft(this) && n.current !== 'Launch') return; if (S.react !== 'KnockDown' && !/^Juggle/.test(S.react) && n.current !== 'Launch') return; }
    if (DOWNED.has(S.react) && g.sky.fling(from, this, S)) { note(from, 'felled'); return; }
    turnTo(n.object, this.yawTo(from), 1); n.play(S.react); this.glide.set(0, 0, 0); if (DOWNED.has(S.react)) { this.stomped = false; n.rest = 'GetUp'; this.wasDown = false; this.slam = S.special ? 1.25 : S.react === 'Launch' ? 1 : 0.7; note(from, 'felled'); } else note(this, 'hurt');
  }

  // ---------- another player's ninja: shows what their phone says, and its strikes are played out here against this player
  get puppet() { const net = this.game.net; return !!net && (!!this.side || !!net.show); }
  // play a reaction before their phone has confirmed it. Somebody who only watches (show.js) gets both sides from the same phone and waits for it
  expect(name) { if (this.game.net?.show) return; this.n.play(name); if (DOWNED.has(name)) { this.n.rest = 'GetUp'; note(this.foe, 'felled'); } this.guess = name; this.hold = 0.35; }
  // [hp, energy, x, z, yaw, count of moves started, move, pace, form, flags, weapon, item]   flags: 1 out of reach, 2 out of sight, 4 transforming, 8 charging, the rest in ninja-techs.js
  state() { const n = this.n, o = n.object, r = v => Math.round(v * 1000) / 1000; return [Math.round(this.hp * 10) / 10, r(this.energy), r(o.position.x), r(o.position.z), r(Math.atan2(Math.sin(o.rotation.y), Math.cos(o.rotation.y))), n.starts, n.current.length > 23 ? 'Sig*' : n.current, r(this.pace), n.transforming ? this.into || this.level : n.form?.level || 0, (this.safe > 0 ? 1 : 0) | (this.away ? 2 : 0) | (n.transforming ? 4 : 0) | (this.charging ? 8 : 0) | (this.woken > 0 ? AWAKE : 0) | T.techFlags(this) | (this.game.surge?.flags(this) || 0), this.weapon?.id || 'fists', this.tool?.id || '', ...(this.game.lock ? [this.tapped] : [])]; }
  // both players see themselves at the same end of the ring, so everything about the other one is turned half round
  hear(s) {
    const g = this.game, n = this.n; if (!Array.isArray(s) || ![0, 1, 2, 3, 4, 5, 7, 8, 9].every(i => Number.isFinite(s[i]))) return; const S = g.net.show, m = S ? 1 : -1, hp = Math.min(this.full || HP, Math.max(0, s[0])), lost = this.hp - hp; this.hp = hp; if (lost > 0.5) { this.chip = 0.5; g.emit('damage', this, lost); } else if (hp > this.shown) this.shown = hp;
    this.energy = Math.min(1, Math.max(0, s[1])); (this.goal ||= V()).set(m * s[2], 0, m * s[3]).clampLength(0, S ? 700 : ARENA); this.goalYaw = s[4] + (S ? 0 : Math.PI); this.pace = Math.min(3, Math.max(S ? 0.001 : 0.3, s[7])); if (s[9] & 1) this.safe = Math.max(this.safe, 0.12); this.charging = !!(s[9] & 8); T.techHear(this, s); if (this.bond) bondHear(this, !!(s[9] & AWAKE)); g.surge?.hear(this, s[9]); if (g.lock) return;
    if (g.state === 'over' || this.dead) return; if (s[10] !== this.weapon?.id) n.arms?.equip(g.net.weapon(s[10]), { quiet: true }); if (s[11] !== (this.tool?.id || '')) this.tool = g.net.tool(s[11]);
    const into = isRaceId(s[8]) || s[8] === FINAL && n.dna ? s[8] : Math.min(300, Math.max(0, Math.round(s[8]))); if (s[9] & 4) { if (into && !n.transforming && n.form?.level !== into) { n.transform(into); if (into === FINAL) g.emit('ascend', this, false); else if (isRaceId(into)) g.emit('awaken', this, into); } } else if (n.form && !into && !n.transforming) { n.powerDown(); g.sound?.play('down'); } else if (into && !n.transforming && n.form?.level !== into) n.transform(into, { instant: true });
    if (this.away && !(s[9] & 2)) { this.away = 0; this.pos.copy(this.goal); n.show(true); this.arrive(); }
    if (s[5] === this.seen) return; T.heard(n, s[6]); const sent = s[6] === 'Sig*' ? `Sig${n.form?.sig || n.form?.element}` : String(s[6]), move = n.moves[sent] ? sent : sent.split('+')[0], info = n.moves[move], react = /^(Hurt|Stagger|Guard|Knock|Launch|Juggle|GetUp)/.test(move);
    if (this.hold > 0 && !react && !/^(Vanish|Appear|Slip|Hop|Dash)/.test(move)) return; this.seen = s[5]; if (!info || /^[TB]_lock$/.test(move) || info.phase || n.transforming) return;      // a reaction already shown here is on its way back from them
    // the next move came before this one's blow was reached here: it still counts
    if (this.attacking && !react && n.time > n.moves[n.current].hit - 0.12) this.strike({ move: n.current, position: this.chest(V()) });
    if (this.guess === move && n.current === move) { this.guess = null; this.hold = 0; return; } this.guess = null; this.hold = 0; if (n.current === move && !info.loop && n.time < 0.2 && react) return;
    if (move === 'Vanish') { this.vanish(); return; } if (STRIKES[move]) { this.struck = this.landed = false; this.launcher = move === 'Uppercut' && n.current === move; this.whoosh(STRIKES[move].heavy); }
    n.rest = move === 'KnockDown' || move === 'Launch' ? 'GetUp' : 'Idle'; n.play(move); this.lastMove = move;
    if (move.startsWith('K_')) trickStart(this);
    if (move === 'Art') { this.artHit = null; g.sound?.play('gather', { level: this.form?.level || 0 }); g.emit('art', this, this.weapon); } else if (info.special || move === 'Blast') this.windup(); else if (info.tech) { T.begin(this, info.tech); if (move !== 'T_land') g.emit('tech', this, info.tech); } if (/^(Slip|Hop|Dash)/.test(move)) g.sound?.play(move === 'Dash' ? 'dash' : 'dodge');
  }
  // clothes tear as health goes, and every fall adds dirt
  tatter() { const lost = 1 - this.shown / (this.full || HP); this.n.batter(Math.min(1, Math.max(0, lost * 1.15 - 0.08)), Math.min(1, lost * 0.45 + this.dirt)); }
  follow(dt) {
    trickTick(this, dt); bondLive(this, dt);
    this.tatter(); if (T.techTick(this, dt)) return; const n = this.n, g = this.game, foe = this.foe; for (const k of ['freeze', 'safe', 'cool', 'rest', 'dazed', 'hold']) this[k] = Math.max(0, this[k] - dt); if ((this.comboT -= dt) <= 0) this.combo = 0; live(this, dt); this.game.finals.step(this, dt); if ((this.chip -= dt) <= 0) this.shown += (this.hp - this.shown) * (1 - Math.exp(-dt * 6));
    if (n.current === 'GetUp') n.rest = 'Idle'; if (this.down && !this.wasDown) this.landing = n.current === 'Launch' ? 0.98 : n.moves[n.current].land ? n.moves[n.current].land : n.current === 'KnockOut' ? 0.74 : 0.57; if (this.down && this.landing && n.time >= this.landing) { this.landing = 0; this.dirt = Math.min(1, this.dirt + 0.3); g.wreck?.crater(this.pos, n.current === 'KnockOut' ? 1.1 : this.slam || 0.7); this.slam = 0; g.sound?.strike([['fall', {}]], 'thud'); g.fx.dust(this.pos.clone().setY(0.05), 1.1); } this.wasDown = this.down;
    if (this.away) { this.away += dt; return void n.update(0); }
    if (this.reel > 0) { this.reel -= dt; b.copy(this.pos).sub(foe.pos).setY(0); if (b.length() > 1.2) foe.pos.addScaledVector(b.normalize(), dt * 9); }
    if (this.charging && (this.spark -= dt) < 0) { this.spark = 0.09; g.fx.charge(this.pos.clone(), this.colors[0]); }
    if (this.goal && !this.dead) { const flash = n.current === 'Art' && n.arms?.tricks?.busy, far = this.pos.distanceTo(this.goal); if (far > (g.net.show ? 60 : 2.6) && !flash) this.pos.copy(this.goal); else this.pos.lerp(this.goal, 1 - Math.exp(-dt * (flash ? 6 : 16))); if (!flash) turnTo(n.object, this.goalYaw, 1 - Math.exp(-dt * 16)); }
    n.speed = this.beatTime(dt, g.state === 'over' ? 1 : this.pace); n.travel = false; n.update(dt); this.pos.y = 0;
  }

  // a blow holds both for a moment. Time runs into that moment and out of it again instead of stopping dead
  beatTime(dt, pace) { const to = this.freeze ? 0.04 : 1; this.tempo += (to - this.tempo) * (1 - Math.exp(-dt * (this.freeze ? 75 : 34))); return this.tempo * pace; }

  update(dt, move, guard, charge) {
    trickTick(this, dt); bondLive(this, dt); if (this.doom > 0) { this.doom -= dt; guard = charge = false; move = null; } this.n.flex.look = this.foe.away || this.foe.dead ? null : this.foe.n.bone('Head', this.gaze ||= V()); if (this.n.limbs) this.n.limbs.target = this.foe.away || this.foe.dead ? null : this.foe.chest(this.heart ||= V());
    { const D = this.game.demon?.drive(this, dt); if (D) { move = D; guard = charge = false; } }      // the demon has the body
    this.tatter();    const n = this.n, g = this.game, foe = this.foe, cur = n.current, st = this.stats; this.move = move; if (g.team?.hold(this, dt)) return; if (g.sky.hold(this, dt)) return void g.wild?.follow(this, dt); if (T.techTick(this, dt)) return; if (g.net && this.dazed > 0) guard = charge = false;
    if (g.wild?.step(this, dt, move)) return;
    this.freeze = Math.max(0, this.freeze - dt); this.safe = Math.max(0, this.safe - dt); this.cool = Math.max(0, this.cool - dt); this.rest = Math.max(0, this.rest - dt); if (cur !== 'Guard' && cur !== 'GuardHit') this.blocks = 0; if ((this.comboT -= dt) <= 0) this.combo = 0; if ((this.chip -= dt) <= 0) this.shown += (this.hp - this.shown) * (1 - Math.exp(-dt * 6));
    if (cur === 'GetUp') { n.rest = 'Idle'; this.safe = Math.max(this.safe, 0.05); } else if (!this.down && n.rest === 'GetUp') n.rest = 'Idle';
    if (this.down && !this.wasDown) this.landing = cur === 'Launch' ? 0.98 : n.moves[n.current].land ? n.moves[n.current].land : cur === 'KnockOut' ? 0.74 : 0.57; if (this.down && this.landing && n.time >= this.landing) { this.landing = 0; this.dirt = Math.min(1, this.dirt + 0.3); g.wreck?.crater(this.pos, n.current === 'KnockOut' ? 1.1 : this.slam || 0.7); this.slam = 0; g.sound?.strike([['fall', {}]], 'thud'); g.fx.dust(this.pos.clone().setY(0.05), 1.1); } this.wasDown = this.down;
    if (this.away) {                                                                   // out of sight: reappear behind the other fighter
      if ((this.away += dt) > 0.24) { this.away = 0; a.set(0, 0, 1).applyQuaternion(foe.n.object.quaternion); const free = g.sky.free, near = this.pos.distanceTo(foe.pos) < (free ? 140 : 7); if (near) this.pos.copy(foe.pos).addScaledVector(a, -1.15); else this.pos.addScaledVector(b.copy(foe.pos).sub(this.pos).normalize(), free ? 90 : 4); if (free) { if (near) this.v.copy(foe.v); free.keep(this.pos); this.lift = this.pos.y; } else this.pos.y = this.lift = g.sky.on ? foe.lift : 0; g.bound(this); this.face(1); n.show(true); n.play('Appear'); this.safe = 0.18; this.arrive(); } return void n.update(0); }
    if (this.want && (this.want.t -= dt) <= 0) this.want = null; if (this.want && this.free && !(this.rest > 0 && /attack|heavy/.test(this.want.k))) { const k = this.want.k; this.want = null; this.press(k); }
    this.gain(dt * (this.side ? [0.008, 0.02, 0.035][g.difficulty] : 0.012)); live(this, dt); thrive(this, dt); this.game.finals.step(this, dt); if (this.form && !n.transforming) { this.energy -= dt * st.drain * (1 - 0.07 * (this.rank('power') - 1)) / 100; if (this.energy <= 0) { this.energy = 0; n.powerDown(); g.sound?.play('down'); g.emit('spent', this); } }
    const loop = n.moves[n.current].loop, idle = this.free && (loop || n.current === 'Appear' || STRIKES[n.current] || /^(Slip|Hop|Dash|Hurt|Shot|GuardHit|Stagger)/.test(n.current)), speed = move ? Math.min(1, move.length()) : 0; let pace = 0.9 + 0.1 * st.speed, name = null;
    if (STRIKES[n.current] || n.current === 'Shot' || /^(Slip|Hop|Dash)/.test(n.current)) pace = 1.04 * Math.min(1.35, st.speed) * (this.build?.hands || 1) * (this.armed && STRIKES[n.current] ? this.weapon.speed ** 0.5 : 1);
    this.charging = false;
    if (this.reel > 0) { this.reel -= dt; b.copy(this.pos).sub(foe.pos).setY(0); if (b.length() > 1.2 && !foe.puppet) foe.pos.addScaledVector(b.normalize(), dt * 9); } if (this.dazed > 0) this.dazed -= dt;
    const free3 = g.sky.on ? g.sky.free : null, up = g.sky.on && !free3?.landed(this); if (free3) this.loose = false;
    if (idle && g.state === 'fight') {
      if (guard) name = 'Guard'; else if (charge) { name = 'PowerUp'; this.charging = true; { const r = this.rank('charge'); this.gain(dt * 0.30 * (1 + 0.1 * (r - 1))); const half = (this.full || HP) / 2; if (r >= 3 && this.hp < half) { this.hp = Math.min(half, this.hp + dt * (r >= 5 ? 18 : 9)); this.shown = Math.max(this.shown, this.hp); } if ((this.drill = (this.drill || 0) + dt) > 1) { this.drill = 0; this.practise('charge'); } } if ((this.spark -= dt) < 0) { this.spark = 0.09; g.fx.charge(this.pos.clone(), this.colors[0]); if (Math.random() < 0.3) g.fx.ring(this.pos.clone().setY(0.04), this.colors[0], { size: 1.3, life: 0.5, width: 0.04 }); } }
      else if (free3 && (this.loose = free3.roomy(this))) { name = free3.fly(this, dt); pace = free3.paceOf(this); this.glide.set(0, 0, 0); }
      else if (speed > 0.15) {
        a.set(0, 0, 1).applyQuaternion(n.object.quaternion); const f = a.dot(move) / move.length(), far = this.pos.distanceTo(foe.pos), run = speed > 0.75 && f > 0.55 && far > 1.5; b.set(1, 0, 0).applyQuaternion(n.object.quaternion); const s = b.dot(move) / move.length();
        const v = (run ? 4.7 : 1.85) * st.speed * (f < -0.3 ? 0.9 : 1) * (up ? run ? 2.6 : 3 : free3 ? 1.7 : 1); name = run ? 'Run' : Math.abs(s) > Math.abs(f) ? (s > 0 ? 'StrafeL' : 'StrafeR') : f > 0 ? 'WalkF' : 'WalkB'; pace = v / WALK[name]; if (up) { name = run ? 'Fly' : 'Idle'; pace = 1; } const step = v * dt * (run ? 1 : Math.max(0.6, speed)); this.going = !(f > 0 && far < 0.95); if (this.going) { c.copy(move).normalize().multiplyScalar(step / Math.max(dt, 1e-4)); this.glide.lerp(c, 1 - Math.exp(-dt * 13)); }
      } else if (loop) name = 'Idle';
      if (name && n.current !== name) { n.rest = 'Idle'; n.play(name); }
    } else if (loop && n.current !== 'Idle' && !n.transforming && g.state !== 'fight') n.play('Idle');
    // speed comes and goes, it is not switched on and off
    if (!this.going) this.glide.multiplyScalar(Math.exp(-dt * (this.down ? 40 : 15))); this.going = false; if (this.glide.lengthSq() > 1e-4 && !this.freeze) { a.copy(foe.pos).sub(this.pos).setY(0); const near = a.length() < 0.95 && a.dot(this.glide) > 0; if (near) this.glide.set(0, 0, 0); this.pos.addScaledVector(this.glide, dt); }
    // turn to face the opponent, except while being thrown around
    if (!this.dead && !this.down && !(n.current === 'Dash' && !n.free) && !foe.away && !free3?.face(this, dt)) this.face(1 - Math.exp(-dt * (loop ? 12 : this.attacking ? 9 : 2)));
    // attacks home in, so a strike started just out of range still arrives
    if (this.attacking && !foe.away && !foe.down) { a.copy(foe.pos).sub(this.pos).setY(0); const d = a.length(), gap = d - 1.02 - (this.armed ? this.weapon.reach * 0.75 : 0); if (gap > 0 && d < 3.4) this.pos.addScaledVector(a.normalize(), this.freeze ? 0 : Math.min(gap, dt * 7.5 * st.speed)); }
    if (n.current === 'Art' && !FAR.has(this.weapon.like || this.weapon.id) && !foe.away && n.time < n.moves.Art.hit) { a.copy(foe.pos).sub(this.pos).setY(0); const d = a.length(), gap = d - 1.05 - this.weapon.reach * 0.6; if (gap > 0 && n.time > 0.12) this.pos.addScaledVector(a.normalize(), Math.min(gap, dt * 8)); this.face(1 - Math.exp(-dt * 8)); }
    if (n.current !== this.lastMove) { if (n.current === 'SpinKick' || n.current === 'Kick' && !this.side) this.rest = n.current === 'Kick' ? 0.5 : 0.95;                  // a finisher leaves an opening
       if (STRIKES[n.current]) { this.struck = false; this.landed = this.clean = false; comboStart(this); if (isFinal(n.current)) this.rest = 1.05; if (n.current !== 'Uppercut') this.launcher = false; if (this.lastMove && STRIKES[this.lastMove]) this.whoosh(STRIKES[n.current].heavy); } this.lastMove = n.current; }
    this.pace = pace; n.speed = this.beatTime(dt, pace); const back = n.current === 'Dash' && this.pos.distanceTo(foe.pos) < 1.25; n.travel = !back && !(this.attacking && this.pos.distanceTo(foe.pos) < 0.95 + (this.armed ? this.weapon.reach * 0.4 : 0)) && !(n.current === 'Art' && this.pos.distanceTo(foe.pos) < 1.3); n.update(dt); this.pos.y = this.lift;
  }
}

export class Fight {
  constructor({ hero, rival, fx, sound = null, wreck = null, onEvent = null, onShake = null }) { this.finals = makeFinals(this); this.ascend = null; this.wreck = wreck; this.fx = fx; this.sound = sound; this.onEvent = onEvent; this.onShake = onShake; this.sky = new Sky(this); this.hero = this.player = new Fighter(this, hero, 0); this.team = this.duo = null; this.rival = this.first = new Fighter(this, rival, 1); this.gang = null; this.hero.foe = this.rival; this.rival.foe = this.hero; this.state = 'idle'; this.time = 0; T.teachTechs(hero); T.teachTechs(rival); teachCombo(hero); teachCombo(rival); }
  emit(type, who, data) { this.tap?.(type, who, data); this.demon?.note(type, who, data); this.horror?.note(type, who, data); if (type === 'dodged' && this.state === 'fight') { trick(who, 'dodge'); this.finals.dodged(who); } T.witness(type, who, data); if (type === 'dodged') { note(who, 'dodged'); ready(who); } if (type === 'dodged' && this.state === 'fight') { who.practise('dodge', 3); const r = who.rank('dodge'); if (r >= 3 && !who.puppet) { who.gain(r >= 5 ? 0.16 : 0.08); this.fx.ring(who.pos.clone().setY(0.05), who.colors[0], { size: 1.5, life: 0.35 }); } } this.onEvent?.(type, who, data); }
  shake(k, dir = null) { this.onShake?.(k, dir); }
  slowmo(t) { if (!this.net) this.bullet = Math.max(this.bullet || 0, t); }                       // a moment of slow motion, in real seconds
  start({ level = 1, difficulty = 1, rivalLevel = null, stats = null, practice = false, spar = null, net = null, ranks = null, rivalRanks = null, poses = [], gang = null, kins = [], techs = [], fusion = null, second = null, team = null, ultimates = [], build = '', free = null, bonds = [] } = {}) { this.soulmind?.end(); this.demon?.end(); this.ultra?.end(true); T.techStop(this); [this.player.ultimate, this.first.ultimate] = ultimates; [this.player.victory, this.first.victory] = poses; this.practice = practice; this.spar = spar; this.mind = null; this.net = net; this.landed = 0; this.sent = -1; this.since = 0; this.scene = null; this.seen = new Set();
    this.fx.clear(); this.difficulty = difficulty; this.might = net ? 1 : [0.7, 1.05, 1.35][difficulty]; const other = level + (level > 150 ? -1 : 1) * 20 * (1 + Math.floor(Math.random() * 3)) + Math.floor(Math.random() * 9) - 4;
    this.drop(); if (team) this.hero.full = this.rival.full = TEAM_HP; this.hero.bond = bonds[0] || null; this.rival.bond = bonds[1] || null; this.hero.build = readBuild(build); this.rival.build = readBuild(net?.build); if (this.hero.build && !net) this.hero.full = Math.round((team ? TEAM_HP : HP) * this.hero.build.full + this.hero.build.more); Object.assign(this.hero, { techs, fuse: fusion, second }); Object.assign(this.rival, { techs: net ? [] : T.rivalTechs(rivalLevel || level), fuse: net?.fusion || null, second: null, cursedDrain: 1 }); this.hero.own = stats; this.hero.ranks = ranks; this.hero.kin = cleanKin(kins[0]); this.rival.kin = cleanKin(kins[1]); this.rival.ranks = net ? net.ranks : rivalRanks; this.hero.reset(-1.7, level); this.rival.reset(1.7, rivalLevel || Math.min(300, Math.max(1, other))); this.rival.own = net?.stats || null; this.rival.goal = null; this.state = 'ready'; this.clock = 1.5; this.bullet = 0; for (const f of [this.hero, this.rival]) { const T = f.n.arms?.tricks; if (T) { T.clear(); T.act = { f, foe: f.foe, g: this }; } puff(this.fx, f.pos, 1.1); if (f.armed) f.n.play('Flourish'); } this.ai = { t: 0, plan: 'wait', move: V(), guard: false, charge: false, hits: 0, side: 1 }; if (gang) { this.gang = new (gang.kind || Gang)(this, gang, n => new Fighter(this, n, 1)); this.hero.pos.z = -2.4; for (const f of this.gang.mob.slice(1)) puff(this.fx, f.pos, 1.1); } if (team) this.team = new Team(this, team, (n, side) => new Fighter(this, n, side)); this.slow = 1; this.sky.begin(!net && !gang && !spar); if (free) { this.fx.clear(); this.state = 'fight'; this.clock = 0; this.hero.n.play('Idle'); this.rival.n.play('Idle'); this.sky.roam(free); } this.auto?.reset(); this.emit('ready'); if (free) return this.emit('fight'); this.sound?.play('gong');
  }
  // back to one rival
  drop() { this.team?.close(); this.team = null; this.hero = this.player; this.rival = this.first; this.rival.foe = this.hero; this.hero.foe = this.rival; this.gang = this.ward = null; for (const f of [this.hero, this.rival]) { f.full = f.floor = 0; f.tint = null; f.grunt = f.gone = false; f.name = ''; f.kin = f.build = f.bond = null; if (f.n.arms) { f.n.arms.quiet = false; f.n.arms.restless = undefined; } } }
  get all() { const L = this.team ? this.team.all : this.gang ? [this.hero, ...this.gang.mob] : [this.hero, this.rival]; if (this.ward) L.push(this.ward); return L; }
  // somebody the player has to protect: a fighter of their own side who only stands there. They lose the fight when they fall, see story-tasks.js and gang.js
  protect(n, { hp, name, x = 0, z = -4.4 }) { const w = this.ward = new Fighter(this, n, 0); w.foe = this.rival; w.full = hp; w.reset(-1, 1); w.name = name; w.grunt = true; w.kin = null; w.pos.set(x, 0, z); w.home = w.pos.clone(); n.show(true); return w; }
  get free() { return !!this.sky.free; }               // all over the map, see roam.js
  get byHand() { return this.auto?.byHand ?? 1; }      // how much of the fight the player fought, see auto.js
  stop() { this.surge?.clear(); this.soulmind?.end(); this.ascend?.end(); this.demon?.clear(); this.horror?.clear(); this.xray?.end(); this.auto?.reset(); this.duo?.end(); this.ultra?.end(true); this.wild?.clear(); this.sky.end(); const all = this.all; T.techStop(this); this.state = 'idle'; this.net = null; for (const f of all) f.away = 0; this.sound?.charge(false); this.sound?.hush?.(); this.fx.clear(); this.drop(); for (const f of all) { f.n.arms?.tricks?.clear(); trickReset(f); f.n.show(true); f.n.onHit = f.n.onStage = null; f.n.rest = 'Idle'; f.n.batter(0, 0); f.n.powerDown(); f.n.play('Idle'); f.n.speed = 1; f.n.travel = true; f.n.reach = 14; if (f !== this.hero && f !== this.rival) f.n.show(false); } }
  press(k) {
    if (this.soulmind?.tap(k)) return; if (k === 'bite') return void this.soulmind?.bite(); if (k === 'auto') return void this.auto?.toggle(); if (this.auto?.on && this.state === 'fight') this.auto.set(false);                    // any button takes the fight back from the auto player
    if (this.auto?.flurry && this.sky.free) return void this.auto.flurry.tap(k);
    if (this.ascend) return void this.ascend.skip();
    if (this.feast) return void this.feast.skip(); if (this.duo) return void this.duo.press(k, 0); if (this.ultra) return void this.ultra.press();
    if (this.demon?.tap(k)) return; if (this.horror?.tap(k)) return;
    if (k === 'ult') return void (this.state === 'fight' && !this.scene && this.ults?.press(this.hero));
    if (this.scene) { if (this.scene.t > 0.35) this.scene = null; return; } if (this.state === 'over' && k === 'special') this.emit('devour', this.hero); if (k === 'tag' || k === 'team') { if (this.state === 'fight') this.team?.press(0, k); return; } if (this.state === 'fight') this.hero.press(k); }
  // the first awakening of each fighter stops everybody else for a moment, so it can be seen; any press goes on
  stare(who) { if (this.net || this.seen.has(who)) return false; this.seen.add(who); this.scene = { who, t: 0 }; return true; }
  knockout(who) { if (this.state === 'over' || this.soulmind?.fell(who) || this.demon?.fell(who)) return; this.wild?.over(); if (this.net && !who.side) this.net.send('ko'); this.state = 'over'; this.winner = who.foe; this.slow = 0.25; this.clock = 2.4 + WIN; this.posed = false; this.sound?.play('ko'); this.sound?.charge(false); this.shake(1.4); this.emit('ko', who); }
  // the winner's own pose, which both players watch before the result comes up
  celebrate() { const w = this.winner, n = w.n, id = w.victory; this.posed = true; this.slow = 1; w.want = null; n.speed = 1; w.freeze = 0; n.rest = 'Idle'; n.play(winMove(id)); { const m = this.team?.cheer(w); if (m) { m.n.speed = 1; m.n.play(winMove(m.victory)); } } this.sound?.play(w.side ? 'lose' : 'win'); this.fx.later(id === 'aura' ? 0.9 : 0.6, () => { if (this.state !== 'over') return; cheer(this.fx, n, id, w.colors); this.sound?.play(id === 'aura' ? 'roar' : 'appear', { level: 80, depth: w.side ? 0.9 : 0.25 }); this.shake(id === 'aura' ? 1.2 : 0.4); }); this.emit('pose', w, id); }
  hear(s) { if (this.net && this.state !== 'idle') this.rival.hear(s); }
  // the two beams have met on the other phone (1), or it lost (2), or neither won (3)
  clash(what) { if (this.net) T.lockTold(this, what); }
  thrown(what) { const f = this.hero; if (what === 'stagger' && this.net && this.state === 'fight' && !f.dead && !f.down) { f.want = null; f.face(1); f.n.play('Stagger'); } }
  // the server says who won: the last blow, the clock, or somebody left
  finish(won) { if (!this.net || this.state === 'idle') return; const lost = won ? this.rival : this.hero; if (this.state === 'over') { this.winner = lost.foe; return; } if (this.state === 'ready') this.state = 'fight'; lost.away = 0; lost.n.show(true); lost.dead = true; if (won) lost.hp = 0; lost.n.speed = 1; lost.n.play('KnockOut'); this.knockout(lost); }
  // tells the other phone about every new move at once, and about everything else twenty times a second
  report(dt) { const h = this.hero; if ((this.since += dt) < 0.05 && h.n.starts === this.sent) return; this.since = 0; this.sent = h.n.starts; this.net.send('s', h.state()); if (this.landed > 0) { this.net.send('hit', [Math.round(this.landed * 10) / 10]); this.landed = 0; } }
  stage(f, s, form) { const S = this.sound; if (s === 'gather') S?.play('gather', { level: form.level }); if (S?.takes) S.yell(f.n, s, form, f === this.player); else if (s === 'strain') S?.play('roar', { depth: f.side ? 0.95 : 0.25, level: form.level }); if (s === 'burst') { S?.play('burst', { level: form.level }); this.shake(form.race ? 1.6 : 1); burst(f, form); this.fx.dust(f.pos.clone().setY(0.05), 2); const r = f.rank('power'); f.practise('power', 4); if (f.pos.distanceTo(f.foe.pos) < (r >= 5 ? 4 : 2.4) && f.foe.safe <= 0 && !f.foe.down && this.state === 'fight') f.foe.take(f, { dmg: r >= 3 ? 65 : 30, react: 'KnockDown', freeze: 0.05, heavy: true, skill: 'power' }); if (!f.side) this.gang?.splash(f, f.pos, r >= 5 ? 4 : 2.4, { dmg: r >= 3 ? 65 : 30, react: 'KnockDown', heavy: true, skill: 'power' }, f.foe); } this.emit('stage', f, { stage: s, form }); }
  bound(f) { if (this.sky.free || this.sky.on && this.sky.busy(f)) return; const ARENA = this.sky.on ? 14 : this.gang?.edge || 8.5; const r = Math.hypot(f.pos.x, f.pos.z); if (r > ARENA) { f.pos.x *= ARENA / r; f.pos.z *= ARENA / r; } }
  update(dt, input = {}) {
    this.surge?.frame(dt);                       // the souls inside fight for control, see surge.js
    if (this.xray) dt = this.xray.time(dt);                      // slow motion of an x-ray hit, see xray.js
    // while a soul is being eaten (feast.js) nothing else happens
    if (this.ascend) { this.ascend.step(dt); return; }      // or the last form comes out (final-scene.js)
    if (this.feast) { this.time += dt; this.feast.step(dt); return; }
    // and while both of a team attack together (duo.js)
    if (this.duo) { this.time += dt; this.duo.step(dt, input.guard); return; }
    if (this.ultra) { this.time += dt; this.ultra.step(dt); if (this.auto?.on && this.ultra) this.auto.beat(this.ultra); return; }
    if (this.mixshow?.frame(dt)) return;                       // the first time a fused attack is used (mix-scene.js)
    if (this.soulmind?.frame(dt)) return;                      // a soul is bitten, or fought for in the mind (soul-mind.js)
    if (!this.soulmind?.on) { if (this.demon?.frame(dt)) return; if (this.horror?.frame(dt)) return; }                           // the inner demon takes the body
    if (this.state === 'idle') return; this.time += dt; let { hero, rival } = this;
    if (this.state === 'ready' && (this.clock -= dt) <= 0) { this.state = 'fight'; this.emit('fight'); }
    if (this.state === 'over') { this.clock -= dt; this.slow += (1 - this.slow) * (1 - Math.exp(-dt * 0.9)); if (!this.posed && this.clock <= WIN + 0.5 && (this.winner.n.moves[this.winner.n.current].loop || this.clock <= WIN - 0.4)) this.celebrate(); if (this.clock <= 0 && !this.told) { this.told = true; this.emit('result', this.winner); } } else { this.told = false; this.slow = this.bullet > 0 ? 0.32 : 1; } this.bullet -= dt;
    this.ults?.tick(dt); if (this.ultra) return; const t = dt * this.slow; const X = this.auto; X?.step(t); if (X?.flurry) { X.flurry.step(t); for (const f of this.all) if (!f.gone) this.bound(f); this.sky.step(t); this.fx.update(t); return; } const W = this.sky.free; if (W) { W.input = input; if (X?.on) input = W.pilot(hero, t); else W.steer(hero, input); } else if (X?.on) input = X.drive(hero, t); if (this.scene && ((this.scene.t += dt) > 6 || !this.scene.who.n.transforming || this.state !== 'fight')) this.scene = null; const still = this.scene?.who, own = f => still && f !== still ? 0 : t; if (this.team) { this.team.step(still ? 0 : t); if (this.duo) return; ({ hero, rival } = this); } T.lockTick(this, t); if (this.net) { rival.follow(t); hero.update(t, input.move, input.guard, input.charge); if (this.state !== 'over') this.report(dt); } else if (this.gang) { const G = this.gang; if (!still) G.step(t); hero.update(own(hero), input.move, input.guard, input.charge); for (const f of G.mob) { if (f.gone) continue; const A = G.turns.includes(f) ? this.think(own(f), f, f.ai) : f.prey ? G.hunt(f, own(f)) : G.wait(f, own(f)); f.update(own(f), A.move, A.guard, A.charge); } if (this.ward) this.ward.update(own(this.ward), G.shy(this.ward), false, false); } else { if (!X?.on) this.mind?.step(t); const ai = W ? W.pilot(rival, own(rival)) : X?.on ? X.drive(rival, own(rival)) : this.think(own(rival)); hero.update(own(hero), input.move, input.guard, input.charge); rival.update(own(rival), ai.move, ai.guard, ai.charge); }
    this.sound?.charge(this.state === 'fight' && (hero.charging || rival.charging)); if (this.sound?.takes) for (const f of this.all) if (this.state === 'fight' && f.charging) this.sound.yell(f.n, 'charge', f.form, f === this.player); else if (this.sound.yells.get(f.n)?.mode === 'charge') this.sound.quiet(f.n);
    // bodies never overlap
    ({ hero, rival } = this); if (this.gang) { const L = this.all.filter(f => !f.gone && !f.away && !f.down); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { a.copy(L[j].pos).sub(L[i].pos).setY(0); const d = a.length(); if (d < 0.82) { if (d < 1e-3) a.set(1, 0, 0); else a.divideScalar(d); L[i].pos.addScaledVector(a, (d - 0.82) / 2); L[j].pos.addScaledVector(a, (0.82 - d) / 2); } } } else if (!hero.away && !rival.away && !hero.down && !rival.down && !hero.rush && !rival.rush && !hero.tagIn && !rival.tagIn && !(this.sky.free && Math.abs(hero.pos.y - rival.pos.y) > 1.7)) { a.copy(rival.pos).sub(hero.pos).setY(0); const d = a.length(); if (d < 0.82) { if (d < 1e-3) a.set(0, 0, 1); else a.divideScalar(d); const push = (0.82 - d) / 2; hero.pos.addScaledVector(a, -push); if (!this.net) rival.pos.addScaledVector(a, push); } }
    for (const f of this.all) { if (f.gone) continue; const p = !f.away && this.wreck?.mind(f); if (p) f.crash(p); this.bound(f); } this.sky.step(t); this.fx.update(t);
  }
  // ---------- the computer opponent: every fraction of a second it looks at the situation and picks a plan
  think(dt, me = this.rival, A = this.ai) {
    if (this.sky.on && this.sky.busy(me) || this.sky.on && this.sky.busy(this.hero) && this.sky.flight) { A.guard = A.charge = false; A.move.set(0, 0, 0); return A; }
    if (this.spar) return spar(this, dt, me, A);
    if (!this.gang && !this.practice && me === this.first && this.mind?.act(dt, A)) return A;              // an answer to a move he remembers, see memory.js
    const foe = this.hero, D = this.difficulty, R = Math.random; A.t -= dt; if (this.practice && this.state === 'fight' && me.hp < HP && me.chip < -1.2 && !me.down) me.hp = me.shown = HP; if (this.practice) me.energy = 0.4; if (this.state !== 'fight' || me.dead || me.dazed > 0 || this.practice) { A.guard = A.charge = false; A.move.set(0, 0, 0); return A; }
    { const d = me.pos.distanceTo(foe.pos); if (T.techThink(this, me, A, d)) { A.guard = A.charge = false; A.move.set(0, 0, 0); return A; } }
    a.copy(foe.pos).sub(me.pos).setY(0); const d = a.length(), to = a.normalize().clone(), side = V().set(to.z, 0, -to.x).multiplyScalar(A.side), threat = foe.attacking && d < 2.4;
    if (threat && !A.seen) { A.seen = true; const r = R(); if (me.free) { if (r < [0.12, 0.36, 0.56][D]) { A.plan = 'guard'; A.t = 0.35 + R() * 0.4; } else if (r < [0.16, 0.46, 0.70][D]) { A.move.copy(R() < 0.5 ? side : to).multiplyScalar(R() < 0.5 ? 1 : -1); me.move = A.move; me.press('dodge'); A.t = 0.3; } } else if (/^(Hurt|Juggle)/.test(me.n.current) && me.energy > 0.2 && r < [0.02, 0.14, 0.28][D] / (1 + 0.14 * foe.combo)) me.press('vanish'); } if (!foe.attacking) A.seen = false;
    if (me.n.current === 'GuardHit' && me.free && d < 1.9 && R() < dt * [1, 4, 8][D]) { me.press(R() < 0.4 ? 'heavy' : 'attack'); A.plan = 'combo'; A.hits = 2 + D; A.t = 0.9; }                  // strikes back out of a block
    if (foe.n.current === 'Stagger' && me.free && d < 2.2 && A.plan !== 'combo' && R() < dt * [2, 7, 14][D]) { me.press('attack'); A.plan = 'combo'; A.hits = 3 + D; A.t = 1.2; }
    const cast = casts(foe.n.current); if (cast && !A.dodgeCast) { A.dodgeCast = true; A.react = [0.75, 0.42, 0.25][D] < R() ? (foe.n.moves[foe.n.current].hits?.[0] ?? foe.n.moves[foe.n.current].hit) - 0.02 : 99; } if (!cast) A.dodgeCast = false; if (cast && foe.n.time > A.react && me.free) { A.react = 99; if (R() < 0.5 && me.energy > 0.15) me.press('vanish'); else { A.plan = 'guard'; A.t = 1.3; } }
    if (A.plan === 'combo' && A.hits > 0 && me.landed && me.n.time > 0.12 && STRIKES[me.n.current]) { me.landed = false; A.hits--; if (A.hits === 0 && R() < 0.35 && me.n.current !== 'Uppercut') me.press('heavy'); else me.press('attack'); }
    if (A.t <= 0 && me.free) {
      const r = R(), lull = [0.50, 0.20, 0.06][D]; A.side = R() < 0.5 ? 1 : -1; const open = foe.n.current === 'Stagger' || foe.charging || foe.n.transforming;
      if (!me.form && me.energy > 0.5 && (me.hp < (me.full || HP) * 0.72 || foe.form) && d > 1.6 && r < 0.55) { me.press('power'); A.plan = 'wait'; A.t = 0.5; }
      else if (me.energy > 0.42 && (me.hp < (me.full || HP) * 0.5 || foe.form?.race) && d > 1.6 && r < 0.5 && nextForm(me)) { me.press('power'); A.plan = 'wait'; A.t = 0.5; }      // the last card: the race form
      else if (me.energy > 0.5 && d > 1.3 && !foe.down && r < (open ? 0.6 : 0.13 + 0.06 * D)) { me.press('special'); A.plan = 'wait'; A.t = 1.2; }
      else if (foe.down) { if (me.energy < 0.6) { A.plan = 'charge'; A.t = 0.7 + R() * 0.5; } else { A.plan = R() < 0.5 ? 'circle' : 'back'; A.t = 0.6; } }
      else if (d > 4.2) { if (r < 0.28 && me.energy > 0.2) { me.press('shot'); A.plan = 'wait'; A.t = 0.45; } else if (r < 0.45 && me.energy < 0.7) { A.plan = 'charge'; A.t = 0.6 + R() * 0.8; } else { A.plan = 'close'; A.t = 0.7; } }
      else if (d > 1.7) { if (r < lull) { A.plan = 'circle'; A.t = 0.5 + R() * 0.7; } else if (r < lull + 0.14 && me.energy > 0.3) { me.press('vanish'); A.plan = 'combo'; A.hits = 2 + Math.floor(R() * 3); A.start = true; A.t = 0.32; } else if (r < lull + 0.24) { me.press('shot'); A.plan = 'wait'; A.t = 0.4; } else { A.plan = 'close'; A.t = 0.45; } }
      else if (r < lull) { A.plan = R() < 0.5 ? 'guard' : 'back'; A.t = 0.35 + R() * 0.5; }
      else if (r < lull + 0.16) { me.press('heavy'); A.plan = 'wait'; A.t = 0.7; }
      else { A.plan = 'combo'; A.hits = R() < [0, 0.16, 0.32][D] ? 9 : 1 + Math.floor(R() * (3 + 1.5 * D)); me.press('attack'); A.t = 0.45 + (A.hits > 6 ? 0.45 : 0.2) * A.hits + [0.7, 0.25, 0.05][D]; }
    }
    if (A.plan === 'combo' && A.start && me.free) { A.start = false; me.press('attack'); A.t = 1; }
    A.guard = A.plan === 'guard'; A.charge = A.plan === 'charge' && d > 1.8; A.move.set(0, 0, 0);
    if (A.plan === 'close') { if (d > 1.35) A.move.copy(to); else A.t = 0; } if (A.plan === 'circle') A.move.copy(side).multiplyScalar(0.7); if (A.plan === 'back') A.move.copy(to).multiplyScalar(-0.7);
    return A;
  }
}
