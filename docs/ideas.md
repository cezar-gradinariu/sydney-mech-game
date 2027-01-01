# Ideas for later

Rough thoughts, not planned yet and in no order. When one is picked up, it gets worked out properly, and leaves this list once it is in the game.

1. **Heavy armoured infantry.** A platoon of its own, with its own sergeant and an electronic warfare heavy. Their armour is lighter equipment of 2 to 5 tonnes, with a superlight variant of 0.5 tonnes. They do special missions: infiltration, preparing the terrain, scouting, removing electronic warfare, and sabotage.
2. **Factions in the story.** Standing changes odd jobs, prices and ambushes today. It could open main jobs, change endings, or move the borders on the map.
3. **More for the Understorey.** The fifth faction holds the Far north and Gondwana, but is the only one without a mech of its own to sell. Something giant could live in its biolab too. Effort: medium for the mech, large for the giant.
4. **Replay your own fights.** The game would keep the seed and every key you press, play the fight again, and let you watch it from any camera. Rubble would fall differently each time, because the physics can't be repeated exactly. Effort: medium to large.
5. **Daily challenge.** The same place, mission, mech and line-up of enemies for everybody that day, and a best score to beat. Effort: small to medium.
6. **Longer bug hunts.** `npm run hunt` plays single fights. It could play whole campaigns, with money, repairs, crew and the shop. Effort: medium.

## From a look at the whole game, 29 December 2026

The game has plenty of content. What it lacks is a clearer fight and better enemies, so no more mechs or places for a while. Everything here carries over to the next campaign, [Paper Water](campaign-v4.md).

Next: a few special moves. The rest can come at any time.

7. **More kinds of enemy.** The raiders have seven kinds of their own and five stolen ones. More with a model of their own would help. Effort: medium for each, with a model.
8. **Gamepad, and keys you can change.** There is neither. Effort: medium.
9. **Training grounds at Holsworthy.** An army range in the bush south-west of Sydney, as a spot of its own on the map. On site: a control tower, a few tin sheds, a repair shed, a water tank, a spotter's hut and a small village of empty walls to fight through. First the shooting range: take any mech and its guns to targets at set distances, for no days and no repairs. Later, a mock fight with your squad against your own spare mechs, for a day and a little experience, and timed drills with Nan. The academy teaches for money. Here you practise yourself. Effort: medium for the range, because it is a new place, and medium for the rest.
10. **A few special moves.** The Echidna's claw shows how much one adds. Next, a kick when the Kangaroo lands, and a ram for the Great White. Effort: medium for each.

## From a talk on 1 January 2027

Best first. None of these is in the game yet.

11. **Fire support.** Once or twice a fight you mark a spot, and the Shearwater shells it, or drops coolant and a patch kit. It costs money in the campaign, so it is a choice. Effort: medium.
12. **A fight report with a cause.** When you go down, a page shows who hit you, with what and from where, drawn on the map. A hard fight feels fair once you can see why you lost it. Effort: medium.
13. **Fire that spreads.** Dry grass and trees burn with the wind and drive both sides out of cover. The Furnace could shape a fight then. It may slow the game down, and the squad has to know how to run from it. Effort: large.
14. **Scars and tallies.** Patched plates, marks for each kill and a name on every mech, so that losing an old one hurts. Effort: small to medium.
15. **Your own paint.** Two colours and an emblem for the company. Pink stays the enemy's. Effort: medium.
16. **Duel for a mech.** An enemy with a name offers to fight you alone. Whoever wins takes the other's mech. Effort: medium.
17. **Giant hunt over several days.** You track it and choose where to meet it, and its damage stays between fights. Effort: medium to large.
18. **Cyclone and dust storm.** Either one rolls in during a fight, cuts how far you see and bends missiles, and then it is suddenly clear. Effort: medium.
19. **One-life campaign.** There is no going back to an earlier save, and a dead pilot stays dead. Effort: small.
20. **Photo mode.** You pause, fly the camera round and save a print with a title and a red seal. Effort: small to medium.
21. **Buy Cockatoo Island.** You start poor, on a rented slip with tents around it, and buy the island a piece at a time until all of it is yours. The campaign is about debt, and near the end Voss comes for the slip, so by then you have something to lose. Effort: medium to large. The details are below.

22. **Faces that show what people feel.** Everybody in the story gets several painted expressions, and perhaps a body too, for when they stand in a scene. An agent writes the prompt and hands it over with the portrait of that person, and whoever is running the drawing tool sends back a sheet. `tools/portraits/voss-moods.webp` shows what is wanted: nine expressions, and she is the same person in all of them. Nine for those who talk the most or matter the most (Voss, Fergus, Dot and Nan), and four for the rest: plain, glad, low and sharp. They should suit the person, so the Auditor's anger is one raised eyebrow. Ask for no titles or labels, the same size of head in every cell, and no hands on the face. Effort: small for the game, and a sheet for each of 25 people.
23. **The painted faces in the comic.** The comic still has the older drawn heads, so Fergus looks one way on the pages and another when he talks. This waits for the expressions of 22, because the old heads have four moods and the portraits only one. A mood nobody has drawn yet falls back to the portrait. Effort: small.

### Buying the island, in more detail

The prices are a first guess, in thousands of dollars. An odd job pays about 110 to 330.

| Piece         | Price                 | What you can build up there                |
| ------------- | --------------------- | ------------------------------------------ |
| The slip      | rented from the start | tents, and one mech on the rails           |
| Cliff top     | 200                   | academy, ward, dorms and radio room        |
| Workshop yard | 350                   | workshop                                   |
| East shore    | 400                   | storehouse                                 |
| Tunnels       | 450                   | laboratory                                 |
| North shore   | 500                   | the mast, and later the places for leisure |

- Land you don't own looks grey and overgrown on the island, and clears up when you buy it.
- Repairs and rest work from the first day. Only building a room up needs your own land.
- The 7 a day that goes to the bank becomes rent, and shrinks with every piece. Upkeep grows by less than that, so owning is always cheaper than renting.
- If you can't pay, the bank takes one piece back, and you can buy it again. The campaign never ends over money.
- Once all of it is yours, you can add fishing, small sailing boats, a swimming spot and a gym, for pilots on leave. Each does one clear thing: the gym might shorten recovery, and fishing might calm a shaken pilot. Boats, a jetty and swimmers show on the island. The gym is only a line on the card of the dorms.
- The risk is a slow start. The land comes to 1,900, on top of 1,720 for all the rooms and 5,100 for the whole airship. Play whole campaigns by script before settling the prices (see 6).

Order: pilots and leave first, then the island with its places for leisure, then the training grounds (see 9).
