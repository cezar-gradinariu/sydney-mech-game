# Fixes and ideas for later

Rough thoughts, best first. None is planned yet. When one is picked up, it gets worked out properly, and leaves this list once it is in the game.

Ranked on 2 January 2027 by three things: how often a player would notice it, what it costs to build, and what has to come before it. The game has plenty of mechs and places, so what adds a choice to a fight or a reason to go on comes before more of the same. Effort is a guess until somebody has worked it out.

## To fix

- **Enemies out of sight get stuck behind big buildings.** An enemy that knows where you are but can't see you walks straight towards you. With a large hall in between it pushes against the far wall, turns away for a moment and comes back to the same spot. In a test in the Rust yards, with the player behind a hall, a Koala and a Cassowary spent about 30 of 40 seconds against the wall, and in half the tries they never found the player. Light mechs do better. One that sees you already checks for walls (`wayTo()` in `src/enemies.js`). One that doesn't has to find its way round the corners of the building first. Effort: medium.

## First

1. **Faces that show what people feel.** Everybody in the story gets several painted expressions, and perhaps a body too, for when they stand in a scene. An agent writes the prompt and hands it over with the portrait of that person, and whoever is running the drawing tool sends back a sheet. `tools/portraits/voss-moods.webp` shows what is wanted: nine expressions, and she is the same person in all of them. Nine for those who talk the most or matter the most (Voss, Fergus, Dot and Nan), and four for the rest: plain, glad, low and sharp. They should suit the person, so the Auditor's anger is one raised eyebrow. Ask for no titles or labels, the same size of head in every cell, and no hands on the face. The sheets can be drawn while something else is built. The prompts are written: [a folder for each person](people/README.md) has the portrait and asks for those four moods, six more looks, the body and poses. What is left is to draw the sheets and cut them. Effort: small for the game, and a sheet for each of 25 people.
2. **The painted faces in the comic.** The comic still has the older drawn heads, so Fergus looks one way on the pages and another when he talks. This waits for the expressions of number 1, because the old heads have four moods and the portraits only one. A mood nobody has drawn yet falls back to the portrait. It needs `moods.png`, the first sheet in each of [the folders](people/README.md). Effort: small.
3. **More kinds of enemy.** The raiders have seven kinds of their own and five stolen ones. More with a model of their own would help every fight, but each waits for a good model. Effort: medium for each.

## Then

4. **Factions in the story.** Standing changes odd jobs, prices and ambushes today. It could open main jobs, change endings, or move the borders on the map. It would matter a lot, but touches missions, endings and the map. Effort: large.
5. **A rival company.** It takes jobs off the same board, grows, buys the mech you wanted, and sometimes turns up on the other side. Better after number 4, which settles who works for whom. Effort: large.
6. **Giant hunt over several days.** You track it and choose where to meet it, and its damage stays between fights. Effort: medium to large.

## Nice to have

7. **A mech for the Understorey.** The fifth faction holds the Far north and Gondwana, but is the only one without a mech of its own to sell. Effort: medium.
8. **Daily challenge.** The same place, mission, mech and line-up of enemies for everybody that day, and a best score to beat. It needs other players to compare with. Effort: small to medium.

## Big and uncertain

9. **A giant in the Understorey's biolab.** Effort: large.
10. **Heavy armoured infantry.** A platoon of its own, with its own sergeant and an electronic warfare heavy. Their armour is lighter equipment of 2 to 5 tonnes, with a superlight variant of 0.5 tonnes. They do special missions: infiltration, preparing the terrain, scouting, removing electronic warfare, and sabotage. Effort: large, because it is a new sort of unit.
11. **Fire that spreads.** Dry grass and trees burn with the wind and drive both sides out of cover. The Furnace could shape a fight then. It may slow the game down, and the squad has to know how to run from it. Effort: large.
12. **Replay your own fights.** The game would keep the seed and every key you press, play the fight again, and let you watch it from any camera. Rubble would fall differently each time, because the physics can't be repeated exactly. Effort: medium to large.
