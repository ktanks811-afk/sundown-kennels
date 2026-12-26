# Trap Alchemy

Called "Ninja world" until 2026-12-23. The folder, the web address and the save keys keep the old name on purpose: players' saves hang on them. The title is `title.svg`; the same letters are in `loading.jpg`.

A 3D open world action game for phones, played sideways: create a ninja, fly over a huge island, find scrolls, and fight 15 rivals. It is an installable web app and works offline once it has loaded.

Plain HTML and ES modules. No framework and no build step; three.js and the fonts are in the folder.

## Changing the game

After changing any file, run `node tools/stamp.mjs`. It writes each file's fingerprint into `sw.js`, which is how phones know what to fetch again. Players get the new version when they start the game or come back to its home screen.

- `game.js` starts the game and switches between the dojo and the world
- `volume.js` the volume of the loading song on the home screen: minus, five bars, plus
- `song.js` the loading song (`song.m4a`, made by Kimari; without the file the game starts in silence): from opening the game until the player is in the world. The loading picture is `loading.jpg`; `game.js` takes it away once everything is loaded and has been drawn once
- `form-tricks.js` each element's trick and each level's twist in words; `form-fight.js` how a trick opens, plays and lands; `forms-screen.js` the Forms screen: the twenty steps of the one form the ninja has and what is mixed into it, with "Try it"; nothing is chosen there (test: `tests/forms.cjs`)
- `radio.js` the radio of the open world: Kimari's songs while roaming and through the fights there, in three stations (test: `tests/radio.cjs`)
- `dojo.js` home screen, forms and character creator; `explore.js` open world
- `duel.js`, `rivals.js` the fights and the 15 rivals (add rivals only at the end: saves count by position)
- `first.js` the first start: name, clothes, and the free scroll with its odds
- `grind.js` what has to be earned: which level opens the race form, fusion, the ultimate and the beast, the pieces of souls and elements every knockout gives, how likely the player is to endure a soul (`odds`; anybody may try to eat any soul, strength decides), what beating somebody of the crowd is worth, and `carry()`, which brings saves from before the grind over without losing anything (test: `tests/grind.cjs`)
- `bounty.js` what to fight for next: three bounties at a time, the daily chest (three bounties on one day; missed days cost nothing), wins in a row (up to 50% more training) and the ninja title by knockouts. Only fights by hand count. `fighters.js` marks who counts for a bounty (test: `tests/bounty.cjs`)
- `stride.js`, `stride-fx.js`: the soul moves. Hold the button in the world (KeyF, LB) and the biggest soul decides how the ninja travels: tunnel, dive, lightning up cliffs, shadow through rock, pounces, a charged leap, a serpent, crows, threads, a comet. The second blood adds its trail, burst and half of the name, the others help where the first cannot go on. Coming out under fighters hits them (`crowd.ambush`). Others online get the move as `~kind lead second` at index 9 of their place. Test: `PART=1..4 TOUCH=1 node tests/run.cjs tests/stride.cjs 844 390`, `node tests/stride-online.cjs`.
- `train.js` levels: what training is worth and what each level costs, and the one form the player has (`form`: the scroll's power at the level trained to, with every eaten soul mixed in by `soul.js`; nobody picks an element or a form) and what is in the blood (`strands()`: the scroll, the souls, elements won from masters); `hall.js` the training dojo and its dummies
- `skills.js` mastery: every move, power and weapon ranks up from 1 to 5 by being used; the words and costs are there, what a rank does is in `ninja-fight.js`
- `armory.js` coins, prices, what the player owns and holds; `shop.js` the shop building, `market.js` the shop screen. Coins are saved as everything ever earned, and what is owned is taken off
- `sky.js` flying in fights: the land moves while the fighters stay near the middle, throws through mountains and floating rocks, chases, the flight camera (tests: `tests/air.cjs`, `tests/airfight.cjs`)
- `team.js`, `duo.js`, `tag.js` tag team fights: `team.js` the rules (swapping, the shared gauge, the partner who comes in, what a computer team does), `duo.js` the team ultimate, `tag.js` the partner in the menu, the two buttons and the bars. `fight.hero` and `fight.rival` are whoever is in the ring; `fight.player` is always the player's own ninja
- `combo.js` wild combos: the W_ moves for bare hands and weapons, which one comes next, being juggled, the finishers and their events (tests: `tests/combo.cjs`); `flow.js` smooth clips, and a body that leans, shakes and looks (test: `tests/smooth.cjs`)
- `xray.js` the x-ray hit at the end of a good combo: slow motion, the camera along the weapon, and the bone that breaks. It starts from the events `comboend` and `combohit` (`combo.js`), plays at most every ten seconds and always for the last blow; `fight.xray.on` while it runs. Online only the bones show for a moment. `bones.js` the skeleton all ninjas share, built in code, and how a bone breaks. `gore.js` blood: drops, stains, dripping blades, knives that stay in; the player's switch is saved as `gore` (test: `tests/xray.cjs`)
- `auto.js` auto fight: both fighters go all out by themselves (`fight.auto`), the fast exchange (`auto.flurry`), the button and "Take over"; `fight.byHand` says how much of a fight was played. `cinema.js` its action movie camera, shot by shot. Not online and not in trials (tests: `tests/watch.cjs`, `tests/auto.cjs`)
- `poses.js` victory poses; `weather.js` day, night and storms (by the clock, so the same for everyone); `wreck.js` things that break and craters
- `techs.js` the learned powers: names, prices, the level that opens each and which three are on the buttons; `ninja-techs.js` what they do in a fight, also changing weapons, the great shuriken and beam clashes; `ninja-techfx.js` how they look
- `fusion.js` two or three elements fused into one power: the names, the screen, the scene and how it grows
- `races.js` the ten races and their 300 forms (add races only at the end: form numbers count by position); `lineage.js` the Race screen, what a race gives, body evolution, light and dark path, rebirth
- `race-gear.js` tails, horns, wings and marks; `race-moves.js`, `race-arts.js` each race's awakening and special; `race-fight.js`, `race-tricks.js` what a race and its forms do in a fight
- `strain.js` what eaten souls make of a ninja: nobody turns into what they ate and nothing is worn or taken off. The souls in the order they were eaten make one strain with its own name, build and fused power, and `feed(strain, soul)` adds one more. The strain travels as the third part of `kin` on the line (checked in `api/online.js`, so deploy both together) and in `kin.soul` and `ninja.soul`; a save or a phone with one plain soul counts as a strain of one
- `soul.js` the form, tricks and tails of a strain; `blend-gear.js` the body parts it grows, `blend-art.js` its fused special, `physique.js` how the build changes with what was eaten (lean, huge, long arms). Eaten souls are kept in `lineage.js`, whose Souls tab only shows them
- `rare.js` eight secret mixes that wake when three certain bloods meet in one body (`rareOf(strain)`, worked out from the strain, so nothing is saved or sent). `rare-gear.js` what each wears, `rare-art.js` its own special. The game never tells which three; the Souls page shows only those found. `name-slam.js` the name of a new body, slammed in at the end of the mutation in `feast.js`; whoever wants to know of it sets `G.onMutate(ninja, strain, at)`. Test: `PART=1`, `tests/rare.cjs`
- `surge.js` the souls fight for control (`fight.surge`, `fighter.surging`): from time to time the strongest soul takes over for a few seconds, bends the body and the moves its way, strikes along and lends its special; a knockdown lets the next one take over. Online the race travels in the flags of `Fighter.state()`, bits 512 to 4096. Test: `PART=2`, `tests/rare.cjs`
- `soul-mind.js` eating during a fight (`fight.soulmind`): `bite` on a weak opponent, then the fight against the giant twisted soul inside the player's own mind (`WEAK`, `LIMIT`, `GIANT`, `giantOf(odds)`); winning blends the soul in, losing leaves the player empty and dazed for a moment. One try per fight. Not in online duels, stories, tasks, gangs or teams. `dna-mind.js` the place it happens in. `feast.js` the scene after it, and the whole scene online and in the demon waves (`fight.feast` while it plays), with a second ending for a soul that is too strong (`held: false`). Test: `PART=1` to `4`, `tests/soul.cjs`
- `dna.js` also draws the Blood sheet: a family tree with a strand for every soul eaten, the biggest glowing the most
- `final.js` the final form: a race at form 30 and the two biggest eaten bloodlines, both grown big enough, fuse into one body. Its blood (`dna`) holds a random seed, drawn once, that decides the sides, the seal, the skin and the shape, so no two are alike. One number, `FINAL`, stands for all of them; `kin.dna` and `ninja.dna` say which one. `final-gear.js` the body (four more arms, halves of two souls, seal, three-headed spirit), `final-page.js` how souls grow, the last trial and the Final page of the Race screen, `final-scene.js` the fusion scene (`fight.ascend` while it plays), `final-fight.js` how it fights (`fight.finals`): once per fight, out of the race form, with one of eight instincts (test: `tests/final.cjs`)
- `demon.js` the inner demon (`fight.demon`, `G.demon`): it grows with eaten souls and fights won against it (`STAGES`), talks, and once hungry can be let in by a button of its own. Modes: `seize` (the takeover), `rage` (it plays the body itself), `mind` (the fight for control against the player's double), `tamed` (the player has its body for a while). Never while `foe.me`, a task, online, or a practice fight. `demon-body.js` flesh, mouths, eyes and back arms on any ninja; `demon-moves.js` its moves and how hard they hit; `demon-mind.js` the mouth the inner fight happens in. Test: `tests/demon.cjs` (`ODDS=10 STAGE=4` for how hard the inner fight is).
- `ult.js` your own ultimate as data: poses, elements, shapes, finishes and names. `ultimate.js` the screen that makes it, `ult-moves.js` the poses, `ult-fx.js` the pictures, `ult-fight.js` the scene in a fight (`fight.ultra` while it plays, `fight.ults` to use it; the open world is hidden meanwhile). Not used online (test: `tests/ultimate.cjs`)
- `memory.js` rivals remember the player's favourite moves and answer them; `cutin.js` the strip with their eyes and what they say
- `events.js` meteors, village raids, a trader and revenge, one at a time near the player; `trader.js` the tortoise shop and its charms
- `fighters.js` the ninjas who live all over the world: where they are, what they do, and starting a fight with one or a whole group; `cast.js` who they are, how strong and what they pay; `figures.js` draws many of them at once
- `titans.js` the four titans: asleep in the world, the battle, climbing, parts that break, the mad phase, rewards; `titan-body.js` their bodies and movement; `titans.bin` their shapes, made by `python3 tools/titans/sculpt.py` (needs numpy, scikit-image, fast-simplification)
- `story.js` the story mode "Starless": the episode screen, title and result cards, subtitles and choices, and the runner that goes from scene to fight to titan to ending. Saved as `story`. `story-script.js` everything that is said and happens: eight episodes, two endings and the opening, which is cut to `song.m4a`. `story-scene.js` the director: actors, cameras, skipping. `story-cast.js` who everybody is and the acting moves. `story-fx.js` stars, comets and the black sun; `story-score.js` music played live. `story/*.jpg` pictures for the cards, taken from the scenes by `tests/story-stills.cjs`. A fight belongs to the story when `foe.tale` is set (`duel.js`); `explore.cast()` puts a scene on a duel ring
- `camps.js` bandit camps: where they are, how strong, what they pay (add camps only at the end); `gang.js` fighting several at once
- `forge.js` weapon upgrades: costs, damage, legendary names and looks. Materials are saved like coins
- `gps.js` the guide to a place picked on the map: straight there in the air, over land on foot
- `ninja-weapons.js` weapon and item models and numbers; `ninja-poses.js` and `ninja-arms.js` how they are held and swung; `ninja-armfx.js` cuts, throws and weapon specials; `ninja-tricks.js` afterimages, clones and flash steps. A weapon's moves replace the bare-hand moves of the same name, so the fight rules stay the same
- `motion.js` scene wipes, speed lines and pops; the slants and entrances are at the end of the styles in `index.html`; the living home screen is in `dojo.js` and `stage.js`
- `layout.js` the control layout (Origins, Settings, "Controls"): the player moves the touch buttons, makes them bigger or fainter, or swaps the two sides. A new touch button needs a line in its `ITEMS` (tests: `tests/layout.cjs`)
- `pad.js` game controllers: which button does what, and moving through menus
- `build.js` The build: twelve attributes from 40 to 99 that change how the player's ninja fights, what each race and soul is born good and bad at, the DNA points (earned by playing, counted from the best ever reached, so old saves have theirs and nothing is lost) and what the numbers do in a fight. 40 changes nothing. In a duel online both phones know both builds; more health counts as less damage there, because the server counts to 1000. `dna.js` is the first page of Origins: five DNA sheets (Build, Blood, Genes, Body, Points), the turning strand and the helix around the ninja. Test: `tests/build.cjs`.
- `origins.js` Origins: everything about the ninja on one screen (looks, race, souls, powers, weapons, record, settings) and the way to change it. It shows and chooses what is there already and hands nothing out. Race, Forms, Fusion, the creator and the others open on top of it, and it is back when they close; from the world it borrows the dojo and leads back to the same spot. The home buttons it replaced are still in the page, hidden, because it presses them (test: `tests/origins.cjs`)
- `account.js` sign up and log in: online accounts that follow the player from phone to phone (`ON`; without it accounts stay on the device), each with its own ninja and progress
- `server/accounts.sql` the database side of the accounts
- `server/nw-mail/index.ts` the mailer for a forgotten password: a Supabase edge function (JWT check off) that sends the code through Brevo. Its secrets are `NW_MAIL_KEY` and `NW_MAIL_FROM`
- `online.js` playing online: server list, other players in the world, challenges, and the line a duel runs over; `api/online.js` the servers, one Vercel function over WebSockets with nothing stored. In a duel each phone decides what happens to its own ninja (`ninja-fight.js`)
- `app.js`, `sw.js`, `manifest.webmanifest` the installable app

## Running and testing

    python3 -m http.server 8000                 # then open http://localhost:8000
    TOUCH=1 node tests/run.cjs tests/b.cjs 740 360   # controls and layout on a phone (needs Playwright)
    node tests/loading.cjs                      # the loading picture and the song (needs ffmpeg)
    TOUCH=1 node tests/run.cjs tests/shop.cjs 844 390   # weapons, shop, map signs and GPS
    TOUCH=1 node tests/run.cjs tests/skills.cjs 844 390   # mastery ranks
    TOUCH=1 node tests/run.cjs tests/powers.cjs 844 390  # powers, living sword, shuriken, changing weapons, beam clash, fusion
    TOUCH=1 node tests/run.cjs tests/races.cjs 844 390   # races, awakening, race tricks, evolution, paths, rebirth
    TOUCH=1 node tests/run.cjs tests/memory.cjs 844 390  # rivals that remember
    TOUCH=1 node tests/run.cjs tests/events.cjs 844 390  # meteor, raid, trader, revenge (PART=1, 2 or 3 for a third of it)
    TOUCH=1 node tests/run.cjs tests/camps.cjs 844 390   # bandit camps (raid.cjs: how hard they are)
    TOUCH=1 node tests/run.cjs tests/forge.cjs 844 390   # materials and weapon upgrades
    TOUCH=1 node tests/run.cjs tests/wreck.cjs 844 390   # things that break; also poses.cjs, wear.cjs, sky.cjs, lobby.cjs
    TOUCH=1 node tests/run.cjs tests/titans.cjs 844 390   # titans (titan-bot.cjs: how hard they are)
    TOUCH=1 node tests/run.cjs tests/tag.cjs 844 390     # tag team, moment by moment (tagfight.cjs: whole fights, win rates)
    TOUCH=1 node tests/run.cjs tests/watch.cjs 844 390   # auto fight: the button and taking over (auto.cjs: whole fights, win rates, what the camera shows)
    TOUCH=1 node tests/run.cjs tests/sounds.cjs 844 390   # recorded hits (screams.cjs: the yell while powering up); where they come from: tools/sounds/README.md
    TOUCH=1 node tests/run.cjs tests/account.cjs 844 390   # accounts on the device; account-online.cjs and accounts.sql test the online ones against a local database
    node tests/online.cjs                       # two players: servers, challenges, duels, a dropped line (npm install first; SITE_URL=... tests a live site)
    node tests/waves.cjs                        # demon waves with two players side by side; N=4 for a full team
    node tests/app.cjs <a copy of this folder>       # offline play and updating
