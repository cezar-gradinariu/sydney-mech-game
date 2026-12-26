# Changelog

## Unreleased

- Trees have branches and ragged, fuller leaves, in the harbour's parks and streets too, where they now have trunks
- Actuators in the mech bay: up to 36% more speed, twice the pick-up and 60% more agility, for extra weight
- Enemies move a little faster, and reverse, swerve or leap when they are hit or held in your sights
- Zoomed in, your aim wanders a little, more when you walk or jump
- Boulders take the colour of their country: rusty in the outback, mossy in the forest, grey in the mountains
- Far fewer kangaroos and birds
- Birds circle, cars drive, people walk and kangaroos graze until the first shot. Then the birds squawk and fly off, everyone else runs, and boats and ferries make for the far end of the harbour. Nobody comes back until the next game
- Attack a fortress: hard walls you can shoot through, turrets and guards. Win by destroying everything, or by stepping on the flag and carrying it back to your landing zone
- Three new enemies: the Dingo, the Kookaburra and the Echidna. Every enemy now comes with one of several load-outs and fights to suit it, so long-range mechs keep their distance and brawlers close in
- Headshots do more damage and add a skull to the top corner
- Harbour Control has 86 new lines for the new enemies, the fortress and the flag
- Choose where to fight: Sydney Harbour, a hilly gum forest, the outback, or the mountains
- Tall trees have trunks that stop shells. They splinter, fall and catch fire, and fire spreads
- Clear weather, rain or fog, by day or night, chosen at the start or left to change. Each limits how far everyone sees
- Night vision and thermal sight, on N
- Enemies behind hills and buildings drop out of sight. You track them for ten seconds, then lose them, and they lose you the same way. Gunfire gives you away
- Mud and steep slopes slow you down. The desert makes cooling hard, and mountain air makes it easy. Water cools a little less than it did
- Overheating now shuts a mech down for ten seconds
- The sun and its light are yellow instead of pink, and fire is amber
- Damaged mechs leak oil, then smoke, then burn, each from the part that was hit. Oil stains the ground and floats on the water, and overheated mechs steam
- Towers and houses break into about two and a half times as many pieces. Phones, and computers that are struggling, keep the bigger ones
- Flares (C) and anti-missile lasers, on a mount of their own, for you and for enemies
- Choose how much armour each of the seven sections carries, traded against weight
- Water no longer makes a mech nearly immune. It softens direct hits, but an explosion in it hurts everyone wading nearby and throws up a column of spray. Enemies can see you in it too
- Waves come from a random direction each time, and later ones can split and come from two. Harbour Control has new lines to match
- Five pieces of music, picked at random and changing as the fight goes on
- Mute button on every screen, and an M key that works anywhere. The game remembers your choice
- H shows the controls at any time, without pausing
- Zoom with Z or the mouse wheel: 2× for long-range weapons, 3× for the rail cannon
- The harbour is washed in very faint blue, sandstone and tiles in ochre, fire in persimmon, and some of the blossom is jacaranda violet
- `npm run build` packs the whole game into `sumi-mech.html`, which opens with a double-click and needs no server or network
- Tests now play a whole game: all five waves, winning, endless waves, losing and the radio calls along the way
- Heat, enemy aim, repairs, building strength and the rest of the tuning numbers now live in `src/balance.js`, and the game ends after however many waves are listed there

Fixed: a mech leaping at a cliff could end up inside it. Enemies that lost you never started searching again, because two settings shared a name. Blossom trees stood in the water beside the Opera House. The mech bay showed total armour slightly too high.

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
