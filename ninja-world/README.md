# Ninja world

A 3D open world action game for phones, played sideways: create a ninja, fly over a huge island, find scrolls, and fight 15 rivals. It is an installable web app and works offline once it has loaded.

Plain HTML and ES modules. No framework and no build step; three.js and the fonts are in the folder.

## Changing the game

After changing any file, run `node tools/stamp.mjs`. It writes each file's fingerprint into `sw.js`, which is how phones know what to fetch again. Players get the new version the next time they start the game after it has been fetched.

- `game.js` starts the game and switches between the dojo and the world
- `dojo.js` home screen, forms and character creator; `explore.js` open world
- `duel.js`, `rivals.js` the fights and the 15 rivals (add rivals only at the end: saves count by position)
- `first.js` the first start: name, clothes, and the free scroll with its odds
- `train.js` levels: what training is worth and what each level costs; `hall.js` the training dojo and its dummies
- `motion.js` scene wipes, speed lines and pops; the slants and entrances are at the end of the styles in `index.html`; the living home screen is in `dojo.js` and `stage.js`
- `pad.js` game controllers: which button does what, and moving through menus
- `account.js` sign up, log in and the save that follows a player between phones; its database side is `server/accounts.sql`. Switched off (`ON`) until that file is in the database
- `app.js`, `sw.js`, `manifest.webmanifest` the installable app

## Running and testing

    python3 -m http.server 8000                 # then open http://localhost:8000
    TOUCH=1 node tests/run.cjs tests/b.cjs 740 360   # controls and layout on a phone (needs Playwright)
    psql -v ON_ERROR_STOP=1 -f tests/accounts.sql    # accounts, on an empty local database; then PART=1, 2 and 3 of tests/account.cjs
    node tests/app.cjs <a copy of this folder>       # offline play and updating
