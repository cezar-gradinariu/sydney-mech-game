# How the game should play

Check new features against this page. Numbers live in `src/balance.js`.

## In one line

A slow, heavy walking machine around Sydney Harbour, drawn in ink, where position and heat matter more than quick fingers.

## Mechs

Yours come in three classes, three to each. No two should win the same way.

- **Quokka** (20 t) has two small guns and is gone before they answer.
- **Wagtail** (30 t) survives by moving. It loses any straight trade of fire.
- **Quoll** (40 t) bites from close by with four small mounts, then slips away.
- **Brolga** (48 t) stands tall, sees far and snipes. It loses a brawl.
- **Currawong** (55 t) is the all-rounder, and the one a new player starts with.
- **Wombat** (65 t) is low, wide and thickly armoured, and walks right up to them.
- **Pelican** (75 t) fires racks of missiles from behind a hill.
- **Bunyip** (90 t) wins by standing in the right place. It can't get out of trouble quickly.
- **Saltie** (100 t) carries the most of everything and is the slowest.

Enemies follow the same rules, and each kind comes with several load-outs. The load-out decides how it fights: brawlers close in, skirmishers circle, and long-range fits keep away and back off when crowded. The Magpie and Dingo are quick, the Goanna and Kookaburra prefer distance, the Echidna walks straight at you, and the Cassowary is the one to fear.

## The squad

You can fight alone or bring up to four others, each in any of your mechs.

- You are still the one who matters: if you go down, it's over.
- A squad should be as hard as playing alone, only bigger. Whoever you bring, the enemy matches.
- Squadmates are useful, not brilliant. They aim like the enemy does.
- What the squad is made of should matter: somebody close, somebody far, and nobody left behind.
- Orders are few, one key each, and never needed: left alone, the squad stays with you. An attack ends with its target.

## Missions

- **Waves:** hold out against attacks from changing directions.
- **Fortress:** go to them. Destroy everything, or take the flag and get it home. Both ways must stay possible in every mech.
- **Giants:** the Thorny Devil walks and the Flying Fox flies. Take them apart: shooting at the hull from the start must be the slow way.
  - Every part you break changes the fight, and you can see what is left.
  - Their worst attacks give a warning you can act on.
  - A giant is hard for every mech and every size of squad, so it is matched to both.

The place reacts to the fight. Birds, traffic and people leave at the first shot, trees fall and burn, walls break.

The ground is a weapon for both sides: craters to hide behind, fuel to shoot, bridges that won't carry a heavy mech. None of it takes sides.

## The campaign

Twelve missions, told in `docs/story.md`, and as good to play a second time with other choices.

- **The story is data.** People, missions, lines and choices live in files of their own, and the campaign code plays whatever is in them. Another campaign, even one on the moon, should need new files and new places, not new code.
- **A place says what it is like:** how hard things fall, how well mechs cool. Code asks the place, and never assumes Sydney or Earth.
- Everybody at the company owns one decision. A person without one doesn't belong in the game.
- A lost mission hurts, but never ends the campaign by itself. There is always a mech to drive and a job to take.
- Pilots get hurt often, and die seldom.
- The single missions stay, for anybody who only wants a fight.

## Trade-offs

- Every fit has a cost. Weight and slots are shared by the engine, armour, weapons and extras, and spare weight makes you faster.
- Overheating is the worst mistake you can make: you stand still, unarmed and blind, until the power is back.
- Speed costs heat. A bigger engine leaves less room for the sinks it needs, and standing still is the cheapest way to cool.
- Every part must change what happens in a fight, by enough to notice. If one doesn't, the mech without it is too good.
- No plating is best at everything: the strong is heavy or bulky, and the light is weak or bulky.
- Strong weapons are hot, slow or short-ranged. None is best everywhere.
- Long shots take patience: zoomed aim wanders, and enemies dodge once they notice you aiming.
- Every threat has an answer the player can see: cover, distance, water, countermeasures.
- Nobody sees through hills, buildings, fog or the dark. Each sight helps in one condition and costs you in another.
- Water cools you and softens direct hits, but slows you down and makes explosions worse.

## Look

Ink and watercolour on paper. Each place has the colours it would have on a clear late afternoon, and a few colours are kept for telling friend from enemy (see `CLAUDE.md`).

Explosions are made of many small pieces, and the ground remembers them: craters, burnt earth, clods and scrap show where the fighting was.

## Never

- Copied machines or names from other games.
- Anything that needs a server, an account or a network connection to play.
