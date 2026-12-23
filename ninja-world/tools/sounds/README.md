# Where the hit sounds come from

`hits.bin` holds every recorded sound of the game: punches, kicks, blocks, blades, wooden and iron weapons, whooshes, falls, the straw dummies, bones and blood.
`bank.py` mixes them from the recordings in `recordings/`. All of these are CC0 (public domain): free to use, change and sell, with no credit needed. The ring of steel on steel is calculated, and struck with a recording of a real knife.

| Files | Made by | Source |
|---|---|---|
| k025 k026 k027 k158 k159 | Kenney, Impact Sounds | kenney.nl/assets/impact-sounds |
| k104 | Kenney, RPG Audio | kenney.nl/assets/rpg-audio |
| k001 k002 k003 k008 k009 | Ben Burnes, Micro Pack Organic Wooshes | github.com/lavenderdotpet/CC0-Public-Domain-Sounds |
| k019 k020 k021 | Ben Burnes, Retail Therapy Sample Pack | same collection |
| k028 k098 k099 | Ben Burnes, Micro Pack Melon | same collection |
| k173 | 100 CC0 SFX, key_open_01 | same collection |
| kf0 to kf8 | lmbubec, MrPokephile | freesound.org 118792, 155973 |
| bo0 to bo9 | blukotek | freesound.org 249319 |
| gr0 to gr9 | Ali_6868 | freesound.org pack 21608 |
| knu | borq1 | freesound.org 475965 |
| ksw | freefire66, Qat | freesound.org 175953, 107590 |
| msw, perc_swash | qubodup | freesound.org 60009 and mobs_redo |
| perc_impact1 | hullum | freesound.org 415578 |
| yell-man4, yell-man6, yell-man7 | JohnsonBrandEditing | freesound.org 173944 |
| yell-woman2 | tcrocker68 | freesound.org 235592, 235595 |
| yell-woman3 | pushkin | freesound.org 241591 |
| perc_snap, perc_snap2 | SoundCollectah, Peram | freesound.org 109400, 158615 |

The `k` files were taken from the npm package `media-cut-workbench-sounds-sfx` 0.1.0 (its number is the file number), `kf`, `bo`, `gr`, `knu`, `ksw` and `yell` from Ubuntu's `cdogs-sdl-data`, `perc_` from `sonic-pi-samples`, `msw` from `minetest-mod-mobs-redo`. Each of those packages states the licence file by file. Taken on 2026-12-23.

To change a sound, edit its recipe in `bank.py`, run it, copy `hits.bin` here and `index.json` into `SIZES` in `hits.js`, then run `node tools/stamp.mjs`. Checked by `tests/sounds.cjs` and `tests/screams.cjs`.

The yells of ninjas powering up are in `screams.bin`, made by `screams.py`. A new recording, such as the player's own scream, needs one line there and its name in `PLAYER` in `scream.js`; every race and form then repitches it.
