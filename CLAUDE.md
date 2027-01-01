# Working on Sumi mech

A three.js mech game set in Sydney Harbour and fourteen wilder ones. Plain JavaScript modules. `npm run build` packs them into `sumi-mech.html`, the file to double-click and play; `npm start` serves the unpacked files while you work. README.md lists which file does what.

## Rules for the look

- The world is a Japanese woodblock print: flat inks in two or three steps, hard edges, one dark line round everything, wood grain, a red sun. Nothing soft or blended except the wiped bands of the sky. Colours make sense: blue skies, warm near the horizon, green grass, red sand, deep water with pale shallows.
- Sydney Harbour, and only the harbour, can also be drawn in wash ink (`src/look.js`). It is the older look: watercolour with ink outlines and paper showing through. Anything seen in the harbour has to work in both, so look at both. In the shaders `uWood` is 1 for a print. Everywhere else it is always 1, and the wash half is left out.
- Each place has its own colours in `TINT`, at the top of `src/ink.js`. Take ground, water, rock, dirt and leaves from there, so dust and debris match the land they came from. Its sky, water, far hills and haze are printed in the inks of `BLOCKS`, just below, and at sunset in those of `DUSKS`. A new place needs all three.
- Some colours have a job, so nothing else should be mistaken for them:
  - pink: enemies' trim and markings, warnings, their missiles, and blossom. On the map and over your target, darker pink means more dangerous (`INKS` in `src/danger.js`), and grey means harmless. The Landlord is the one enemy without pink trim: it wears mud brown and brass
  - green on machines and markings: you, your squad and good news. Your own glass and lenses too (`greens()` in `src/mechs.js`)
  - yellow smoke: behind missiles only
  - white to yellow, orange, red and then black: anything hot or burning, in that order as it cools
  - in the Opal caves only: glowing opal, in blue, milk, violet and fire-orange (`opal()` in `src/ink.js`). Never pink or green
  - in the far north and in Gondwana only: the tanks of the laboratories and the spores out of them, glowing blue and violet
  - in the mech bay and the Rust yards only: rust, hazard yellow, warning red, and the pale blue of a welder's arc. The Diprotodon is the one machine that may be rusty
  - on the bay's cards and on parts, there and in the campaign's store, only: one colour for each group of parts (`.g-…` in `styles.css`), and steel blue for armour, darker for more
  - on the campaign's map and Factions page only: one flat colour for each faction (`.of-…` in `styles.css`)
- The page is the sea, in blue, and what has to be read lies on sheets of cream paper (`body.sea` in `styles.css`). On the sea words are cream, on a sheet they are ink. Otherwise a page has only pink and green. What is chosen or pointed at, and the keys of your own weapons, are green. Pink on a page is a warning or the enemy. Only the heat bar has colours of its own: yellow, orange, red.
- A mech drawn by section, on a card or in a fight, has its own profile, the one on its tile, never a general figure. `src/shapes.js` cuts the drawings in `index.html` into sections, and a new mech needs a line in its `CUTS`, and a new giant one in `PARTS`.
- What is destroyed stays until the fight is over. Debris that has come to rest goes into a `bed()` or through `bake()` in `src/litter.js`, so it costs next to nothing. Only smoke and fire may die down.
- What gives light is marked with `burn`, `spark` or `glow` in `ink()`, or the night swallows it. What only comes on after dark is marked `bulb`, walls with lit windows `panes`, and what lamps are pointed at `flood`. City light is yellow, amber or a cool white, never pink or green.
- New 3D objects use the `ink()` or `FL()` materials, never stock three.js materials. They cut the flat inks from the object's own colour (`CUT` in `src/ink.js`). A new soft edge in a shader goes through `cut()` or `inlay()`.
- Everything made with `ink()` throws a shadow and takes one, except smoke, fire, light and marks on the ground (`NONE` in `src/shadows.js`). A small thing in great numbers gets `small = true`, so it throws none.
- What lies flat on the ground, such as a footprint, gets `trod` in `ink()`, so puddles cover it.
- The rainbow, only when rain clears by day, is the one thing with all the colours. Its red is a dull one, never pink.
- No sun in rain or fog: a red sun washed out by mist turns pink, and pink is the enemy.
- Mechs are original designs with Australian animal names. Don't copy BattleTech or any other game's machines or names.
- Talk in the campaign is a comic, laid out by `src/comic.js`. Panels have one flat colour behind the face, never pink. A new page of talk needs a picture and a line in `CAPTIONS`, and a new person a face: see `docs/comic/README.md`.
- Portraits on the pages are painted, cut from a sheet by `tools/portraits/cut.py`. Never draw one by hand: `docs/portraits.md` has the prompts to ask for more.
- What people say follows `docs/voices.md`: plain talk, a voice for each, and only a little Australian.
- Page text is in Australian English and at least 13px. No Japanese or other foreign script, although the look is Japanese.
- Buildings never stand on a road, in water or in one another. In Sydney `lot()` in `src/city.js` finds them a place. Elsewhere `VILLAGE` in `src/balance.js` says where each house stands, laid out as such a place is in Australia: a street, a row along a railway, one lonely farm. Never a ring of huts.

## Rules for the code

- Tunable numbers go in `src/balance.js`, not in the files that use them.
- A value changed from more than one file lives on `game` in `src/state.js`. Imported names can't be reassigned.
- Files import each other in circles. That's fine inside functions, but code that runs while a file loads may only use files that load before it. `npm test` catches mistakes.
- Chance that can change a fight comes from `dice()`, `R1()` or `ri()` in `src/core.js`, never from `Math.random`, or a failed test can't be played again. Only sound, voices, particles and falling rubble may use `Math.random`.
- Library versions are pinned in three places that must agree: `index.html` (three), `src/physics.js`, and `package.json` for the tests.
- Anything new loaded over the network or from `assets` must also be packed by `tools/build.mjs`. The pictures in `assets/views` are made by `npm run views`: take them again when a place changes its look. Never edit or commit `sumi-mech.html`.
- Physics and voices are optional. The game must still play when they fail to load.
- There is no music. Only the machines are heard until the player turns the background on (`around` in `src/sound.js`). The ambience is made in code, stays at 15–25% of the guns' loudness and keeps to low pitches, so it never covers weapons, warnings or voices.
- Radio voices stay off until the player turns them on.
- `src/radio-bank.js`, `assets/radio.mp3`, `src/cast-bank.js` and `assets/cast.mp3` are generated. See `tools/voice/README.md`.
- Anything that opens the game in a browser by itself must load `tools/no-mouse.mjs` first, or it takes the mouse of whoever is at the computer.
- Keep the voice credit and the OpenStreetMap credit in the game and in CREDITS.md.

## Before finishing a change

Check features against `docs/design.md`, and note surprising choices in `docs/decisions.md`.

While you work, `npm test -- --changed` runs only what your changes can have touched. After a change to missions, enemies, giants or the land, also run `npm run hunt`. After a change to the campaign's money or its pages, also run `npm run campaigns`.

Run `npm run format` and `npm test`, look at the pictures in `tests/shots`, and add a line to `CHANGELOG.md`. Work on a branch, not on `main`.
