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
    def: { RA: 'llaser', LA: 'llaser', LT: 'missile' },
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
    def: { RA: 'cannon', LA: 'laser', LT: 'missile' },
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
    def: { RA: 'rail', LA: 'flak', LT: 'swarm', RT: 'laser' },
    desc: 'Heavy. A walking wall with four mounts. Pick your ground, then hold it.',
  },
  magpie: {
    name: 'Magpie',
    t: 30,
    sc: 0.78,
    hp: 0.36,
    spd: 27,
    turn: 1.5,
    knee: -1,
    w: 0.78,
    range: 150,
    guns: ['laser'],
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
    range: 270,
    guns: ['missile', 'laser'],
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
    range: 190,
    guns: ['cannon', 'missile', 'laser'],
  },
};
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
    d: 'Rail cannon, 15 t. One enormous shot every four and a half seconds.',
  },
};
const START = [330, 0, 130, 1.02];
// `call` opens the wave on the radio, and `where` is used when it comes round again. Both must be recorded.
const WAVES = [
  {
    at: 'Opera House',
    ja: 'オペラハウス',
    call: 'Wave one. Two Magpies at the Opera House. Easy pickings.',
    where: 'at the Opera House',
    f: ['magpie', 'magpie'],
    s: [
      [40, -190],
      [-140, 60],
    ],
  },
  {
    at: 'Circular Quay',
    ja: 'サーキュラー・キー',
    call: 'Wave two. One Goanna and two Magpies, doon at the Quay. Watch for missiles.',
    where: 'doon at the Quay',
    f: ['goanna', 'magpie', 'magpie'],
    s: [
      [-330, 330],
      [-250, 440],
      [-200, 220],
    ],
  },
  {
    at: 'Harbour Bridge',
    ja: 'ハーバーブリッジ',
    call: 'Wave three. Two Goannas and a Magpie at the bridge. Watch yersel.',
    where: 'at the bridge',
    f: ['goanna', 'goanna', 'magpie'],
    s: [
      [-440, -420],
      [-350, -560],
      [-260, -330],
    ],
  },
  {
    at: 'The city',
    ja: 'シドニー中心街',
    call: "Wave four. There's a Cassowary in the city. Big ugly brute. Get in close and finish it.",
    where: 'in the city',
    f: ['cassowary', 'magpie', 'magpie'],
    s: [
      [-420, 760],
      [-300, 640],
      [-560, 700],
    ],
  },
  {
    at: 'Botanic Garden',
    ja: '植物園',
    call: 'Last wave. Two Cassowaries and a Goanna in the Gardens. This is it, lad.',
    where: 'in the Gardens',
    f: ['cassowary', 'cassowary', 'goanna'],
    s: [
      [340, 620],
      [180, 560],
      [480, 520],
    ],
  },
];
// after the last wave they come round again, a little harder each time
const ENDLESS = { armour: 0.08, wavesPerMech: 2, maxExtra: 3, extra: ['magpie', 'goanna'] };
// seconds before the first wave, between waves, and after choosing to keep fighting
const GAP = { first: 1.6, next: 4.5, more: 2 };
// share of armour given back, and the least any section is left with
const REPAIR = { wave: 0.4, more: 0.6, least: 0.45 };
/* ---------- every mech ---------- */
// armour by section for a mech with hp 1
const ARMOUR = { CT: 125, LT: 75, RT: 75, LA: 55, RA: 55, LL: 80, RL: 80 };
// used when a mech doesn't set its own
const USUAL = { acc: 1.7, tors: 4.5, burn: 1.9, re: 0.24 };
const WALK = { back: 0.6, wade: 0.72, lame: 0.5, crippled: 0.25, hot: 0.8, hotAt: 78 };
const JET = { lift: 58, top: 21, kick: 9, fall: 34 };
// heat lost a second on land and in the water, and what happens at the limit
const HEAT = { cool: 7.5, wet: 15, max: 100, off: 3.5, after: 96 };
// homing missiles: speed at launch, speed gained, seconds of flight, and how hard they turn far and near
const HOMING = { v: 70, gain: 60, life: 7, turn: 3.2, near: 7 };
// seconds to lock on, and how fast a lock fades
const LOCK = { time: 0.9, fade: 1.5 };
/* ---------- enemy pilots ---------- */
const PILOT = {
  sight: 620,
  // seconds before they shoot in wave one
  grace: 6,
  // they hold fire above this heat, and gain less heat than you
  hot: 85,
  heat: 0.45,
  missiles: 5,
  range: { laser: 340, missile: 520, cannon: 420 },
  // share of the weapon's damage, and how much longer it takes to reload
  dmg: { laser: 0.33, missile: 0.62, cannon: 0.6 },
  reload: { laser: 1.5, missile: 1.5, cannon: 1.6 },
  // seconds before the first shot. Lasers add up to laserMore at random
  first: { laser: 2, missile: 4, cannon: 2 },
  laserMore: 2,
  // aim error: always, for your speed, while you jump, and for distance
  miss: { base: 0.018, speed: 0.0006, air: 0.014, dist: 0.00003, missile: 0.05 },
};
/* ---------- buildings ---------- */
const BUILDING = { house: 10, tower: 70, perMetre: 0.45 };
// falling masonry: damage for size and speed, its limits, and the share that hurts you
const MASONRY = { dmg: 0.12, min: 4, max: 30, mine: 0.3, tower: 0.035 };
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
  ARMOUR,
  BUILDING,
  ENDLESS,
  GAP,
  HEAT,
  HOMING,
  JET,
  KIND,
  LOCK,
  MASONRY,
  PILOT,
  REPAIR,
  RNG,
  SEC,
  START,
  USUAL,
  WALK,
  WAVES,
  WP,
};
