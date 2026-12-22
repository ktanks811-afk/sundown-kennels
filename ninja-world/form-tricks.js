// What each form can do in a fight that no other form can. An element has one trick, with its own opening and button; the form's level adds a twist to it.
//   trickOf(form)      { el, name, how, key, twist: { name, text } } for an element form
//   TRICKS, TWISTS     15 elements and 20 levels: 300 different pairs
// These are only the names and the words, for the forms screen. The rules, moves and effects are in form-fight.js.
export const TRICKS = {
  Ember: { name: 'Flashpoint', key: 'heavy', how: 'Land three hits to set them on fire, then press Heavy to blow it up.' },
  Storm: { name: 'Lightning Dash', key: 'attack', how: 'Dodge a blow at the last moment, then press Attack to flash through them as lightning.' },
  Tide: { name: 'Riptide', key: 'heavy', how: 'Raise your guard just before a blow lands, then press Heavy to throw it back as a wave.' },
  Frost: { name: 'Cold Snap', key: 'shot', how: 'Land two shots, then press Shot again to freeze them solid.' },
  Gale: { name: 'Sky Chase', key: 'attack', how: 'Launch them, then press Attack to fly after them and keep hitting in the air.' },
  Stone: { name: 'Quake', key: 'heavy', how: 'Block two blows, then press Heavy to give it all back through the ground.' },
  Venom: { name: 'Viper Bite', key: 'attack', how: 'Vanish, then press Attack as you arrive. The poison keeps working.' },
  Blossom: { name: 'Petal Escape', key: 'dodge', how: 'Press Dodge while you are being hit. They strike petals and you are behind them.' },
  Lunar: { name: 'Crescent', key: 'shot', how: 'Press Shot straight after any dodge to throw a blade of moonlight.' },
  Solar: { name: 'Sunburst', key: 'heavy', how: 'Charge for a moment, then press Heavy to let the sun out all around you.' },
  Void: { name: 'Event Horizon', key: 'heavy', how: 'Press Heavy from far away to drag them into your fist.' },
  Crystal: { name: 'Shard Storm', key: 'shot', how: 'Every hit grows a crystal around you. With three or more, press Shot to fire them all.' },
  Crimson: { name: 'Blood Debt', key: 'attack', how: 'Lose health, then press Attack before it fades to claw most of it back.' },
  Spirit: { name: 'Twin Soul', key: 'heavy', how: 'Vanish, then press Heavy. Your spirit stays behind and you both strike at once.' },
  Dragon: { name: 'Dragon Dive', key: 'heavy', how: 'Knock them down, then press Heavy to come down on them as a dragon.' },
};
// in the order of the levels, 1 to 20
export const TWISTS = [
  ['Spark', 'Gives back a little energy.'], ['Fang', 'Bites a second time.'], ['Claw', 'Tears straight through a guard.'], ['Fist', 'Drives them right back.'], ['Edge', 'Cuts 25% deeper.'],
  ['Howl', 'Leaves them stunned, and hits everyone close by.'], ['Veil', 'Nothing can touch you for a second after.'], ['Talon', 'Pulls them back to you for the next hit.'], ['Surge', 'Gives back a lot of energy.'], ['Shade', 'Your shadow repeats it a moment later.'],
  ['Crest', 'The next blow against you loses most of its force.'], ['Fury', 'Every one that lands makes the next one stronger.'], ['Wing', 'Throws them high into the air.'], ['Halo', 'Heals you.'], ['Warden', 'Steals their energy.'],
  ['Titan', 'Slams them down hard enough to crack the ground.'], ['Crown', 'You can do it twice in a row.'], ['Sovereign', 'Time stops for them.'], ['Ascendant', 'Your next Special costs half.'], ['Eternal', 'Your shadow repeats it, it heals you, and it gives back energy.'],
].map(([name, text]) => ({ name, text }));
export const trickOf = (form, rank = form.rank) => TRICKS[form.element] && { el: form.element, ...TRICKS[form.element], twist: TWISTS[Math.min(TWISTS.length, Math.max(1, rank)) - 1] };
