# Working on Sumi mech

A three.js mech game set in Sydney Harbour and ten wilder ones. Plain JavaScript modules. `npm run build` packs them into `sumi-mech.html`, the file to double-click and play; `npm start` serves the unpacked files while you work. README.md lists which file does what.

## Rules for the look

- The world is painted in colours that make sense: blue skies, warm haze near the sun, green grass, red sand, deep water with pale shallows, brick and glass. It should look like a watercolour, not a photo: ink outlines, paper showing through where the light falls, cool blue shadows.
- Each place has its own colours in `TINT`, at the top of `src/ink.js`. Take ground, water, rock, dirt and leaves from there, so dust and debris match the land they came from.
- Some colours have a job, so nothing else should be mistaken for them:
  - pink: enemies' trim and markings, warnings, their missiles, and blossom
  - green on machines and markings: you, your squad and good news
  - yellow smoke: behind missiles only
  - white to yellow, orange, red and then black: anything hot or burning, in that order as it cools
  - in the Opal caves only: glowing opal, in blue, milk, violet and fire-orange (`opal()` in `src/ink.js`). Never pink or green
  - in the far north only: the laboratory's tanks and the spores out of them, glowing blue and violet
  - in the mech bay and the Rust yards only: rust, hazard yellow, warning red, and the pale blue of a welder's arc
  - on the bay's cards and on parts, there and in the campaign's store, only: one colour for each group of parts (`.g-…` in `styles.css`), and steel blue for armour, darker for more
  - on the campaign's map and Factions page only: one wash for each faction (`.of-…` in `styles.css`)
- The page itself stays paper, ink, pink and green.
- What gives light is marked with `burn`, `spark` or `glow` in `ink()`, or the night swallows it.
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
- `src/radio-bank.js`, `assets/radio.mp3`, `src/cast-bank.js` and `assets/cast.mp3` are generated. See `tools/voice/README.md`.
- Anything that opens the game in a browser by itself must load `tools/no-mouse.mjs` first, or it takes the mouse of whoever is at the computer.
- Keep the voice credit in the game and in CREDITS.md.

## Before finishing a change

Check features against `docs/design.md`, and note surprising choices in `docs/decisions.md`.

Run `npm run format` and `npm test`, look at the pictures in `tests/shots`, and add a line to `CHANGELOG.md`. Work on a branch, not on `main`.
