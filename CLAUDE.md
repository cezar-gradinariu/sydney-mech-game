# Working on Sumi mech

A three.js mech game set in Sydney Harbour and three wilder places. Plain JavaScript modules. `npm run build` packs them into `sumi-mech.html`, the file to double-click and play; `npm start` serves the unpacked files while you work. README.md lists which file does what.

## Rules for the look

- Mostly black, grey and white. This covers the 3D scene, the page and effects. Colour is an accent, and each has a job:
  - pink: blossom, enemies' trim and warnings
  - green: parks, leaves, your mech and good news
  - yellow: the sun and its light, desert sand, and the smoke behind missiles
  - ochre: sandstone, tiled roofs, bark, rock and mud
  - amber: fire, explosions and flares
  - jacaranda violet: some of the blossom
  - very faint blue: water only
  - in the mech bay only: rust, hazard yellow, warning red, and the pale blue of a welder's arc
  - on the bay's cards and parts only: one colour for each group of parts (`.g-…` in `styles.css`), and steel blue for armour, darker for more
- Don't add another colour without asking. The palette is at the top of `src/ink.js`.
- Everything should read as Japanese wash ink. New 3D objects use the `ink()` or `FL()` materials, never stock three.js materials.
- Mechs are original designs with Australian animal names. Don't copy BattleTech or any other game's machines or names.
- Page text is in Australian English and at least 13px.

## Rules for the code

- Tunable numbers go in `src/balance.js`, not in the files that use them.
- A value changed from more than one file lives on `game` in `src/state.js`. Imported names can't be reassigned.
- Files import each other in circles. That's fine inside functions, but code that runs while a file loads may only use files that load before it. `npm test` catches mistakes.
- Library versions are pinned in three places that must agree: `index.html` (three), `src/physics.js`, and `package.json` for the tests.
- Anything new loaded over the network or from `assets` must also be packed by `tools/build.mjs`. Never edit or commit `sumi-mech.html`.
- Physics and voices are optional. The game must still play when they fail to load.
- There is no music. The ambience is made in code, stays at 15–25% of the guns' loudness and keeps to low pitches, so it never covers weapons, warnings or voices.
- Radio voices stay off until the player turns them on.
- `src/radio-bank.js` and `assets/radio.mp3` are generated. See `tools/voice/README.md`.
- Keep the voice credit in the game and in CREDITS.md.

## Before finishing a change

Check features against `docs/design.md`, and note surprising choices in `docs/decisions.md`.

Run `npm run format` and `npm test`, look at the pictures in `tests/shots`, and add a line to `CHANGELOG.md`. Work on a branch, not on `main`.
