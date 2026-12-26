# Decisions

Choices that might look odd later. Newest first: the date, what was decided, and why.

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
