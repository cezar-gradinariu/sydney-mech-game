// Numbers to tune: mechs, weapons and waves.

const SEC = ['CT', 'LT', 'RT', 'LA', 'RA', 'LL', 'RL'];
const KIND = {
  wagtail: {
    name: 'Wagtail',
    t: 30,
    sc: 0.8,
    hp: 0.6,
    spd: 35,
    turn: 1.9,
    knee: -1,
    w: 0.78,
    mine: 1,
    acc: 3.2,
    tors: 7,
    jv: 1.35,
    burn: 2.6,
    re: 0.38,
    cool: 1,
    cap: 14,
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'llaser', LA: 'llaser', LT: 'missile', CM: 'flare' },
    desc: 'Light. Thin skin, quick feet. Circle, leap and never stand still.',
  },
  currawong: {
    name: 'Currawong',
    t: 55,
    sc: 1,
    hp: 1,
    spd: 22,
    turn: 1.15,
    knee: 1,
    w: 1,
    mine: 1,
    cap: 26,
    jv: 1,
    burn: 1.9,
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'cannon', LA: 'laser', LT: 'missile', CM: 'flare' },
    desc: 'Medium. Slower, but it can trade blows and carry a proper gun.',
  },
  bunyip: {
    name: 'Bunyip',
    t: 90,
    sc: 1.28,
    hp: 1.75,
    spd: 14,
    turn: 0.72,
    knee: 1,
    w: 1.25,
    mine: 1,
    acc: 1.1,
    tors: 3,
    jv: 0.86,
    burn: 1.5,
    re: 0.19,
    cool: 1.35,
    cap: 46,
    slots: ['RA', 'LA', 'LT', 'RT'],
    def: { RA: 'rail', LA: 'flak', LT: 'swarm', RT: 'laser', CM: 'flare' },
    desc: 'Heavy. A walking wall with four mounts. Pick your ground, then hold it.',
  },
  // enemies. `fits` are the load-outs they come with: what's in each mount, the distance it wants, and how it is
  // fought. brawl closes in, skirmish circles, standoff keeps its distance and backs away
  magpie: {
    name: 'Magpie',
    t: 30,
    sc: 0.78,
    hp: 0.36,
    spd: 27,
    turn: 1.5,
    knee: -1,
    w: 0.78,
    cm: 'flare',
    fits: [
      { n: 'laser', LA: 'laser', range: 150, role: 'skirmish' },
      { n: 'machine guns', RA: 'mg', LA: 'mg', range: 75, role: 'brawl' },
      { n: 'flak', RA: 'flak', range: 42, role: 'brawl' },
    ],
  },
  dingo: {
    name: 'Dingo',
    t: 35,
    sc: 0.82,
    hp: 0.42,
    spd: 31,
    turn: 1.6,
    knee: -1,
    w: 0.82,
    cm: 'none',
    fits: [
      { n: 'raider', RA: 'mg', LA: 'llaser', range: 85, role: 'brawl' },
      { n: 'light lasers', RA: 'llaser', LA: 'llaser', range: 190, role: 'skirmish' },
      { n: 'missiles', LT: 'missile', range: 300, role: 'standoff', cm: 'flare' },
    ],
  },
  goanna: {
    name: 'Goanna',
    t: 50,
    sc: 1,
    hp: 0.62,
    spd: 18,
    turn: 1,
    knee: -1,
    w: 1.2,
    cm: 'ams',
    fits: [
      { n: 'missiles', LT: 'missile', LA: 'laser', range: 270, role: 'standoff' },
      { n: 'missile storm', LT: 'swarm', range: 340, role: 'standoff' },
      { n: 'autocannons', RA: 'cannon', LA: 'cannon', range: 170, role: 'skirmish' },
    ],
  },
  kookaburra: {
    name: 'Kookaburra',
    t: 45,
    sc: 0.96,
    hp: 0.5,
    spd: 19,
    turn: 1.1,
    knee: 1,
    w: 0.9,
    cm: 'flare',
    fits: [
      { n: 'rail cannon', RA: 'rail', LA: 'llaser', range: 430, role: 'standoff' },
      { n: 'heavy lasers', RA: 'laser', LA: 'laser', range: 310, role: 'standoff' },
    ],
  },
  echidna: {
    name: 'Echidna',
    t: 75,
    sc: 1.16,
    hp: 1.1,
    spd: 17,
    turn: 0.9,
    knee: 1,
    w: 1.25,
    cm: 'ams',
    fits: [
      { n: 'twin flak', RA: 'flak', LA: 'flak', range: 40, role: 'brawl' },
      { n: 'assault', RA: 'flak', LA: 'laser', LT: 'missile', range: 70, role: 'brawl' },
    ],
  },
  cassowary: {
    name: 'Cassowary',
    t: 85,
    sc: 1.28,
    hp: 1.15,
    spd: 14,
    turn: 0.75,
    knee: 1,
    w: 1.12,
    cm: 'both',
    fits: [
      { n: 'all-rounder', RA: 'cannon', LA: 'laser', LT: 'missile', range: 190, role: 'skirmish' },
      { n: 'siege', RA: 'rail', LA: 'laser', LT: 'missile', range: 350, role: 'standoff' },
      { n: 'close quarters', RA: 'flak', LA: 'laser', LT: 'missile', range: 65, role: 'brawl' },
    ],
  },
};
// fixed guns on the fortress. armour is for the whole turret
const TURRET = {
  gun: { name: 'Gun turret', armour: 85, RA: 'cannon', LA: 'cannon' },
  beam: { name: 'Laser turret', armour: 75, RA: 'laser' },
  rack: { name: 'Missile turret', armour: 75, LT: 'missile' },
};
// the fortress: half its width, wall size and strength, tower size and strength, turrets on the towers (the four
// corners, then either side of the gate) and on the ground, and who is home. reach: how close you must step to the
// flag and the landing zone. patch: share of armour a second the landing zone gives back while nobody sees you
const FORT = {
  half: 62,
  wall: { h: 15, d: 5, hp: 230 },
  tower: { w: 13, h: 21, hp: 380 },
  turrets: ['gun', 'rack', 'beam', 'gun', 'beam', 'gun'],
  yard: ['rack', 'gun'],
  guard: [
    ['magpie', 'dingo'],
    ['goanna', 'kookaburra'],
    ['echidna', 'cassowary'],
    ['magpie', 'dingo'],
  ],
  reach: { flag: 8, zone: 20 },
  // turrets do this share of what the same gun does on a mech, or a frontal attack would be over in seconds
  dmg: 0.5,
  patch: 0.03,
};
// a hit on the cockpit: how much worse it is, and seconds before another one counts
const HEAD = { dmg: 1.6, gap: 0.8 };
/* ---------- weapons ---------- */
const WP = {
  none: { n: 'Empty', s: '', t: 0, d: 'Nothing fitted. Saves weight, and spare weight makes you faster.' },
  mg: {
    n: 'Machine gun',
    s: 'MG',
    t: 2,
    ty: 'shell',
    dmg: 0.95,
    cd: 0.1,
    heat: 0.45,
    sp: 0.011,
    v: 380,
    fa: [40, 130, 0.15],
    d: 'Machine gun, 2 t. Chatters away, stays cool, fades past 40 metres.',
  },
  llaser: {
    n: 'Light laser',
    s: 'Beam',
    t: 3,
    ty: 'laser',
    dmg: 9,
    cd: 1.5,
    heat: 5.5,
    bw: 0.55,
    zoom: 2,
    d: 'Light laser, 3 t. Small, dead accurate at any range.',
  },
  missile: {
    n: 'Missiles',
    s: 'Missiles',
    arm: 'LT',
    t: 7,
    ty: 'missile',
    cnt: 10,
    dmg: 6.5,
    cd: 6,
    heat: 15,
    zoom: 2,
    d: 'Missiles, 7 t. Ten homing shots once locked. Poor inside 40 metres.',
  },
  laser: {
    n: 'Heavy laser',
    s: 'Laser',
    arm: 'LA',
    t: 8,
    ty: 'laser',
    dmg: 32,
    cd: 2.4,
    heat: 17,
    zoom: 2,
    d: 'Heavy laser, 8 t. A hard, exact hit that runs very hot.',
  },
  cannon: {
    n: 'Autocannon',
    s: 'Cannon',
    arm: 'RA',
    t: 8,
    ty: 'shell',
    dmg: 9,
    cd: 0.42,
    heat: 2.3,
    sp: 0.002,
    v: 430,
    zoom: 2,
    d: 'Autocannon, 8 t. Steady fire at any range.',
  },
  flak: {
    n: 'Flak cannon',
    s: 'Flak',
    arm: 'RA',
    t: 10,
    ty: 'flak',
    cnt: 14,
    dmg: 7,
    cd: 1.45,
    heat: 11,
    v: 300,
    fa: [45, 130, 0.12],
    cone: 0.055,
    push: 0.55,
    d: 'Flak cannon, 10 t. Brutal inside 45 metres, useless past 130.',
  },
  swarm: {
    n: 'Missile storm',
    s: 'Storm',
    t: 12,
    ty: 'missile',
    cnt: 18,
    dmg: 6.5,
    cd: 8,
    heat: 24,
    zoom: 2,
    d: 'Missile storm, 12 t. Eighteen homing shots, slow to reload. Poor inside 40 metres.',
  },
  rail: {
    n: 'Rail cannon',
    s: 'Rail',
    t: 15,
    ty: 'shell',
    dmg: 90,
    cd: 4.5,
    heat: 9,
    v: 950,
    rail: 1,
    zoom: 3,
    d: 'Rail cannon, 15 t. One enormous shot every four and a half seconds.',
  },
};
/* ---------- countermeasures: their own mount on the back ---------- */
const CM = {
  none: { n: 'None', t: 0, d: 'Nothing fitted. Cover is your only answer to missiles.' },
  flare: {
    n: 'Flares',
    t: 1,
    flares: 1,
    d: 'Flares, 1 t. Press C when missiles are close, and most will chase the fire.',
  },
  ams: {
    n: 'Anti-missile laser',
    t: 2,
    ams: 1,
    d: 'Anti-missile laser, 2 t. Shoots down missiles by itself. Every shot adds a little heat.',
  },
  both: {
    n: 'Flares and laser',
    t: 3,
    flares: 1,
    ams: 1,
    d: 'Flares and anti-missile laser, 3 t. The full set, for the weight of a light laser.',
  },
};
// how many, seconds to reload and burn, how close a missile must be, the share fooled, and throw speed
const FLARE = { cnt: 8, cd: 12, life: 3.2, range: 260, fool: 0.75, v: 24 };
// reach, seconds between shots, share that hit, heat a shot, and the heat above which it stops
const AMS = { range: 150, cd: 0.35, hit: 0.75, heat: 1, hot: 88 };
/* ---------- places ---------- */
// start: x, z and, in the harbour, which way you face. edge: how far the paper goes. cool: how well mechs lose
// heat there. mud: how much of the mud to believe. trees: tall ones, then low scrub. huts: x, z and how many.
// fort: where the fortress stands. The shape of the land itself is in src/maps.js
const PLACE = {
  sydney: {
    n: 'Sydney Harbour',
    d: 'City streets, deep water, and towers to hide behind or drop on someone.',
    start: [330, 130, 1.02],
    menu: [34, 122],
    edge: 1750,
    cool: 1,
    fort: [-40, 680],
  },
  forest: {
    n: 'Tall timber',
    d: 'Hills of gum trees. They hide you, stop shells, burn and fall. The river flats are deep mud.',
    start: [300, 450],
    edge: 1300,
    cool: 1.05,
    trees: 5200,
    scrub: 700,
    rocks: 70,
    huts: [430, 640, 7],
    fort: [-200, 1000],
  },
  outback: {
    n: 'Red centre',
    d: 'Sand, tablelands and long views. The heat is the enemy: mechs cool slowly here.',
    start: [200, 180],
    edge: 1500,
    cool: 0.6,
    trees: 420,
    scrub: 1500,
    rocks: 150,
    huts: [330, 20, 6],
    fort: [-450, 50],
  },
  mountains: {
    n: 'High country',
    d: 'Steep ridges around a valley lake. Climbing is slow, the air is cold, and height wins.',
    start: [-200, 60],
    edge: 1450,
    cool: 1.25,
    trees: 2600,
    scrub: 500,
    rocks: 170,
    snow: 105,
    huts: [60, 150, 9],
    fort: [700, 230],
  },
};
// each wave is one of these, chosen at random. `call` opens it on the radio, so it must be recorded
const WAVES = [
  [
    { call: 'Wave one. Two Magpies. Easy pickings.', f: ['magpie', 'magpie'] },
    { call: 'Wave one. Two Dingoes. Quick wee beggars.', f: ['dingo', 'dingo'] },
  ],
  [
    {
      call: 'Wave two. One Goanna and two Magpies. Watch for missiles.',
      f: ['goanna', 'magpie', 'magpie'],
    },
    {
      call: 'Wave two. A Kookaburra and two Dingoes. Mind the sniper.',
      f: ['kookaburra', 'dingo', 'dingo'],
    },
  ],
  [
    { call: 'Wave three. Two Goannas and a Magpie. Watch yersel.', f: ['goanna', 'goanna', 'magpie'] },
    {
      call: 'Wave three. An Echidna and two Magpies. Keep yer distance.',
      f: ['echidna', 'magpie', 'magpie'],
    },
  ],
  [
    {
      call: "Wave four. There's a Cassowary coming. Big ugly brute. Get in close and finish it.",
      f: ['cassowary', 'magpie', 'magpie'],
    },
    {
      call: 'Wave four. An Echidna, a Kookaburra and a Dingo. Take them one at a time.',
      f: ['echidna', 'kookaburra', 'dingo'],
    },
  ],
  [
    {
      call: 'Last wave. Two Cassowaries and a Goanna. This is it, lad.',
      f: ['cassowary', 'cassowary', 'goanna'],
    },
    {
      call: 'Last wave. A Cassowary, an Echidna and a Kookaburra. This is it, lad.',
      f: ['cassowary', 'echidna', 'kookaburra'],
    },
  ],
];
// each wave picks a direction. How far away they start, how wide they spread (radians), how far
// inside the edge of the map they stay, and from which wave, and how often, they split and come from two sides
const ATTACK = { near: 420, far: 560, spread: 0.32, margin: 150, splitFrom: 3, split: 0.45 };
// after the last wave they come round again, a little harder each time
const ENDLESS = {
  armour: 0.08,
  wavesPerMech: 2,
  maxExtra: 3,
  extra: ['magpie', 'goanna', 'dingo', 'kookaburra'],
};
// seconds before the first wave, between waves, and after choosing to keep fighting
const GAP = { first: 1.6, next: 4.5, more: 2 };
// share of armour given back, and the least any section is left with
const REPAIR = { wave: 0.4, more: 0.6, least: 0.45 };
/* ---------- every mech ---------- */
// armour by section for a mech with hp 1
const ARMOUR = { CT: 125, LT: 75, RT: 75, LA: 55, RA: 55, LL: 80, RL: 80 };
// armour you add or remove in the bay: share a step, steps each way, and points of armour to the tonne
const PLATE = { step: 0.2, max: 2, perTonne: 40 };
// leg and hip motors, up to `max` steps of each. t: share of the mech's own weight a step adds. The rest is what a
// step adds to top speed, to how fast it gets going, and to turning (legs and torso)
const ACTUATOR = { max: 2, t: 0.015, spd: 0.18, acc: 0.6, turn: 0.3 };
// used when a mech doesn't set its own
const USUAL = { acc: 1.7, tors: 4.5, burn: 1.9, re: 0.24 };
// `climb` is speed lost for each metre gained per metre walked, down to `steep`. `tree` is what pushing one over costs
const WALK = {
  back: 0.6,
  wade: 0.72,
  mud: 0.6,
  // how muddy open ground gets in the rain
  rain: 0.22,
  lame: 0.5,
  crippled: 0.25,
  hot: 0.8,
  hotAt: 78,
  climb: 0.9,
  steep: 0.3,
  tree: 0.9,
};
const JET = { lift: 58, top: 21, kick: 9, fall: 34 };
// heat lost a second on land and in the water, and what happens at the limit
const HEAT = { cool: 7.5, wet: 10.5, max: 100, off: 10, after: 96 };
// how far below the surface a mech counts as wading, how far shots carry under water, and the share of
// damage left by then. An explosion in the water reaches everyone wading within `blast` metres
const WATER = { depth: -2, reach: 400, shell: 0.55, laser: 0.4, blast: 26, missile: 0.5, rail: 0.35 };
// homing missiles: speed at launch, speed gained, seconds of flight, and how hard they turn far and near
const HOMING = { v: 70, gain: 60, life: 7, turn: 3.2, near: 7 };
// seconds to lock on, and how fast a lock fades
// how far your aim wanders when zoomed in, in radians: standing, walking flat out, and in the air
const SWAY = { still: 0.0022, walk: 0.0035, air: 0.005 };
const LOCK = { time: 0.9, fade: 1.5 };
/* ---------- enemy pilots ---------- */
const PILOT = {
  // seconds they remember you, and seconds between rough guesses when they have lost you
  track: 10,
  search: 18,
  // metres at which they hear you shoot
  hears: 700,
  // seconds before they shoot in wave one
  grace: 6,
  // they hold fire above this heat, and gain less heat than you
  hot: 85,
  heat: 0.45,
  missiles: { missile: 5, swarm: 9 },
  // the distance at which they start to use each weapon
  range: { mg: 125, llaser: 420, laser: 340, cannon: 420, flak: 95, rail: 640, missile: 520, swarm: 520 },
  // share of the weapon's damage, and how much longer it takes to reload
  dmg: { mg: 0.4, llaser: 0.5, laser: 0.33, cannon: 0.6, flak: 0.3, rail: 0.3, missile: 0.62, swarm: 0.55 },
  reload: { mg: 1.6, llaser: 1.6, laser: 1.5, cannon: 1.6, flak: 1.8, rail: 1.8, missile: 1.5, swarm: 1.6 },
  // seconds before the first shot, plus up to `more` at random
  first: { mg: 1, llaser: 1.5, laser: 2, cannon: 2, flak: 1, rail: 4, missile: 4, swarm: 5, more: 1.5 },
  // snipers aim better: share of the usual error
  steady: { rail: 0.3, llaser: 0.7 },
  // how a standoff pilot keeps away: too close below the first share of the range, content between the two
  keep: [0.72, 1.15],
  // share of the range they close to while looking for you again: most of them, and standoff pilots
  close: [0.4, 0.65],
  // how much livelier enemies are than their machines suggest: top speed, getting going, and turning
  nimble: { spd: 1.08, acc: 1.4, turn: 1.2 },
  // they dodge when your aim stays within `aim` metres of them for `notice` seconds, or when they are hit: every
  // `every` seconds or so, for `time` seconds. jump: chance that the dodge is a leap
  evade: { aim: 9, notice: 0.5, every: 2.2, time: 0.8, jump: 0.25 },
  // metres a fortress guard wanders from its post
  post: 70,
  // countermeasures: seconds to notice missiles, how often they use flares, seconds lost when they don't,
  // and how much longer theirs take to reload
  cm: { notice: 0.8, use: 0.8, missed: 4, reload: 1.2 },
  // aim error: always, for your speed, while you jump, and for distance
  miss: { base: 0.018, speed: 0.0006, air: 0.014, dist: 0.00003, missile: 0.05 },
};
/* ---------- seeing ---------- */
// far: metres at which the view fades. see: share of the usual sight range. cool: how much better mechs cool
const WEATHER = {
  clear: { n: 'Clear', far: 2500, see: 1, rain: 0, murk: 0, cool: 1 },
  rain: { n: 'Rain', far: 900, see: 0.65, rain: 1, murk: 0.6, cool: 1.12 },
  fog: { n: 'Fog', far: 230, see: 0.32, rain: 0, murk: 1, cool: 1 },
};
// share of sight left in the dark: for you, for you with night vision, and for enemy pilots. gloom: metres at which
// the dark swallows things. desert: how much better the outback cools at night
const NIGHT = { see: 0.4, goggles: 0.95, pilots: 0.6, gloom: 230, desert: 1.35 };
// range: metres in clear daylight. track: seconds you keep a contact after losing sight of it. After `hint` seconds
// with no contact, the map shows a rough area of hintSize metres for hintFor seconds. glare: what night vision
// leaves you by day. heat: thermal range in any weather, less in rain and over hot sand. change: chance that
// random weather turns between waves
const SIGHT = {
  range: 620,
  track: 10,
  hint: 22,
  hintSize: 150,
  hintFor: 9,
  glare: 0.5,
  heat: 430,
  wetHeat: 0.75,
  hotSand: 0.6,
  change: 0.6,
};
/* ---------- bystanders ---------- */
// how many of each, by place; speeds in metres a second once they flee; and seconds until they are gone
const LIFE = {
  flocks: 5,
  flock: 7,
  birdsGone: 16,
  cars: { sydney: 64, forest: 6, outback: 9, mountains: 9 },
  carFlee: 30,
  people: { sydney: 90, forest: 12, outback: 12, mountains: 22 },
  roos: { forest: 4, outback: 7, mountains: 3 },
  // people, kangaroos
  run: [6.5, 14],
  hide: 15,
  ferryFlee: 24,
  sailFlee: 11,
};
/* ---------- wear ---------- */
// share of armour left when a section starts to leak, smoke and burn, and the heat that makes a mech steam.
// The rest is how much of each, a second, and how many stains there can be and how long they last
const WEAR = {
  oil: 0.75,
  smoke: 0.5,
  fire: 0.22,
  steam: 70,
  drips: 9,
  puffs: 13,
  flames: 5,
  steamPuffs: 9,
  stain: 0.5,
  stains: 160,
  life: 28,
};
/* ---------- trees ---------- */
// damage a trunk takes, how far explosions reach, how long one burns, how fast fire spreads (chance a second to
// a neighbour within `near`), and how likely each kind of hit is to light one
const TREES = {
  hp: 16,
  blast: 9,
  burn: 16,
  near: 24,
  spread: 0.035,
  most: 45,
  light: { laser: 0.5, missile: 0.3, shell: 0.04, rail: 0.25 },
  // heat a second for a mech standing beside a burning tree
  heat: 5,
};
/* ---------- buildings ---------- */
const BUILDING = { house: 10, tower: 70, perMetre: 0.45 };
// how many pieces a tall tower, a shorter one and a house break into. `rough` is for slower devices, and for
// when a lot is already falling. `most` is the limit on pieces in play
const RUBBLE = {
  fine: { tall: 84, mid: 46, house: 15 },
  rough: { tall: 34, mid: 18, house: 6 },
  most: { fine: 380, rough: 170, phone: 90 },
};
// falling masonry: damage for size and speed, its limits, and the share that hurts you
// `fine` is each small piece's share, measured so that a whole fall does the same as one in rough pieces
const MASONRY = { dmg: 0.12, min: 4, max: 30, mine: 0.3, tower: 0.035, fine: 0.75 };
// range and per-shot figures come from the same numbers the game fires with
const RNG = {
  mg: [130, '130 m'],
  llaser: [900, '900 m'],
  laser: [900, '900 m'],
  cannon: [1000, '1,000 m'],
  flak: [130, '130 m'],
  rail: [1500, '1,500 m'],
  missile: [750, '40–750 m'],
  swarm: [750, '40–750 m'],
};

export {
  ACTUATOR,
  AMS,
  ARMOUR,
  ATTACK,
  BUILDING,
  CM,
  ENDLESS,
  FLARE,
  FORT,
  GAP,
  HEAD,
  HEAT,
  HOMING,
  JET,
  KIND,
  LIFE,
  LOCK,
  MASONRY,
  NIGHT,
  PILOT,
  PLACE,
  PLATE,
  SWAY,
  REPAIR,
  RNG,
  RUBBLE,
  SEC,
  SIGHT,
  TREES,
  TURRET,
  USUAL,
  WALK,
  WATER,
  WAVES,
  WEAR,
  WEATHER,
  WP,
};
