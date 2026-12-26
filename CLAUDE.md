# Working on Sumi mech

A three.js mech game set around Sydney Harbour. Plain JavaScript modules. `npm run build` packs them into `sumi-mech.html`, the file to double-click and play; `npm start` serves the unpacked files while you work. README.md lists which file does what.

## Rules for the look

- Only black, grey, white, pink and green. This covers the 3D scene, the page and effects.
- Everything should read as Japanese wash ink. New 3D objects use the `ink()` or `FL()` materials, never stock three.js materials.
- Mechs are original designs with Australian animal names. Don't copy BattleTech or any other game's machines or names.
- Page text is in Australian English and at least 13px.

## Rules for the code

- Tunable numbers go in `src/balance.js`, not in the files that use them.
- A value changed from more than one file lives on `game` in `src/state.js`. Imported names can't be reassigned.
- Files import each other in circles. That's fine inside functions, but code that runs while a file loads may only use files that load before it. `npm test` catches mistakes.
- Library versions are pinned in three places that must agree: `index.html` (three), `src/physics.js` and `src/music.js`, and `package.json` for the tests.
- Anything new loaded over the network or from `assets` must also be packed by `tools/build.mjs`. Never edit or commit `sumi-mech.html`.
- Physics, music and voices are optional. The game must still play when they fail to load.
- Radio voices stay off until the player turns them on.
- `src/radio-bank.js` and `assets/radio.mp3` are generated. See `tools/voice/README.md`.
- Keep the voice credit in the game and in CREDITS.md.

## Before finishing a change

Run `npm run format` and `npm test`, look at the pictures in `tests/shots`, and add a line to `CHANGELOG.md`. Work on a branch, not on `main`.
