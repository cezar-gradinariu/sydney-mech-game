# Sumi mech

Mech combat in Sydney Harbour, a gum forest, the outback, the mountains, an old battlefield, a coral coast, a river that is sometimes there, a rusty mech works, a plain that ends in cliffs, an iron mine, a cave of opal, a jungle in the wet and a rainforest older than all of them, drawn as a Japanese woodblock print. Built with three.js in plain JavaScript modules.

## Run it

Both ways need [Node.js](https://nodejs.org) 20 or newer, and this once, in the project's folder:

```
npm install
```

### As a single file, to play or share

```
npm run build
```

This packs the whole game into `sumi-mech.html`. Double-click it to play. It needs no server and no network, and the file works on its own: copy it anywhere or send it to a friend, who doesn't need Node.js. Offline, the headings fall back to another font.

Build again after changing the code or pulling; `npm test` does it too. Git ignores the file.

### With the npm server, to change the code

```
npm start
```

Then open http://localhost:8080, and press Ctrl+C in the terminal to stop. Reloading the page shows your changes with no build. You need to be online: three.js and the physics load from jsDelivr.

Don't open `index.html` straight from the folder. Browsers don't load module files from disk, so it won't start.

## Where things are

| To change                                                                | Look in                                                                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Mech speed, armour, weight limits, weapon damage, heat, enemy aim, waves | `src/balance.js`                                                                                     |
| How mechs look                                                           | `src/mechs.js`                                                                                       |
| How weapons look and come apart                                          | `src/weapon-models.js`                                                                               |
| Firing, heat and missiles                                                | `src/weapons.js`                                                                                     |
| Flares and anti-missile lasers                                           | `src/counter.js`                                                                                     |
| Explosions, smoke, sparks and flying debris                              | `src/effects.js`, `BLAST` in `src/balance.js`                                                        |
| Craters and burnt ground                                                 | `src/craters.js`                                                                                     |
| Bridges and fuel tanks: shapes and places, and what happens to them      | `SPAN`, `FUEL` and `PLACE` in `src/balance.js`, `src/works.js`, `src/hazards.js`                     |
| The colours of each place                                                | `TINT` in `src/ink.js`                                                                               |
| What stays on the ground after a fight: wrecks, scrap and rubble | `src/litter.js`, `BLAST` and `WRECK` in `src/balance.js` |
| Shadows | `SHADOW` in `src/balance.js`, `src/shadows.js`, and `SHADE` and `DARKEN` in `src/ink.js` |
| How dangerous an enemy is, and its colours | `DANGER` in `src/balance.js`, `src/danger.js` |
| Oil, smoke and steam from damaged mechs                                  | `src/wear.js`                                                                                        |
| The map and compass | `RADAR` and `TOPO` in `src/balance.js`, `src/minimap.js`, `src/topo.js` |
| Enemy and squadmate behaviour                                            | `src/enemies.js`                                                                                     |
| Your squad: choosing it, and how the enemy grows                         | `SQUAD` and `CROWD` in `src/balance.js`, `src/squad.js`                                              |
| Orders for the squad                                                     | `ORDER` and `SCOUT` in `src/balance.js`, `src/orders.js`                                                         |
| The giants: numbers, shapes, how they fight                              | `BOSS` in `src/balance.js`, `src/giants.js`, `src/bosses.js`                                         |
| The fortress mission, its walls, turrets and flag                        | `FORT` and `TURRET` in `src/balance.js`, `src/fort.js`                                               |
| Every mission: its name, brief, steps, and what its end says             | `src/missions.js`                                                                                    |
| Guarding a bridge or a town, escorting the ferries, searching            | `GUARD`, `CONVOY` and `SEARCH` in `src/balance.js`, `src/guard.js`, `src/convoy.js`, `src/search.js` |
| Stopping trucks, putting out lamps, getting out alive | `TRUCKS`, `LAMPS` and `RETREAT` in `src/balance.js`, `src/trucks.js`, `src/lamps.js`, `src/retreat.js`; the trucks and lamps themselves are in `src/still.js` |
| Stealing plans from radio masts in the dark | `PLANS` in `src/balance.js`, `src/plans.js` |
| Difficulty | `LEVEL` in `src/balance.js`, `src/level.js` |
| Nan's first lesson: its words, and what counts as done | `LESSON` in `src/harbour.js` and in `src/balance.js`, `src/lesson.js` |
| The campaign's voices | `src/voices.js`, recorded with `tools/voice/cast.py` |
| The comic in the campaign: panels, pictures and faces | `captions` in `src/paper.js`, `src/comic.js`, `assets/comic`, `assets/faces`, `docs/comic/README.md` |
| The comic a new campaign opens with | `intro` in `src/paper.js`, `src/intro.js`, `assets/intro`, `docs/comic/intro` |
| The film when Sunny is found: its shots, words and faces | `films` in `src/paper.js`, `FILM` in `src/balance.js`, `src/film.js`, `assets/film`, `docs/comic/faces.mjs --film` |
| The campaign's story: people, missions, talk, endings | `src/paper.js`, told in one go in `docs/story.md` |
| Claims on water, what you owe, and who comes to the table | `CLAIMS` in `src/balance.js`, `src/claims.js`; the words are in `src/paper.js` |
| Menindee: the river, full or dry, the weir and its gauges | `RIVER` in `src/balance.js`, `src/weir.js`, and the shape of the land in `src/maps.js` |
| Tallwood's hall, and the night you are sent there | `RAID` in `src/balance.js`, `src/hall.js`, `src/raid.js` |
| The ten pumps, and who turns up | `PUMPS` in `src/balance.js`, `src/pumps.js` |
| What a story puts on the battlefield: a tank, wrecks, a crate, a gate | `PROPS` in `src/balance.js`, `src/props.js` |
| Enemy pilots with a name: talking, breaking off, being let go | `RIVAL` in `src/balance.js`, `src/rivals.js`; who they are is in `src/paper.js` |
| The campaign's pilots: skills, experience, wounds, the academy, recruits             | `CREW` and `TRADE` in `src/balance.js`, `src/crew.js`                                                |
| Who helped to destroy an enemy                                           | `HELP` in `src/balance.js`, `src/assists.js`                                                         |
| Sunny's biscuit tin before a fight, and the advice                       | `ADVICE` and `STIM` in `src/balance.js`, `src/tin.js`                                                |
| Which part of a mech's profile is which section                          | `CUTS`, and `PARTS` for giants, in `src/shapes.js`, the drawings in `index.html`                                              |
| The squad side by side after a fight, and its pictures                   | `src/report.js`, `src/pictures.js`                                                                   |
| Contracts, spying and prototypes: Sunny, Wren and Priya                  | `DEAL`, `SPY` and `LAB` in `src/balance.js`, `src/deals.js`                                          |
| The campaign's rules: money, repairs, salvage, saving                    | `COMPANY` in `src/balance.js`, `src/company.js`                                                      |
| Saved games from before a mech was renamed or taken out | `src/saves.js` |
| The campaign's map: the coast, places, whose land it is | `ATLAS` in `src/balance.js`, `src/atlas.js` |
| The five factions: standing, prices, ambushes, what they sell | `FACTION` in `src/balance.js`, `FACTIONS` in `src/harbour.js`, `src/factions.js` |
| Headquarters and what is built on the airship, and how long jobs take | `HOME` in `src/balance.js`, `ROOMS` in `src/harbour.js`, `src/home.js` |
| The airship you see before and after a fight | `AIRSHIP` in `src/balance.js`, `src/airship.js` |
| What sort of mission a job is, and what to do, on the campaign's cards | `type` and `task` in `src/missions.js` |
| The campaign's odd jobs | `JOBS` in `src/harbour.js`, `board` in `COMPANY` in `src/balance.js` |
| Through the wire: its targets, guns and reserves | `BREACH` and `SHELL` in `src/balance.js`, `src/breach.js`, `src/shells.js`; the guns and targets themselves are in `src/still.js` |
| Broken ground: trenches, wire and mines | `FRONT` and `MINE` in `src/balance.js`, `src/trenches.js`, `src/mines.js` |
| The list of objectives | `aims` of each mission in `src/missions.js`, `src/aims.js` |
| Calling a fight off | `EVAC` in `src/balance.js`, `src/evac.js` |
| Smoke that hides things, from wrecks and grenades | `SMOKE` and `MOD.smoke` in `src/balance.js`, `src/screens.js` |
| Sights in a mech's head | those with `eye` in `MOD` in `src/balance.js`, `glass` in `src/kit.js`, `src/weather.js` |
| Hiding, ambushes, jamming on both sides, and scanning drones | `EWAR` and `MOD` in `src/balance.js`, `src/ewar.js` |
| Repair drones, the Mender | `MENDER` and `WP.hornet` in `src/balance.js`, `src/menders.js` for the drones, `lids` in `src/heavies.js` for their box, `HEAVY` and `mender` in `src/weapon-models.js` for the parts. The models are `tools/models/support/*.glb`, made into `src/models/guns/*.js` by `node tools/model.mjs hornet hornet-bay mender` |
| The light laser, the Fineline, and the heavy one, the Broadline | `llaser` and `laser` in `WP`, and `PULSE` in `src/balance.js`, `pulses` in `src/heavies.js` for the glow and the moves, `HEAVY` in `src/weapon-models.js` for its parts. The models are made by `node tools/model.mjs llaser llaser-bay laser laser-bay` |
| What a pilot does in a fight: scout, jam, guard and so on | `JOB` in `src/balance.js`, `src/orders.js`, `src/enemies.js` |
| Lists whose lines have a card beside them | `src/picker.js` |
| Guns that jam | `JAM` in `src/balance.js`, `src/weapons.js` |
| Silt and foam on the water | `SILT` in `src/balance.js`, `src/silt.js`, painted by the sea in `src/ink.js` |
| Rare guns, and what pilots take | `RARE` and `STIM` in `src/balance.js`, sold in `src/deals.js` |
| Salvage, and mechs from pieces | `salvage` in `COMPANY`, `FRAME`, and the raiders' mechs as yours (`captured`) in `src/balance.js`, `src/company.js` |
| The campaign's screens, and everybody's portrait                         | `src/base.js`, `src/faces.js`                                                                        |
| Roads: where they run, how they are drawn, what they are worth, and the trucks' track | `ROAD` and `WALK` in `src/balance.js`, `src/roads.js`, `src/waves.js` for those who march on them, `road` in `TINT` in `src/ink.js` |
| Birds, traffic, people and kangaroos                                     | `LIFE` in `src/balance.js`, `src/life.js`                                                            |
| Two mechs side by side | `src/compare.js` |
| The mech bay                                                             | `src/bay.js`, `src/fitting.js`, `src/layouts.js`, `src/icons.js`, `src/workshop.js`, `src/hangar.js` |
| What each mech is painted with, and its guns                                      | `src/chassis.js`                                                                                     |
| Fighting with a claw | `MELEE`, `claw` and `maul` in `WP` and `built` in `KIND` in `src/balance.js`, `src/melee.js` for the blows, `src/claw.js` for how the arm and the body move, `src/belt.js` for the belt to the Saltie's gun, `src/grapple.js` for the Wolf Spider's hook (`grab` in `MELEE`) |
| Mechs that come as 3D models | `tools/models/mechs/*.glb`, made into `src/models/mechs/*.js` by `node tools/model.mjs`, read by `src/model.js` and put together by `src/frames.js` |
| The moves a mech shows in the bay | `src/paces.js`, `PACES` in `src/balance.js` |
| The Caliber-Storm and the Flak-Strike, the two heavy guns with moving parts | `rotary` and `burst` in `WP`, and `SPIN` and `BURST` in `src/balance.js`, `src/heavies.js` for spinning up and the moves, `src/airburst.js` for the shell, `HEAVY` in `src/weapon-models.js` for their parts. The models are `tools/models/weapons/*.glb`, made into `src/models/guns/*.js` by `node tools/model.mjs rotary rotary-bay burst burst-bay` |
| The Micron-Pulse and the Dual-Pulse, lasers that fire two beams | `micron` and `dual` in `WP`, and `PULSE` in `src/balance.js`, `pulseStep` in `src/weapons.js` for the second beam, `src/heavies.js` for the glow and the moves, `HEAVY` in `src/weapon-models.js` for their parts. The models are made by `node tools/model.mjs micron micron-bay dual dual-bay` |
| The Typhoon, the rocket launcher without a lock | `typhoon` in `WP`, and `ROCKET` in `src/balance.js`, `src/heavies.js` for its doors and how many rockets are left, `src/weapons.js` for their flight, beside the missiles, `scorch` in `src/airburst.js` for the blast. The model is made by `node tools/model.mjs typhoon typhoon-bay` |
| The shape of the rail cannon, the Etch-Strike | `HEAVY.rail` in `src/weapon-models.js`, `rails` in `src/heavies.js` for its kick and glow, `ETCH` in `src/balance.js`. The model is made by `node tools/model.mjs rail rail-bay` |
| The Furnace, the flamethrower | `furnace` in `WP`, and `FLAME` in `src/balance.js`, `src/flamer.js` for the flames and who they heat up, `burner` in `src/heavies.js` for its moves and its glow. The model is made by `node tools/model.mjs furnace furnace-bay` |
| How guns stand on a shoulder | `src/seat.js`, and `SEAT` in `src/balance.js` |
| The Litho-Strike, the heavy rail cannon that charges | `litho` in `WP` and in `KIND`, and `LITHO` in `src/balance.js`, `src/litho.js` for the charge, the glow and the moves, `LITHO_PARTS` in `src/weapon-models.js` for its parts. The model is `tools/models/weapons/*.glb`, made into `src/models/guns/*.js` by `node tools/model.mjs litho litho-bay` |
| Sydney's street lamps, power and lit windows | `src/streets.js`, `STREET` in `src/balance.js`, and `PANES` and `street()` in `src/ink.js` |
| Houses | `tools/models/houses`, made into `src/models/houses/*.js` by `node tools/house.mjs`, read by `src/homes.js` and put in their places by `src/city.js`. Where they stand outside Sydney is `VILLAGE` in `src/balance.js` |
| Ready-made layouts                                                       | `ROLE` in `src/balance.js`, `src/layouts.js`                                                         |
| Engines, plating, heat sinks and other parts                             | `ENGINE`, `PLATING` and `MOD` in `src/balance.js`, `src/kit.js`                                      |
| The harbour, bridge, Opera House, city                                   | `src/geography.js`, `src/landmarks.js`, `src/city.js`                                                |
| Rust yards: halls, cranes, trains and half-built mechs | `YARDS` in `src/balance.js`, `src/yards.js`, `src/hulks.js` |
| The Nullarbor: roadhouse, trains, blowholes and whales, and the armoured train | `PLAIN` and `RAILS` in `src/balance.js`, `src/plain.js`, `src/rails.js` |
| The Pilbara: the pit, trucks, blasting and the ore train | `PIT` in `src/balance.js`, `src/pit.js`, and the shape of the land in `src/maps.js` |
| The Opal caves: roof, columns, town, story and echoes | `OPAL` in `src/balance.js`, `src/opal.js`, and the shape of floor, walls and roof in `src/maps.js` |
| The far north: crocodiles, laboratory, spores, bats, rain and falls, and the scientist | `WET` and `SAMPLES` in `src/balance.js`, `src/jungle.js`, `src/samples.js` |
| Gondwana: the great trunks, the leaves overhead, and the biolab with its doors and floors | `GROVE` in `src/balance.js`, `src/gondwana.js`, and the shape of the land in `src/maps.js` |
| The other places: their land, rocks and landmarks                        | `PLACE` in `src/balance.js`, `src/maps.js`, `src/wild.js`                                            |
| Trees: planting, falling, burning                                        | `src/trees.js`                                                                                       |
| The moon and stars | `NIGHT` in `src/balance.js`, `src/weather.js`, and the sky in `src/ink.js` |
| Footprints, splashes, the dark under feet, and reflections in puddles | `PRINT` and `PUDDLE` in `src/balance.js`, `src/underfoot.js` |
| Rain on mechs and on the ground, puddles and rings | `SOAK` and `rings()` in `src/ink.js`, `wet` in `src/weather.js` |
| Sunset | `DUSKS` and `sundown()` in `src/ink.js`, `dusk` in `SHADOW` in `src/balance.js`, `src/weather.js` |
| New Year's Eve | `SHOW` in `src/balance.js`, `src/fireworks.js` |
| Weather, night, night vision and thermal sight                           | `src/weather.js`                                                                                     |
| Who can see whom                                                         | `src/contacts.js`                                                                                    |
| The start page: its two halves, the map of an instant fight and its choices | `src/brief.js`, `src/atlas.js` |
| The pictures on the start page | `assets/views`, made by `npm run views` (`tools/views.mjs`) |
| How the world is drawn                                                             | `src/ink.js`                                                                                         |
| The inks of each place, and wash ink in the harbour | `BLOCKS` in `src/ink.js`, `src/look.js` |
| Ruins of houses | `ruinG()` in `src/city.js`, `src/demolition.js` |
| The cockpit | `src/cockpit.js`, `COCKPIT` in `src/balance.js` |
| Clouds and the rainbow | `SKIES` and `BOW` in `src/balance.js`, `src/weather.js`, and the sky in `src/ink.js` |
| Breaking towers                                                          | `src/demolition.js`, `src/physics.js`, and the pieces in `src/shards.js` |
| Ambience, effects, radio                                                 | `src/ambience.js` (`AMBIENCE` in `src/balance.js`), `src/sound.js`, `src/radio.js`                   |
| Page layout and styles                                                   | `index.html`, `styles.css`                                                                           |
| Checking the balance                                                     | `tools/balance.mjs`                                                                                  |
| Playing odd games in search of bugs                                      | `tools/hunt.mjs`                                                                                     |
| The autopilot and the pages that both of those use                       | `tools/player.mjs`, `tools/tables.mjs`                                                               |
| Which tests a change can have touched                                    | `tests/passed.mjs`                                                                                   |
| Packing it all into one file                                             | `tools/build.mjs`                                                                                    |

`src/main.js` starts everything. `src/state.js` holds what is happening right now.

### Short names in balance.js

Mechs: `t` tonnes, `sc` size, `hp` armour multiplier, `spd` metres a second, `turn` leg turning, `acc` how fast it gets going, `tors` torso turning, `jv` jump power, `burn` seconds of thrust, `re` jet recharge, `cool` cooling, `cap` weight limit, `slots` mounts, `def` standard weapons.

Weapons: `n` name, `s` button label, `t` tonnes, `dmg` damage per hit, `cd` reload in seconds, `heat` heat per shot, `cnt` missiles or flak pellets per shot, `sp` spread, `v` shell speed, `fa` where damage starts and stops fading and what share is left, `cone` flak spread, `push` flak shove, `zoom` how far the sight zooms, `d` description.

Enemies: `KIND` holds each one and its `fits`, one of which is picked at random. A fit names its weapons by mount, the `range` it wants, and its `role`: `brawl`, `skirmish`, `standoff` or `fixed`. `PILOT.nimble` and `PILOT.evade` set how lively enemies are and how they dodge, and `SWAY` how much your zoomed aim wanders. `HEAD` is what a hit on the cockpit does.

Waves: each has several line-ups to pick from. `f` mechs, `call` the opening radio line, which needs recording (see `tools/voice/README.md`). `ATTACK` sets where they come from.

Countermeasures are in `CM`, `FLARE` and `AMS`, armour steps in `PLATE`, leg and hip motors in `ACTUATOR`, and what water does in `WATER`. `cm` on an enemy is what it carries. `WEAR` is when a damaged mech leaks, smokes and burns, and `RUBBLE` is how many pieces buildings break into.

Places: `PLACE` holds where you start, how fast mechs cool, and how many trees, rocks and huts there are. Add `#forest`, `#outback`, `#mountains`, `#front`, `#reef` or `#yards` to the address to open one directly. `TREES` is how trees break and burn.

Seeing: `WEATHER`, `NIGHT` and `SIGHT` set how far everyone sees and how long a contact is tracked.

Mounts: `CM` countermeasures, `RA` right arm, `LA` left arm, `LT` left shoulder, `RT` right shoulder.

## Test it

```
npx playwright install chromium     # once
npm test
```

An autopilot plays all twenty mechs, opens the bay, knocks down a tower, checks the voice lines, and plays a freshly packed `sumi-mech.html` from disk. It never takes your mouse, so you can go on working. Pictures land in `tests/shots`. To use a browser you already have, set `CHROME_PATH`. To run one part, name it: `npm test -- phone`.

`npm test -- --changed` leaves out whatever your changes can't have touched since it last passed. Run everything once before you finish.

Chance is the same every time, so a test that fails will usually fail again. `SEED=7 npm test` plays with other luck.

`npm run views` takes the pictures on the start page again, from the game itself. Run it after changing how a place, or the world, looks: `npm run views -- reef` for one of them.

`npm run hunt` looks for bugs by playing games nobody would think of, in any place, from odd spots and with keys pressed at random. When something goes wrong it prints the line that plays the same game again.

`npm run format` tidies the code.

### Check the balance

`npm run balance` plays whole games with a clumsy autopilot and says how often it wins. A person plays better, so only compare one run with another. For example, both giants' numbers were set with lines like this:

```
npm run balance -- --mission crab --squad 0,2,4 --place sydney
```

`--level hard` plays at another difficulty. All the options are at the top of `tools/balance.mjs`. `--set` tries out a number without changing the file.

## Put it online

On GitHub, open Settings, then Pages, choose **Deploy from a branch**, and pick `main` and `/ (root)`. Any other plain web host works too: upload `index.html`, `styles.css`, `src` and `assets`.

## Make a change

1. `git switch -c firing-range`
2. Make the change with `npm start` running, and reload the page to see it.
3. `npm run format` and `npm test`
4. Add a line to `CHANGELOG.md`, commit, push, and open a pull request.
5. Merge when the checks pass.

To release: update the version in `package.json` and `CHANGELOG.md`, then `git tag v1.1.0` and `git push --tags`. Fixes raise the last number, new features the middle one.

New radio lines, and new lines for the people in the campaign: see `tools/voice/README.md`.
