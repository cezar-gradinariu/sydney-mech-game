# Decisions

Choices that might look odd later. Newest first: the date, what was decided, and why.

**2027-01-02: there is a button to wait a day after all.** Days used to pass only with work, so that what to build first was a choice. But one day of repairs on your own mech, with a job already taken, felt like being stuck. Each day still costs wages and rent, and that is what keeps it a choice.

**2027-01-02: an enemy checks for walls only while it sees you.** Its spot is then often far behind the building it stands beside, and it pushed into the wall with its back to you for up to 15 seconds. One that has lost you still feels its way round a building. Finding the corner would take real path finding, and a mech that is slow to find you is easier to forgive than one that won't turn round.

**2027-01-02: only the Koala keeps further from walls, and not by its whole width.** With its arms it is nearly nine metres to each side. At 6.4 metres its body stays out and the tips of its guns may touch. Any wider and it could get stuck in narrow streets. It counts for a Koala of yours too.

**2027-01-02: where the airship is decides what can be mended, but not which mechs are there.** All of them are taken to be on board, also those you left at home. Packing mechs would be truer, but it reaches into the second crew, the pilots and the store, and first we want to know whether repairs away from home are fun.

**2027-01-02: a patch costs plate and no money.** The plate was paid for when it was loaded. Two prices for one patch would be one too many.

**2027-01-02: a mission that won’t wait goes by way of Headquarters.** Otherwise somebody far away with nothing but wrecks would have to fight it in the mech on loan.

**2027-01-02: shooting somebody who has given up takes a second of holding the trigger.** A second and a half of grace wasn't enough: a trigger still held down, or a missile on its way, killed them and the campaign remembered it as your choice. Now it only ever is one. The guns stay free when more enemies turn up, because nobody should stand there unarmed, and the one under the flag is spared anyway.

**2027-01-02: the second crew is sent first, and its job is settled when it comes home.** You can't send anybody once your own job is taken, because days only go by while you work. Waiting for them to come home keeps their mechs and pilots away from you for as long as it takes, and that is the price of it.

**2027-01-02: what the second crew's job takes depends on the act and on its pay.** Jobs write down their enemies in a dozen ways, and some change from day to day. Pay already says how hard a job is, so the odds can be worked out the same way for all of them.

**2027-01-02: the mech on loan never goes with the second crew.** Without it somebody could send everything away, lose their own mech in a duel and have nothing to drive.

**2027-01-02: the airship's patches come off with the second step of each improvement.** The first step already shows, because a new part appears on the ship. The second adds nothing you could see, so that is when the bag gets mended, and every one of the twelve steps changes how the ship looks. Mending is not a job of its own, since it would cost money and do nothing in a fight. The green patch stays for good, as it was an old ship after all.

**2027-01-02: the patches have brighter cloths than in the model.** There they are nearly the colour of the bag, and most of them are on its shaded side, where the print left only their stitches. Nobody would have noticed one less.

**2027-01-02: a changed key is turned into the usual one.** `src/keys.js` listens first and hands on the key the game has always had, so no other file needs to know that keys can change. Only words on the page ask for `keyName()`. The gamepad presses the same keys.

**2027-01-02: the tide throws no dice.** It goes out by day and comes in at sunset and at night, in a campaign it goes by the day and the moon. A fight that a test plays again has to have the same sea, and a player who waits for low water should be able to find it. It always begins where the land was drawn, so houses, ships and starting places need no second position.

**2027-01-02: mud was built at the foot of the quays.** The harbour floor drops straight down there, and at low water mechs would have stood on nothing anybody could see.

**2027-01-02: one tuning for each gun.** Two would cancel each other's price, and a gun with all three would be the only one worth having. A tuned gun is a part with a name of its own, `w:cannon-cool`, so the store, the hangar and old saves treat it like any other. Rare guns can't be tuned.

**2027-01-02: habits need four fights of the last five.** Three of them came up too often by accident, and somebody who changes their ways should be rid of it after two fights.

**2027-01-02: only the last raider gives up, and only once.** If anybody could, the middle of a fight would be full of kneeling mechs to shoot round. It isn't offered in missions where time or silence counts, and a mech you take still counts as beaten.

**2027-01-02: the emblem is pale on a dark badge.** On its own it vanished on light paint. The Black Rock carries none: there is nowhere flat on its chest.

**2027-01-02: in photo mode the camera stays within 130 metres of your mech.** Further out you would see where everybody is hiding, and the land is drawn more coarsely.

**2027-01-02: the paper uses no dice.** Its words are chosen from the fight itself. Otherwise reading it would change what the board offers next.

**2027-01-01: the Kangaroo has no tail.** The new one is built as the machine it would be, with the legs and the jump of a kangaroo and nothing of its shape. It keeps its name, because the radio calls it by that, and its weight, guns and armour, so no fight changes. Its leap came with the model, but only what the feet do is taken from it: the legs are bent by the game, so the feet stay on the ground until they are straight, whatever the slope.

**2027-01-01: the airship's limit is on weight, and only in the campaign.** Whoever had one good heavy mech never changed it again. A limit for everybody together leaves the choice to the player: one big mech, or several small ones. It can be built up, so it stays a choice without becoming a wall. In an instant fight anything goes, because there you try things out.

**2027-01-01: no mission of the story has a limit of its own.** Somebody could have sold everything light. Odd jobs can be left alone, and the Fairy Wren on loan fits all of them.

**2027-01-01: big repairs take days, except when a mission follows at once.** Money alone never made anybody change mechs. Time goes by only while you work, so a heavy mech in the workshop means going out in another one. A mission that won't wait is never blocked: they finish the work on the way.

**2027-01-01: every giant has its own answer to somebody far away.** Standing 400 metres off and shooting used to beat the Coconut Crab for a third of a light mech's armour. It costs about one and a half times that armour now. They don't all get mortars: the Crab shells you, the Diprotodon throws rocks, the Landlord charges, the Blind Mole digs, and the Flying Fox was coming to you anyway. All of it is marked on the ground or announced, and whoever keeps changing direction gets away.

**2027-01-01: a giant mends a part only while it stands still and shows its weak spot.** Hull and lost parts never come back, and it can do it three times at most, so a fight always moves towards its end. Repairs you can't stop would only make it longer.

**2027-01-01: giants grow less with your squad than they did.** They had more than four times the armour for a squad of four, and a large company beside them, so the squad died one by one whatever it did. Now it is set so that a squad of four whose leader doesn't help wins about half the time against most of them, and usually loses somebody.

**2027-01-01: shells and rocks go on falling for a while on somebody who hides.** A giant remembers where you are for 14 seconds after it loses sight of you. Otherwise a ridge would be the new place to stand.

**2026-12-30: street lamps make whoever stands under them easier to see, and nothing makes the dark darker.** Up to 45% further off, for both sides, on any night in the harbour. It brings somebody under a lamp nearly back to what is seen by day. Dark streets are as they always were, so fights at night got no harder for those who keep out of the light. Lit windows are only for the look.

**2026-12-30: about a quarter of Sydney has no power, always the same quarter.** With light everywhere there would be no way round. The dark blocks are the same in every fight, so that you can learn them.

**2026-12-30: lamps are lit in the final picture, not one by one.** They stand where the street grid says, so each dot of the picture can work out which lamp is nearest. A thousand of them cost as much as one, everything under them is lit, and the outlines stay. The same sum in `src/streets.js` decides who is seen.

**2026-12-30: without its lower jaw the Landlord always shows its weak spot.** Only the lower jaw comes off, because an animal that goes on without a head looks wrong. The throat is then open to anybody in front of it. It is the reward for shooting at the end that bites.

**2026-12-30: the Landlord wears no pink.** Every other enemy has pink trim, but nobody mistakes a crocodile this size for a friend, and mud and brass suit it better. The mud is brown and never orange, so it doesn't look like rust, which belongs to the Diprotodon. The map and its warnings still show it in pink.

**2026-12-30: the Landlord doesn't pounce, and never gets up again.** Its model can do both. A leap would be one more attack to learn beside the rush, the tail, the jaws and the mortar, and all giants stay down once they are down.

**2026-12-30: nothing hints at the way out of the raid on Tallwood.** Whoever recognises the hall can stand at its door and turn the mission round. The page, the objectives and the radio don't say so, before or afterwards, though everywhere else the game tells you what you can do. A hint would make it a menu, and the mission is about whether you look.

**2026-12-30: a river is full or dry before the place is built.** `menindee.dry` in the address is the same place without its water. Water that moves in a fight would touch the sea, the ground, the map and every tree on the bank, for something one mission needs. In an instant fight the river is full.

**2026-12-30: pilots with a chair have no side in the code but `town`.** They count as `ours()`, so enemies shoot at them, but they aren't in your squad: they take no orders, cost nothing and aren't on the report.

**2026-12-30: too few pumps is an ending, not a loss.** The Diprotodon can be beaten with none left. Somebody who shoots them on purpose should get an answer to that, not a second try.

**2026-12-30: a campaign of the old story can't go on.** Its missions, people and choices are gone, and guessing where somebody would be in the new one would only be wrong. The old one is kept aside, and can be saved to a file.

**2026-12-29: a new campaign will replace The Long Tide, not stand beside it.** Paper Water, in `docs/campaign-v4.md`, uses the same people for another story, and two campaigns would mean testing and balancing every shared rule twice. The Long Tide's story is frozen once the building starts, not before.

**2026-12-29: the Echidna pays for its claw with armour.** With a claw that did nothing, the autopilot won as often in it as in a Wombat, so the claw came free on top of a whole mech. Weaker blows alone changed little. It has less armour than a Wombat now, its leap comes every six seconds, and whoever reels is back sooner. The autopilot wins a little over half of its games in it, on normal and on hard.

**2026-12-29: the Pelican and the Red-bellied Black carry an autocannon.** With hot lasers and a machine gun that fades past 40 metres, they had nothing to fire while their missiles loaded and their heat went down. The arms of both models are made for a cannon too, so they look right with one.

**2026-12-29: the row of buttons is hidden in a fight.** The mouse aims, so nobody could press them without pausing first anyway. On a phone there are no keys, so there they stay.

**2026-12-26: the world is in full colour.** This replaces the rule that colour is only an accent. Black, grey and white looked flat, and explosions had nothing to stand out against. Outlines, paper grain and bare highlights stay, so it still reads as painted.

**2026-12-26: craters are only for show.** They sit on the ground instead of cutting into it, and mechs walk over them. Changing the ground would mean rebuilding the collision grid and the physics after every missile.

**2026-12-26: the aim holds still for people who ask for less motion.** The zoom wander moves the whole view, which is what that setting is meant to stop. They get slightly easier aiming in return.

**2026-12-26: actuators weigh a share of the mech.** With fixed weights, the Bunyip could have afforded everything and the Wagtail nothing.

**2026-12-26: bystanders can't be hurt.** People, cars and kangaroos run from the first shot and vanish once they are well away. Shots and feet pass through them. The game is about mechs, and nobody asked for casualties.

**2026-12-26: turrets do half a gun's usual damage.** At full strength, several firing together ended a frontal attack in seconds. The fortress is still the harder mission, above all in a light mech.

**2026-12-26: a headshot is worth 1.6 times the damage, not a kill.** Enemies can hit your cockpit too, and being killed by one lucky shot is no fun.

**2026-12-26: a lost contact leaves a rough hint.** With nobody in sight for a while, the map shows a wide circle near the closest enemy, and enemies get an equally rough guess about you. Without it a game could stall with everyone wandering.

**2026-12-26: night vision may turn the screen green.** It is the one place where colour floods the picture, because that is how everybody recognises it.

**2026-12-26: choosing another place reloads the page.** The land, the collision grid and the physics are all built while the game loads. Rebuilding them in place would touch every file, and a reload takes about a second.

**2026-12-26: the sun, its light and fire turned yellow, enemies stayed pink.** The request was for yellow instead of pink. Pink still marks enemies and warnings, because that is how you find them.

**2026-12-26: buildings are cut twice, finely and roughly.** The fine pieces are used when frames are quick and little else is falling. The rough ones are the old set, so a slow device is no worse off than before. A small piece does three quarters of the damage (`MASONRY.fine`), measured over about two hundred falls so that a whole collapse hurts about as much as it used to.

**2026-12-26: your own mech doesn't smoke in the cockpit view.** It would hide the fight just when you are in trouble. The oil still shows, and the heat and armour are on the panel.

**2026-12-26: water protects from guns, not from missiles.** Direct hits are softened, but a blast carries through water and reaches everyone wading within 26 metres. A volley does about as much harm there as on land, so standing in it is a choice, not a trick.

**2026-12-26: every mech starts with flares.** Enemy missiles were the one threat with no answer except a building. One tonne of flares fits every standard loadout.

**2026-12-26: waves no longer belong to a place.** Each used to have a landmark, such as "at the Opera House". With random directions that would often be untrue, so the radio now gives a compass direction, which the map can confirm.

**2026-12-26: three more colours and a blue sea.** Ochre, persimmon and jacaranda violet join pink and green, and the water is faintly blue. The harbour looked flat with two accents. Each colour has one job, so it doesn't turn into a painting.

**2026-12-26: a single HTML file is the normal way to play.** It needs no server and is easy to send to a friend. `npm start` stays for development.

**2026-12-26: the mech bay is one fixed room.** It never changes size and the camera stays put, so that mechs can be compared. The turntable turns the mech instead of moving the camera, which would otherwise pass through walls. The cards can't shrink as much as a Wagtail does and still be read, so a small mech's sections stand further apart to stay behind them.

**2026-12-26: the mech bay is dark.** It is the one place that isn't on white paper. Pale, bright walls looked like a tin shed, while a hold that fades into shadow feels huge and makes the mech stand out. Its sounds are rare, distant and never the same twice running, because a busy workshop soon became tiring.

**2026-12-26: a mech's limit is its own weight.** It used to be a separate allowance for weapons and extras. Now that engines and plating can be changed, everything counts: chassis, engine, armour, weapons. The bare chassis weights were set so that the standard fits weigh and play almost as they did before.

**2026-12-26: only your mech has a head, an engine and slots.** Enemies keep their simpler rules, and a headshot on one still goes to its core. Giving them armoured heads would have made headshots worse, and nobody would see the rest.

**2026-12-26: plating changes the chassis armour, and isn't armour itself.** Every chassis comes with armour that isn't shown as a part and takes no slots. Special plating multiplies its strength and weight, so it is listed with the tonnes it adds or saves, and it can always be taken out.

**2026-12-26: same colour means it can be swapped.** Dropping a part on one of its own group replaces it, and dropping it anywhere else on the section adds it. Shock padding is the exception: it shares the armour colour but never replaces plating, which covers the whole mech.

**2026-12-26: you start with handicaps, so that extras are worth fitting.** In clear weather optics used to change nothing, because enemies arrived inside your normal sight, and the aim wandered too little for a computer to matter. Now plain sight falls short of where some enemies arrive, leaves hide mechs, shots stray and locks are slow. `npm test -- extras` fires, looks and jumps with and without each extra, and fails if one makes no difference.

**2026-12-26: small mechs stand taller among the cards than they are.** Each card now has a list in it, so the Wagtail's can't shrink much. Hide the load-out to see the mechs at their true sizes.

**2026-12-26: removing all armour leaves some.** Every section keeps the three fifths its chassis is made of, because a section with none would count as lost.

**2026-12-26: the later mechs are described, not coded.** `src/chassis.js` lists the shapes of the six added after the first three, and `leg` in `KIND` makes legs longer or shorter. The first three stay in `src/mechs.js` with the enemies.

**2026-12-26: ambience instead of music.** Taiko, koto and flute suited the ink but not the machines. The layers for each phase are in `AMBIENCE`, set by measuring them against the guns. It only reacts to enemies you know of, or to being hit, because a change of sound would otherwise give away a mech hidden in the leaves. It needs no library, so Tone.js is gone.

**2026-12-26: the enemy is matched to the squad by weight.** `SQUAD.worth` says what a squadmate adds. It was set by playing whole games with a clumsy autopilot: a squad of any size should win about as often as you do alone. Only those still standing count, so losing one doesn't snowball. Those lost stay lost until the next game.

**2026-12-26: no friendly fire.** Squadmates move around in front of you and can't be told to get out of the way, so a stray shot would feel unfair. Shots pass through friends, on both sides.

**2026-12-26: a grown wave has its own radio call.** The usual calls count the enemy by name, which would be wrong. The calls for grown waves are in `CROWD`, and mention no numbers.

**2026-12-26: the map follows you.** It used to show the whole harbour, where a squad 40 metres away was one blot. Now it reaches 280 metres (`RADAR`), north stays up, and anything further off is pinned to the edge in its direction.

**2026-12-26: only a killing headshot is counted.** Every hit on a cockpit used to count, so 14 kills could come with 17 headshots, which looked like a mistake however it was worded. Other hits to the head still do more damage and still say "Headshot".

**2026-12-26: a heat shutdown blinds you.** It used to stop only your legs and guns, so you could keep a lock and wait it out. Squadmates still fight and share what they see, but you get none of it until the power is back. The panels for your armour, heat and squad stay readable, so you know what is happening to you.

**2026-12-26: a limp has a top speed.** One bad leg used to halve your speed, which left the quickest enemies at 60 km/h. A share alone would still favour light mechs, so there is a limit in metres a second as well (`lame` and `crippled` in `WALK`). Jump jets still work on one leg.

**2026-12-26: speed is armour for light mechs.** Whole games played by an autopilot showed light mechs almost never winning. Enemies now miss more the faster you move (`PILOT.miss.speed`), which helps the quick and changes little for a Saltie. Heavy mechs still win most for the autopilot, which can't use cover.

**2026-12-26: a squadmate adds 0.55 to the enemy, not 0.45.** The same games showed squads winning about twice as often as one mech alone. In the outback they still do better than alone, because open ground is harsh on a single mech.

**2026-12-26: giants are matched to your weight as well as your squad.** Without it a Saltie finished one in 45 seconds, while a Quokka needed minutes. `mass`, `each` and `fierce` in `BOSS` set how much. The guns grow too, not only the armour, because a squad shares out the hits.

**2026-12-26: breaking a part repairs you.** A hunt has no waves, so there is no pause in which to patch up. It also rewards going for the parts.

**2026-12-26: giants don't overheat and can't be shoved.** They keep to their own rhythm, so that their attacks can be learned.

**2026-12-26: orders are for the whole squad.** Choosing a pilot first would take two keys and your eyes off the fight. An order ends with a new game, and can't be given while your power is out.

**2026-12-27: a crater's cover is its rim, not its hole.** The ground is drawn from a coarse grid, and digging real holes in it would mean redrawing it at every shell. A ring of earth on top gives the same cover, and only big craters have one worth hiding behind.

**2026-12-27: fuel hurts everybody.** Friendly fire is off because squadmates walk into your shots. A fuel tank stands still and can be seen, so it is a risk you choose, and enemies can be caught by it too.

**2026-12-27: bridges ask for your weight class, not what you carry.** The limit is easy to remember that way: the three heavy mechs break a bridge and the other six don't.

**2026-12-27: raiders at the bridge ignore you until you hurt them.** That is what makes it a different fight from the waves: you choose whom to pull away, and standing still and winning a duel can lose the bridge.

**2026-12-27: ferries wait for you, and don't shoot.** A convoy that sails on without you is lost while you walk to it, and one that defends itself doesn't need you. Their hulls are thicker when you bring a squad, because more enemies come too.

**2026-12-27: field repairs in the campaign are only tape.** They work as usual during the fight, or missions would have to be easier. But the worst each section has been is what comes home, or damage would never cost anything.

**2026-12-27: only parts cost money, not armour or actuators.** Weapons, engines, extras and countermeasures are bought, stored and salvaged. Armour already costs weight and slots, and a bill for every plate would make changing a fit a chore.

**2026-12-27: a lost story mission is not played again.** The story goes on from the loss, with other words and less money. Only the last mission can be fought again, because after it there is nothing left to go on to.

**2026-12-27: people in the story have voices, and only the story's lines do.** They were text at first, because of the size. At a low bit rate 14 minutes add 3.4 MB. Short remarks with names or numbers in them, and the endings, are still only read: they change from game to game or can't be recorded ahead.

**2026-12-27: a pilot with a name takes somebody's place.** They come instead of the enemy closest to them in weight, not on top of the wave, so the story doesn't make the missions harder by itself.

**2026-12-27: your squad doesn't shoot at a rival who breaks off.** Letting them go has to be your choice. Tell the squad to attack your target, and they will.

**2026-12-27: Sparrow has to be won over twice.** You let her go, and then you say something worth thinking about. Doing either alone changes nothing.

**2026-12-27: about one destroyed mech in twenty kills its pilot.** One in four leaves a grave wound. Losing people has to be possible, or the doctor has nothing to decide, but a player who loses a mech now and then should finish the campaign with most of the first crew.

**2026-12-27: you can't be killed or badly hurt.** If you are shot down, Dr Pham keeps you in bed for two days. Ending the campaign there would break the rule that a lost mission never does.

**2026-12-27: four skills, three points each, and each does one thing.** More would be a spreadsheet. Skills only count in the campaign, so a squad picked on the start screen plays as before.

**2026-12-27: walking away means walking.** The pause menu used to take you home from any fight for nothing. Now you reach a flag, or eject and lose the mech. Single missions still have the quick way to the hangar, because nothing is at stake there.

**2026-12-27: lasers never jam.** They are the hottest guns, so heat already holds them back. The others now have a reason to stay cool too.

**2026-12-27: rare guns are kinds of gun, not levels of quality.** A better number on the same gun would make every other one a waste. Each has a price of its own in heat, weight, loading or jams. They only exist in the campaign.

**2026-12-27: experience buys the same four skills, and you choose which.** It was a chance of one in four after a win, which nobody could see or plan for. What a pilot knew before the first fight counts as steps already taken, so a skilled recruit needs more for the next one than a green one. Walking away earns only what they shot down, so starting a fight and leaving is no school.

**2026-12-27: every catch is told before you sign.** Even page nine: Sunny only says not to read it, but says so while you can still choose another contract. A cost nobody could have seen coming is only a random fine.

**2026-12-27: Wren does one thing for each job, and never on the last night.** Otherwise the answer is always to buy everything.

**2026-12-27: Priya arrives after the Thorny Devil, not before the Flying Fox.** Her prototypes need a few missions to be useful in. What she worked on for Voss still comes out before the Fox.

**2026-12-27: repairs cost twice what they first did.** In autopilot games damage took about a tenth of a mission's pay, so nobody had to choose between mending and buying. Now a win still pays well, and a loss can leave you poorer. `npm run balance -- --mission c:raid` shows what is left after repairs, as `money`.

**2026-12-27: difficulty changes the enemy, not you.** Your mech weighs, heats and shoots the same on every level, so what you learn on Easy is still true on Hard. Hard was first a quarter more damage, which a squad hardly ever survived in autopilot games.

**2026-12-27: a campaign keeps the difficulty it was begun with until you change it in the Books.** The start screen's choice is for single missions.

**2026-12-27: the enemy waits while Nan teaches.** The first wave comes when the lesson is over or skipped. A step you don't manage is given up on after 45 seconds, so nobody gets stuck in it.

**2026-12-27: trucks and lamps are enemies that don't fight.** That way aiming, damage, locks and the squad's orders work on them with no code of their own.

**2026-12-27: in the dark, it is who stands in the light that counts.** Guards see well when you are near a lamp, wherever they are themselves. The light on the ground shows how near that is.

**2026-12-27: a retreat is easier with a squad.** The raiders shoot at whoever is closest, and squadmates take some of it. Making up for that would only punish bringing them.

**2026-12-27: tests pretend to take the mouse.** Chrome holds the real one even without a window, so whoever was at the computer lost it for as long as the tests ran.

**2026-12-27: in the campaign the bay has no Back.** Back used to pay for whatever had changed, without asking. Now you agree to the bill or cancel, and Escape only leaves when nothing has changed. In single missions parts are free, so the bay still saves as you go.

**2026-12-27: raiders' mechs come apart into pieces of yours.** A Goanna walks on a Currawong's frame, a Dingo on a Quoll's, and so on (`FRAME`). Their own kinds have no bay, slots or weight limit, so a captured one couldn't be fitted out. The Quokka, Pelican and Saltie have no raider on their frame, and are only for sale.

**2026-12-27: a mech is four pieces, not eight sections.** With eight, most of what you carried home would be the third left arm. A missing piece can be made for half as much again, so nobody waits for ever for the last one.

**2026-12-27: an empty mech sells for less.** Selling used to pay by weight, whatever was inside, so pieces bolted together would have been worth more than their price.

**2026-12-27: the moon in the campaign follows the days.** 29 and a half of them from full to full, growing from the left as it does in Sydney. A thin moon gives no light. Putting out the lamps always happens on a night without one, or the darkness would hide nobody.

**2026-12-27: seven skills instead of four.** Four was meant to be the most a page could hold, but jams gave pilots something new to be good at, and experience gave them points to spend. Each still does one thing. The three new ones start at nothing for pilots in a saved campaign, and three recruits swapped what they knew for one of them, so nobody costs more to sign than before.

**2026-12-27: the dial turns your legs, not your view.** Up is always where you look, as on the windscreen in front of you, so the arrow points the way the next step goes. The small chevron round the sight says the same, but nobody found it.

**2026-12-27: fuel is where somebody would keep it.** Groups of tanks used to be spread evenly around where you start, up to twelve of them, so that there was always one to shoot. Alone in the middle of a forest they looked silly. Now there are two groups in each wild place, by the village and by a bridge where there is one, and five at Sydney's wharves. They stand clear of the huts, so shooting one doesn't flatten the village.

**2026-12-27: you can't buy everything any more.** The bay used to order any part at any time, so salvage was only money and every mech could be the best one. Now the port has three kinds of gun and a fifth of the rest, for four days at a time, and as many of each as you can pay for. What you already own can always be fitted, and armour and actuators are never short. A fit with something nobody sells can still be tried in the bay, but not taken. Sunny used to have a rare gun every time; one in fifty is what makes it rare.

**2026-12-27: mines only feel the player's feet.** Enemies and squadmates find their way by simple rules, and would have blown up most of the field before anybody saw it. A blast still hurts whoever is near.

**2026-12-27: time running out brings reserves, not defeat.** Through the wire is meant to be done fast, but losing at a stroke to a clock is no fun. When it runs out, more enemies come, and go on coming.

**2026-12-27: the great guns can't hit anybody near them.** Getting to one is the hard part, so arriving is a relief: no more shells from that one, and it falls about as easily as a 40 t mech.

**2026-12-27: shells come slower than first planned.** With one every ten seconds from each gun, a Saltie couldn't walk out of the rings and was dead within a minute or two. Now it is about fifteen, with four seconds of warning. The middle of the blast is as bad as it was. The autopilot in `tools/balance.mjs` learnt to leave the rings and go round mines, as anybody would.

**2026-12-27: the easy odd job takes turns too.** The watchman's job was on the board every day, so that nobody could get stuck. Now four easy ones share that place.

**2026-12-27: optional objectives pay nothing by themselves.** They are things that already mattered: no alarm means fewer guards, silent guns mean no more shells, and a mate who comes home needs no new mech. A price on each would have changed the campaign's money.

**2026-12-27: the fireworks have no pink and no green.** Those colours say who is an enemy and who is a friend, and at night that is often all you see. For people who have asked their computer for less motion, the bursts don't light up the harbour, so nothing flashes.

**2026-12-27: a hidden mech is only seen from closer, never invisible.** Hiding shortens the distance at which enemies make you out, by 84% at most in the open and 91% beside a tree. It uses the same sight as everything else, so fog, night and hills go on counting.

**2026-12-27: ambushes need no aiming at a back.** Two and a half times the damage comes from being within 40 metres of somebody who hasn't noticed you, or anywhere behind where they look. Without either, the Bandicoot's guns are only a light mech's.

**2026-12-27: one jammer counts, the best one near.** Two of them don't add up, or a squad of Bandicoots could never be hit.

**2026-12-27: pilots get to know every kind of mech, not only the Bandicoot.** Three steps, after 3, 8 and 15 fights in the same kind, and so do you. Each is small, so that a new mech is never a mistake. Walking away from a fight teaches nothing.

**2026-12-27: a squadmate in a Bandicoot decides for itself when to jam.** It hides until somebody nearby is looking, and then jams. An order for it would have been one more key for one mech.

**2026-12-27: ten skills, and two of the three for electronic warfare work in any mech.** Electronics is worth nothing without a jammer or a drone, so points in it were wasted on most pilots. Stealth and Decoys count whatever they drive. Tilly and Wes swapped what they knew for a point of one, so nobody costs more to sign.

**2026-12-27: roads are found, not drawn by hand.** They leave the huts for the edge of the map by the easiest way round water, rocks and steep ground, over the bridges, and join each other where they can. So they still fit when a place changes. In Sydney only the stretches of street with room for a car are paved, because the towers never lined up with the grid.

**2026-12-27: craters don't break roads.** The enemy's trucks wear a track of their own, because their way has to pass near you, and it goes when they do.

**2026-12-27: where to go is drawn over the hills, not only in the world.** A flag alone was lost among trees and slopes, and the arrow went away as soon as you looked the right way. Up on the arrow is now always ahead and down is always behind.

**2026-12-27: GitHub runs the tests on three machines, a third on each.** On one slow machine they no longer fitted into 20 minutes. The check `test`, which `main` asks for, only passes when all three parts did.

**2026-12-27: roads are worth something after all.** They began as paint. Now they are 15% faster for everybody and half of the waves that could use one do. They come in a line, and a note says so, because an ambush needs to know where to wait. They leave the road when they see somebody.

**2026-12-27: the scout is chosen for you.** The best of the squad for it goes: a Bandicoot first, then whoever sees furthest, hides best and is quickest. Choosing one by name would have needed a second menu in the middle of a fight. The others stay within 90 metres, or they would run after everything the scout finds.

**2026-12-27: on a quiet mission the squad holds its fire by itself.** While nobody has seen you in Steal the plans, squadmates stay close and shoot only if they are hit. Point at somebody and give the order to attack, and they do. They never shoot at the masts on their own, because a broken mast is a lost copy.

**2026-12-27: the lagoon is shallow on purpose.** On the Coral coast you can walk from island to island, over sandbars and through water to the knees, with a few deep holes. The air cools badly there and the water well, so where to stand is the question the place asks.

**2026-12-27: their jammer works in spells and gives itself away.** One that never stopped would only be worse aim for a whole battle. Sixteen seconds on and nine off leaves time to shoot back, and the mark on your map while it runs says whom to go after. Your own jammer takes the edge off theirs.

**2026-12-27: drones see through hiding.** Theirs and yours alike. A Bandicoot that nothing could find from above would never have to move.

**2026-12-27: the swarm has a key of its own.** With only two uses, it must not go off with the missiles by mistake. B was the scanning drone's key, and still is in a Bandicoot, which has no gun mounts in its torsos to carry a swarm. Damage a second says nothing about a weapon used twice, so the bay and the comparison give the damage of a whole swarm.

**2026-12-27: a pilot's job is chosen before the fight, and orders stay for the whole squad.** A second menu for one pilot at a time would be too much in the middle of a fight. Scouts and jammers carry on under every order but Hold here and Fall back, so With me sends them out again. They shoot only at somebody within 60 metres. Anybody can scout, but nobody can be told to jam without a jammer.

**2026-12-27: scouts and jammers count in full when the enemy is made to match.** They don't shoot, so the rest of you have more to do. What they give in return is knowing where everybody is, or worse aim on the other side.

**2026-12-27: the campaign stays out of Broken ground.** The great guns took whole squads and the player with them, and in a campaign those losses stay. A single mission costs nothing to lose, so the place is still there. `COMPANY.never` lists such places.

**2026-12-27: the lists of mechs and jobs are our own, on top of the browser's.** The browser's lists can't show anything beside a line. The real one stays underneath and keeps the value, and a phone still opens its own, which names whoever has a mech in the same words. A mech that is taken can still be picked, and the page says it is driven twice, as before.

**2026-12-27: finding an enemy counts when a scout was the only one to see it for three seconds.** Whoever destroys an enemy nearly always sees it at the end, so asking that nobody else did would never pay. It counts for scouts, jammers, a hidden Bandicoot and drones, not for a gunner who happens to be first round the corner.

**2026-12-27: a jammed enemy is worth less than half of a found one.** In 30 battles played by the autopilot nearly every enemy went down inside the jammer. At 5 each a jammer earned about 130 a battle and a gunner 30 to 65. At 2 it earns about 65, as much as a scout.

**2026-12-27: a pilot's cap and level count every point, wherever it came from.** Steps used to leave out what the academy taught, so money could have gone round a cap of 21. A point lost to a long rest makes the next one cheaper again.

**2026-12-27: of skills that are equally good, the one that got there first names the pilot.** Otherwise everybody with enough threes would end up with the same name, and a new point could rename somebody for no reason they could see.

**2026-12-27: the pictures of the squad are drawn once, not live.** Five mechs in five moving windows would cost five times the drawing. They are built, beaten up, drawn with the same ink on a sheet of their own, and taken apart. All stand at nearly the same distance, so a Saltie looks bigger than a Quokka.

**2026-12-27: Sunny only suggests what is worth its price and its risk.** Each point of skill counts by what the pilot is there to do, less the chance of being sick or remembering nothing, and less what it cost. So some pilots get no suggestion, and nothing is given until you say so.

**2026-12-27: Tall timber lost most of its height.** The river cuts through the middle, so with tall hills everything near it was the bottom of a valley, and that is where you start. The hills are about a third as high now, and the start is raised to their usual height.

**2026-12-27: nothing in the Rust yards falls down.** The halls are walls, roofs and lintels that shots stop at, open at both ends and in the middle of each side so that nobody gets shut in. Breaking them would need a hundred kinds of wreckage. Because the Thorny Devil can't break them either, it learnt to walk round what holds it up.

**2026-12-27: the half-built mechs are the game's own.** Each is built by the same code as a mech that fights, with parts left off, then rusted and joined to its neighbours in one shape. So new mechs turn up there by adding a name, and some four hundred of them are cheap to draw. None of them has pink on it, because pink means somebody who shoots at you.

**2026-12-28: the regions on the map have colours of their own.** Four washes, blue, rust, ochre and pink, are used on the map and the Factions page only. The raiders keep the enemy's pink, because that is what they are until they like you. `CLAUDE.md` lists the exception.

**2026-12-28: Tall timber moved to Tasmania in name only.** The place is as it was. Its forest suits the island, and a map with nothing on Tasmania would look wrong.

**2026-12-28: the story's missions don't change what factions think.** You can't choose not to play them, so being punished for them would be unfair. Only odd jobs, prices and ambushes depend on standing.

**2026-12-28: the easy job is always on the board, even from somebody who despises you.** Otherwise a company with no money and no friends would be stuck.

**2026-12-28: a faction's pilot is worth nothing to anybody.** There is no bounty on them, they always walk home, and they come back. Being hated should cost something, not pay.

**2026-12-28: the airship can't be shot and stops no shots.** It is there at the start, when nobody has come yet, and at the end, when what matters is getting to the flag. Losing it in a fight would end a campaign for a reason you can't see coming.

**2026-12-28: missions with a ship and a ramp keep them.** The airship comes when you call a fight off. The retreat, the plans and the wire each have their own way out, already written and recorded.

**2026-12-28: one thing is built at a time, and days only pass with work.** So what to build first is a choice, and there is no button to wait.

**2026-12-28: only the player can fall off the Nullarbor's cliffs.** Enemies and squadmates stop short of the edge. Otherwise the best way to win would be to stand by the cliff and let them walk off it.

**2026-12-28: the armoured train's engine hardly notices shots while it pulls anything.** Shooting the engine from the start would make the wagons scenery. Now there is a choice: break the first wagon and chase a fast engine, or take the guns off one by one.

**2026-12-28: the goods train and the armoured train use two tracks side by side.** Both come back the way they went, and a train that reversed through its own lost wagons would need a coupling rule nobody could guess.

**2026-12-28: the trucks in the Pilbara can't be destroyed, but the hut that steers them can.** Six burning trucks would leave an empty road for the rest of the fight. One hut gives you a choice with a risk in it, because half the time they go wild instead of stopping.

**2026-12-28: the Bilby comes right up to you.** The Thorny Devil keeps its distance and the Flying Fox circles, so the third giant is one you have to walk away from. It throws rocks at whoever only does that.

**2026-12-28: the Opal caves are one big cavern, not a maze of tunnels.** Enemies walk straight at you and go round what is in the way. In narrow tunnels they would get stuck, and every fight would be in a doorway. The walls in the middle and the columns do the work of corridors.

**2026-12-28: it is always half dark in the caves, and the opal lights them.** The look of night was already there, with everything that glows kept bright. By night the shafts of sun go out and it is darker, but never black.

**2026-12-28: nothing hits the Blind Mole while it is under the ground.** That is what makes it different from the other giants. It can't stay down, it shakes the floor before it comes up, and without claws it can't go down at all.

**2026-12-28: the two crocodiles in the rivers are not enemies.** They aren't on the map or in any count, and shooting one only makes it let go or leave. If they counted, no mission there would end until you had waded in after them.

**2026-12-28: the Landlord fights on land as well.** A boss who stayed under water could wait there for ever. The river makes him more than twice as fast, and his rush brings him out of it.

**2026-12-28: everybody sees less far in the jungle, not only you.** Raiders use the same shorter sight, so it favours whoever keeps still and listens to the radar.

**2026-12-28: six machines now, a sixth of the tests on each, and two pages at a time.** With nine places a third no longer fitted into 20 minutes either, and three pages at once made GitHub's machines stall for minutes. The checks and their time limits are the same.

**2026-12-28: the woodblock look is drawn by the same materials, not by a filter over the wash.** Each material puts down flat ink itself when `uWood` is 1, so the picture is still drawn once, and pink, green, fire and yellow smoke keep their meaning. A filter would have needed the scene drawn four times.

**2026-12-28: woodblock everywhere, and wash ink only in the harbour.** Two looks everywhere would mean checking every new thing twice. In the harbour the old one stays as a choice. Elsewhere `uWood` is a constant, so the wash half of each shader is never compiled.

**2026-12-28: land and leaves are printed quieter than machines.** With the same strong inks, a green mech disappeared on green hills.

**2026-12-28: pictures of mechs and the bay are prints even when the harbour is in wash ink.** They belong to the whole game, not to one place.

**2026-12-28: the grain of the wood turns with the view.** Fixed to the screen, it would look like a dirty window as soon as you turned.

**2026-12-28: no sun in the rain or fog of a woodblock print.** A red sun washed out by mist turns pink, and pink means the enemy.

**2026-12-28: a finger taps a button that is only a drawing twice.** The hammer that builds a mech keeps its price in its card, and a finger can't rest on it to read that. The first tap shows the card and the second one pays.

**2026-12-28: a mech on a card faces you, and in a fight you see it from behind.** On cards its left arm is on the right, as on its tile and in the mech bay. In a fight your left arm has to be on your left. The outline of your target is turned the same way as yours, as it always was.

**2026-12-28: what has come to rest stops being simulated.** Rubble, scrap and wrecks stay for the whole fight, so once still they are joined into a few meshes and the physics leaves them fixed. Fourteen fallen towers cost no more to draw than before. There are still limits, set in `BLAST`, `WEAR` and `src/craters.js`, far above what a normal fight leaves. At the limit the oldest or smallest marks make room.

**2026-12-28: on the map, colour means danger, and an outline means out of sight.** An enemy out of sight used to be a paler pink. Now pale pink is a weak enemy, so a lost one is hollow instead. False echoes in the Opal caves are still paler than any enemy.

**2026-12-28: danger is measured against your mech as it is now, not by the enemy's weight.** A heavy mech with one arm left is less dangerous than a fresh light one, and everything is more dangerous once your own guns are gone. A giant is always Deadly while it stands.

**2026-12-28: shadows fall as if the sun stood at 27 degrees.** The red sun is drawn at 12, where a print wants it, but then shadows would be five times as long as things are high and cover most of the ground.

**2026-12-28: shadows come from two maps.** A sharp one covers the 140 metres around you. A coarse one covers 840 metres and is redrawn every third picture, because what is far off moves little on the screen. Both move a whole dot at a time, or every edge would crawl as you walk.

**2026-12-28: a struggling device loses its shadows once the picture is coarser than the screen.** They add about half again to the drawing time, so leaving them out helps more than making the picture blurrier still.

**2026-12-28: pink hardly darkens in the shade.** It says who the enemy is, and most enemies have the sun behind them.

**2026-12-28: Sydney's streets come first and the buildings fit in between.** Roads used to be drawn wherever the houses happened to leave room, over the faint lines of a street grid that the houses ignored. Now each building moves to the nearest free lot in a block, and is left out if there is none, which costs about 30 of 4,750.

**2026-12-28: the shadow map is made before the first picture, even if nothing will use it.** Graphics cards refuse to draw anything that looks shadows up in a map that doesn't exist yet. A game that started at night, in rain or in fog then had no ground, trees or mechs, and looked as if you had fallen through the world. Games that start by day never showed it.

**2026-12-28: moon shadows are as sharp as the sun's, only fainter.** Sun and moon look equally big in the sky, so their shadows have equally sharp edges. What changes is how dark they are, which follows the phase of the moon and the weather.

**2026-12-28: the shadows of clouds are not those of the clouds you see.** The clouds are painted on the sky and have no place above the land. The patches on the ground are a pattern of their own that drifts with the wind, and covers more of the land the cloudier the sky is.

**2026-12-28: the rainbow is about three times as wide as a real one.** Six flat inks in two degrees of sky would be too thin to print. It has a dull red on the outside instead of anything near pink.

**2026-12-28: the dashboard sits between the panels of the page, not behind them.** Its dials repeat what the page already says, so nothing is lost where there is no room for it: a phone held upright has only the canopy.

**2026-12-28: the Great White has a fin and a stepped prow, and no face.** A first version had eyes and teeth and looked like a toy. What sees is a slot under the edge of its shield, and the line of its mouth is only the seam where one armour plate steps over another.

**2026-12-28: mechs that come as models keep the weights they had.** The files call the Wombat 85 t, the Cassowary 50 t and the Dingo 45 t. In the game they are 65, 85 and 35, and saved campaigns, prices and the strength of the raiders all rest on that. A model gives a mech its shape, and nothing else.

**2026-12-28: models are unpacked once, by a tool, and not loaded as files.** The bay needs loose parts to explode and guns that come off, and a model has whole limbs. The game also has to have your mech the moment it starts, with no network. Only their outlines are left out, because the game draws its own.

**2026-12-28: a mech made from a model looks exactly like the model.** At first its optics, flares, heat sinks and laser were bolted on as they are on the other mechs, and the two pink lenses of the Long optics beside the cockpit looked like eyes. Now they are drawn only when the bay takes the mech apart, and shots leave from the lamps and tubes the model already has. A gun that you choose yourself and the model has no place for is still bolted on. `npm test` counts the triangles: every one in the file is on the mech, and no others.

**2026-12-28: only one leg is taken from a model, and the other is its mirror.** The models stand in mid-stride, with each knee and foot bent differently, and the game needs both legs to start from the same pose. Forearms are turned level for the same reason: a gun has to point where it shoots.

**2026-12-28: the Palm Cockatoo, the Cockatosaurus and the Great White take missiles on their left arm.** On every other mech they go on the shoulders. These models have a launcher there. On the Great White a launcher on the shoulder would also hide its fin. If the arm goes, the missiles go with it.

**2026-12-28: chance in the game comes from `dice()`, not from `Math.random`.** A fight that goes wrong in one run out of twenty is hard to mend if it can't be played again. Tests give each page a seed, and the same seed gives the same fight. Sound, voices, particles and falling rubble keep `Math.random`, because how often they ask depends on the computer's own clock. Physics is left out where an exact repeat matters: when it finishes loading, and how finely it cuts, depend on that clock too.

**2026-12-28: a seed belongs to a page, not to a fight.** The clock, the birds and your pilot's memory carry over from one fight to the next, so the second fight on a page can't be repeated without the first. The tools open a new page for each game, which takes about a second.

**2026-12-28: the bug hunter ends fights by force.** Its autopilot shoots badly and gets lost in fog, so many of its fights would never end, with nothing wrong in the game. After five minutes the nearest enemy falls every ten seconds, and after eight the autopilot is taken to its goal. If the fight still doesn't end, the mission is broken.

**2026-12-28: `npm test` plays the same odd games every time, and only `npm run hunt` plays new ones.** With new ones in every test, a rare old bug would stop somebody else's change from being merged.

**2026-12-28: `npm test -- --changed` goes by the code that ran, not by file names.** Nearly every part of the test loads every file, so file names would rule out nothing. Numbers in `src/balance.js` that are read as the game loads still touch every part. GitHub always runs everything.

**2026-12-28: the land is worked out faster instead of being stored in the packed file.** Storing eleven places would have added megabytes to a file that people send to each other, to save about a tenth of a second more.

**2026-12-28: Gondwana stands in the ranges behind the tropical coast.** The rainforests that carry that name on real maps are further south, in New South Wales and southern Queensland, and are cooler. The hot, wet and equally ancient ones are in Far North Queensland, and that is the forest this place is after. The name says how old it is, not where.

**2026-12-28: nothing fells the great trunks.** Every other tree in the game falls, but two thousand trunks as thick as houses are the walls of this place. If they fell, it would be a clearing after ten minutes. Their leaves don't count when the game works out who sees whom, because all of them are far above any mech.

**2026-12-28: pilots know the doors of the biolab.** Everywhere else enemies walk straight at you and slide along what is in the way, which left some of them outside its walls for minutes. Now those who can't see anybody walk to the nearest door first, and up the stairs if you are upstairs.

**2026-12-28: Gondwana is worked out for 4.2 kilometres instead of 8, at the same number of points.** Its pools are too small for the usual grid, and nobody can see past the trunks.

**2026-12-28: the Understorey has no mech of its own.** The other four sell one. This one can follow, and the Factions page leaves the line out until then. Red Range Mining can't stand them instead of the Ironmongers, so that each faction is disliked by exactly one other.

**2026-12-28: a place is loaded when you fly to it, not when you press it on the map.** The land is made while the page loads, so every look at another place used to cost a wait. Now the map shows a picture and the missions at once. The browser only lets a page take the mouse and make sounds after a click, so there is one more button once you have arrived.

**2026-12-28: the pictures of the places are photographs of the game, stored as files.** Drawing twelve worlds for one page would take far too long. They add about a megabyte to the packed game, and have to be taken again when the look changes.

**2026-12-28: Broken ground is in the empty west of the map.** The campaign stays out of it, so it had no spot. Nobody's land goes where nobody lives.

**2026-12-28: your own glass and lenses are green, although other mechs of the same kind have pink ones.** Pink says who the enemy is, and raiders with a name may drive the same mech as you.

**2026-12-28: long-range enemies give ground for five seconds and then stand for eight, instead of keeping away.** Keeping away was the clever thing for them to do, but running after somebody you can't catch is no fun, and a slow mech never got there. They walk backwards at the usual 60% of their speed, so they face you and you gain on them. Long-range mechs in your own squad still keep away as before, because nobody has to chase them. The numbers are `yield` in `PILOT`.

**2026-12-28: houses are as large as real ones.** The old ones were made larger, to stand up to the mechs. Beside a cottage of the right size a mech looks as big as it is.

**2026-12-28: only Sydney's houses are drawn in three ways.** There are almost six thousand: in full near you, then their large pieces only, and beyond 620 metres a box in the colour of the roof. The few houses elsewhere are always drawn in full, and bend with the ground so that fences follow it.

**2026-12-28: Sydney's trees lose their sides and then their trunks far away.** It has over twenty thousand. Beyond 600 metres a ball of leaves is drawn with 20 sides instead of 80, which nobody can see, and that is most of the cost. With the new houses, the harbour takes a quarter of a millisecond a picture longer than it did, and half a second longer to load.

**2026-12-28: every terrace is a house of its own.** They could be drawn as whole rows, which is cheaper, but then the neighbours would share their colours and a hit would bring down the lot. The terrace with one storey and the set of colours that prints as pink aren't used.

**2026-12-28: `park()` means a public park, not green ground.** Streets and houses keep out of a park, so the lawns of the suburbs aren't in it. The ground is green wherever `stony()` in `src/geography.js` says no.

**2026-12-28: a town can have three houses.** An outback station is one homestead with its quarters and woolshed, not a village. The mission to guard a town counts only houses within 240 metres of its middle, and shares the same strength out among them, so a small town isn't lost sooner.

**2026-12-28: two sets of colours that came with the houses aren't used.** The last of the cottages and the fifth of the Queenslanders print as pink, and pink is the enemy's.

**2026-12-29: no mech is built in code any more.** All 29 come from 3D models, shown as they are. The seven that had both lost the coded version, and the eleven without a model were replaced by new animals near their weight and with their job, so the waves, the factions and the campaign kept their shape. Only the Bunyip has no heir: the Saltie took its place at the top.

**2026-12-29: old saves are translated when they are read.** `src/saves.js` renames mechs and missions in the text of a save before anything else sees it. The story's mission is still called `devil` inside, because saves remember which ones are done.

**2026-12-29: lasers and missiles on a shoulder sit inside the flank.** The models have no place for them and nothing may be added to a model, so shots leave through its plates. The bay's exploded view still shows what is fitted. Machine guns and drone racks stay outside. (For missiles this changed on 2026-12-31, below.)

**2026-12-29: a mech with six legs moves three at a time,** the first and last of one side with the middle one of the other. It still has two leg sections in a fight, one for each side, so that every rule about legs holds.

**2026-12-29: the crab's turret is level.** The model holds its guns up at 25 degrees, which would aim over everybody's head.

**2026-12-29: the wrecks in the Rust yards leave out edges shorter than 40 centimetres.** The new models have twice the triangles of the old mechs. In a fight that costs nothing, because they are drawn in fewer pieces: twelve enemies take 1.8 milliseconds a picture, where they took 2.3. But the yards hold dozens of wrecks, and went from 1.5 to 2.5. Without the smallest edges they take 1.3, and nobody can see the difference. The page is packed into 25 MB, and was 19.

**2026-12-29: the Diprotodon is rusty.** Rust was kept for the mech bay and the Rust yards. The owner of the game asked for a rusty Diprotodon, and it only walks in the Pilbara, so nobody can take it for scrap. Its pink shoulder plates still say whose side it is on.

**2026-12-29: the Diprotodon keeps the poses of its model, and not the timing.** Its file came with moves for a machine that walks 0.7 metres a second. Standing up and the slashes are taken from there and played about twice as fast. The walk is worked out in `reach()` in `src/giants.js` instead, so its feet stay where they are put at 12 metres a second.

**2026-12-29: the Diprotodon digs to get away, and the Blind Mole to attack.** It digs only twice, repairs nothing down there, and comes up 40 to 80 metres from you, never under you. Otherwise the two would be the same fight, and a giant that hides again and again is a wait, not a fight. It needs both claws to dig, so there is a way to stop it.

**2026-12-29: the Diprotodon's belly only counts once it stands up.** Then it glows, and shots there go past the plates. The moment it is most dangerous is the moment to shoot, or to run.

**2026-12-29: sixteen machines, and the tests are dealt out by how long they take.** They used to go round in turn, so a new test in the middle of the list moved all the others, and two heavy ones on one machine ran out of time. Now the longest are dealt first, each to the machine with the least to do, by the times in `tests/took.mjs`. The five random games are five tests, because together they took longer than anything else and slowed down whatever ran beside them. Each machine runs one test at a time: two at once took 113 minutes of work in all, one after the other 67. The four longest are cut in two, because one machine can be nearly twice as slow as the next, and a chunk that is one long test has nothing to give away. GitHub lends twenty machines at a time, so don’t go much higher.

**2026-12-29: GitHub's computers don't install system packages for the browser.** They come with Chrome and what it needs. Ubuntu's servers once took eight minutes to hand out fonts no test asks for, longer than the tests themselves.

**2026-12-29: the Echidna is called `echidna2` in the code.** Old saves hold mechs with the name `echidna`, and `src/saves.js` turns every one of them into a Koala. A new mech with that name would be turned into one too.

**2026-12-29: the Echidna’s claw is part of the mech.** It weighs nothing, takes two slots, and can’t be taken off, sold or put on another mech, because the arm in the model is the claw. The mech pays for it with a mount fewer than its neighbours. No heat and no jams are its reward for going close.

**2026-12-29: the claw’s blows go for all of the torso and the arms, and only the uppercut always for the core.** When the punch and the leap went for the core too, the autopilot won every game on hard. That, and slower and weaker blows, brought it down to about three in four, where a Wombat wins two in five. The autopilot never hesitates to go close, so a person should find it harder.

**2026-12-29: from the cockpit the claw is drawn further forward and higher than it is.** Where it really is, the dashboard hides it, and the blow would only be a sound.

**2026-12-30: the lines of height on the map are as far apart as the country asks.** With the same step everywhere the Nullarbor would have no lines and the mountains nothing else. It is the smallest of 1, 2, 5, 10, 20 or 50 metres that needs no more than 24 lines. On cliffs only the thick lines are drawn, or they run together into a black patch.

**2026-12-30: a new campaign asks in a box, not with a second press.** There is one save, so starting again deletes it. The box says what would be lost, starts on “No, keep it”, and offers to save the old one to a file first.

**2026-12-30: the intro is told in captions, and its words are on the page, not in the pictures.** That keeps them sharp at any size, easy to change, and readable by a screen reader. It isn't spoken, because the campaign has no narrator. It has no names in it but Harbour Control and Sydney: the mission after it introduces the people.

**2026-12-30: the game lays out the comic itself.** Sixty finished pages would have been wrong for anybody who answered differently, and a changed word would have meant a new picture. `src/comic.js` turns the lines in `src/paper.js` into panels, so every answer, claim and `if` works, and the words can be read by a screen reader. The whole page is there at once. The intro comes a panel at a time because nobody has to answer anything in it.

**2026-12-30: eight people have faces put together from the others' heads.** Kaye, Tyson, Nora, Iris, Gus, Celia, Kit and Dr Hallam had no head of their own. `docs/comic/faces.json` says whose head, hair and clothes each one has, and how the proportions were changed. A head of their own can replace any of them: put it in `tools/models/faces` and take its line out of that file.

**2026-12-30: your mech is a Frilled Lizard in the comic, whatever you drive.** It is the one you begin with. A picture for each mech would have been sixty pictures times fifteen.

**2026-12-30: the face people pull is a guess from their words.** Loss and apology look worried and an exclamation mark looks cross, or glad after a win. A line can say otherwise with `{ mood: 'glad' }`.

**2026-12-30: Sunny's rare finds get likelier with every mission without one.** A flat chance would leave some players with none for ten missions. With no rare parts there is one at least every five missions, and two or three on average. Every rare part you own slows that down, and selling one speeds it up again. Lost missions count too, but walking away doesn't.

**2026-12-30: a head has room for one sight.** Everybody has night vision and thermal for nothing, so a part that only helps you see at night would be worth little. The new ones mend what those are bad at: colours in the dark, reach, rain and smoke. With room for all of them there would be nothing to choose. Now the forecast on the job's card matters.

**2026-12-30: smoke hides whoever is behind it, from the enemy as well.** It used to be only a picture, so you lost sight of them while they went on shooting. A wall of smoke blinds you too, unless you brought something to see through it. The enemy has no such sights and no grenades for now.

**2026-12-30: films are played by the game, on the ground you have just fought over.** A video file would always show the same mech, and it would be about 19 MB. This way it is your own mech, with whatever it has lost, and your own squad. Nobody speaks aloud in one. Sunny did at first, with a moving mouth, and the made voice spoiled it, so the lines are subtitles and the faces are still.

**2026-12-30: trees near the camera of a film are taken away.** The reef has a tree almost everywhere, and one shot in ten was the inside of a crown. It happens at a cut, after the fight is over, and the next fight has them back.

**2026-12-30: at sunset you see as far as by day.** It is there for its looks. Nobody would choose it for long if it also cost sight, and night already does that. The sun never goes down during a fight.

**2026-12-30: shadows at sunset fall as if the sun stood at 13 degrees.** It is drawn at 7, and then they would be eight times as long as things are high. By day they fall as from 27.

**2026-12-30: each place has eight inks for sunset, and the other eight are worked out.** The sky, the ranges and the haze are chosen by hand. Water keeps some of its own colour, so a brown river stays brown. In fog the air turns the colour of sand, because orange and grey make a pink, and pink is the enemy.

**2026-12-30: metal is whatever is painted grey on a mech.** No model had to be touched. Your own cockpit has none, because there is no sky inside it and the dials would be hard to read. A mech that hides, or is badly burnt, loses its shine.

**2026-12-30: the reflections in puddles are flat dark shapes of mechs only.** The mechs nearby are drawn once more, upside down, in one ink. That fits a print and costs little. Trees and houses aren't in them. The eight nearest within 130 metres are, and only while the ground is wet.

**2026-12-30: puddles are only for the look.** They don't slow or cool anybody. The rain itself already cools you. Where they stand is worked out twice, in the shader and in `pooled()` in `src/underfoot.js`, so a foot knows when to splash. Change one and you have to change the other.

**2026-12-30: ground patches and the long bands of cloud stay as they were.** Rounder patches and clouds that flatten towards the horizon were tried in a demo. The old patches looked better, and nobody saw a difference in the clouds.

**2026-12-30: rubble is cut by `src/shards.js`, and three-pinata is gone.** That library cuts solid blocks, so a building broke into boulders. Hollow walls and floors only have to be cracked as flat shapes, which is little code and quick enough to do while the game loads. A fort's walls are still solid.

**2026-12-30: heavy rain has no thunder or lightning.** A flash would light the whole picture, and in this game a flash means an explosion.

**2026-12-30: a wreck comes apart into pieces of itself.** This replaces the shared frames of 2026-12-27, where a Magpie gave pieces of a Bilby. It saved work, but a player who had only shot Magpies and Dingoes saw Bilbies and Quolls in the wrecks and took it for a bug. Each raider now has a second entry in `KIND` (`magpie2` and so on) with a bay, slots and a weight limit. It copies the looks, size and pace of the raider's own, which stays as it was, so no fight has changed. They can't be bought or picked for an instant fight, or there would be no reason to bring them home in pieces. A faction's own mech gives no pieces, because it is a reward for working for them.

**2026-12-30: everything but the machines is silent to begin with.** The background was meant to be ambience, but a player heard it as music and wanted it gone. What a mech does is still heard: engines, steps, guns, blasts, what falls down, warnings in the cockpit and the horn of a giant about to strike. The button and the layers stay for those who like them.

**2026-12-30: the dashboard replaces the panels, where it can be seen.** Until now its dials only repeated the page. The horizon on its left screen told nobody anything, so your own mech by section is there instead. The names on the dials are words of the page laid over it, because drawn ones would be too small to read on a small window. Zoomed in, from outside, on a touch screen and on a screen held upright, the panel is still there.

**2026-12-30: the Saltie's new model took the old one's name.** It is still `saltie` in the code and in saves, and weighs 100 tonnes, so nobody loses a mech. The left arm of the model is a claw, so there is no mount on it any more. An old campaign that had a gun there gets it back in the store, and if the mech is now too heavy it sheds some armour.

**2026-12-30: of the 19 moves that came with the Saltie, the game uses five.** Two are its blows, and the others are for firing on its knees, jumping and landing. Walking, running and wading stay as they are for every mech, because they bend to the ground, the speed and a crippled leg. It doesn't roll, dash or climb. The heaviest and slowest mech would become the hardest to hit. `tools/models/mechs/saltie-moves.js` came with the model and shows what the moves were made for. The game doesn't load it.

**2026-12-31: the Wolf Spider came with another name.** Its model was called after another spider that is already a mech in BattleTech, with a code that looked like one of theirs. We don't copy names, so both are gone, from the file too. The outlines that came with it were taken out of the file, because the game draws its own, and so were most of its bolts, which would be noise from any distance.

**2026-12-31: the grapple has no key of its own.** The key of the claw throws the hook when nobody is within reach of a blow and somebody is within 90 metres, near where you point. It can't be thrown again for nine seconds. Whoever is heavier stays where they are, and a giant, a turret or a ship always does. It lets go against a wall. Of the 27 moves that came with the model the game uses seven: three blows, the throw, bracing, jumping and landing. Dashes and sidesteps would make it too hard to hit, and in one move it turned side-on to shoot, which would feel wrong from the cockpit.

**2026-12-31: the Litho-Strike is a gun of its own, beside the rail cannon.** It first replaced it. But the Brolga and the Kookaburra are built around a rail gun and weigh less than 50 tonnes, and this one looked and felt too big for them. So the rail cannon is back as it was, in the arms of the models that have one, and the Litho-Strike is for 80 tonnes and up. It goes on the right arm only, because two would hit for 280 at once and end most fights in one volley. The bonuses are for two mechs only: the Saltie kneels to fire anyway, and the Diamond Python stays cool enough to wait for its moment.

**2026-12-31: its charge is part of its loading time.** Charging on top of the six seconds would have made a slow gun a third slower. Anything that shortens loading, such as the loader or a pilot's skill, shortens the charge as well. What lengthens it only makes the wait longer, or enemies, who load more slowly than you, would stand there charging for nearly four seconds.

**2026-12-31: one press fires the Litho-Strike.** At first the charge drained away if you let go too soon. In the first fight with it a player clicked as with any other gun, and nothing happened. Now a press charges it and it fires when it is full, and holding is for those who want to pick the moment. The ring round the crosshair is there because your own gun can't be seen from the cockpit. (Changed on 2027-01-01, below: the second press fires it.)

**2026-12-31: the Litho-Strike glows like hot metal.** The pale blue its model came with belongs to the welders in the bay. The model's reload with a new magazine isn't used, because no gun in the game runs out of shells.

**2026-12-31: a mech shows its moves with the code of a fight.** In the bay it is posed by the same functions, so a new move or gun looks there as it does outside, and a new blow in `MELEE` turns up in the list by itself. The jump is much lower than a real one, because the bay's camera stays put and a heavy mech would leave the picture. Shots are only drawn. They hit nothing, use nothing up and leave no footprints on the ground of the fight.

**2026-12-31: the Caliber-Storm and the Flak-Strike are guns of their own.** The first is far too big to be a new look for the 2-tonne machine gun, and the second could have been one for the flak cannon. But that one is for people who walk up to somebody, and a shell that goes off beside its target is for those who keep their distance. They are for 55 tonnes and up because on a light mech either is nearly as long as the mech is tall.

**2026-12-31: a Caliber-Storm carries over the part of a frame it waited.** Every other gun starts its wait afresh with each shot. At fifteen shots a second that would have cost a fifth of them at 60 frames a second, and a different share on every computer.

**2026-12-31: the shell of a Flak-Strike goes off where it is nearest to somebody.** Going off as soon as anybody was close enough would have put every explosion seven metres short. A straight hit puts half of the damage where it lands and spreads the rest. The pieces spread over several sections, so it wears a mech down but seldom finishes it.

**2026-12-31: how the Flak-Strike loads is only shown in the bay.** Its door is as big as a hand on the screen there, and a few pixels in a fight, where the lighter model has no door that opens.

**2026-12-31: the pulse lasers fire at once.** Their models came with a charge of 0.6 seconds before each shot. It plays at the end of the loading time instead, so they answer the trigger like the other lasers, and only the Litho-Strike makes you wait.

**2026-12-31: the second beam of a pulse laser follows your aim.** Two beams at the same point would have been one beam with more to look at. This way holding your aim on one section for a fifth of a second is worth something. Everybody else's second beam goes where their torso has turned to, so moving helps against them.

**2026-12-31: a Micron-Pulse is drawn at two thirds of the size of a Dual-Pulse.** The two models are the same length and share their housing, and from a distance only the size tells them apart.

**2026-12-31: the rockets of a Typhoon need no lock.** Both other missile weapons do, and a third would only have been a storm with a new look. Yours steer towards your crosshair, so they reward keeping it on somebody. A raider's fly straight on, because they lead their target already, and it leaves you something to dodge. An anti-missile laser shoots rockets down too, but flares don't fool them.

**2026-12-31: the doors of a Typhoon open almost upright.** Its model opens them to 120 degrees, which looks like an awning and hides the noses of the rockets from above. They wear the second colour of the mech, or the box would be plain when they are shut.

**2026-12-31: a raider's flames can't shut you down.** Yours can shut them down, which is what the Furnace is for. But ten seconds without control of your mech, because somebody else held a trigger, is no fun. Their flames take your heat up to 99, and your next shot does the rest. For the same reason flames don't heat up a raider who has shut down already, or one who had would never get up again.

**2026-12-31: what makes the Furnace strong is heat, not damage.** Half as much damage again changed nothing in balance fights: a Wolf Spider won 19% of them, against 23%. Shutting people down in half the time, and making less heat itself, brought that to 54%, between the machine gun (13%) and the autocannon (63%). Raiders' flames do a smaller share than their other guns, so that yours could grow without theirs.

**2026-12-31: the mounts on a shoulder find the armour by themselves.** They used to stand above the highest point of the shoulder, wherever that was, so on a mech with a tall rim or a sloping back they floated. A height for each mech by hand would have to be found again for every new model. Half of the edge of a mount may sink into the armour, or on some mechs it would stand on a column.

**2026-12-31: the Drone swarm became Repair drones.** Two launches in a whole battle did 288 damage at most, as much as an autocannon does in 14 seconds. Nothing mended you during a wave, so that is what they do now. The part keeps its old id, `hornet`, or a saved game with one would lose it. The raiders' Redback, which carried the swarm, creeps up with a Furnace instead: being hidden suits a weapon that has to be close.

**2026-12-31: one launch gives back an eighth of the armour, up to 60% of a section.** With a quarter and 70%, the Wolf Spider won 88% of 48 fights, against 67% with that shoulder empty and 54% with a heavy laser on it. With 15% it still won 79%, and with 10% it was 63%. 12% lies between the two.

**2026-12-31: the repair drones are drawn twice as big outside their box.** They have to fit in their nests, and at that size nobody saw their arms from a few metres away. They grow in the half second in which they rise, while everybody is looking at the lids.

**2026-12-31: a hard hit stops the welding.** Without that you could stand in the open and be mended as fast as you were shot at. The drones wait a second and a half after each hit of 5 or more, so the way to use them is to break off first. Their time in the air runs on meanwhile.

**2026-12-31: the Dual-Pulse and the Missile storm got better.** Both were heavy for what they did: 16% more damage than a heavy laser for 3 t, and 35% more than Missiles for 5 t. Now it is 45% and 66%.

**2026-12-31: the Etch-Strike is only the look of the rail cannon.** It is still called Rail cannon in the game, and its numbers are the same. A second rail gun between it and the Litho-Strike would have had nothing of its own to do. Its coils glow after a shot and not before, because glowing before one means a Litho-Strike is about to fire.

**2026-12-31: enemies share out jobs twice a second, and never tell each other where you are.** Each group picks who pins, who goes round, who guards and who pulls back, from what it can already see. Giants, turrets, mechs with claws and anybody fleeing stay out of it, because they have a way of fighting of their own.

**2026-12-31: the raiders' new mechs are ones you can drive.** A new kind with a model of its own is a week of drawing, and there were 24 finished mechs that nobody ever fought. Pink trim and a hook, jump or drones used against you make them different enough. Wrecks leave pieces of the ordinary mech.

**2026-12-31: six skills, up to 12 points.** With ten, a point was often a few per cent that nobody noticed. Heat and loading went into Gunnery, electronics into Scouting and decoys into Dodging. When a saved campaign is opened, each new skill gets the best of what went into it, and the rest comes back as points to use.

**2026-12-31: the pictures on the campaign's pages are drawn by the game itself.** They come out of the same shaders as a fight, one a frame after the page is up, so they always show the right guns and damage and need no files. If one fails, the icon stays and the page works.

**2026-12-31: every room of the slip has a stage for nothing built.** An empty quay would have looked like a mistake. A tent where the academy will be says what is missing.

**2026-12-31: Tall timber stays in Tasmania, beside the Tasman coast.** It was only meant to stand in until the island had a place of its own. But Tallwood is in the story, in lines that are already recorded, and there is room for two on the map.

**2026-12-31: the cliffs of the Tasman coast are real pillars in front of the land.** The grid of the ground is too coarse for columns of rock, and drawn on it they looked like stripes. Nobody can stand on them: past the edge you fall, as on the Nullarbor.

**2026-12-31: the launcher of homing missiles stands on the shoulder.** Launchers were hidden in the flank, and missiles came out through the plates. Now that there is a model with tubes that empty, it should be seen. Lasers on a shoulder stay inside. The seven mechs with a rack of missiles in their own model keep it, and carry nothing extra.

**2026-12-31: in a fight the missiles in a launcher are drawn in twos and threes.** Eighteen of them, each a moving part, on every mech that carries a Missile storm cost too much. Those of one group leave within a fifth of a second, so nobody can tell. The bay has every one.

**2026-12-31: the noses of loaded missiles are pink on enemies and green on yours,** like their markings. A launcher on somebody's shoulder is a warning.

**2026-12-31: the game works out itself where a gun meets an arm.** No two arms end alike, so one fixed distance left gaps. `grip` in `src/seat.js` slides each gun back until its end is in the armour, or aside to the nearest armour if there is none behind it. It does so once for each kind of mech, arm and gun. Where shots leave moves with it, by less than a metre for most.

**2026-12-31: the Missile storm is for shoulders only.** No arm has eighteen tubes of its own, so in an arm it was always a big box held in front. Ordinary missiles stay in the arms that have tubes built in, where nothing is bolted on.

**2026-12-31: the Missile storm is a hatch in the shoulder.** As a big box it looked bolted on wherever it stood. `nest` in `src/seat.js` finds the flattest armour near the mount and lifts the well just enough that none of it comes up through the tubes. On a mech with narrow shoulders it still stands out a little. The seven mechs with a rack of their own keep that and get no hatch.

**2026-12-31: a storm goes straight up, and steers less close to its target.** Coming down from above, it hit more than half its missiles at 30 metres, where it is meant to be poor. With `near` in `STORM` lower than for other missiles it was tested against the old one at seven distances: weak inside 40 metres, a little better at 45 and 60, a little worse at 90, and the same from 150 on. Under the roof of the caves it goes off at a slant, because missiles that left through a hole never came back.

**2026-12-31: fists give way to guns.** `tools/model.mjs` keeps the fingers apart from the forearm, as `handL` and `handR`, and `src/frames.js` leaves them out when a gun is bolted on. Claws are for fighting, and stay.

**2026-12-31: the right upper arm of the Great White is a mirror of the left.** In its file it is over a metre longer. `like: 'L'` in `tools/model.mjs` does this when the model is packed, so the file stays as it came. Most other mechs have one arm lower than the other as well, but on them it reads as a pose.

**2026-12-31: the Blind Mole's own moves say how it moves, and the game what it does.** `molePose` in `src/giants.js` picks one of the five moves that came with the model, by whether it digs, walks or is down. The game itself turns the drill, the fan, the wheels, the guns and the missiles. Its file is as big as the old mole was, so the places you can hit, its reach and its strength are the same.

**2026-12-31: Sunny still finds rare guns at the same pace.** There are more kinds now, not more of them, so each find is more of a surprise and none gets cheap. One that no mech of yours could carry would be a wasted find, so those wait until you own a heavier one.

**2026-12-31: the card for something rare is green, like good news.** The colours of the groups of parts belong to the parts themselves, on the counter and in the bay.

**2027-01-01: a stronger wave gets heavier, not longer.** The enemy used to be matched to your squad by adding more of the same, up to nine, and your own weight counted for nothing. Even the clumsy autopilot won every game in a Saltie. Now a wave grows by one or two mechs at most, and light ones give way to heavier ones. A mech under 55 tonnes doesn't make it weaker than the mission says.

**2027-01-01: a plan ends when the fighting starts.** It says where everybody starts and how they come, and then they fight as they always did. Nobody waits for ever: those who hide or hold a place come out after about a minute, so no wave can stall. Enemies who are sent for a bridge or a town only come on a front or from two sides, because a trap would leave the bridge alone.

**2027-01-01: Harbour Control says what a plan looks like, and never that it is a trap.** An ambush is announced by nobody being in sight. You can work out the rest, and you always have a rough circle on the map.

**2027-01-01: losing the head kills, and the head is twice as thick.** This takes back half of what was decided on 2026-12-26. Playing on without a head looked like a mistake. One lucky shot still can't do it, and a hit on the head no longer carries on into the core. A raider's cockpit is still part of its core.

**2027-01-01: Normal is set so that the clumsy autopilot wins about half of its games with a squad.** It used to win four in five, and every one in a Saltie, and a person plays a good deal better than it does. On Hard it now wins hardly any. Alone in a light mech it always lost and still does, because it can't hide or keep moving, which is how such a mech is meant to be played. Turrets are as they were: a fortress was hard enough.

**2027-01-01: a mech without legs falls over and doesn't explode.** It used to creep along, which kept a beaten mech in the fight. Both legs have to go; on one it limps as before. Its core is whole, so its pilot lives, its arms stay on and it can be salvaged like any other wreck. In the campaign your own comes home needing new legs. The same rule holds for you, so losing the second leg ends your fight.

**2027-01-01: the Black Rock can't be bought in the campaign.** It is the only mech with a spinal rail, and one for sale would be the answer to everything. Raiders bring at most one to a mission, and not before the second act, so putting one together from wrecks takes a while. An instant fight has no money and no wrecks to keep, so there it is in the bay with the others.

**2027-01-01: the rail belongs to the mech and can't be taken off.** It is part of the hull, so the bay shows it and has no mount for it. The claws take light guns only. It has no jets either: with a jump it could choose its spot and fire from there, and nobody could get behind it.

**2027-01-01: the sting uses the rail's charge.** Whoever gets close has a choice to worry about, and so does the pilot: sting now, or keep the charge for a shot. Both are on Q. If somebody is within reach it stings, because the rail is no use at that distance.

**2027-01-01: one shot takes at most 70% of the head's armour.** A rail shot from a raider could otherwise kill you at full health in one go. Losing the head still kills, so a second hit there does it.

**2027-01-01: the Black Rock's shot comes up to where you look.** Down on its legs, the mouth of its rail is under two metres from the ground and its pilot sits at nearly six. In the outback every sixth target you could see was behind a rise for the gun. So if the straight way is blocked and the view isn't, the shot joins the line of sight 20 metres ahead. It is there within a hundredth of a second, so nobody sees the bend. A wall right in front of it still stops the shot.

**2027-01-01: a cross marks a blocked shot, for every mech.** Eyes are above guns on all of them, and nothing used to say why a shot hit the dirt. It only shows when no gun can reach what you aim at, because one arm behind a corner is normal.

**2027-01-01: one press charges a rail, and the next one fires it.** Holding a key for three and a half seconds and shooting by letting go felt backwards, because the moment you choose is the moment you press. The Litho-Strike works the same way, so there is only one thing to learn. A press before it is full does nothing, and the panel and the ring round the crosshair say when it is ready. Walking off cancels the Black Rock's charge.

**2027-01-01: both charged rails fire at 2,850 metres a second, the raiders' too.** At 300 metres that is a tenth of a second, so you aim at somebody and not ahead of them. It also means that you can't walk out of a raider's shot once it is fired. The charge is the warning: get out from in front of it, or behind something, before it is full. The Etch-Strike doesn't charge and stays at 950.

**2027-01-01: a squadmate with a claw shoots first and claws later.** They used to go for the Coconut Crab right after each stamp, when its side guns still worked, and most of them died there within a minute. Now they wait for those guns to come off. Against a giant without quick guns they still go in after a stamp.

**2027-01-01: only the one the giant is after gives ground, and only once it is hurt.** When everybody it looked at backed off, nobody died, but nobody shot either, and the fights never ended. A healthy mech holds its place and takes the fire, which is what its armour is for.

**2027-01-01: the airship got dearer and headquarters didn't.** An airship step cost less than one odd job paid, so there was nothing to decide. Most of them help in every fight afterwards. Rooms at headquarters do less, and keep their prices.

**2027-01-01: the Black Rock braces with Q and fires with left click.** Q used to charge it and then fire it, and in a fight it was never clear which of the two a press would do, or whether the mech would get up. Now Q is only for getting down and up. Braced, it charges by itself, and it stays braced after a shot. Left click fires the rail once that is full, and the right claw at any other time, so there is one trigger for everything. A full charge stays when it walks, but it still has to brace to fire, and a charge that isn't full yet fades. This replaces what is said about the Black Rock above. The Litho-Strike keeps its two presses, because it has nothing to brace.

**2027-01-01: three in ten of your strong headshots destroy a raider outright.** A raider's head is part of its core, so a hit there only did 60% more damage, and a rail through the cockpit of a fresh Cassowary didn't look like much. A shot counts as strong enough if it would have taken off a head like yours, with the armour that goes with the raider's weight. A laser manages that on light mechs and up to the Kookaburra, a rail cannon on everything but the heaviest ones, and the two big rails on all of them. Only your own shots do this, and not on giants. Your head and your squad's still lose at most 70% to one shot.

**2027-01-01: a missing piece of a mech can't be bought any more.** This replaces the rule of 2026-12-27, where Dot made it for half as much again. With money, one leg was enough to own a Saltie, so what you shot and how you shot it hardly mattered. Somebody one piece short now waits for another wreck of that kind.

**2027-01-01: how many the port has follows from the price.** A list with a number for every part would have to be kept up by hand. Price already says what a part is good for, so a new part gets its number by itself (`lots` in `COMPANY.shop`).

**2027-01-01: 30 tonnes is Feather, 45 is Light and 80 is Heavy.** The limits touch, so somebody on the line has to go one way. The names come from `CLASSES`, and a test checks the bay and every description against it.

**2027-01-01: your own points stop three short of everything.** There are fifteen steps and twelve points. With enough for all of them, every campaign would end with the same lead pilot.

**2027-01-01: your quirk is picked on the Crew page, not before the campaign starts.** A new player doesn't know yet what heat or a slow squad costs. Somebody in the middle of a campaign gets to pick one too. It can't be changed afterwards, so the button asks twice.

**2027-01-01: an Ace carries home one more thing, for now.** Duels were meant to open there, and they don't exist yet.

**2027-01-01: the arch of the Harbour Bridge falls when the mission is lost, not before.** In truth it would sag with the first section. But an arch that falls takes the road with it, so it would decide “Hold the Harbour Bridge” by itself. It holds for four sections of the road, as many as you may lose, and breaks with the fifth.

**2027-01-01: shots hit the arch only above the road.** Raiders shoot up at the road from the water, and the legs of the arch stand in front of it there. If those stopped shots, half of them would never reach what they are meant for. Nobody bumps into the steel either, because it has no boxes that fit it closely enough.

**2027-01-02: the page is the sea.** On white paper the map, the island and the tables were framed pictures with a lot of nothing round them. On the sea they lie where they belong, and only what has to be read gets a sheet. Words on the sea are cream and words on a sheet are ink, so each has its own shade of green and pink.

**2027-01-02: portraits are painted, and the comic keeps its drawn heads for now.** The drawn heads have four moods and the portraits one. With a single face Fergus would smile through bad news. The comic changes over when there are expressions to change to (see `docs/ideas.md`).

**2027-01-02: at the crew's table, the first click on a face picks the pilot.** Picking is what the table is for, and the portrait fills most of each place. Only the face of whoever is picked already opens larger.

**2027-01-02: a portrait opens no larger than 322 pixels.** Most were cut from sheets where a head is about 168 pixels wide, and beyond that they look soft.

**2027-01-02: the island is the real one, at half its size.** Its outline is from OpenStreetMap, which has to be credited in the game and in CREDITS.md. What stands on it is in proportion to the mechs and not to the island, or nobody could find the buildings.

**2027-01-02: a quirk says its number.** “Shots stray 15% more standing still” is less pretty than “restless”, but you can act on it. The name of a quirk is only there when it was earned.

**2027-01-02: the traits of a mech are a list that is looked up, not numbers worked out once.** Most depend on the moment: how far off somebody is, which side was hit, whether it runs. `src/traits.js` is loaded before nearly everything else, so `loop.js` hands it the ground, the trees and the weather.

**2027-01-02: damage is changed by quirks in `hurt()`, and not where a shot is fired.** Only then is it known what was hit, and from how far. What counts is what was true when it was fired in three cases: the first shot, a shot just after landing, and one at somebody who hasn't seen you.

**2027-01-02: Merle has Thursdays off by the day of the campaign, and not by a chance.** Day four is a Thursday, and every seventh after it, so you can plan around it.

**2027-01-02: a pilot who gets no answer goes anyway.** A question that waited for ever would be one more thing to click away. This way it costs nothing to ignore it, and saying no is a decision.

**2027-01-02: saying no costs aim, not loyalty.** Nobody ever quits for good over leave. Losing a pilot you trained to a dice roll on a page would hurt more than it adds.

**2027-01-02: the report counts the last 25 seconds, not the whole fight.** The damage over ten minutes says who was busy. The last half minute says what went wrong.

**2027-01-02: the kick and the ram have no key.** There are enough keys. A jump that lands on somebody and a run that ends in somebody are things people try anyway, and now they work.

**2027-01-02: the storm comes as a wall you can see.** A fog that comes up from nowhere is only annoying. Half a minute with the thing on the horizon is time to close in, to get out of the open, or to fire the last missiles while they still fly straight.

**2027-01-02: no cyclone in Sydney or on the Tasman coast.** They don't reach that far south.

**2027-01-02: the patches sit on the model itself.** `src/scars.js` looks for the armour with a ray, once for each kind of mech, so a new model needs nothing of its own. Paint on a texture would have needed a drawing for each of the eighteen.

**2027-01-02: both kinds of help share two calls.** With a pair of each, everybody would use all four every time. Two in all means choosing between hurting them and mending yourself, and the price asks whether this fight is worth it at all.

**2027-01-02: the shells take five seconds and hurt anybody.** They are for somebody who stands still: guards, guns, a giant on one spot, a raider behind a house. Against one that runs at you, aim where it will be.

**2027-01-02: with one life, a browser that crashes in a fight costs you that fight.** The game can't tell a crash from somebody who shuts the window because it goes badly. Only the fight is lost, never the campaign, and nobody is hurt worse than they already were.

**2027-01-02: whoever loses a duel to you still drives the same kind of mech in the story.** Their missions are written round it. They bought another.

**2027-01-02: a mech on loan can’t be staked.** It would be a free try, and the Fairy Wren is what keeps a company going that has lost everything else.

**2027-01-02: a room on ground the bank took back goes on working.** Losing a ward you paid for, because of one bad week, would be a punishment for playing badly, on top of the one you have already had. What you lose is the chance to build more.

**2027-01-02: campaigns from before keep the ground they have built on.** Nobody should have to pay for a workshop twice. What they haven’t built on is for sale.

**2027-01-02: the north shore has no room of its own.** It is the last piece most will buy, and it is what opens the places for days off. They need the whole island, because being done with the bank is the point of them.

**2027-01-02: the targets at Holsworthy are old mechs, never round boards.** You learn where to hit a mech by hitting one. They are raiders with the power off, so aiming at legs or a cockpit does what it does in a fight.

**2027-01-02: practice costs no money.** A price would make people skip it, and those who need it most have the least. It can’t be farmed either: Nan’s times pay once, and a mock fight takes a day, with its rent and wages.

**2027-01-02: `npm run campaigns` presses the buttons on the pages, and never calls the campaign’s functions behind them.** It is slower, but it finds a page that leads nowhere as well as a wrong sum. A scripted player isn’t a good one: it fails at creeping about, it shops on a whim, and it gets help in long fights. Compare one run with another, and don’t take its bank balance for a player’s.

**2027-01-02: the prices of the island, of leave and of repairs stayed as they were after eight campaigns played by the script.** About a fifth of what it earned went into the ground, and those that got to the end owned three to five of its pieces. Nobody fell into debt on the normal level. The bank’s visit is for somebody who loses a lot, and that is who it was made for.

**2027-01-02: temperatures took the place of a hidden number, and the daytime ones were chosen to match it.** A place used to have a factor for how well mechs cool there. The degrees give nearly the same by day, so old fits still work. What is new is the night, and that the player can see it.

**2027-01-02: a mech without jump jets weighs less, and one with the standard pair weighs what it always did.** The Hoppers were taken out of the weight of the chassis, and the legs got as many more slots as they need. So no old fit became too heavy. A campaign or a hangar saved before this gets its pair when it is opened.

**2027-01-02: jets cut out when they are too hot, and don't shut the mech down.** Falling unarmed and blind because of one second too many on a key felt like a trap. You still land hot, which is price enough.

**2027-01-02: where the comic and a portrait disagree, the portrait is right.** Kaye, Nora, Mai, Gus and a few others look like somebody else in the comic, because those heads were built in 3D first. The prompts in `docs/people` ask for new pictures of whoever is on the portrait, so that the comic can follow.
