AUSTRALIAN MECHS - SECOND SQUAD (19 GLB files)
1 unit = 1 metre. Every mech faces +Z and stands on y = 0.
The giants (Coconut Crab, Diprotodon, Landlord, Blind Mole) are in ../bosses. What is said of them here still holds.

BIPEDS (16) - same part names as the first squad
pelvis > torso > arm_L, arm_R (and head, where it has one)
pelvis > thigh_L > knee_L > shin_L > foot_L   (and _R)
Bend legs with rotation.x. Turn torso and head with rotation.y.

Extra moving parts
barrels_L / barrels_R   spin with rotation.z
grip_L                  hand
Diamond Python          jaw_top, jaw_bottom (claw), drill_L (spin)
Bilby                   mast_L, mast_R
Frilled Lizard          frill_1 to frill_14 (one node per rib, for folding)
Brolga                  mast (turns)
Pelican                 bin (cargo hopper, opens with rotation.x)
Koala                   pod_L (rocket pod)

HEXAPODS (3) - Funnel-Web, Redback, Coconut Crab
Six legs: L1 L2 L3 R1 R2 R3 (1 = front)
pelvis > coxa_L1 > femur_L1 > shin_L1 > foot_L1
coxa swings with rotation.y; femur, shin and foot bend with rotation.x.
Funnel-Web      fang_L/R > fangtip_L/R
Redback         head (EW pod), chin_L/R (chin guns)
Coconut Crab    clawarm_L/R > claw_L/R > clawtop_/clawbot_; arm_L > guns_L (turret)

Meshes end in _mesh and pencil lines in _ink. Hide the _ink nodes for a clean model.
No walk animations are baked in; the parts are separate so your game can move them.

SALTIE (saltie.glb) - came later, and replaced the first one
Its left arm is a claw with fingers (finger_L1 to finger_L4, thumb_L) and its right one a gun (barrel_R).
link_1 to link_20 are a belt of ammunition from the hip to the gun. calf and waist rams have a sleeve, a mid and a rod.
19 moves are baked in. saltie-moves.js shows how they were meant to be used. The game doesn't load it.

LANDLORD (croc.glb) - a giant, not to be mixed up with the Saltie, which is a mech you drive
A crocodile on four legs, half animal and half machine, and not the same half on each side. It came painted: the game
sorts its materials into its own inks, and the hide into three by how light it is. ram_jaw rams have a sleeve, a mid and a rod.
24 moves are baked in.

WOLF SPIDER (wolfspider.glb)
Its left arm is a claw with a grapple in it (grapple_L, prong_1 to prong_4, cable_L1, cable_L2) and its right one a gun
(barrel_R). 27 moves are baked in. Its drawn lines were taken out of the file, so it has no _ink nodes.

KANGAROO (kangaroo.glb) - came later, and replaced the first one. Its maker knew it as the Red Roo
It has no tail. Every part and every paint has a name, so tools/model.mjs needs no numbers to tell them apart. Its guns, its
laser and its jets are parts of their own. 3 moves are baked in, all of them for the leap.
