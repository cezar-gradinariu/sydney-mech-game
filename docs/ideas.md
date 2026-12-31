# Ideas for later

Rough thoughts, not planned yet and in no order. When one is picked up, it gets worked out properly, and leaves this list once it is in the game.

1. **Heavy armoured infantry.** A platoon of its own, with its own sergeant and an electronic warfare heavy. Their armour is lighter equipment of 2 to 5 tonnes, with a superlight variant of 0.5 tonnes. They do special missions: infiltration, preparing the terrain, scouting, removing electronic warfare, and sabotage.
2. **A Tasmanian place of its own.** Cold coast, cliffs and an old mine. Until then Tall timber stands for Tasmania on the campaign's map. Effort: large.
3. **Factions in the story.** Standing changes odd jobs, prices and ambushes today. It could open main jobs, change endings, or move the borders on the map.
4. **More for the Understorey.** The fifth faction holds the Far north and Gondwana, but is the only one without a mech of its own to sell. Something giant could live in its biolab too. Effort: medium for the mech, large for the giant.
5. **Replay your own fights.** The game would keep the seed and every key you press, play the fight again, and let you watch it from any camera. Rubble would fall differently each time, because the physics can't be repeated exactly. Effort: medium to large.
6. **Daily challenge.** The same place, mission, mech and line-up of enemies for everybody that day, and a best score to beat. Effort: small to medium.
7. **Longer bug hunts.** `npm run hunt` plays single fights. It could play whole campaigns, with money, repairs, crew and the shop. Effort: medium.

## From a look at the whole game, 29 December 2026

The game has plenty of content. What it lacks is a clearer fight and better enemies, so no more mechs or places for a while. Everything here carries over to the next campaign, [Paper Water](campaign-v4.md).

Next, in this order: 10, 15, then 2. The rest can come at any time.

9. **Campaign pages that look like the game.** Fights look like prints, and these are white pages with small icons. Put the pictures of the 3D mechs on the Mechs page, and the slip behind Headquarters. Effort: medium.
10. **Enemies that work together.** One pins you down while another comes round the side, some protect a leader, and some pull back when they are hurt. Effort: medium.
11. **More kinds of enemy.** You can drive 24 mechs, and only seven regular kinds fight you, with two or three load-outs each. Effort: medium for each, with a model.
12. **Fewer and bigger skills for pilots.** There are ten, and several are small percentages that hardly anybody would notice. Five or six would do. Saved campaigns need their points moved over. Effort: medium.
13. **Gamepad, and keys you can change.** There is neither. Effort: medium.
14. **A shooting range.** Try any mech and its guns on targets before a fight. Effort: small to medium.
15. **A few special moves.** The Echidna's claw shows how much one adds. Next, a kick when the Kangaroo lands, and a ram for the Great White. Effort: medium for each.

## Models still to come

17. **A smaller rail gun.** A `.glb` for the ordinary rail cannon, which is still plain boxes in the bay and on mechs without a moulded one. It should look related to the Litho-Strike, with the same split rails, copper coils, flat plates and material names, but have its own outline: long and thin, with two slim rails and three big coils, and no drum, big vents or scope. About two thirds as long and half as thick. It needs only one move, the kick and return, and fewer than 4,000 triangles for fights and 10,000 for the bay. Effort: small once the model is there.

## From a look at all the guns, 31 December 2026

18. **A stronger Dual-Pulse.** It does 16% more damage a second than the heavy laser, for 3 t, a slot and a fifth more heat. Each beam could do about 25 instead of 20. Effort: small.
19. **A quicker Missile storm.** It does 35% more damage a second than Missiles, for 71% more weight. It could load in about 6.5 seconds instead of 8. It should stay, because its missiles home and the Typhoon's rockets don't. Effort: small.
20. **Drones that repair.** The Drone swarm stops being a weapon and mends mechs instead. Twice in a battle, four drones circle you, or the squadmate you look at, for about 12 seconds and weld the worst section first. One launch gives back at most a quarter of a mech's armour, no section goes past 70%, and what is destroyed stays destroyed. They can be shot down, and a heavy hit stops the work for a moment. Green trim, and sparks from white to orange. In the campaign it is only tape, like other field repairs, so the damage still costs money. The raiders' Redback, which carries the swarm today, needs another weapon. Too much healing makes fights long and safe, so check it with `npm run balance`. Effort: medium.
