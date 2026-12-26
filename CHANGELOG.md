# Changelog

## Unreleased

- The harbour is washed in very faint blue, sandstone and tiles in ochre, fire in persimmon, and some of the blossom is jacaranda violet
- `npm run build` packs the whole game into `sumi-mech.html`, which opens with a double-click and needs no server or network
- Tests now play a whole game: all five waves, winning, endless waves, losing and the radio calls along the way
- Heat, enemy aim, repairs, building strength and the rest of the tuning numbers now live in `src/balance.js`, and the game ends after however many waves are listed there

Fixed: blossom trees stood in the water beside the Opera House. The mech bay showed total armour slightly too high.

## 1.0.1

- Git now ignores installed packages, test pictures and macOS folder files, and `npm run format` leaves the generated radio bank alone
- GitHub checks the formatting and runs the tests on every pull request, and keeps the test pictures

Fixed: after winning once, playing again never reached the win screen. The music could throw an error when the browser stalled.

## 1.0.0

First version in this repository.

- Three mechs (Wagtail, Currawong, Bunyip) with weapons fitted by weight
- Mech bay with a turntable, exploded view, component notes and weapon stats
- Eight weapons, heat, armour by section, jump jets
- Five waves around the Opera House, Circular Quay, the bridge, the city and the Botanic Garden, then endless waves
- Towers and houses that break apart, and can fall on enemies
- Music that follows the fight, and Harbour Control on the radio
- Keyboard, mouse and touch controls

Fixed: the music could throw an error when its clock slipped, such as after a pause.
