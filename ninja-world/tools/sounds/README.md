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
| perc_snap, perc_snap2 | SoundCollectah, Peram | freesound.org 109400, 158615 |

The `k` files were taken from the npm package `media-cut-workbench-sounds-sfx` 0.1.0 (its number is the file number), `kf`, `bo`, `gr`, `knu` and `ksw` from Ubuntu's `cdogs-sdl-data`, `perc_` from `sonic-pi-samples`, `msw` from `minetest-mod-mobs-redo`. Each of those packages states the licence file by file. Taken on 2026-12-23.

To change a sound, edit its recipe in `bank.py`, run it, copy `hits.bin` here and `index.json` into `SIZES` in `hits.js`, then run `node tools/stamp.mjs`. Listen to all of them with `tests/sounds.cjs`.
