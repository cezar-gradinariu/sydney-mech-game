// Numbers to tune: mechs, weapons and waves.

// the head is last, because enemies don't have one of their own
const SEC = ['CT', 'LT', 'RT', 'LA', 'RA', 'LL', 'RL', 'HD'];
// yours: t is the most it may weigh, base the bare chassis, need the engine power it was drawn for, and room the
// slots in each section. eng and mod are the standard engine and extras. leg: how long the legs are, 1 if left out
const KIND = {
  wren: {
    name: 'Fairy Wren',
    t: 20,
    sc: 0.7,
    hp: 0.48,
    spd: 39,
    turn: 2.2,
    w: 0.735,
    leg: 0.923,
    low: 3.9,
    fore: 0.5,
    mine: 1,
    acc: 3.8,
    tors: 8,
    jv: 1.45,
    burn: 2.8,
    re: 0.42,
    base: 2.8,
    need: 60,
    room: { HD: 3, CT: 6, LT: 3, RT: 3, LA: 4, RA: 4, HP: 3, LL: 3, RL: 3 },
    eng: 'cicada',
    mod: { CT: { sink: 1 } },
    slots: ['RA', 'LA'],
    def: { RA: 'llaser', LA: 'llaser', CM: 'flare' },
    desc: 'Feather. The smallest and quickest, with two guns and its tail in the air. Hit them and be gone.',
  },
  bilby: {
    name: 'Bilby',
    t: 30,
    sc: 0.8,
    hp: 0.6,
    spd: 35,
    turn: 1.9,
    w: 0.721,
    leg: 0.992,
    low: 4.1,
    fore: 0.5,
    mine: 1,
    acc: 3.2,
    tors: 7,
    jv: 1.35,
    burn: 2.6,
    re: 0.38,
    cool: 1,
    base: 4.6,
    need: 90,
    room: { HD: 3, CT: 8, LT: 4, RT: 4, LA: 4, RA: 4, HP: 3, LL: 4, RL: 4 },
    eng: 'possum',
    mod: { CT: { sink: 1 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'llaser', LA: 'laser', LT: 'llaser', CM: 'flare' },
    desc: 'Feather. All ears and quick feet. It hears you first. Circle, leap and never stand still.',
  },
  lorikeet: {
    name: 'Lorikeet',
    t: 35,
    sc: 0.84,
    hp: 0.62,
    spd: 33,
    turn: 1.85,
    w: 0.715,
    leg: 0.89,
    low: 3.8,
    fore: 0.5,
    mine: 1,
    acc: 3.1,
    tors: 7,
    jv: 1.5,
    burn: 2.4,
    re: 0.42,
    cool: 1.1,
    base: 5.7,
    need: 90,
    room: { HD: 4, CT: 8, LT: 4, RT: 4, LA: 4, RA: 4, HP: 3, LL: 4, RL: 4 },
    eng: 'possum',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'llaser', LA: 'llaser', LT: 'llaser', CM: 'flare' },
    desc: 'Light. Three light lasers, and jets that are always ready again. Loud, bright and gone.',
  },
  stingray: {
    name: 'Stingray',
    t: 35,
    sc: 0.86,
    hp: 0.95,
    spd: 31,
    turn: 1.5,
    w: 1.75,
    leg: 0.879,
    low: 4.6,
    fore: 0.5,
    mine: 1,
    acc: 2.7,
    tors: 5,
    jv: 1.15,
    burn: 3.2,
    re: 0.3,
    base: 5.8,
    need: 90,
    room: { HD: 3, CT: 8, LT: 5, RT: 5, LA: 4, RA: 4, HP: 3, LL: 4, RL: 4 },
    eng: 'possum',
    mod: { CT: { sink: 1 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'mg', LA: 'mg', LT: 'llaser', CM: 'flare' },
    desc: 'Light. All wing, with a spinning gun under each tip. It hangs in the air longer than it should, and is hard to miss.',
  },
  gecko: {
    name: 'Gecko',
    t: 35,
    sc: 0.84,
    hp: 0.72,
    spd: 30,
    turn: 1.7,
    w: 1.098,
    leg: 0.818,
    low: 4.1,
    fore: 0.5,
    mine: 1,
    acc: 3,
    tors: 6.5,
    jv: 1.4,
    burn: 2.5,
    re: 0.36,
    base: 5.7,
    need: 90,
    room: { HD: 3, CT: 8, LT: 4, RT: 4, LA: 4, RA: 5, HP: 3, LL: 4, RL: 4 },
    eng: 'possum',
    mod: { CT: { sink: 1 } },
    slots: ['RA', 'LA'],
    def: { RA: 'cannon', LA: 'llaser', CM: 'flare' },
    desc: 'Light. Big feet, good jets and one proper gun, on a mech that has no business carrying it.',
  },
  quoll: {
    name: 'Quoll',
    t: 40,
    sc: 0.88,
    hp: 0.72,
    spd: 29,
    turn: 1.6,
    w: 0.782,
    leg: 0.883,
    low: 3.8,
    fore: 0.5,
    mine: 1,
    acc: 2.8,
    tors: 6,
    jv: 1.2,
    burn: 2.3,
    re: 0.33,
    base: 5.9,
    need: 130,
    room: { HD: 3, CT: 9, LT: 4, RT: 4, LA: 4, RA: 4, HP: 4, LL: 4, RL: 4 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT', 'RT'],
    def: { RA: 'llaser', LA: 'missile', LT: 'llaser', RT: 'llaser', CM: 'flare' },
    desc: 'Light. Four small mounts on a fast chassis, and missiles where others have a hand. Get in close, bite, and slip away.',
    also: { LA: ['missile'] },
  },
  // camo: it can hide, see EWAR. always: extras its ready-made layouts are built around
  possum: {
    name: 'Possum',
    t: 40,
    sc: 0.84,
    hp: 0.64,
    spd: 33,
    turn: 2,
    w: 0.988,
    leg: 0.832,
    low: 3.1,
    fore: 0.5,
    mine: 1,
    camo: 1,
    cool: 1.1,
    acc: 3.5,
    tors: 7.5,
    jv: 1.35,
    burn: 2.6,
    re: 0.38,
    base: 6.4,
    need: 130,
    room: { HD: 3, CT: 9, LT: 4, RT: 4, LA: 4, RA: 4, HP: 4, LL: 4, RL: 4 },
    eng: 'wallaby',
    mod: { CT: { sink: 3 }, LT: { jammer: 1 }, RT: { drone: 1 } },
    always: [
      ['LT', 'jammer'],
      ['RT', 'drone'],
    ],
    slots: ['RA', 'LA'],
    def: { RA: 'mg', LA: 'llaser', CM: 'flare' },
    desc: 'Light. A scout that works at night: it hides, jams their aim and looks from above. Weak, except from behind.',
  },
  wallaby: {
    name: 'Wallaby',
    t: 45,
    sc: 0.9,
    hp: 0.84,
    spd: 27,
    turn: 1.45,
    w: 0.832,
    leg: 0.962,
    low: 3.5,
    fore: 0.5,
    mine: 1,
    acc: 2.9,
    tors: 5.4,
    jv: 1.6,
    burn: 2,
    re: 0.4,
    base: 7.4,
    need: 130,
    room: { HD: 3, CT: 9, LT: 4, RT: 4, LA: 5, RA: 5, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'cannon', LA: 'llaser', LT: 'llaser', CM: 'flare' },
    desc: 'Light. Short, hard hops, one after another, with a tail to land on and two fists for whatever is left.',
  },
  brolga: {
    name: 'Brolga',
    t: 48,
    sc: 0.92,
    hp: 0.75,
    spd: 24,
    turn: 1.1,
    w: 0.762,
    leg: 0.934,
    low: 3.8,
    fore: 0.5,
    mine: 1,
    tors: 4.5,
    jv: 1.2,
    burn: 1.9,
    base: 8.4,
    need: 130,
    room: { HD: 3, CT: 10, LT: 4, RT: 4, LA: 5, RA: 5, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 }, HD: { optics: 1 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'rail', LA: 'llaser', LT: 'llaser', CM: 'flare' },
    desc: 'Medium. A radar on a long neck, and a rail cannon to go with it. It shoots over walls and falls over in a brawl.',
    also: { LA: ['missile'] },
  },
  // stand: how high its hips are, for one on six legs
  funnelweb: {
    name: 'Funnel-Web',
    t: 50,
    sc: 1,
    hp: 1.05,
    spd: 23,
    turn: 1.7,
    w: 0.685,
    leg: 0.8,
    stand: 3.044,
    mine: 1,
    acc: 2.6,
    tors: 4,
    jv: 0.8,
    burn: 1.4,
    re: 0.22,
    cool: 1.1,
    base: 9.6,
    need: 130,
    room: { HD: 3, CT: 10, LT: 4, RT: 4, LA: 5, RA: 5, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT'],
    also: { RA: ['missile'] },
    def: { RA: 'missile', LA: 'laser', LT: 'llaser', CM: 'flare' },
    desc: 'Medium. Six legs, so it turns on the spot and sits low behind things. It can’t see over them either, and it jumps like a table.',
  },
  frilled: {
    name: 'Frilled Lizard',
    t: 55,
    sc: 1,
    hp: 1,
    spd: 22,
    turn: 1.15,
    w: 0.703,
    leg: 0.909,
    low: 3.8,
    fore: 0.5,
    mine: 1,
    base: 10.7,
    need: 130,
    room: { HD: 3, CT: 10, LT: 5, RT: 5, LA: 5, RA: 5, HP: 4, LL: 4, RL: 4 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    jv: 1,
    burn: 1.9,
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'cannon', LA: 'laser', LT: 'missile', CM: 'flare' },
    desc: 'Medium. Slower, but it can trade blows and carry a proper gun. The frill is an aerial, and it makes people step back.',
  },
  // up: how far up it can look and shoot, in radians. Everybody else has STEEP
  wolfspider: {
    name: 'Wolf Spider',
    t: 55,
    sc: 1,
    hp: 0.95,
    spd: 23,
    turn: 1.25,
    w: 1.062,
    leg: 0.902,
    low: 3.6,
    fore: 0.5,
    mine: 1,
    acc: 2.7,
    tors: 4.4,
    up: 1.35,
    jv: 1,
    burn: 1.7,
    cool: 1.1,
    base: 13,
    need: 130,
    room: { HD: 3, CT: 10, LT: 5, RT: 5, LA: 5, RA: 6, HP: 4, LL: 4, RL: 4 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    built: { LA: 'hook' },
    slots: ['RA', 'LT'],
    def: { RA: 'cannon', LT: 'laser', CM: 'flare' },
    desc: 'Medium. A hunter with a hook on a cable. It drags light mechs to its claw, and drags itself to heavy ones. Its gun points nearly straight up, for drones. It has only two mounts for guns.',
  },
  cockatosaurus: {
    name: 'Cockatosaurus',
    // where it breaks when there is no room for it
    split: 'Cockato\u00adsaurus',
    t: 60,
    sc: 1.04,
    hp: 1.2,
    spd: 21,
    turn: 1.1,
    w: 0.809,
    leg: 0.895,
    low: 3.5,
    fore: 0.5,
    mine: 1,
    acc: 2.1,
    tors: 4.8,
    jv: 1.1,
    burn: 1.8,
    re: 0.24,
    cool: 1.35,
    base: 11.2,
    need: 130,
    room: { HD: 4, CT: 11, LT: 5, RT: 5, LA: 6, RA: 6, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT', 'RT'],
    also: { LA: ['missile'] },
    def: { RA: 'mg', LA: 'missile', LT: 'llaser', RT: 'llaser', CM: 'flare' },
    desc: 'Medium. Eight missiles on one arm, six barrels on the other and a crest of radiators. Half cockatoo, half something older.',
  },
  wombat: {
    name: 'Wombat',
    t: 65,
    sc: 1.12,
    hp: 1.5,
    spd: 18,
    turn: 0.95,
    w: 0.942,
    leg: 0.869,
    low: 3.9,
    fore: 0.5,
    mine: 1,
    acc: 1.8,
    tors: 3.6,
    jv: 0.8,
    burn: 1.4,
    re: 0.2,
    cool: 1.2,
    base: 11.9,
    need: 130,
    room: { HD: 3, CT: 11, LT: 6, RT: 6, LA: 6, RA: 6, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'flak', LA: 'cannon', LT: 'missile', CM: 'flare' },
    desc: 'Medium. Low, wide and very hard to stop. Walk up to them and make it their problem.',
  },
  // built: what is part of the machine itself. It weighs nothing extra, and can't be taken out or sold. See MELEE
  echidna2: {
    name: 'Echidna',
    t: 65,
    sc: 1.08,
    hp: 1.2,
    spd: 23,
    turn: 1.3,
    w: 1.105,
    leg: 0.889,
    low: 4.2,
    fore: 0.5,
    mine: 1,
    acc: 2.9,
    tors: 5.2,
    jv: 0.9,
    burn: 1.5,
    re: 0.24,
    cool: 1.3,
    base: 15.9,
    need: 130,
    room: { HD: 3, CT: 11, LT: 5, RT: 6, LA: 5, RA: 6, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    built: { LA: 'claw' },
    slots: ['RA', 'RT'],
    def: { RA: 'cannon', RT: 'missile', CM: 'flare' },
    desc: 'Medium. A brawler under a coat of spikes. It leaps at whoever is near and takes them apart with its claw, which never gets hot. It has only two mounts for guns.',
  },
  // also: what an arm takes besides guns
  cockatoo: {
    name: 'Palm Cockatoo',
    t: 65,
    sc: 1.1,
    hp: 1.2,
    spd: 20,
    turn: 1.05,
    w: 0.867,
    leg: 0.9,
    low: 4.7,
    fore: 0.5,
    mine: 1,
    acc: 2,
    tors: 4.6,
    jv: 1.2,
    burn: 1.7,
    re: 0.24,
    cool: 1.25,
    base: 11.9,
    need: 130,
    room: { HD: 4, CT: 11, LT: 6, RT: 6, LA: 6, RA: 6, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT'],
    also: { LA: ['missile'] },
    def: { RA: 'cannon', LA: 'missile', LT: 'laser', CM: 'flare' },
    desc: 'Medium. A gun platform that jumps, with six barrels on one arm and missiles on the other. Never stops drumming.',
  },
  pelican: {
    name: 'Pelican',
    t: 75,
    sc: 1.14,
    hp: 1.45,
    spd: 18,
    turn: 0.9,
    w: 0.899,
    leg: 0.845,
    low: 3.0,
    fore: 0.5,
    mine: 1,
    acc: 1.4,
    tors: 3.4,
    jv: 1,
    burn: 1.8,
    re: 0.24,
    cool: 1.4,
    base: 10.8,
    need: 180,
    room: { HD: 4, CT: 12, LT: 7, RT: 7, LA: 5, RA: 5, HP: 4, LL: 5, RL: 5 },
    eng: 'brumby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT', 'RT'],
    def: { RA: 'cannon', LA: 'llaser', LT: 'swarm', RT: 'swarm', CM: 'flare' },
    desc: 'Medium. Two shoulders full of missiles. Keep a hill between you and trouble.',
  },
  kangaroo: {
    name: 'Kangaroo',
    t: 75,
    sc: 1.16,
    hp: 1.55,
    spd: 19,
    turn: 0.9,
    w: 0.806,
    leg: 0.927,
    low: 3.6,
    fore: 0.5,
    mine: 1,
    acc: 1.8,
    tors: 3.4,
    jv: 1.5,
    burn: 1.9,
    re: 0.3,
    cool: 1.35,
    base: 12.4,
    kick: 1,
    need: 180,
    room: { HD: 4, CT: 12, LT: 6, RT: 6, LA: 7, RA: 7, HP: 4, LL: 6, RL: 6 },
    eng: 'brumby',
    mod: { CT: { sink: 4 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'cannon', LA: 'mg', LT: 'laser', CM: 'flare' },
    desc: 'Medium. A big gun, six small ones, and the strongest legs in its class. Jump at somebody and it kicks them as it comes down.',
  },
  greatwhite: {
    name: 'Great White',
    t: 95,
    sc: 1.3,
    hp: 2.15,
    spd: 14.5,
    turn: 0.74,
    w: 0.802,
    leg: 0.882,
    low: 3.3,
    fore: 0.5,
    mine: 1,
    acc: 1.2,
    tors: 2.8,
    jv: 0.84,
    burn: 1.4,
    re: 0.18,
    cool: 1.5,
    base: 13.2,
    ram: 1,
    need: 180,
    room: { HD: 4, CT: 13, LT: 7, RT: 6, LA: 8, RA: 8, HP: 5, LL: 6, RL: 6 },
    eng: 'brumby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT'],
    also: { LA: ['missile'] },
    def: { RA: 'cannon', LA: 'laser', LT: 'swarm', CM: 'flare' },
    desc: 'Heavy. Quick for its weight, thickly armoured, and one mount short. Run into somebody at full speed and it rams them.',
  },
  saltie: {
    name: 'Saltie',
    t: 100,
    sc: 1.32,
    hp: 2.3,
    spd: 12.5,
    turn: 0.62,
    w: 0.746,
    leg: 0.897,
    low: 3.9,
    fore: 0.5,
    mine: 1,
    acc: 0.95,
    tors: 2.6,
    jv: 0.78,
    burn: 1.3,
    re: 0.16,
    cool: 1.5,
    base: 19.5,
    need: 240,
    room: { HD: 4, CT: 14, LT: 7, RT: 7, LA: 8, RA: 8, HP: 5, LL: 6, RL: 6 },
    eng: 'buffalo',
    mod: { CT: { sink: 4 } },
    built: { LA: 'maul' },
    slots: ['RA', 'LT', 'RT'],
    def: { RA: 'litho', LT: 'swarm', RT: 'llaser', CM: 'flare' },
    litho: { still: 1.25 },
    desc: 'Heavy. The biggest thing on two legs, and the slowest. One arm is a gun and the other a claw that throws people back. Standing still, it charges a Litho-Strike 25% faster.',
  },
  // the four that belong to factions, and are only sold to somebody they trust. Different, not better
  thylacine: {
    name: 'Thylacine',
    by: 'raid',
    t: 50,
    sc: 0.93,
    hp: 0.95,
    spd: 28,
    turn: 1.5,
    w: 0.774,
    leg: 0.933,
    low: 4.3,
    fore: 0.5,
    mine: 1,
    acc: 2.8,
    tors: 6,
    jv: 1.15,
    burn: 2.1,
    re: 0.32,
    cool: 1.5,
    base: 12.6,
    need: 130,
    room: { HD: 3, CT: 9, LT: 4, RT: 4, LA: 5, RA: 5, HP: 4, LL: 4, RL: 4 },
    eng: 'wallaby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT', 'RT'],
    def: { RA: 'mg', LA: 'laser', LT: 'llaser', RT: 'llaser', CM: 'flare' },
    desc: 'Medium. The Stragglers’ own. As quick as a light mech, with as little on its bones. People say there are none left.',
  },
  tassie: {
    name: 'Tasmanian Devil',
    by: 'rust',
    t: 60,
    sc: 1.06,
    hp: 1.45,
    spd: 19,
    turn: 1.2,
    w: 0.89,
    leg: 0.798,
    low: 3.4,
    fore: 0.5,
    mine: 1,
    acc: 2,
    tors: 4,
    jv: 0.7,
    burn: 1.2,
    re: 0.22,
    cool: 1.1,
    base: 16.5,
    need: 130,
    room: { HD: 3, CT: 10, LT: 3, RT: 3, LA: 7, RA: 7, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA'],
    def: { RA: 'cannon', LA: 'flak', CM: 'flare' },
    desc: 'Medium. Built by the Ironmongers out of other mechs. Two huge arms, a thick hide, a foul temper, and no shoulders to put anything on.',
  },
  redbelly: {
    name: 'Red-bellied Black',
    by: 'port',
    t: 70,
    sc: 1.12,
    hp: 1.4,
    spd: 19,
    turn: 0.95,
    w: 0.697,
    leg: 0.916,
    low: 4.0,
    fore: 0.5,
    mine: 1,
    acc: 1.6,
    tors: 3.6,
    jv: 1.45,
    burn: 3.2,
    re: 0.36,
    cool: 1.35,
    base: 11.3,
    need: 180,
    room: { HD: 4, CT: 11, LT: 6, RT: 6, LA: 5, RA: 5, HP: 4, LL: 5, RL: 5 },
    eng: 'brumby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT', 'RT'],
    def: { RA: 'cannon', LA: 'laser', LT: 'missile', RT: 'missile', CM: 'flare' },
    desc: 'Medium. The Port Trust’s own. It strikes further in one jump than anything near its weight, and is thin for its size when it lands.',
  },
  python: {
    name: 'Diamond Python',
    by: 'mine',
    t: 85,
    sc: 1.22,
    hp: 1.65,
    spd: 16,
    turn: 0.7,
    w: 0.843,
    leg: 0.835,
    low: 3.4,
    fore: 0.5,
    mine: 1,
    acc: 1.3,
    tors: 3,
    jv: 0.75,
    burn: 1.3,
    re: 0.2,
    cool: 2.1,
    base: 27,
    need: 180,
    room: { HD: 4, CT: 14, LT: 6, RT: 6, LA: 6, RA: 6, HP: 5, LL: 5, RL: 5 },
    eng: 'brumby',
    mod: { CT: { sink: 5 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'laser', LA: 'laser', LT: 'llaser', CM: 'flare' },
    litho: { heat: 0.67, hold: 0 },
    desc: 'Heavy. Red Range’s own, with a drill on one arm. It cools better than anything else and turns like a goods train. A Litho-Strike makes a third less heat on it, and none while it is kept charged.',
  },
  // enemies. `fits` are the load-outs they come with: what's in each mount, the distance it wants, and how it is
  // fought. brawl closes in, skirmish circles, standoff keeps its distance and backs away for a while
  magpie: {
    name: 'Magpie',
    t: 30,
    sc: 0.78,
    hp: 0.36,
    spd: 27,
    turn: 1.5,
    w: 0.792,
    leg: 0.883,
    low: 3.8,
    fore: 0.5,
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
    w: 0.767,
    leg: 0.915,
    low: 3.8,
    fore: 0.5,
    cm: 'none',
    fits: [
      { n: 'raider', RA: 'mg', LA: 'llaser', range: 85, role: 'brawl' },
      { n: 'light lasers', RA: 'llaser', LA: 'llaser', range: 190, role: 'skirmish' },
      { n: 'flamethrower', RA: 'furnace', LA: 'llaser', range: 34, role: 'brawl' },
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
    w: 0.911,
    leg: 0.842,
    low: 3.6,
    fore: 0.5,
    cm: 'ams',
    fits: [
      { n: 'missiles', LA: 'missile', LT: 'laser', range: 270, role: 'standoff' },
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
    w: 0.834,
    leg: 0.898,
    low: 3.6,
    fore: 0.5,
    cm: 'flare',
    fits: [
      { n: 'rail cannon', RA: 'rail', LA: 'llaser', range: 430, role: 'standoff' },
      { n: 'heavy lasers', RA: 'laser', LA: 'laser', range: 310, role: 'standoff' },
      { n: 'pulse lasers', RA: 'micron', LA: 'micron', range: 220, role: 'skirmish' },
    ],
  },
  // a raider that hides, and jams you, looks from above or creeps up on you with a flamethrower. kit: extras a load-out brings along
  redback: {
    name: 'Redback',
    t: 45,
    sc: 0.92,
    hp: 0.46,
    spd: 23,
    turn: 1.3,
    w: 0.424,
    leg: 0.8,
    camo: 0.8,
    cm: 'flare',
    fits: [
      {
        n: 'jammer',
        RA: 'mg',
        LA: 'llaser',
        range: 150,
        role: 'skirmish',
        kit: { LT: { jammer: 1 } },
      },
      { n: 'lookout', LA: 'llaser', range: 330, role: 'standoff', kit: { RT: { drone: 1 } } },
      { n: 'flamethrower', RA: 'furnace', LA: 'llaser', range: 34, role: 'brawl' },
    ],
    stand: 2.88,
  },
  koala: {
    name: 'Koala',
    t: 75,
    sc: 1.16,
    hp: 1.1,
    spd: 17,
    turn: 0.9,
    w: 1.011,
    leg: 0.803,
    low: 3.4,
    fore: 0.5,
    // its arms and guns reach far out. Any wider, and it would get stuck in narrow streets
    girth: 5.5,
    cm: 'ams',
    fits: [
      { n: 'twin flak', RA: 'flak', LA: 'flak', range: 40, role: 'brawl' },
      { n: 'assault', RA: 'flak', LA: 'laser', LT: 'missile', range: 70, role: 'brawl' },
      { n: 'rotary cannon', RA: 'rotary', LA: 'laser', range: 130, role: 'skirmish' },
      { n: 'pulse lasers', RA: 'dual', LA: 'micron', range: 200, role: 'skirmish' },
    ],
  },
  cassowary: {
    name: 'Cassowary',
    t: 85,
    sc: 1.28,
    hp: 1.15,
    spd: 14,
    turn: 0.75,
    w: 0.802,
    leg: 0.93,
    low: 5.1,
    fore: 0.5,
    cm: 'both',
    fits: [
      { n: 'all-rounder', RA: 'cannon', LA: 'laser', LT: 'missile', range: 190, role: 'skirmish' },
      { n: 'siege', RA: 'litho', LA: 'laser', LT: 'missile', range: 350, role: 'standoff' },
      { n: 'close quarters', RA: 'flak', LA: 'laser', LT: 'missile', range: 65, role: 'brawl' },
      { n: 'rockets', RA: 'typhoon', LA: 'laser', range: 170, role: 'skirmish' },
      { n: 'heavy flak', RA: 'burst', LA: 'laser', LT: 'missile', range: 220, role: 'skirmish' },
    ],
  },
};
// the raiders' mechs once they are yours, put together from what is left of theirs. as: whose looks, size and pace each
// has. The rest is what a mech of yours needs, as at the top
const captured = (as, more) => {
  const { name, t, sc, spd, turn, w, leg, low, fore, stand, girth } = KIND[as];
  return {
    as,
    by: 'raiders',
    mine: 1,
    name,
    t,
    sc,
    spd,
    turn,
    w,
    leg,
    low,
    fore,
    stand,
    ...(girth && { girth }),
    ...more,
  };
};
Object.assign(KIND, {
  magpie2: captured('magpie', {
    hp: 0.62,
    acc: 3,
    tors: 6.5,
    jv: 1.25,
    burn: 2.4,
    re: 0.36,
    base: 4.2,
    need: 90,
    room: { HD: 3, CT: 8, LT: 4, RT: 4, LA: 4, RA: 4, HP: 3, LL: 4, RL: 4 },
    eng: 'possum',
    mod: { CT: { sink: 1 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'mg', LA: 'laser', LT: 'llaser', CM: 'flare' },
    desc: 'Feather. The raiders’ cheapest. Slower than a Bilby and a little tougher, and every scrapheap has the parts.',
  }),
  dingo2: captured('dingo', {
    hp: 0.62,
    acc: 3,
    tors: 6.5,
    jv: 1.2,
    burn: 2.3,
    re: 0.34,
    base: 5.4,
    need: 90,
    room: { HD: 3, CT: 9, LT: 4, RT: 4, LA: 4, RA: 4, HP: 4, LL: 4, RL: 4 },
    eng: 'possum',
    mod: { CT: { sink: 1 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'mg', LA: 'llaser', LT: 'missile', CM: 'flare' },
    desc: 'Light. Long legs and no patience. It gets there before the others, and wishes it had waited.',
  }),
  kookaburra2: captured('kookaburra', {
    hp: 0.8,
    acc: 2.2,
    tors: 4.5,
    jv: 1.05,
    burn: 1.9,
    base: 6.4,
    need: 130,
    room: { HD: 3, CT: 10, LT: 4, RT: 4, LA: 5, RA: 5, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'rail', LA: 'llaser', LT: 'llaser', CM: 'flare' },
    desc: 'Light. A sniper that sits on a ridge and laughs. Tougher than a Brolga, slower, and with no long optics of its own.',
  }),
  redback2: captured('redback', {
    hp: 0.82,
    acc: 2.6,
    tors: 4.2,
    jv: 0.85,
    burn: 1.5,
    re: 0.24,
    base: 8.4,
    need: 130,
    room: { HD: 3, CT: 10, LT: 5, RT: 5, LA: 4, RA: 4, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'mg', LA: 'llaser', LT: 'missile', CM: 'flare' },
    desc: 'Light. Six legs and big shoulders, for a jammer or drones. Its old owners’ paint hid it better than ours does.',
  }),
  goanna2: captured('goanna', {
    hp: 1,
    acc: 2,
    tors: 4,
    jv: 0.9,
    burn: 1.7,
    base: 8.4,
    need: 130,
    room: { HD: 3, CT: 10, LT: 5, RT: 5, LA: 6, RA: 6, HP: 4, LL: 5, RL: 5 },
    eng: 'wallaby',
    mod: { CT: { sink: 2 } },
    slots: ['RA', 'LA', 'LT'],
    also: { LA: ['missile'] },
    def: { RA: 'cannon', LA: 'missile', LT: 'llaser', CM: 'ams' },
    desc: 'Medium. Slow, steady and full of missiles. It takes more of a beating than a Frilled Lizard and walks away later.',
  }),
  koala2: captured('koala', {
    hp: 1.65,
    acc: 1.6,
    tors: 3.4,
    jv: 0.75,
    burn: 1.3,
    re: 0.2,
    cool: 1.2,
    base: 14.5,
    need: 180,
    room: { HD: 4, CT: 12, LT: 6, RT: 6, LA: 6, RA: 6, HP: 5, LL: 5, RL: 5 },
    eng: 'brumby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT'],
    def: { RA: 'flak', LA: 'laser', LT: 'missile', CM: 'ams' },
    desc: 'Medium. It looks cuddly from a long way off. Bring flak, get close, and don’t stop for anything.',
  }),
  cassowary2: captured('cassowary', {
    hp: 1.85,
    acc: 1.3,
    tors: 3,
    jv: 0.8,
    burn: 1.4,
    re: 0.18,
    cool: 1.4,
    base: 15,
    need: 180,
    room: { HD: 4, CT: 13, LT: 6, RT: 6, LA: 7, RA: 7, HP: 5, LL: 6, RL: 6 },
    eng: 'brumby',
    mod: { CT: { sink: 3 } },
    slots: ['RA', 'LA', 'LT', 'RT'],
    def: { RA: 'cannon', LA: 'laser', LT: 'missile', RT: 'llaser', CM: 'both' },
    desc: 'Heavy. The worst thing the raiders have, and now it’s yours. Four mounts, long legs, and slow to turn round.',
  }),
});
// and mechs like yours that the raiders have stolen, in their grey and pink. as: whose looks, size and pace each has. leap: the
// chance that a dodge is a jump, for one that likes jumping. mends: seconds between two launches of its repair drones
// what only the scorpion has is copied with the rest
const stolen = (as, more) => {
  const {
    name,
    t,
    sc,
    spd,
    turn,
    w,
    leg,
    low,
    fore,
    stand,
    jv,
    built,
    kick,
    ram,
    spine,
    twist,
    girth,
    places,
  } = KIND[as];
  return {
    ...{ as, name, t, sc, spd, turn, w, leg, low, fore, stand, jv },
    ...(built && { built }),
    ...(kick && { kick }),
    ...(ram && { ram }),
    ...(spine && { spine, twist, girth, places }),
    ...more,
  };
};
// a scorpion with a rail cannon for a spine. Nobody sells one: it has to be put together from the raiders' wrecks, so
// `rare` keeps it out of the campaign's shops. In an instant fight anybody can have one.
// spine: what it does is in spine.js, and how it looks in scorpion.js. jv: it can't jump at all. zoom: added to the sight
// of its gun. twist: how far it can look to either side of its hull, in radians. girth: half its width, for walls.
// only: the guns its claws can hold. places: what its sections are called, where they aren't those of a walker
Object.assign(KIND, {
  blackrock: {
    name: 'Black Rock',
    by: 'raiders',
    rare: 1,
    t: 90,
    sc: 1,
    hp: 2.1,
    spd: 13,
    turn: 0.7,
    w: 0.8,
    leg: 0.6,
    low: 2,
    fore: 0,
    mine: 1,
    acc: 1.3,
    tors: 2.6,
    jv: 0,
    burn: 1,
    re: 1,
    cool: 1.5,
    base: 43,
    need: 180,
    room: { HD: 4, CT: 14, LT: 5, RT: 6, LA: 4, RA: 4, HP: 5, LL: 6, RL: 6 },
    eng: 'brumby',
    mod: { CT: { sink: 3 } },
    built: { CT: 'spine', LT: 'sting' },
    slots: ['RA', 'LA'],
    only: ['none', 'mg', 'llaser', 'micron'],
    def: { RA: 'mg', LA: 'llaser', CM: 'flare' },
    spine: 1,
    zoom: 2,
    twist: 1.2,
    girth: 5,
    places: { LT: 'Tail', RT: 'Rear hull', LA: 'Left claw', RA: 'Right claw' },
    desc: 'Heavy. A scorpion with a rail cannon for a spine. It stands still, braces its legs and charges, and one shot goes through most things. Whoever comes too close gets the sting, which hurts and heats them up. It is slow, turns like a ship and can’t jump.',
  },
});
Object.assign(KIND, {
  geckoR: stolen('gecko', {
    hp: 0.46,
    spd: 28,
    cm: 'none',
    fits: [
      { n: 'autocannon', RA: 'cannon', LA: 'llaser', range: 150, role: 'skirmish' },
      { n: 'heavy laser', RA: 'laser', LA: 'mg', range: 180, role: 'skirmish' },
      { n: 'flak', RA: 'flak', LA: 'mg', range: 45, role: 'brawl' },
    ],
  }),
  // it hooks you, hauls you in and claws you
  wolfspiderR: stolen('wolfspider', {
    hp: 0.62,
    spd: 20,
    cm: 'flare',
    fits: [
      { n: 'autocannon', RA: 'cannon', range: 20, role: 'brawl' },
      { n: 'flak', RA: 'flak', range: 20, role: 'brawl' },
    ],
  }),
  kangarooR: stolen('kangaroo', {
    hp: 0.95,
    spd: 18,
    leap: 0.55,
    cm: 'flare',
    fits: [
      { n: 'boxer', RA: 'cannon', LA: 'mg', range: 90, role: 'brawl' },
      { n: 'rail cannon', RA: 'rail', LA: 'llaser', range: 360, role: 'standoff' },
      { n: 'heavy flak', RA: 'burst', LA: 'mg', range: 190, role: 'skirmish' },
    ],
  }),
  // it keeps behind the others and mends them
  pelicanR: stolen('pelican', {
    hp: 0.9,
    spd: 16,
    mends: 25,
    cm: 'both',
    fits: [
      { n: 'repair drones', RA: 'laser', LA: 'llaser', LT: 'hornet', range: 300, role: 'standoff' },
      { n: 'missile storm', RA: 'cannon', LA: 'llaser', LT: 'swarm', range: 310, role: 'standoff' },
    ],
  }),
  greatwhiteR: stolen('greatwhite', {
    hp: 1.35,
    spd: 14,
    cm: 'flare',
    fits: [
      { n: 'long teeth', RA: 'cannon', LT: 'swarm', range: 230, role: 'skirmish' },
      { n: 'close work', RA: 'rotary', LA: 'laser', range: 110, role: 'brawl' },
      { n: 'pulse lasers', RA: 'dual', LA: 'dual', range: 190, role: 'skirmish' },
    ],
  }),
  // it stands off, braces and fires. Never more than one at a time
  blackrockR: stolen('blackrock', {
    rare: 1,
    hp: 1.45,
    cm: 'flare',
    fits: [
      { n: 'spinal rail', RA: 'mg', LA: 'llaser', range: 330, role: 'standoff' },
      { n: 'spinal rail', RA: 'llaser', LA: 'llaser', range: 330, role: 'standoff' },
    ],
  }),
});
// from the second act on an odd job may have one of these in place of somebody who weighs about as much: how often
// rare: one that comes alone in place of `instead`, from that act of the campaign on, and seldom
const STRANGERS = {
  chance: 0.25,
  rare: { k: 'blackrockR', instead: 'cassowary', act: 2, chance: 0.12 },
  for: {
    dingo: ['geckoR'],
    goanna: ['wolfspiderR'],
    koala: ['kangarooR', 'pelicanR'],
    cassowary: ['greatwhiteR'],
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
    ['koala', 'cassowary'],
    ['magpie', 'dingo'],
  ],
  reach: { flag: 8, zone: 20 },
  // turrets do this share of what the same gun does on a mech, or a frontal attack would be over in seconds
  dmg: 0.5,
  patch: 0.03,
};
// barrels that turn: radians a second, and how much of that they lose each second after the last shot
const ROTOR = { spin: 17, slow: 0.9 };
// how far each piece of a tail swings as it walks, and how much later than the piece before, both in radians
const TAIL = { sway: 0.07, lag: 0.6 };
// how a mech jumps that came with moves of its own for it (leap.js). fold: from when to when of the move in the air its legs
// are folded, in seconds. free: how far off the ground its feet let go, and reach: how far off they feel for it again. sink,
// lean: how much of the move it makes, so that the view from the cockpit stays steady. least: of a soft landing
const LEAP = { fold: [0.3, 1.6], free: 1.2, reach: 6, sink: 0.8, lean: 0.6, least: 0.3, ease: 14 };
// the Kangaroo's kick and the Great White's ram (strike.js). dmg: at its hardest. goes: the sections it may land on. push:
// metres somebody as heavy is thrown back. reel: seconds their guns wait. every: seconds between two. foe: what a raider's
// does of that. ai: when another pilot tries it: from near to far in metres, how often, for how many seconds, and how long
// until the next try
// kick, sees: from how far its feet go out for somebody, and over: from how high. low: metres above
// them at which they land. reach: how close it has to get. least, full: metres a second down
// for any kick and for the hardest. soft: what the softest does of it. out: how far ahead its feet go
const KICK = {
  dmg: 46,
  goes: ['CT', 'LT', 'RT'],
  push: 9,
  reel: 0.8,
  every: 2.5,
  foe: 0.75,
  sees: 24,
  over: 40,
  low: 5,
  reach: 10,
  least: 7,
  full: 36,
  soft: 0.45,
  out: 4.2,
  ai: { near: 24, far: 70, odds: 0.25, secs: 3.5, every: 11, jump: 46, up: 0.75 },
};
// from: the share of its top speed it needs. arc: how straight on. mass: the least and the most its weight counts for.
// self: what it does to itself. walls: times that for a building. ai, past: metres it aims behind them
const RAM = {
  dmg: 52,
  goes: ['CT', 'LT', 'RT'],
  push: 11,
  reel: 0.9,
  every: 2.5,
  from: 0.7,
  arc: 0.75,
  mass: [0.7, 1.6],
  self: 0.15,
  walls: 2.5,
  ai: { near: 25, far: 80, odds: 0.25, secs: 4.5, every: 14, past: 40 },
};
// a hit on the cockpit: how much worse it is, and seconds before another one counts. low: how much of its armour is left
// when you are warned. Without its head a mech of yours is out of the fight, so
// it takes only a share of each hit, `thick`
// most: the share of its armour that one shot can take, so that not even a spinal rail ends a fight by luck
// clean: how often a shot of yours at a raider's cockpit destroys the whole mech at once, if it does enough to have taken
// off a head like yours
const HEAD = { dmg: 1.6, gap: 0.8, low: 0.5, thick: 0.5, most: 0.7, clean: 0.3 };
/* ---------- weapons ---------- */
const WP = {
  none: { n: 'Empty', s: '', t: 0, d: 'Nothing fitted. Saves weight, and spare weight makes you faster.' },
  mg: {
    n: 'Machine gun',
    s: 'MG',
    slots: 1,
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
    slots: 1,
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
    slots: 2,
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
    slots: 2,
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
    slots: 2,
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
    slots: 3,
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
    slots: 3,
    t: 12,
    ty: 'missile',
    cnt: 18,
    dmg: 6.5,
    cd: 6.5,
    heat: 24,
    zoom: 2,
    d: 'Missile storm, 12 t. Eighteen homing shots, slow to reload. Poor inside 40 metres.',
  },
  // uses: launches in a battle. mend: the share of a mech's armour that one launch can give back, all drones together.
  // Its id is from when it was a swarm that attacked, and saved games go by it. See MENDER
  hornet: {
    n: 'Repair drones',
    s: 'Repair',
    slots: 3,
    t: 6,
    ty: 'drones',
    uses: 2,
    cnt: 4,
    mend: 0.12,
    cd: 10,
    heat: 6,
    d: 'Repair drones, 6 t. Twice in a battle, four small drones weld your armour, or that of the squadmate you look at. Press B, then get out of the way: a heavy hit stops the work, and they can be shot down.',
  },
  rail: {
    n: 'Rail cannon',
    s: 'Rail',
    slots: 4,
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
  litho: {
    n: 'Litho-Strike',
    s: 'Litho',
    slots: 5,
    t: 20,
    ty: 'shell',
    dmg: 140,
    cd: 6,
    heat: 14,
    v: 2850,
    rail: 1,
    zoom: 3,
    // the lightest mech that can carry one, and the only mount it goes in, so nobody has two
    min: 80,
    mount: 'RA',
    // of the seconds in `cd`, how many go into charging it for the next shot. See LITHO
    charge: 2,
    d: 'Heavy rail cannon, 20 t, for mechs of 80 t and up. One press charges it, which takes two seconds, and the next one fires.',
  },

  // spin: seconds until its barrels turn fast enough to fire
  rotary: {
    n: 'Caliber-Storm',
    s: 'Caliber',
    slots: 3,
    t: 12,
    ty: 'shell',
    dmg: 2.2,
    cd: 1 / 15,
    heat: 0.5,
    sp: 0.007,
    v: 420,
    fa: [150, 450, 0.35],
    zoom: 2,
    min: 55,
    spin: 0.8,
    d: 'Rotary cannon, 12 t, for mechs of 55 t and up. Takes a moment to spin up, then never stops. Runs hot, and fades past 150 metres.',
  },
  // cnt: pieces its shell breaks into. See BURST
  burst: {
    n: 'Flak-Strike',
    s: 'Burst',
    slots: 4,
    t: 14,
    ty: 'shell',
    cnt: 6,
    dmg: 8,
    cd: 1.5,
    heat: 10.5,
    sp: 0.002,
    v: 320,
    zoom: 2,
    min: 55,
    d: 'Heavy flak cannon, 14 t, for mechs of 55 t and up. Its shell goes off beside whoever it passes, so a near miss will do. Clears drones out of the sky.',
  },

  // pulse: seconds between one beam and the next, `cnt` of them to a shot. dmg: of each. Heat comes all at once
  micron: {
    n: 'Micron-Pulse',
    s: 'Micron',
    slots: 2,
    t: 5,
    ty: 'laser',
    cnt: 2,
    pulse: 0.2,
    dmg: 9,
    cd: 1.8,
    heat: 9,
    bw: 0.5,
    zoom: 2,
    d: 'Pulse laser, 5 t. Two quick beams in the same spot, if you hold your aim. Between the light laser and the heavy one.',
  },
  // apart: metres between its lenses, before the size of the mech
  dual: {
    n: 'Dual-Pulse',
    s: 'Dual',
    slots: 3,
    t: 11,
    ty: 'laser',
    cnt: 2,
    pulse: 0.2,
    apart: 0.45,
    dmg: 25,
    cd: 2.6,
    heat: 22,
    bw: 0.85,
    zoom: 2,
    min: 55,
    d: 'Heavy pulse laser, 11 t, for mechs of 55 t and up. One lens fires, then the other. Hits hard at any range, and runs very hot.',
  },

  // spin: seconds its doors take to open. gap: seconds between two rockets. cd: from the first of a full load to the next
  // full load, and heat: of a full load. See ROCKET
  typhoon: {
    n: 'Typhoon',
    s: 'Rockets',
    slots: 4,
    t: 13,
    ty: 'rocket',
    cnt: 12,
    gap: 0.13,
    dmg: 18,
    cd: 7,
    heat: 26,
    sp: 0.006,
    v: 130,
    spin: 0.25,
    zoom: 2,
    min: 55,
    d: 'Rocket launcher, 13 t, for mechs of 55 t and up. Hold the trigger for up to twelve rockets that fly where you aim, without a lock. Each one goes off with a blast.',
  },

  // the flamethrower. dmg, heat and cd: of each lick of flame. hot: heat it gives whoever it hits, if they weigh 55 t. See FLAME
  furnace: {
    n: 'Furnace',
    s: 'Flamer',
    slots: 2,
    t: 6,
    ty: 'fire',
    dmg: 2.2,
    cd: 0.07,
    heat: 0.65,
    hot: 3.2,
    sp: 0.02,
    v: 85,
    d: 'Flamethrower, 6 t. Reaches 45 metres. It heats up whoever it hits until they shut down, and you as well, so use it in bursts. Useless in water.',
  },

  // part of the mech that has one, see `built` in KIND. dmg and cd: of an ordinary blow
  claw: {
    n: 'Claw',
    s: 'Claw',
    slots: 2,
    t: 0,
    built: 1,
    ty: 'claw',
    dmg: 17,
    cd: 0.8,
    heat: 0,
    d: 'Claw, part of the mech. Leaps at anybody within 35 metres, then swipes, punches and uppercuts. Makes no heat.',
  },
  // the Saltie's
  maul: {
    n: 'Big claw',
    s: 'Big claw',
    slots: 2,
    t: 0,
    built: 1,
    ty: 'claw',
    dmg: 26,
    cd: 1.15,
    heat: 0,
    d: 'Big claw, part of the mech. Lunges at anybody within 24 metres, then swings and shoves. Slow, hits very hard and makes no heat.',
  },
  // the Wolf Spider's
  hook: {
    n: 'Grapple claw',
    s: 'Grapple',
    slots: 2,
    t: 0,
    built: 1,
    ty: 'claw',
    dmg: 18,
    cd: 0.9,
    heat: 0,
    d: 'Grapple claw, part of the mech. The hook flies 90 metres. It hauls in anybody no heavier than you, and hauls you to anybody heavier. Then the claw, the fangs and a shove. Makes no heat.',
  },
  // the Black Rock's: the gun that runs through it, and the end of its tail. tail: spine.js fires it, nobody else
  spine: {
    n: 'Spinal rail',
    s: 'Spine',
    slots: 3,
    t: 0,
    built: 1,
    ty: 'shell',
    dmg: 180,
    cd: 9,
    heat: 40,
    v: 2850,
    rail: 1,
    zoom: 3,
    charge: 3.5,
    d: 'Spinal rail, part of the mech. Q braces the mech, and braced it charges by itself in three and a half seconds. Left click fires, within a few degrees of where the hull points. A full charge keeps while you walk. Nobody can shoot it off.',
  },
  sting: {
    n: 'Tail sting',
    s: 'Sting',
    slots: 2,
    t: 0,
    built: 1,
    tail: 1,
    ty: 'claw',
    dmg: 60,
    cd: 9,
    heat: 12,
    d: 'Tail sting, part of the mech. It uses the charge of the spinal rail on somebody within 15 metres: the claws hold them, and the sting does damage and adds 45 to their heat. Without the tail the rail charges at half speed.',
  },
};
// how the Black Rock fights. brace: seconds to get down on its legs, and up again. steady: the share its shots and its
// view still wander when it is down. arc: how far from the hull the rail can point, in radians, and up: the same down and
// up. slow: how fast it charges without its tail. free: seconds after a shot until it can walk again.
// look: the hull follows your view from this far off when you stand, and when you walk. cool: seconds until the coils are
// cold. warn: how full an enemy's charge is when you are told
// sting: far: metres to the nearest part of somebody. least: how full the charge has to be. grab, ready: seconds the claws
// take, and the tail. at: seconds of the blow until it lands. hold: metres from its middle where it holds them, pull: how
// fast they are dragged there at most, and until: seconds it keeps them after the blow. reach: how far away they can
// still be hit. heat: what they get. goes: where it goes in
// bay: how many times further off you see the whole of it from in the mech bay
const SPINE = {
  bay: 1.4,
  // where the mouth of its rail is once it is down: metres ahead and up. join: how far ahead a shot comes up to where the
  // pilot looks, if the ground is in the way down there. near: metres short of it that still count as there
  mouth: [8.1, 1.9],
  join: 20,
  near: 4,
  brace: 0.9,
  steady: 0.4,
  arc: 0.13,
  up: [-0.35, 0.5],
  slow: 0.5,
  free: 0.7,
  look: [0.04, 0.8],
  cool: 2.5,
  warn: 0.25,
  // metres walked in one round of its legs, and how fast it marches on the spot to turn
  stride: 6,
  pivot: 2.6,
  // seconds from one move into the next
  ease: 0.18,
  sting: {
    far: 15,
    least: 0.35,
    grab: 0.4,
    ready: 0.35,
    at: 0.2,
    hold: 10.5,
    pull: 16,
    until: 0.9,
    reach: 18,
    heat: 45,
    goes: ['CT', 'LT', 'RT'],
    reel: 1,
  },
};
// the cross where your shots would end. every: seconds between looks. short: metres they must fall short by. turned:
// radians your torso may still have to turn
const BARRED = { every: 0.1, short: 5, turned: 0.15 };
// how far up most mechs can look and shoot, in radians
const STEEP = 0.9;
// fighting with a claw. reach: metres from the middle of the mech to the nearest part of somebody else. high: how far
// up and down. arc: radians to each side. keep: seconds within which the next blow follows the last. run: how much
// harder it hits at a full run. reel: seconds the guns of somebody who reels are silent. walls: what it does to
// buildings. ease: how quickly one move turns into the next. view: how far the arm is moved during a blow when you look
// from the cockpit, where the dashboard would hide it
// The blows are under the name of the claw that has them
const MELEE = {
  reach: 13,
  high: 9,
  arc: 0.8,
  keep: 2.2,
  run: 0.35,
  reel: 0.6,
  walls: 1.5,
  ease: 30,
  view: [-1, 2.4, -4],
  // move: its name in the model. at: seconds until it lands. k: times the damage of the claw. goes: the sections it goes
  // for. push: metres somebody as heavy is thrown back. rest: seconds longer until the next one
  claw: {
    blows: [
      { move: 'ClawSwipe', at: 0.18, k: 1, goes: ['LT', 'RT', 'LA', 'RA'] },
      { move: 'PistonPunch', at: 0.18, k: 1.15, goes: ['CT', 'LT', 'RT'] },
      { move: 'Uppercut', at: 0.24, k: 1.6, goes: ['CT'], push: 6, rest: 0.5 },
    ],
    // the leap, shoulder first. far: from how far. v: metres a second. every: seconds between two. turn: how fast its legs
    // turn to them
    leap: {
      move: 'SpikeCharge',
      at: 0.26,
      k: 1.3,
      goes: ['LT', 'RT', 'LA', 'RA'],
      push: 4,
      far: 35,
      v: 55,
      every: 6,
      turn: 5,
    },
  },
  // two swings with the whole body behind them, and a shove that lifts whoever is in the way
  maul: {
    blows: [
      { move: 'TwistStrike', at: 0.34, k: 1, goes: ['LT', 'RT', 'LA', 'RA'] },
      { move: 'TwistStrike', at: 0.34, k: 1.1, goes: ['LT', 'RT', 'LA', 'RA'] },
      { move: 'Breach', at: 0.36, k: 1.5, goes: ['CT'], push: 5, rest: 0.6 },
    ],
    // it comes up out of a crouch, as its namesake does out of a river
    leap: {
      move: 'Breach',
      at: 0.36,
      k: 1.4,
      goes: ['CT', 'LT', 'RT'],
      push: 5,
      far: 24,
      v: 38,
      every: 8,
      turn: 3,
    },
  },
  // a claw, a butt with the fangs, and a shove
  hook: {
    blows: [
      { move: 'ClawStrike', at: 0.3, k: 1, goes: ['LT', 'RT', 'LA', 'RA'] },
      { move: 'FangRam', at: 0.26, k: 1.2, goes: ['CT', 'LT', 'RT'] },
      { move: 'Breach', at: 0.34, k: 1.5, goes: ['CT'], push: 5, rest: 0.6 },
    ],
    // the hook, for somebody out of reach. far, high: metres it goes, and up or down. arc: radians to each side. at:
    // seconds until it leaves the arm. v: its speed. late: seconds before it gives up. k: times the damage of the claw.
    // haul: metres a second. near: how near they are when it lets go, as a share of `reach`. stuck, most: seconds
    // without getting any nearer, and of hauling, before it lets go. reel: seconds their guns are silent. every: seconds between two. size: of the hook.
    // pose: how far into the arm's move it is when the hook leaves, when it bites, and when they are there
    grab: {
      move: 'Grapple',
      far: 90,
      high: 40,
      arc: 0.3,
      at: 0.38,
      v: 150,
      late: 1.2,
      k: 0.6,
      haul: 42,
      near: 0.75,
      stuck: 0.5,
      most: 3.5,
      reel: 1.2,
      every: 9,
      size: 1.6,
      pose: { at: 0.14, taut: 0.29, home: 0.84 },
    },
  },
  // how a mech whose claw came with other moves of the whole body carries itself. brace: when it fires the gun on its
  // other arm standing still. from: where in the move the shot is. slow: only with less speed. slide:
  // seconds for which the shot may push it back. cd: only guns this slow to load. sink: how much of the crouch. air, land: when it
  // jumps and comes down
  body: {
    brace: { move: 'BraceFire', from: 0.4, slow: 1.5, slide: 0.8, cd: 1, sink: 0.5 },
    air: 'Leap',
    land: 'Land',
  },
  // how near a pilot wants to be
  near: 20,
};
// Rare guns, only from Sunny and only one at a time. of: the ordinary gun it is made from, which it looks, sounds and is
// used like. rare: what it costs beside other guns of its weight. jam: how much sooner than usual it jams. Each is
// better at one thing and pays for it with another. far: metres its flames reach, if not as far as FLAME says
const RARE = {
  cicada: {
    of: 'mg',
    n: 'Cicada gun',
    rare: 2.4,
    dmg: 1.4,
    jam: 2,
    d: 'A machine gun that hits half as hard again, and jams twice as soon when it’s hot or damaged.',
  },
  needle: {
    of: 'llaser',
    n: 'Needle laser',
    rare: 2.2,
    dmg: 13,
    heat: 7.5,
    d: 'A light laser with nearly half as much damage again, and rather more heat.',
  },
  cold: {
    of: 'laser',
    n: 'Cold laser',
    rare: 1.9,
    heat: 9.5,
    cd: 2.7,
    d: 'A heavy laser with little more than half the heat, and a slightly longer wait between shots.',
  },
  longarm: {
    of: 'cannon',
    n: 'Long cannon',
    rare: 1.9,
    t: 9.5,
    dmg: 11.5,
    v: 640,
    sp: 0.001,
    d: 'An autocannon with a longer barrel: harder, faster and straighter, and heavier by 1.5 t.',
  },
  shearer: {
    of: 'flak',
    n: 'Shearer’s flak',
    rare: 1.8,
    fa: [70, 175, 0.15],
    cone: 0.042,
    cd: 1.75,
    d: 'A flak cannon that still bites at 70 metres, and takes longer to load.',
  },
  bullant: {
    of: 'missile',
    n: 'Bull ant missiles',
    rare: 1.9,
    cnt: 14,
    heat: 20,
    d: 'Fourteen homing shots where others have ten, and the heat of fourteen.',
  },
  southerly: {
    of: 'swarm',
    n: 'Southerly storm',
    rare: 1.8,
    cnt: 24,
    jam: 1.6,
    d: 'A missile storm of twenty-four, which jams sooner when it’s hot or damaged.',
  },
  dropbear: {
    of: 'rail',
    n: 'Drop bear rail',
    rare: 1.7,
    cd: 3.4,
    heat: 11,
    jam: 1.8,
    d: 'A rail cannon that is ready a second sooner, runs hotter and jams more easily.',
  },
  jackhammer: {
    of: 'cannon',
    n: 'Jackhammer',
    rare: 1.8,
    dmg: 6.6,
    cd: 0.28,
    heat: 2.1,
    sp: 0.006,
    d: 'An autocannon that fires half as fast again. More damage in all, but it runs hotter and strays more at a distance.',
  },
  willy: {
    of: 'rotary',
    n: 'Willy-willy',
    rare: 1.8,
    t: 10,
    spin: 0.3,
    dmg: 2,
    fa: [100, 320, 0.3],
    d: 'A Caliber-Storm that is up to speed in a third of a second. 2 t lighter, a little weaker, and spent much sooner.',
  },
  thunder: {
    of: 'burst',
    n: 'Dry thunder',
    rare: 1.7,
    cnt: 10,
    dmg: 7,
    cd: 2.1,
    heat: 15,
    d: 'A Flak-Strike whose shell breaks into ten pieces, not six. Slower to load, and hot.',
  },
  kingfisher: {
    of: 'micron',
    n: 'Kingfisher laser',
    rare: 2,
    cnt: 3,
    dmg: 8.5,
    cd: 2.3,
    heat: 13,
    d: 'A Micron-Pulse with three beams to a shot. Hold your aim for all of them, and wait longer for the next.',
  },
  heron: {
    of: 'dual',
    n: 'Night heron',
    rare: 1.8,
    cd: 3,
    heat: 14,
    d: 'A Dual-Pulse with a third less heat, and a slightly longer wait between shots.',
  },
  swift: {
    of: 'typhoon',
    n: 'Swift rockets',
    rare: 1.8,
    v: 230,
    dmg: 14.5,
    sp: 0.004,
    d: 'Rockets that fly nearly twice as fast, so few people get out of their way. Each has a smaller charge.',
  },
  firehawk: {
    of: 'furnace',
    n: 'Firehawk',
    rare: 2,
    far: 62,
    v: 110,
    heat: 0.85,
    d: 'A Furnace that reaches 62 metres, and heats you up a good deal faster.',
  },
  wedgetail: {
    of: 'litho',
    n: 'Wedge-tail',
    rare: 1.6,
    charge: 1.1,
    cd: 5.1,
    heat: 21,
    jam: 1.7,
    d: 'A Litho-Strike that charges in about a second. It runs hotter and jams more easily.',
  },
  swallow: {
    of: 'hornet',
    n: 'Swallow drones',
    rare: 1.8,
    uses: 3,
    mend: 0.09,
    cd: 7,
    heat: 9,
    d: 'Repair drones that go out three times in a battle, not twice. Each flight welds less and makes more heat.',
  },
  // these are sold only by a faction that trusts you
  pilotfish: {
    of: 'missile',
    by: 'port',
    n: 'Pilot fish missiles',
    rare: 1.7,
    cnt: 7,
    cd: 4,
    heat: 10,
    d: 'Seven homing shots where others have ten, ready two seconds sooner and with a third less heat.',
  },
  rivet: {
    of: 'mg',
    by: 'rust',
    n: 'Rivet gun',
    rare: 2.4,
    dmg: 1.45,
    cd: 0.12,
    fa: [28, 95, 0.1],
    d: 'A machine gun for close work: a quarter more damage inside 28 metres, and little past 95.',
  },
  cutter: {
    of: 'laser',
    by: 'mine',
    n: 'Rock cutter',
    rare: 1.8,
    dmg: 22,
    cd: 1.5,
    heat: 12,
    d: 'A heavy laser that fires short, quick cuts: two thirds of the damage, and ready almost a second sooner.',
  },
  blunder: {
    of: 'flak',
    by: 'raid',
    n: 'Blunderbuss',
    rare: 1.7,
    t: 8.5,
    cnt: 20,
    dmg: 6,
    cd: 2.1,
    cone: 0.085,
    fa: [35, 100, 0.08],
    d: 'A flak cannon that throws twenty balls very wide. 1.5 t lighter, slower to load, and no use past 100 metres.',
  },
  seedpod: {
    of: 'swarm',
    by: 'root',
    n: 'Seed pods',
    rare: 1.7,
    t: 9,
    cnt: 11,
    cd: 4.6,
    heat: 14,
    d: 'A missile storm of eleven, not eighteen. 3 t lighter, and ready again in little more than half the time.',
  },
};
for (const w in RARE) WP[w] = { ...WP[RARE[w].of], ...RARE[w] };
// what Dot can do to an ordinary gun, in the campaign only: one thing for each gun, and always a trade. n: what it is
// called, as in `Flak cannon, run cool`. d: what it does. to: what becomes of the gun's own numbers. price: a share of
// what the gun costs, for the work, and the same to undo it
const TUNE = {
  price: 0.3,
  // built in, or not guns
  never: ['none', 'claw', 'maul', 'hook', 'spine', 'sting', 'hornet'],
  sorts: {
    cool: {
      n: 'run cool',
      do: 'Run it cooler',
      d: D =>
        D.fa
          ? 'A quarter less heat. It reaches a fifth less far.'
          : 'A quarter less heat. It does 8% less damage.',
      to: D => ({
        heat: D.heat * 0.75,
        ...(D.fa ? { fa: [D.fa[0] * 0.8, D.fa[1] * 0.8, D.fa[2]] } : { dmg: D.dmg * 0.92 }),
      }),
    },
    quick: {
      n: 'run fast',
      do: 'Run it faster',
      d: D =>
        D.ty === 'laser'
          ? 'Ready 15% sooner. Each shot is a fifth hotter.'
          : 'Ready 15% sooner. It jams two and a half times as easily.',
      to: D => ({ cd: D.cd * 0.85, ...(D.ty === 'laser' ? { heat: D.heat * 1.2 } : { jam: 2.5 }) }),
    },
    hard: {
      n: 'loaded hot',
      do: 'Load it harder',
      d: () => 'It hits 15% harder, and takes 18% longer between shots.',
      to: D => ({ dmg: D.dmg * 1.15, cd: D.cd * 1.18 }),
    },
  },
};
for (const w of Object.keys(WP).filter(w => !WP[w].of && !TUNE.never.includes(w)))
  for (const [q, T] of Object.entries(TUNE.sorts))
    WP[`${w}-${q}`] = {
      ...WP[w],
      ...Object.fromEntries(
        Object.entries(T.to(WP[w])).map(([k, v]) => [
          k,
          Array.isArray(v) ? v.map(n => +n.toFixed(2)) : +v.toFixed(3),
        ]),
      ),
      of: w,
      tune: q,
      n: `${WP[w].n}, ${T.n}`,
      d: `${WP[w].n}, ${T.n}. ${T.d(WP[w])}`,
    };
// a gamepad. dead: how much of a stick's way does nothing, curve: how much finer it is near the middle, turn, tilt:
// radians a second of aim at the edge, pull: how far a trigger has to go. does: what each button presses, by its
// number in a browser's `standard` layout, and asked: what two of them do while somebody is giving up
const PAD = {
  dead: 0.16,
  curve: 1.7,
  turn: 2.1,
  tilt: 1.1,
  pull: 0.4,
  does: {
    0: 'jump',
    1: 'KeyC',
    2: 'KeyU',
    3: 'KeyV',
    4: 'jump',
    5: 'missile',
    6: 'laser',
    7: 'cannon',
    8: 'KeyO',
    9: 'KeyP',
    10: 'KeyJ',
    11: 'KeyR',
    12: 'KeyZ',
    13: 'KeyG',
    14: 'KeyB',
    15: 'KeyN',
  },
  asked: { 2: 'KeyY', 1: 'KeyI' },
};
// drag loads home. loads: what they are, far: metres to the nearest and the furthest, spread `wide` radians apart. zone:
// metres round the flag, reach: how near you have to be to hook one, cable: metres of it. pull: the share of its speed a
// mech keeps, from the lightest to the heaviest of `tonnes`. groups: who comes as each is hooked, never more than `most`
// at once. cold: seconds until a wreck can be hooked, and picks: how many of them make more room on the truck
const HAUL = {
  loads: ['parts', 'water', 'timber'],
  far: [230, 380],
  wide: 0.85,
  zone: 24,
  reach: 16,
  cable: 15,
  pull: [0.5, 0.75],
  tonnes: [25, 100],
  groups: [
    ['dingo', 'magpie'],
    ['goanna', 'dingo'],
    ['koala', 'magpie', 'magpie'],
  ],
  most: 5,
  cold: 2.9,
  picks: 2,
};
// a tree or a lamp post in your hand. near: metres to one you can pull up, beside what your own size adds. long: how long
// one is at most, and size: as big as it is in the world. reach: metres of a swing, dmg: what it does, push: metres
// somebody as heavy is thrown back. time: seconds until it is up, until it lands, and until you can go again. quiet:
// seconds before anybody tells you about it
const CLUB = {
  near: 7,
  long: 11,
  size: 1,
  // where it is beside the shoulder of a left arm: seen from behind, and from the cockpit
  hold: [
    [0, -2.2, -2],
    [1.3, -3, -6.5],
  ],
  reach: 15,
  dmg: { tree: 42, lamp: 34 },
  push: 9,
  time: [0.28, 0.42, 0.95],
  quiet: 20,
};
// the last raider left, badly hurt, may give up. under: the share of its armour at which it thinks about it, once, and
// chance that it does. word: that chance after the last one was shot or let go. time: seconds they wait for an answer,
// hold: seconds you keep the trigger down on them before anything can hurt them, near: metres at which you can take the mech. kneel: how low it sits. run, gone,
// walk: how much faster they walk home, and the metres or seconds after which they are away. jobs: where it happens.
// raid: what the Free Raiders make of it. bold: armour at which a pilot with a name breaks off, as a share of the usual
const MERCY = {
  under: 0.36,
  chance: 0.5,
  word: { shot: 0.3, freed: 1.5 },
  time: 30,
  hold: 1,
  near: 40,
  kneel: 2.6,
  run: 1.25,
  gone: 420,
  walk: 40,
  jobs: ['waves', 'bridge', 'town', 'search', 'fort', 'haul'],
  raid: { shot: -1, freed: 1 },
  bold: { shot: 0, freed: 1.25 },
};
// fits that can be put away for each kind of mech, and the letters of a name
const FITS = { n: 3, letters: 12 };
// repair drones. far: metres at which a squadmate can be helped, and cone: how near your crosshair they must be, in
// radians. open: seconds until the first lid is up, and gap: between the drones as they leave, `rise` going straight up.
// They unfold after `clear` seconds, when they are out of the box, which shuts `shut` seconds after the last one. show,
// lift: how long the bay shows them, and how far up they come there. sits: how high the middle of one is above the floor
// of its nest. work: seconds of welding they have in them,
// and life: until they drop, whatever they have done. v, steer: how fast they fly, and how quickly they change their
// mind. high: metres over the ground on the way. ring, up: how far round and above somebody they circle, `turn` radians
// a second. near: how close they must be to weld. every: seconds between two welds. full: the share of its armour past
// which a section is good enough. jolt: a hit that costs this much stops the work for `stop` seconds. hp, r, size: each
// one's armour, how near a shot must come, and how big it is drawn. ams: what an anti-missile laser takes off one.
// sport: the share of the enemy that shoots at them, from `shot` metres, with `miss` of the usual error. mate: a
// squadmate calls for its own when a section is down to this share, and nothing has hit it for `calm` seconds
const MENDER = {
  far: 200,
  cone: 0.14,
  open: 0.35,
  gap: 0.15,
  rise: 0.5,
  clear: 0.12,
  shut: 0.4,
  show: 2.4,
  lift: 0.75,
  sits: 0.27,
  work: 12,
  life: 30,
  v: 46,
  steer: 3,
  high: 32,
  ring: 11,
  up: 11,
  turn: 0.9,
  near: 26,
  every: 0.5,
  full: 0.6,
  jolt: 5,
  stop: 1.5,
  hp: 4,
  r: 2.2,
  size: 2.4,
  ams: 2,
  sport: 0.35,
  shot: 130,
  miss: 0.6,
  mate: 0.5,
  calm: 2,
};
// guns with moving parts jam when they are pushed. heat: from this much. hp: when less than this share of the section
// that holds it is left. rate: chances a second of firing, at full heat, and with the section all but gone. clear:
// seconds until it is free. Lasers have nothing in them to jam
const JAM = { heat: 72, hp: 0.45, rate: [0.06, 0.03], clear: 4 };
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
// the heat of the air. fair: degrees at which a mech cools as it was drawn to. step: how much worse it cools for each
// degree above that, and better for each below. from, to: as bad and as good as that gets. dusk: the share of a night's
// cold there is at sunset
const AIR = { fair: 25, step: 0.02, from: 0.45, to: 1.5, dusk: 0.5 };
// a few days on the board that are nothing like the season. odds: of a job being in one, deg: degrees it adds, and pay:
// what the client puts on top
const SPELL = {
  odds: 0.22,
  heat: { n: 'Heatwave', deg: 11, pay: 1.1 },
  cold: { n: 'Cold snap', deg: -13, pay: 1.1 },
};
// the morning paper. An odd job gets into it with so many kills, a giant, or so many towers felled. Missions of the story
// always do. many: kills from which the number is the headline
const GAZETTE = { n: 'The Harbour Courier', kills: 8, felled: 3, many: 10 };
// photo mode. far, high: how far from your mech, and how high over the ground, the camera may go, low: and how near to it.
// speed: metres a second, fast: and how many times that with Shift. fov: degrees, from the longest lens to the widest.
// from: where it starts: radians round from ahead, metres off, up, and the height it looks at. edge: the margin of the
// paper, as a share of the picture, and foot: how much wider that is where the title goes. red: the seal, as red as the sun
const PHOTO = {
  far: 130,
  high: 90,
  low: 1.2,
  speed: 22,
  fast: 3,
  fov: [14, 90],
  from: [3.5, 24, 9, 7],
  edge: 0.05,
  foot: 2.1,
  paper: '#e9e1cb',
  line: '#26231d',
  red: '#c8402c',
};
// the company's paint. a: the plates, b: what is between them. is: as it is, and its darker shade. size: half as
// wide as an emblem is, in metres
const COAT = {
  size: 0.95,
  a: {
    bush: { n: 'Bush green', is: ['#6d8f76', '#486a53'] },
    harbour: { n: 'Harbour blue', is: ['#4f7c9b', '#30546f'] },
    ochre: { n: 'Ochre', is: ['#bd8f45', '#8a6530'] },
    bone: { n: 'Bone', is: ['#cfc4a6', '#9b9078'] },
    slate: { n: 'Slate', is: ['#6b7480', '#464e59'] },
    olive: { n: 'Olive', is: ['#85854f', '#5b5c36'] },
    teal: { n: 'Lagoon', is: ['#4f9a96', '#2f6b69'] },
    coal: { n: 'Coal', is: ['#55565a', '#37383c'] },
  },
  b: {
    steel: { n: 'Steel', is: ['#b9b9b9', '#7d7d7d'] },
    bone: { n: 'Bone', is: ['#d9cfb4', '#9c927a'] },
    coal: { n: 'Coal', is: ['#6a6c70', '#424347'] },
    harbour: { n: 'Harbour blue', is: ['#7fa3ba', '#4a6f88'] },
    bush: { n: 'Bush green', is: ['#9ab59b', '#62806a'] },
    ochre: { n: 'Ochre', is: ['#d3ae6c', '#99763f'] },
    sand: { n: 'Sand', is: ['#d8bf90', '#a08a60'] },
  },
};
// what raiders make of how you fight. last: fights they look back on, like: so many of them alike are a habit. air: the
// share of a fight in the air that counts as one. tell: what you are told. roles: how they would rather fight, or the
// guns they would rather bring, run: how much quicker they are, smoke: the share of them with grenades, and plans: how
// much likelier each plan of theirs is
const HABIT = {
  last: 5,
  like: 4,
  air: 0.2,
  far: {
    roles: ['brawl', 'skirmish'],
    run: 1.12,
    smoke: 0.6,
    plans: { pincer: 2, raid: 2, ambush: 1.6, line: 0.4, front: 0.5 },
  },
  near: { roles: ['standoff'], plans: { line: 2.5, dig: 1.6, bait: 1.6, ambush: 0.3, front: 0.6 } },
  jets: { guns: ['flak', 'missile', 'swarm'], plans: {} },
  // an enemy lays its smoke between `from` and `to` metres away, once it has been shot at
  lays: { from: 90, to: 420 },
};
// the tide, in metres: how far it goes out and comes in, from where the sea was drawn, in `time` seconds, after which it
// turns. moon: how much of that there is under half a moon, and under a new or a full one. tell: seconds until you hear
// about it, if you stand within `near` metres of sea level. dot: metres to a dot of
// the shore on the map, and redraw: metres the tide moves before it is painted again
const TIDE = {
  time: 420,
  moon: [0.8, 1.15],
  tell: 45,
  near: 9,
  dot: 5,
  redraw: 0.15,
  places: {
    sydney: {
      out: 2.3,
      in: 1.6,
      goes: 'The tide is going out. There’ll be dry ground along the quays',
      comes: 'The tide is coming in. The water gets deeper from here',
    },
    reef: {
      out: 2.1,
      in: 1.7,
      goes: 'The tide is going out. The flats will fall dry, and there’s no cooling in dry sand',
      comes: 'The tide is coming in. The flats will be deep enough to wade, and to cool down in',
    },
  },
};
// start: x, z and, in the harbour, which way you face. edge: how far the paper goes. temp: degrees by day, which say how
// well mechs lose heat there (see AIR). humid: degrees hotter it is for a machine, because the air is wet. night: degrees
// more or less after dark. grav: how hard things fall, where 1 is Earth. mud: how much of the mud to believe. trees: tall ones, then low scrub. huts: x and z of the middle of the houses, see VILLAGE.
// fort: where the fortress stands. fuel: where somebody keeps fuel, a group of
// tanks on the nearest flat ground to each x, z. level: how high the ground is at the fortress and where you start, 9
// unless it says so. dust: what hides things there is dust, not fog. soft: what the ground that slows you is called. under: there is a roof over it, see OPAL. sheer: the land ends in a cliff. flat: no ranges on the horizon. light: a lighthouse. bridges: roughly where they cross the river. The shape of the land itself is in src/maps.js
const PLACE = {
  sydney: {
    n: 'Sydney Harbour',
    d: 'City streets, deep water, and towers to hide behind or drop on someone.',
    start: [330, 130, 1.02],
    menu: [34, 122],
    edge: 1750,
    // wharves: Circular Quay, Walsh Bay, the navy at Garden Island, Blues Point and Neutral Bay
    fuel: [
      [-476, 376],
      [-804, -138],
      [1020, 424],
      [-1108, -886],
      [300, -1340],
    ],
    temp: 25,
    night: -5,
    grav: 1,
    fort: [-40, 680],
  },
  forest: {
    n: 'Tall timber',
    d: 'Rolling country in Tasmania, under gum trees. They hide you, stop shells, burn and fall. The river flats are deep mud.',
    start: [300, 450],
    level: 21,
    edge: 1300,
    // the edge of the village, and the middle bridge
    fuel: [
      [350, 600],
      [190, -30],
    ],
    bridges: [
      [150, -100],
      [-420, -100],
      [620, -100],
    ],
    temp: 22,
    night: -7,
    grav: 1,
    trees: 5200,
    scrub: 700,
    rocks: 70,
    huts: [430, 640],
    fort: [-200, 1000],
  },
  outback: {
    n: 'Red centre',
    d: 'Sand, tablelands and long views. The heat is the enemy: mechs cool slowly here.',
    dust: true,
    start: [200, 180],
    edge: 1500,
    // either side of the homestead
    fuel: [
      [250, 0],
      [430, 60],
    ],
    temp: 45,
    night: -20,
    grav: 1,
    trees: 420,
    scrub: 1500,
    rocks: 150,
    huts: [330, 20],
    fort: [-450, 50],
  },
  mountains: {
    n: 'High country',
    d: 'Steep ridges around a valley lake. Climbing is slow, the air is cold, and height wins.',
    start: [-200, 60],
    edge: 1450,
    // the edge of the village, and the first bridge
    fuel: [
      [140, 170],
      [180, -170],
    ],
    bridges: [
      [180, -250],
      [560, -200],
    ],
    temp: 12,
    night: -10,
    grav: 1,
    trees: 2600,
    scrub: 500,
    rocks: 170,
    snow: 105,
    huts: [60, 150],
    fort: [700, 230],
  },
  front: {
    n: 'Broken ground',
    d: 'Nobody’s land for two years: craters, wire, dead trees and mines. Watch where you put your feet.',
    start: [-50, 980],
    edge: 1300,
    // behind your own line, by the village that was
    fuel: [
      [-330, 830],
      [-600, 750],
    ],
    temp: 27,
    night: -7,
    grav: 1,
    trees: 900,
    scrub: 500,
    rocks: 60,
    huts: [-450, 800],
    fort: [300, -120],
  },
  reef: {
    n: 'Coral coast',
    d: 'A warm lagoon, sandbars, and jungle behind the beach. The air hardly cools you. The water does.',
    start: [120, 330],
    edge: 1350,
    // behind the village, and by the bridge
    fuel: [
      [470, 190],
      [-505, 820],
    ],
    bridges: [[-450, 760]],
    temp: 32,
    humid: 8,
    night: -4,
    grav: 1,
    trees: 3000,
    scrub: 900,
    rocks: 70,
    // metres of sand along the shore
    beach: 42,
    light: [790, -190],
    huts: [400, 130],
    fort: [-140, -620],
  },
  yards: {
    n: 'Rust yards',
    d: 'A mech works, long closed. Halls to fight through, dead cranes and trains, and machines nobody finished. The biggest place of all.',
    start: [0, 620],
    level: 4,
    edge: 2150,
    // by the workers' houses, and by the first bridge
    fuel: [
      [-400, 1160],
      [1050, -70],
    ],
    bridges: [
      [980, 90],
      [980, -640],
      [980, 900],
    ],
    temp: 27,
    night: -7,
    grav: 1,
    trees: 1300,
    scrub: 900,
    rocks: 0,
    huts: [-330, 1230],
    fort: [0, -560],
  },
  plain: {
    n: 'Nullarbor',
    d: 'Dead flat, hardly a tree, and nowhere to hide. It ends at cliffs over the ocean. Don’t walk off them.',
    start: [60, 330],
    level: 52,
    edge: 1600,
    dust: true,
    // both ends of the settlement
    fuel: [
      [330, 570],
      [150, 550],
    ],
    // cliffs: a fall from them is the end of anybody
    sheer: true,
    soft: 'Soft sand',
    flat: true,
    temp: 32,
    night: -16,
    grav: 1,
    // somebody counted them
    trees: 14,
    scrub: 2600,
    rocks: 9,
    huts: [230, 520],
    fort: [-250, -640],
  },
  pit: {
    n: 'Pilbara',
    d: 'An iron mine as big as a town. Steps of red rock, trucks with nobody in them, and a gorge with cold water. It is an oven at the bottom of the pit.',
    start: [150, 330],
    level: 90,
    edge: 1600,
    dust: true,
    // both ends of the camp
    fuel: [
      [110, 640],
      [310, 570],
    ],
    temp: 37,
    night: -16,
    grav: 1,
    soft: 'Loose ore',
    trees: 420,
    scrub: 2400,
    rocks: 90,
    huts: [210, 600],
    fort: [-760, -640],
  },
  opal: {
    n: 'Opal caves',
    d: 'A cave bigger than the town above it, under Coober Pedy, and the walls are opal. It glows. Lasers bounce off it, it fools your map, and it holds the roof up.',
    start: [-50, 780],
    level: 9,
    edge: 1000,
    // metres to each side that are worked out at all. There is nothing past the walls
    wide: 2900,
    under: true,
    flat: true,
    temp: 27,
    night: 0,
    grav: 1,
    trees: 0,
    scrub: 0,
    rocks: 70,
    huts: [-420, 330],
    // by the houses, and by the old drill
    fuel: [
      [-290, 280],
      [-505, 405],
    ],
    fort: [260, -560],
  },
  range: {
    n: 'Holsworthy',
    d: 'An army range in the bush south-west of Sydney. A cleared lane with a board at every distance, and a village of empty walls that nobody ever lived in.',
    start: [0, 300],
    edge: 1300,
    // behind the married quarters, and by the road in
    fuel: [
      [250, 470],
      [420, 505],
    ],
    temp: 27,
    night: -7,
    grav: 1,
    trees: 3800,
    scrub: 1100,
    rocks: 60,
    huts: [330, 420],
    fort: [600, -460],
  },
  jungle: {
    n: 'Far north',
    d: 'The wet season. Jungle too thick to see through, brown rivers, rain from nowhere, and a laboratory nobody shuts the door of any more. Something in the river is longer than a train carriage.',
    start: [-60, 1160],
    level: 13,
    edge: 2250,
    soft: 'Strangler vines. They slow you',
    // how far anybody sees here, as a share of the usual
    see: 0.62,
    // and how far until everything is lost in the steam
    haze: 0.5,
    fuel: [
      [-250, 980],
      [-440, 1060],
    ],
    bridges: [
      [-330, -330],
      [1000, 700],
      [690, -760],
      [250, -60],
    ],
    temp: 33,
    humid: 6,
    night: -4,
    grav: 1,
    trees: 10500,
    scrub: 5200,
    rocks: 60,
    huts: [-340, 1010],
    fort: [-700, -1080],
  },
  menindee: {
    n: 'Menindee',
    d: 'Flat country to the horizon, and one wide brown river through it, with red gums along the banks. A weir holds the water up, and a small town signs for it. Some years there is no river.',
    start: [-230, 330],
    level: 14,
    edge: 1350,
    dust: true,
    // it can run dry: see RIVER
    river: true,
    soft: 'River mud. It slows you',
    bridges: [[-640, 36]],
    flat: true,
    temp: 35,
    night: -14,
    grav: 1,
    trees: 1500,
    scrub: 2200,
    rocks: 12,
    huts: [90, 176],
    // behind the town, and by the bridge
    fuel: [
      [208, 262],
      [-590, 128],
    ],
    fort: [-180, -640],
  },
  gondwana: {
    n: 'Gondwana',
    d: 'The oldest rainforest there is. Trunks as wide as houses, leaves far over your head, marsh, vines and showers. In the middle stands a biolab big enough to fight in.',
    start: [-50, 350],
    level: 8,
    edge: 1150,
    // metres to each side that are worked out, more finely than elsewhere. Past that nobody can see
    wide: 4200,
    flat: true,
    soft: 'Marsh. It slows you',
    see: 0.66,
    haze: 0.46,
    // both ends of the village
    fuel: [
      [345, 530],
      [520, 640],
    ],
    bridges: [
      [130, -315],
      [600, 100],
    ],
    // hot, and as wet as air gets
    temp: 31,
    humid: 11,
    night: -4,
    grav: 1,
    trees: 2700,
    scrub: 4200,
    rocks: 40,
    huts: [420, 560],
    fort: [-380, -760],
  },
  tasman: {
    n: 'Tasman coast',
    d: 'The cold end of Tasmania. Grey cliffs over a colder sea, stone columns as tall as towers, and a coal mine nobody has worked for years. The wind cools you near the edge, and can’t help you past it.',
    start: [60, 330],
    level: 46,
    edge: 1400,
    sheer: true,
    soft: 'Peat. It slows you',
    // both ends of the village
    fuel: [
      [558, 236],
      [272, 178],
    ],
    temp: 15,
    night: -5,
    grav: 1,
    trees: 1500,
    scrub: 2600,
    rocks: 110,
    huts: [440, 150],
    fort: [120, -680],
  },
};
// the Tasman coast. south, east: metres to the edge from the middle of the map. clefts: how wide to each side, then
// where the sea has cut in. pits: x, z, how wide and how deep the old open cuts are, and heaps the black hills beside
// them. tower: over the shaft. tram: its x, and where it runs from and to. columns, stacks: clumps of stone pillars on
// the land and in the sea, with how wide and how tall. brink: those the cliffs are made of, one every `gap` metres,
// each row so many metres in from the sea and that far below the top. wind: how near the edge it blows, and how much faster you cool
const TASMAN = {
  south: 760,
  east: 930,
  clefts: [
    [20, [-560, 900], [-540, 700], [-505, 560]],
    [16, [1100, -330], [850, -320], [700, -290]],
  ],
  pits: [
    [-620, 60, 130, 22],
    [-520, -300, 105, 18],
  ],
  heaps: [
    [-440, 250, 62, 20],
    [-350, -190, 74, 26],
    [-700, -170, 58, 18],
  ],
  tower: [-370, 60],
  tram: [-250, 110, 690],
  barracks: [-90, -160],
  light: [800, 610],
  columns: [
    [190, 560, 22, 30],
    [-70, 520, 16, 22],
    [650, 420, 24, 34],
    [330, -110, 18, 24],
    [560, -470, 26, 38],
    [-190, -430, 22, 30],
    [-860, 380, 24, 32],
    [-960, -330, 28, 40],
    [720, -60, 18, 26],
    [20, 90, 13, 17],
  ],
  stacks: [
    [30, 850, 17, 58],
    [90, 905, 11, 44],
    [-190, 870, 14, 50],
    [420, 860, 20, 62],
    [470, 930, 10, 40],
    [-800, 880, 18, 54],
    [1020, 470, 18, 60],
    [1080, 410, 11, 42],
    [1010, 130, 14, 52],
    [1040, -560, 20, 58],
    [960, 830, 13, 46],
  ],
  brink: {
    gap: 7,
    rows: [
      [1, 5],
      [-5, 13],
      [-11, 26],
    ],
  },
  wind: { near: 110, cool: 1.35 },
};
// Gondwana. hall: the middle of the biolab, and its tanks from there. river: how wide to each side, then where it runs.
// pools: x, z and how far each goes each way. trunks: `gap` metres apart, as thick as `r` and as tall as `h` before the
// first leaf, both from and to. inside: trunks that have come up through the floor of the biolab, from its middle, with how
// thick they are. logs: how many have fallen. lianas: how many hang down, and how many are slung from trunk to trunk.
// The rest means the same as in WET
const GROVE = {
  hall: [-50, 0],
  tanks: [
    [0, -30],
    [0, 30],
    [-74, 30],
    [-74, -30],
    [80, -4],
  ],
  inside: [
    [-34, 2, 4],
    [94, 52, 5],
    [70, -60, 4.4],
  ],
  river: [
    24,
    [-2700, -900],
    [-900, -620],
    [-480, -400],
    [-60, -330],
    [330, -300],
    [560, -60],
    [640, 260],
    [900, 620],
    [1400, 900],
    [2700, 1100],
  ],
  pools: [
    [-430, 190, 110, 60],
    [230, 270, 72, 46],
    [-260, 560, 80, 90],
    [130, 800, 130, 70],
    [-700, -170, 140, 80],
    [800, -330, 120, 90],
    [-680, 700, 120, 80],
    [330, -560, 90, 60],
    // smaller ones, round the biolab and further out
    [-265, 115, 52, 36],
    [112, 214, 44, 28],
    [-200, -200, 62, 38],
    [205, -130, 56, 40],
    [215, 70, 40, 58],
    [-120, 1000, 80, 44],
    [470, 930, 90, 50],
    [-900, 260, 80, 60],
    [-560, 430, 60, 44],
    [560, -330, 60, 44],
  ],
  trunks: { gap: 43, r: [2.6, 5.6], h: [54, 76] },
  logs: 34,
  lianas: [1500, 420],
  lilies: 900,
  roosts: [
    [-330, 330],
    [330, 60],
    [-420, -250],
    [60, 620],
  ],
  tank: { hp: 70 },
  spores: { every: [11, 20], last: 40, most: 6, r: 28, heat: 9, v: 4, burst: 24 },
  bats: { n: 46, near: 75, last: 9, far: 240, rest: 80 },
  // more often than up north, and shorter
  rain: { every: [35, 70], last: [22, 40] },
};
// the far north. river and creek: where they run, as x and z, and how wide to each side. pool: at the foot of the
// falls, as x, z and how far it goes each way. cliff: x of the edge the falls come over, and `top` metres up. shore: z
// of the sea in the north. mangroves: they grow north of here. lab: its middle, and the tanks and traps, from there and
// on the map. crocs: x, z and size, where 1 is twenty metres long
const WET = {
  river: [
    34,
    [-1190, -330],
    [-860, -240],
    [-540, -420],
    [-170, -300],
    [110, -80],
    [470, -60],
    [760, -330],
    [690, -700],
    [860, -1060],
    [700, -1500],
    [780, -2700],
  ],
  creek: [24, [2700, 1500], [1700, 1160], [1160, 880], [820, 520], [600, 220], [470, -60]],
  pool: [-1240, -330, 115, 90],
  cliff: -1345,
  top: 88,
  shore: -1780,
  mangroves: -900,
  roots: 700,
  // at: where the water lands. lip: x of the edge it comes over
  falls: { at: [-1330, -330], lip: -1386, top: 91.6, wide: 50 },
  lab: [340, -440],
  tanks: [
    [-14, 26],
    [10, 26],
    [34, 26],
  ],
  traps: [
    [560, -640],
    [90, -210],
    [610, -190],
  ],
  crocs: [
    [120, -90, 2.2],
    [735, -520, 1.3],
  ],
  roosts: [
    [-60, 620],
    [480, 420],
    [-420, -80],
    [60, -760],
    [930, -640],
  ],
  // what one tank takes, and what a buyer gives for each that is left, in thousands
  tank: { hp: 70 },
  buyer: 35,
  // seconds between clouds and how long each lasts, metres across to each side, heat a second, and metres a second.
  // burst: seconds the cloud out of a broken tank lasts
  spores: { every: [9, 17], last: 46, most: 6, r: 32, heat: 9, v: 5, burst: 24 },
  // hp: of one twenty-six metres long. far: metres it feels you from, once you are within `bank` of the water. shore: how
  // far from dry land it stays. lunge: from how near, for each size. warn: seconds the water boils first. letGo: damage
  // that makes it drop you. heavy: tonnes it can hardly move. bite, chew: at once, and each second after that
  croc: {
    hp: 260,
    far: 330,
    bank: 9,
    shore: -5,
    v: 15,
    lunge: 24,
    warn: 0.9,
    dash: 34,
    hold: 5,
    letGo: 34,
    heavy: 75,
    pull: 11,
    bite: 13,
    chew: 7,
    rest: 26,
  },
  // how near you come before they fly, how long that lasts, how far it spoils your map, and seconds until they are back
  bats: { n: 46, near: 75, last: 9, far: 240, rest: 80 },
  rain: { every: [60, 115], last: [20, 34] },
};
// the last one out. reach: metres from a trap, the tower or the flag. hold: seconds at each. near: metres the guards
// keep from a trap. out: metres to the flag from the laboratory, and `ramp` seconds there
const SAMPLES = {
  reach: 26,
  hold: 6,
  near: 120,
  out: 720,
  ramp: 8,
  guards: [['dingo', 'magpie'], ['goanna'], ['magpie', 'dingo']],
  more: [
    ['goanna', 'dingo'],
    ['kookaburra', 'dingo', 'magpie'],
  ],
};
// the opal caves. roof: metres up in most places. holes: x, z and radius of each hole in it. rocks: walls in the middle
// of the cave, from floor to roof, as x, z and radius. columns: of opal. column: what one nine metres thick takes,
// seconds until the roof follows it, how far that reaches, and the damage. bounce: what is left of a laser after each
// time, and how often it can. echo: seconds between false marks on the map, and how long they stay. tunnels: about where
// each comes out. near: how close you come to a tale to be told it
const OPAL = {
  roof: 58,
  holes: [
    [-50, 780, 64],
    [-640, -130, 36],
    [470, -210, 42],
    [660, 460, 30],
    [-330, -640, 26],
    [60, 330, 24],
  ],
  rocks: [
    [-270, 560, 70],
    [230, 560, 85],
    [-190, 90, 62],
    [520, 210, 75],
    [-470, -330, 90],
    [40, -260, 70],
    [-760, 180, 65],
    [760, 60, 60],
    [-90, -760, 80],
    [600, -640, 70],
    [-640, 640, 60],
    [470, 760, 60],
  ],
  columns: [
    [-120, 610, 9],
    [60, 640, 11],
    [30, 500, 8],
    [-110, 420, 12],
    [120, 400, 8],
    [-30, 230, 10],
    [-330, 120, 11],
    [-560, 60, 9],
    [-330, -110, 12],
    [-180, -120, 9],
    [-90, -430, 11],
    [150, -120, 10],
    [330, -330, 9],
    [430, -60, 12],
    [640, -100, 10],
    [670, 290, 9],
    [380, 420, 11],
    [560, 600, 8],
    [330, 700, 9],
    [-460, 760, 10],
    [-780, 420, 9],
    [-820, -40, 11],
    [-700, -330, 9],
    [-560, -560, 12],
    [-250, -520, 8],
    [90, -660, 10],
    [-250, -830, 9],
    [430, -760, 11],
    [780, -330, 10],
    [-160, 270, 8],
  ],
  column: { hp: 130, late: 1.1, reach: 30, dmg: 24 },
  bounce: { k: 0.7, most: 2 },
  echo: { every: [16, 34], stay: 5 },
  teeth: 420,
  crystals: 1500,
  heaps: [
    [-690, 350, 15],
    [-720, 395, 11],
    [-240, 400, 13],
    [-330, 460, 10],
    [330, 60, 12],
    [-40, -580, 14],
  ],
  pub: [[-580, 300]],
  church: [-330, -650],
  drill: [-560, 470],
  tunnels: [
    [905, 330],
    [-985, -220],
    [330, -845],
  ],
  near: 34,
  tales: [
    {
      at: [-160, 690],
      says: [
        'Nev’s ladder. He hit this wall with a pick, and it fell away from him',
        'A cave bigger than the town, and all of it opal',
      ],
    },
    {
      at: [-300, 290],
      says: [
        'The price of opal. In March, a house for a handful',
        'In April somebody has written: take it, please',
      ],
    },
    {
      at: [-580, 336],
      says: [
        'The Worthless. The bar is solid opal',
        'Nev drank here for nothing. In the end there was nobody to pour it',
      ],
    },
    {
      at: [-330, -600],
      says: ['The last wedding was in May', 'The bride kept the ring, and gave back the stone'],
    },
    {
      at: [845, 310],
      says: ['A new tunnel, and it isn’t for opal', 'Something very big came through here this week'],
    },
  ],
};
// the Pilbara. at: the middle of the pit, `wide` metres to each side, `floor` its height, in so many `steps`. ore: heaps,
// as x, z, radius and height. gorge: x, z and how high its floor is, all the way along. oven: the share of the usual
// cooling at the bottom of the pit. trucks: how many, their speed, what they do to each leg of whoever is in the way,
// how long they wait at each end, and their speed once nobody steers. hut: x and z of the one that steers them, and
// what it takes. blast: seconds between them, the warning, metres, damage, and how many rocks stay about. rail: where
// the ore train stands
const PIT = {
  at: [470, -330],
  wide: [500, 400],
  floor: 6,
  steps: 4,
  ore: [
    [-420, -470, 95, 34],
    [-440, -260, 80, 28],
    [-250, -560, 85, 30],
    [-1130, -60, 120, 40],
    [1240, 260, 150, 44],
    [900, 420, 110, 30],
  ],
  gorge: [
    [-1240, 330, 90],
    [-860, 560, 34],
    [-600, 720, 5],
    [-420, 800, 2],
    [-120, 980, 2],
    [200, 1080, 2],
    [440, 1040, 5],
    [700, 980, 34],
    [1080, 960, 90],
  ],
  oven: 0.62,
  trucks: { n: 6, v: 11, ram: 40, wait: 5, wild: 21 },
  hut: { at: [-90, -190], hp: 90 },
  blast: { every: [70, 130], warn: 12, reach: 34, dmg: 26, rocks: 12 },
  rail: -640,
  // rocks at the foot of the steps
  rubble: 46,
};
// the Nullarbor. cliff: how far south the land goes. holes: sinkholes, each x, z, radius and depth. dunes: x, z and
// radius. road and rail: how far south each runs, dead straight from side to side. blows: holes that breathe cool air,
// `reach` metres round each, where a mech cools `cool` times as fast. junk: what fell from the sky. station: the old
// telegraph station, half under the sand. whales: x and metres out from the cliffs. brink: metres from the edge at
// which you are warned, and `keep` at which everybody else stops
const PLAIN = {
  cliff: 900,
  holes: [
    [-190, 250, 75, 15],
    [330, 210, 62, 13],
    [-540, 270, 95, 18],
    [640, -190, 110, 20],
    [60, -270, 80, 16],
    [-760, -330, 120, 21],
    [980, 260, 85, 16],
    [360, -760, 100, 18],
    [-1050, 260, 90, 17],
    [-120, 690, 70, 14],
  ],
  dunes: [
    [760, 660, 132],
    [880, 740, 112],
    [650, 740, 95],
    [990, 640, 100],
  ],
  road: 430,
  rail: 60,
  blows: [
    [-60, 130],
    [470, 60],
    [-380, 640],
    [240, -420],
    [-640, -90],
    [860, 80],
  ],
  reach: 17,
  cool: 2.6,
  junk: [-330, -170],
  station: [770, 650],
  whales: [
    [-420, 190],
    [120, 260],
    [240, 330],
    [700, 210],
  ],
  brink: 45,
  keep: 14,
  // the goods train: how many wagons, metres a second, and what it does to each leg of whoever is in the way
  cars: 13,
  goods: 13,
  // seconds until Harbour Control finds something to do
  bored: 25,
  ram: 45,
};
// the Rust yards. Most rows start with x and z of the middle. flat: metres from the middle of the map that are level.
// heaps: spoil, with how wide and how high. tracks: x of each railway line, all of which run north and south.
// sidings: z, and x from and to. halls: length, width, height, 1 if it runs north and south, 1 if a siding runs in.
// bays: rows of cradles in the open, with length and width. aprons: concrete. gantries: span, height, 1 if turned,
// and 1 if something hangs from it. jibs: height, reach, which way, 1 if broken. trains: which track, z of the first
// wagon, and the wagons, - being a gap. giants: which mech, how many times life size, and what it lacks. chimneys and
// coolers: height, and radius at the foot. pipes: from x, z to x, z. litter: how many piles of scrap, crates and stray
// wagons. holes: the share of roof that has fallen in. grain: metres, the smallest edge that is still drawn on a wreck
const YARDS = {
  grain: 0.4,
  flat: 1350,
  heaps: [
    [-800, 1400, 170, 36],
    [-1370, 960, 130, 28],
    [1420, 760, 180, 40],
    [1330, -980, 160, 34],
    [-1560, -160, 190, 42],
    [620, 1560, 140, 28],
    [-640, -1560, 170, 34],
    [-1750, 760, 210, 48],
    [1700, 120, 170, 38],
  ],
  tracks: [330, 343, 356, 369, 382, -1110],
  sidings: [
    [440, 70, 330],
    [-20, 70, 330],
    [820, 382, 740],
    [980, 382, 740],
    [-1150, -60, 330],
  ],
  halls: [
    // both sides of the avenue you start on
    [-180, 450, 180, 96, 46],
    [-180, 290, 180, 96, 40],
    [-180, -40, 180, 100, 50],
    [180, 440, 180, 96, 44, 0, 1],
    [180, 130, 180, 96, 40],
    [180, -20, 180, 100, 48, 0, 1],
    // the great hall
    [-960, -560, 330, 176, 88, 1],
    [-520, -720, 200, 100, 46, 1],
    // east of the railway
    [560, 330, 190, 96, 42, 1],
    [700, 330, 190, 90, 38, 1],
    [600, 820, 200, 90, 40, 0, 1],
    [600, 980, 200, 90, 40, 0, 1],
    [600, -420, 190, 100, 48],
    // north
    [120, -1150, 200, 100, 44, 0, 1],
    [-180, -1330, 190, 96, 40],
    // over the water, and out west
    [1330, -160, 220, 110, 52],
    [1330, 150, 200, 100, 42],
    [-1330, 420, 220, 110, 50, 1],
    [-1420, -900, 200, 100, 44],
    [80, 1480, 200, 96, 40],
    [-560, 860, 200, 96, 42],
    [-760, -1080, 210, 100, 46],
    [620, 1290, 200, 96, 42, 1],
    [1360, 440, 200, 100, 44, 1],
    [720, -1180, 210, 100, 46],
    [-1500, 60, 200, 96, 40],
    [-1360, 1330, 200, 96, 40, 1],
    [1540, -640, 200, 100, 46, 1],
    [-420, 1640, 200, 96, 40],
    [-900, -1660, 200, 96, 44, 1],
  ],
  bays: [
    [-180, 130, 180, 84],
    [180, 286, 180, 84],
    [180, -170, 180, 84],
    [-420, 200, 60, 90],
    [620, 60, 200, 90],
    [-860, 640, 240, 90],
  ],
  aprons: [
    [0, 130, 120, 1080],
    [-640, 200, 250, 560],
    [850, 130, 150, 900],
    [-700, -560, 160, 420],
    [620, -720, 330, 330],
  ],
  gantries: [
    [0, 40, 136, 84],
    [0, 350, 136, 72],
    [-640, 60, 170, 104, 0, 1],
    [-640, 340, 170, 96, 0, 1],
    [860, 330, 120, 62, 1],
    [356, -560, 96, 58],
    [356, 640, 96, 58],
  ],
  jibs: [
    [905, -260, 62, 78, 0.3],
    [905, -60, 70, 84, 2.7],
    [905, 520, 66, 80, -0.5],
    [905, 700, 58, 74, 1.9, 1],
    [-470, 480, 72, 84, 2.4],
    [-820, 200, 78, 90, 0.2],
    [-700, -420, 74, 86, 1.2],
    [-900, 960, 60, 76, 0.7, 1],
    [1130, 360, 64, 80, 2.9],
    [-330, -1000, 60, 74, 0.9, 1],
    [500, -1050, 66, 80, 2.2],
  ],
  trains: [
    [0, -330, 'loco box box flat - open open'],
    [0, 250, 'flat flat box - tank tank loco'],
    [1, -900, 'loco loco open open open open box'],
    [2, 40, 'loco tank tank tank - - box box flat'],
    [2, 900, 'open open flat loco'],
    [3, -520, 'box flat flat - box open'],
    [4, 180, 'loco flat open open box - box'],
    [4, 1130, 'tank tank box loco'],
    [1, 1350, 'loco box flat flat open'],
    [3, -1500, 'loco box box tank tank open flat'],
    [5, -500, 'loco loco flat flat flat - box box'],
    [5, 180, 'open open tank tank - open loco'],
    [5, 900, 'box box flat'],
  ],
  giants: [
    [-640, 60, 'cassowary', 3.6, ['LA', 'HD', 'RT']],
    [-640, 340, 'saltie', 3.4, ['RA']],
    [-960, -480, 'pelican', 3.6, ['HD', 'RA']],
    [-960, -640, 'goanna', 3.8, ['top']],
  ],
  chimneys: [
    [470, -640, 120, 8],
    [500, -700, 104, 7],
    [470, -760, 132, 9],
    [-330, -300, 92, 7],
    [1440, -300, 110, 8],
  ],
  coolers: [
    [640, -640, 92, 42],
    [700, -800, 100, 46],
  ],
  pipes: [
    [500, -560, 760, -250],
    [-420, -420, -420, 60],
    [-1180, -300, -1180, 260],
  ],
  litter: 260,
  holes: 0.2,
};
// broken ground. lines: trenches across it, as z, and which side they face. belts: mines, from one z to another, as
// many as `n`, with ways through at the `gaps`, `lane` metres wide. ridge: where it climbs to the enemy's guns, and how
// high. scars: craters that were there before you came
const FRONT = {
  wide: [-900, 800],
  lines: [
    [790, 1],
    [430, -1],
    [60, -1],
  ],
  belts: [
    { z: [520, 640], n: 78, gaps: [-610, -90, 420] },
    { z: [150, 270], n: 78, gaps: [-330, 120, 600] },
  ],
  lane: 46,
  ridge: { from: -330, to: -500, high: 44 },
  scars: 44,
};
// a mine. near: metres at which it feels your feet. legs and rest: damage to each leg and to the rest of you. reach: of
// the blast. Another blast sets it off at half that blast's reach. show: how far off your map knows of it, and `scanner` with one
// fitted. warn: how close one must be before you are told
const MINE = {
  near: 5.2,
  size: 1.9,
  reach: 13,
  legs: 26,
  rest: 9,
  show: 150,
  scanner: 320,
  warn: 45,
  again: 25,
};
// the enemy's great guns, and what falls out of the sky. hp: about what a 40 t mech of theirs takes. every: seconds
// between shots from one gun, give or take a third. fly: seconds a shell is in the air, and `warn` how many of them
// you can see where it will land. least: closer than this a gun can't hit you. stray: metres it misses by, and `wild`
// the share of shells meant for nobody. lead: how much of your walk it reckons with. reach, dmg, walls, trees and heat:
// the blast, worst in the middle. quake: how hard the ground shakes there, metres in which that fades, and the least
// of it within `felt` metres
const SHELL = {
  hp: 130,
  each: 0.3,
  every: 15,
  first: 14,
  fly: 5,
  warn: 4,
  least: 120,
  stray: 34,
  wild: 0.3,
  lead: 0.8,
  size: 4.2,
  reach: 30,
  dmg: 58,
  walls: 160,
  trees: 90,
  heat: 14,
  quake: { most: 2.2, fade: 110, least: 0.16, felt: 700, last: 1.5 },
};
// through the wire. targets: what to destroy, and about where. guns: up on the ridge. ring: mines round each gun, and
// how far out. clock: seconds until their reserves come, a group every `every` seconds while there are fewer than
// `most` of them about. out: the way home, `zone` metres across the middle to its edge, `hold` seconds until the ramp
// is up. pickets: in their trenches. guards: beside each target, then each gun. spare: who comes when the clock runs out
const BREACH = {
  targets: [
    ['mast', -430, -40],
    ['dump', 10, -190],
    ['post', 420, 20],
  ],
  hp: { mast: 90, dump: 90, post: 190 },
  guns: [
    [-420, -600],
    [20, -660],
    [440, -580],
  ],
  ring: { n: 9, from: 46, to: 80 },
  clock: 300,
  every: 38,
  most: 5,
  out: [-50, -900],
  zone: 24,
  hold: 12,
  near: 40,
  pickets: [['magpie'], ['dingo']],
  guards: [['goanna'], ['magpie'], ['dingo'], ['magpie'], ['dingo'], ['magpie']],
  spare: [
    ['dingo', 'magpie'],
    ['goanna', 'dingo'],
    ['koala', 'magpie'],
  ],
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
      call: 'Wave three. A Koala and two Magpies. Keep yer distance.',
      f: ['koala', 'magpie', 'magpie'],
    },
    {
      call: 'Wave three. A Redback and two Dingoes. Dinnae trust yer map.',
      f: ['redback', 'dingo', 'dingo'],
    },
    {
      call: "Wave three. A Wolf Spider and two Geckos, stolen ones. Mind the spider's hook.",
      f: ['wolfspiderR', 'geckoR', 'geckoR'],
    },
  ],
  [
    {
      call: "Wave four. There's a Cassowary coming. Big ugly brute. Get in close and finish it.",
      f: ['cassowary', 'magpie', 'magpie'],
    },
    {
      call: 'Wave four. A Koala, a Kookaburra and a Dingo. Take them one at a time.',
      f: ['koala', 'kookaburra', 'dingo'],
    },
    {
      call: 'Wave four. A Kangaroo and two Geckos. Look up, lad, it jumps.',
      f: ['kangarooR', 'geckoR', 'geckoR'],
    },
    {
      call: 'Wave four. A Pelican, a Goanna and a Dingo. The Pelican mends the others, so take it first.',
      f: ['pelicanR', 'goanna', 'dingo'],
    },
  ],
  [
    {
      call: 'Last wave. Two Cassowaries and a Goanna. This is it, lad.',
      f: ['cassowary', 'cassowary', 'goanna'],
    },
    {
      call: 'Last wave. A Cassowary, a Koala and a Kookaburra. This is it, lad.',
      f: ['cassowary', 'koala', 'kookaburra'],
    },
    {
      call: 'Last wave. A Cassowary, a Goanna and a Redback. This is it, lad.',
      f: ['cassowary', 'goanna', 'redback'],
    },
    {
      call: 'Last wave. A Great White, a Pelican and a Dingo. This is it, lad.',
      f: ['greatwhiteR', 'pelicanR', 'dingo'],
    },
    {
      call: "Last wave. A Black Rock and two Dingoes. If it crouches doon, lad, don't be in front of it.",
      f: ['blackrockR', 'dingo', 'dingo'],
    },
  ],
];
// each wave picks a direction. How far away they start, how wide they spread (radians), how far
// inside the edge of the map they stay, and from which wave, and how often, they split and come from two sides
const ATTACK = { near: 420, far: 560, spread: 0.32, margin: 150, splitFrom: 3, split: 0.45 };
// what a wave has in mind: see tactics.js. odds: how often each plan is picked, where it is possible, and again: how
// much less often straight after the last time. said: what Harbour Control makes of it. Distances in metres, times in
// seconds. every: between two looks at how it is going
const TACTICS = {
  every: 0.4,
  again: 0.15,
  // metres up at which somebody could be seen over a hill
  tall: 14,
  odds: { front: 1.2, pincer: 1.4, line: 1.4, dig: 0.8, ambush: 1.3, bait: 1.1, raid: 1.2 },
  said: {
    line: "They've got long guns up on the high ground. Go and get them, or find some cover.",
    dig: "They've dug in, and they're waiting for ye. Take yer time, lad.",
    ambush: "I've lost them. They're hiding close by. Watch the corners.",
    bait: "There's one on its own, right oot in the open. That looks too easy.",
    raid: "Quick ones. They'll hit ye and run, and then come back for more.",
  },
  // side by side: how wide, in radians to each side, and how near they are when each may do as it likes
  front: { wide: 0.42, near: 190 },
  // where both halves wait for each other, and for how long at most
  pincer: { wait: 300, most: 26 },
  // long guns: how far from you, how far apart, and how far the others stand in front of them. reach: what counts as a
  // long gun. least: how far they have to see for it
  line: { far: [330, 420], apart: 55, ahead: 55, reach: 260, least: 330 },
  dig: { far: [340, 440], ring: 48 },
  // those who hold a place come out when you are this near, when they are shot at for so long by somebody they can't see,
  // or when nobody has come for `most`
  hold: { near: 130, sore: 5, most: 70 },
  // how far off they hide, how far apart, and what brings them out: how near you come, or see one of them
  ambush: { near: 210, far: 360, apart: 70, spring: 120, seen: 150, most: 45 },
  // the light one stands at `stand` and runs home when you come nearer than `run` or hit it, for `calm` after the last
  // time. The others are at least so many tonnes heavier
  bait: {
    lighter: 15,
    start: 330,
    stand: 230,
    run: 190,
    calm: 5,
    far: [430, 520],
    apart: 45,
    spring: 170,
    seen: 200,
    most: 60,
  },
  // so quick at least, shooting for `strike`, then `off` metres away and `round` radians further on, so many times
  raid: { quick: 23, strike: 9, off: 340, round: 1.3, most: 16, times: 4 },
};
// after the last wave they come round again, a little harder each time
const ENDLESS = {
  armour: 0.08,
  wavesPerMech: 2,
  maxExtra: 3,
  extra: ['magpie', 'goanna', 'dingo', 'kookaburra', 'redback'],
};
/* ---------- missions in the harbour ---------- */
// keep something standing, the bridge or a town. least: the share of its pieces that must stay up. share: how many of
// each wave shoot at it rather than you. crowd: how much a squad's extra enemies leave it alone. dmg: how much harder their guns are on it than on a mech. start: where you begin
const GUARD = {
  least: 0.6,
  // what the houses of the town you are guarding take, all of them together, and the most for one
  whole: 7200,
  house: 1800,
  // metres from the middle of a town to the last house that belongs to it
  wide: 240,
  share: 0.5,
  crowd: 0.6,
  dmg: 3,
  // the bridge: seconds to watch it come down when it is lost, where you begin, and its own waves
  watch: 8,
  start: [-480, -216, -0.3],
  waves: [
    [
      { call: 'Wave one. Two Magpies. Easy pickings.', f: ['magpie', 'magpie'] },
      { call: 'Wave one. Two Dingoes. Quick wee beggars.', f: ['dingo', 'dingo'] },
    ],
    [
      {
        call: 'Wave two. One Goanna and two Magpies. Watch for missiles.',
        f: ['goanna', 'magpie', 'magpie'],
      },
    ],
    [
      {
        call: 'Wave three. A Koala and two Magpies. Keep yer distance.',
        f: ['koala', 'magpie', 'magpie'],
      },
      { call: 'Wave three. Two Goannas and a Magpie. Watch yersel.', f: ['goanna', 'goanna', 'magpie'] },
    ],
    [
      {
        call: "Wave four. There's a Cassowary coming. Big ugly brute. Get in close and finish it.",
        f: ['cassowary', 'magpie', 'magpie'],
      },
    ],
  ],
  town: [
    [{ f: ['magpie', 'dingo'] }, { f: ['dingo', 'dingo'] }],
    [{ f: ['goanna', 'magpie', 'dingo'] }],
    [
      { f: ['kookaburra', 'dingo', 'dingo'] },
      { f: ['koala', 'magpie', 'magpie'] },
      { f: ['redback', 'goanna', 'magpie'] },
    ],
    [{ f: ['cassowary', 'dingo', 'magpie'] }],
  ],
};
// escort the ferries. hp: each hull, and `each` the share of the squad's strength added to it. lead and gap: metres along the way the first one starts, and between them. wait:
// they stop when you are further off than this. need: how many must get through. when: share of the way at which each
// group is sent, `ahead` metres in front of the first ferry and `wide` to its sides. sink: seconds to go under
const CONVOY = {
  hp: 420,
  each: 0.85,
  speed: 7,
  lead: 230,
  gap: 72,
  wait: 280,
  need: 2,
  start: [-82, 76, 1.08],
  way: [
    [-345, 371],
    [-316, 173],
    [-263, -20],
    [-142, -172],
    [48, -235],
    [336, -318],
    [630, -374],
    [930, -386],
  ],
  groups: [
    ['magpie', 'dingo'],
    ['goanna', 'magpie'],
    ['kookaburra', 'dingo', 'magpie'],
    ['cassowary', 'goanna'],
  ],
  when: [0.22, 0.4, 0.58, 0.76],
  ahead: 270,
  wide: 90,
  sink: 9,
};
// search for somebody. reach: how close you must come to each place, on foot. first and more: metres to the first place
// from where you start, and further for each one after it. groups: who waits near each, `near` metres from it
const SEARCH = {
  reach: 30,
  first: 260,
  more: 90,
  near: 190,
  groups: [
    ['dingo', 'magpie'],
    ['goanna', 'dingo', 'magpie'],
    ['cassowary', 'kookaburra'],
  ],
};
/* ---------- the campaign ---------- */
// stop the trucks. trucks: how many, and `need` how many must not get away. hp: each, and `each` the share of the
// squad's strength added to it. speed: metres a second, and `run` once they are shot at. The road passes `near` metres
// from where you start: they come from `before` metres down it, and are gone `after` metres past it. gap: between them.
// escort: who walks beside them. more: who comes when they call for help, and after how many seconds
const TRUCKS = {
  trucks: 5,
  need: 3,
  hp: 110,
  each: 0.3,
  speed: 6.5,
  run: 8.5,
  gap: 40,
  near: 170,
  before: 620,
  after: 850,
  escort: ['magpie', 'dingo', 'dingo'],
  more: ['dingo', 'kookaburra'],
  call: 12,
};
// stop the armoured train, on the Nullarbor only. hp: the engine's, and `van` that of each wagon, and `each` the share of
// the squad's strength added to both. vans: from the front, a turret as on FORT's walls, or mechs that get out. gun: the turrets' share of their usual armour. plate: the
// share of a shot that gets through to the engine while it pulls anything. It crosses the map `passes` times, from
// `from` metres out, and waits before it comes back. speed: metres a second with everything on, and `light` with
// nothing. crew: who gets out of the troop wagons, for each pass, `drop` metres from you
const RAILS = {
  hp: 1500,
  van: 300,
  each: 0.4,
  vans: ['gun', '', 'rack', 'beam', ''],
  gun: 1.2,
  plate: 0.15,
  passes: 4,
  from: 1500,
  wait: 9,
  speed: 13,
  light: 21,
  gap: 20,
  drop: 380,
  crew: [
    ['dingo', 'magpie'],
    ['goanna', 'dingo'],
    ['kookaburra', 'dingo'],
    ['goanna', 'koala'],
  ],
};
// put out the lights, always at night. hp: of each lamp. wide: metres from the middle of the camp to each, and `near`
// it stand its guards. shine: metres from a lamp at which you are in its light, and
// `pool` how far of that you can see is lit. lit and dark: what that does to how far the guards
// see you. nerve: seconds they must see you before they raise the alarm. more: who comes then, a group for each lamp
// still lit. away: metres from the camp at which you are gone
// what the story puts into a fight. tank: the one on the slip, metres from where you begin, and what it takes. crate:
// what the last dry crate takes. hall: where Tallwood's stands, from the middle of the village. boats: how many come in
// from the heads, from where and to where. gate: where the slip's stands
// seconds until the next lot comes to stand beside a giant, when a story sends them one after the other
const ESCORT = 30;
// films, in metres and seconds. from, stop: where your mech comes from and how close it gets. pace: m/s. before, after:
// the quiet round a line. read, letter: how long a line stays. lift: how much of
// the fog has gone by the last shot. engine: how loud your engine is.
// clear: how far trees keep from the camera. usual: how far up the head of a mech is that fits the shots as they are
const FILM = {
  from: 74,
  stop: 15,
  pace: 5.5,
  before: 0.5,
  after: 0.7,
  read: 1.1,
  letter: 0.045,
  engine: 0.3,
  clear: 14,
  usual: 9.2,
  lift: 14,
};
const PROPS = {
  tank: { at: [70, 190], hp: 230 },
  crate: 420,
  hall: { at: [142, 43] },
  boats: { n: 34, from: [1150, -420], to: [430, -60] },
  gate: [-60, 260],
};
// the raid on Tallwood. lamps: where the first two stand, from the middle of the village; the third is over the door of
// the hall. post: how far from one its guards wait. blind: how much worse they shoot than anybody. sight and near: how
// close to the hall you are when they notice you, and seconds until they say so. door and stand: how near the door, and
// for how long, before it is clear that you won't. gap: seconds between those who come to finish it. hall: what it takes
const RAID = {
  lamps: [
    [-190, 60],
    [-20, 170],
  ],
  hp: 110,
  post: 34,
  blind: 2.4,
  sight: 170,
  near: 7,
  door: 17,
  stand: 2.5,
  gap: 9,
  hall: 1500,
  share: 0.5,
  far: 330,
  last: 7,
};
// the ten pumps in the Red centre. at: where they stand. need: how many make any answer possible at all. gone: how many
// are dead already when the caves went wrong. hp: what each takes, and `calm` how much more when somebody tells you how
// to stand near one. slam and up: what the digger does to those within so many metres when it lands, and when it comes
// up. Its claws and tusks do to them what they do to a wall. late: when somebody comes in person
const PUMPS = {
  at: [
    [40, 330],
    [130, 370],
    [230, 350],
    [320, 390],
    [10, 440],
    [110, 480],
    [220, 460],
    [330, 500],
    [60, 570],
    [200, 580],
  ],
  // where the digger stands when you come
  den: [170, 425],
  need: 6,
  gone: 2,
  hp: 340,
  calm: 1.35,
  slam: [30, 230],
  up: [28, 300],
  // seconds until the first of those with a chair, or without one, turns up, and between one and the next
  first: 28,
  every: 34,
  foes: 65,
  late: 200,
};
const LAMPS = {
  hp: 110,
  wide: 120,
  near: 38,
  shine: 130,
  pool: 95,
  lit: 1.15,
  dark: 0.45,
  nerve: 5,
  guards: [['dingo', 'magpie'], ['goanna'], ['dingo']],
  more: [['dingo'], ['goanna'], ['magpie']],
  away: 330,
};
// steal the plans. masts stand `wide` metres from the middle of the camp, and `need` copies are enough. reach: metres to
// be within, for `copy` seconds. guards wait `off` metres from a mast, and rounds go from mast to mast: `there` is near
// enough to one, and they `wait` that many seconds. dark: how far they see, as a share, until the alarm. nerve: seconds
// of being seen before they raise it. wipe: seconds between masts wiped after that, with `more` of them each time. The
// flag is `out` metres off, `aside` radians round from where you began, and at least `away` from you, with a ring of
// `zone` and a ramp in `hold`
const PLANS = {
  masts: 3,
  need: 2,
  hp: 90,
  wide: 260,
  reach: 32,
  copy: 12,
  off: 95,
  there: 55,
  wait: 7,
  dark: 0.42,
  nerve: 4,
  wipe: 50,
  guards: [['dingo'], ['goanna'], ['magpie']],
  rounds: [['magpie'], ['dingo']],
  more: [['dingo', 'magpie'], ['goanna', 'dingo'], ['koala']],
  out: 620,
  aside: 1.7,
  away: 350,
  zone: 24,
  hold: 10,
};
// get out alive. far: metres to go. zone: how close to the flag, and `hold` the seconds until the ramp is up. first:
// seconds until they come, and `every` so many more after that, up to `most` at once. near: metres behind you.
// ahead: who waits half-way. The last group goes on coming
const RETREAT = {
  far: 880,
  zone: 24,
  hold: 20,
  first: 7,
  every: 38,
  most: 5,
  near: 330,
  groups: [
    ['magpie', 'dingo'],
    ['goanna', 'dingo'],
    ['koala', 'magpie'],
    ['cassowary', 'dingo'],
  ],
  ahead: ['magpie', 'dingo'],
};
// Nan's first lesson. walk: metres. turn: how far to look round, in radians. hot and cold: heat to reach, and to get
// back down to. A step stays for `least` seconds and is given up on after `most`. talk: how long the last word stays
const LESSON = { walk: 25, turn: 0.7, hot: 40, cold: 18, least: 4, most: 45, pause: 0.8, talk: 8 };
// how hard it is. armour and dmg: the enemy's, and miss: how far their shots stray, all as shares of the usual.
// For the campaign: repair, what mending costs, and hurt, how likely your pilots are to be hurt or worse,
// and second, how much more a job takes that you send others to
const LEVEL = {
  easy: {
    n: 'Easy',
    d: 'The enemy is thinner, hits softer and misses more.',
    armour: 0.75,
    dmg: 0.62,
    miss: 1.3,
    repair: 0.7,
    hurt: 0.5,
    second: 0.85,
  },
  normal: {
    n: 'Normal',
    d: 'As it was meant to be.',
    armour: 1,
    dmg: 1,
    miss: 1,
    repair: 1,
    hurt: 1,
    second: 1,
  },
  hard: {
    n: 'Hard',
    d: 'The enemy is thicker, hits harder and shoots straighter.',
    armour: 1.25,
    dmg: 1.3,
    miss: 0.8,
    repair: 1.2,
    hurt: 1.4,
    second: 1.15,
  },
};
// a mech in pieces. price: a whole empty frame, for each tonne, and `made` how much dearer a missing piece is when Dot has
// to make it. parts: share of the price, and the sections
const FRAME = {
  price: 5,
  parts: {
    core: { n: 'core and head', k: 0.4, in: ['CT'] },
    torsos: { n: 'side torsos', k: 0.2, in: ['LT', 'RT'] },
    arms: { n: 'arms', k: 0.18, in: ['LA', 'RA'] },
    legs: { n: 'legs', k: 0.22, in: ['LL', 'RL'] },
  },
};
// what mechs are called by weight, lightest first. to: the most tonnes, and the last one has no end
const CLASSES = [
  { n: 'Feather', to: 30, d: 'to 30 t' },
  { n: 'Light', to: 45, d: '31–45 t' },
  { n: 'Medium', to: 79, d: '46–79 t' },
  { n: 'Heavy', to: Infinity, d: '80+ t' },
];
// all money is in thousands of dollars.
const COMPANY = {
  // places no job is at: under the great guns whole squads were lost, and Holsworthy is for practice
  never: ['front', 'range'],
  money: 220,
  // for each day that passes: the slip and the ship, and each pilot. The rest of the island is in LAND
  bank: 1,
  wage: 2,
  // mending: a point of armour, a section that is gone, and a mech that was knocked out, by weight. heavy: how much more
  // all of that is for a heavy one, see `heavy`. tonnes: what the workshop gets through in a day, so a light mech is
  // mended at once, and a wreck counts for this much more of itself
  repair: { armour: 0.14, section: 28, wreck: 1.6, heavy: 0.5, tonnes: 20, lost: 0.35 },
  // parts: a flat price and so much a tonne. w: weapons, e: engines, m: extras, c: countermeasures
  price: { w: [16, 11], e: [18, 9], m: [10, 9], c: [6, 12] },
  // a mech with its standard fit, by weight. What you get when you sell, and how far prices in the yard wander
  mech: 8.5,
  // above so many tonnes every tonne is dearer, and how steeply that grows
  heavy: { from: 50, k: 0.8 },
  sell: 0.5,
  haggle: 0.18,
  // what the chandler sells. days: until it is all different. guns: kinds of weapon. share: of the engines, of the
  // extras and of the countermeasures there are. jets: kinds of jump jets. rare: the chance that one rare gun is among it
  // lots: how many of one thing, the fewest and the most, for what is worth up to so much. Better things are scarcer
  shop: {
    days: 4,
    guns: 3,
    jets: 2,
    share: 0.2,
    rare: 0.02,
    lots: [
      [50, 3, 5],
      [90, 2, 3],
      [140, 1, 2],
      [Infinity, 1, 1],
    ],
  },
  // mechs for sale at any time, and days until there are others
  yard: { n: 3, days: 6 },
  // after a win: how many things are worth taking from the wrecks, how many of those are pieces of mechs, how many you
  // can carry, and scrap by weight for each wreck. engine and extra: chance that a wreck still has one. core: chance
  // that the middle of a mech can be used, when it wasn't finished off with a shot to the head
  salvage: { most: 10, frames: 4, picks: 3, scrap: 0.2, engine: 0.5, extra: 0.6, core: 0.3 },
  // odd jobs on the board each day, beside the easy one
  board: 3,
  // a lost mission still pays this share, and each ferry that gets through is worth this much
  half: 0.3,
  ferry: 25,
};
// who hires you for odd jobs. Each has one score, from -10 to 10. steps: the scores at which they stop despising you, stop
// disliking you, begin to like you and trust you. For each of the five: `pay`, a share of the usual, and `cut`, a share
// of the price of what they sell. won, lost: what a job does to the client's score, and rival to the score of the one they
// can't stand. sorry: the score after a payment of `cost`, and `peace` what a peace job adds. ambush: the chance that a
// faction that despises you sends somebody to a fight. mech: the price of their own mech, beside others of its weight, and
// the score it takes. at: when their pilot turns up, as a wave or a group
const FACTION = {
  most: 10,
  steps: [-5, -1, 3, 7],
  pay: [1, 0.9, 1, 1.1, 1.2],
  cut: [1.25, 1.1, 1, 0.93, 0.85],
  won: 2,
  lost: -1,
  rival: -1,
  sorry: { cost: 150, to: -5 },
  peace: 4,
  ambush: 0.5,
  at: 2,
  mech: { k: 1.35, from: 10 },
};
// headquarters and the airship. cost, days: of the first and the second step, and one thing is built at a time.
// k: what each step does, beginning with none. What that is, room by room:
//   shop     share of what repairs cost
//   hall     more places at the academy, and that many days less for a lesson
//   bunks    more pilots
//   ward     days that rest takes. Bruises heal as many days sooner as there are steps
//   radio    more odd jobs a day
//   lab      share of what a prototype costs, and as many days less as there are steps
//   store    what a part or a mech brings when you sell it, and as many more kinds of gun for sale as there are steps
// and of the airship:
//   engine   jobs of so many days and more take a day less
//   hoist    seconds until you are up, and metres to the flag when you call a fight off
//   bay      share of the damage that is mended on the way home, but for what is gone altogether
//   hold     more things carried home from the wrecks
//   berth    share of the usual chance that a pilot who was shot down dies or is badly hurt
//   lift     tonnes it can carry into a fight: your mech and those of the squad, all told
const HOME = {
  rooms: {
    shop: { cost: [110, 210], days: [4, 6], k: [1, 0.9, 0.8] },
    hall: { cost: [80, 160], days: [3, 5], k: [0, 1, 2] },
    bunks: { cost: [70, 140], days: [3, 5], k: [0, 2, 5] },
    ward: { cost: [80, 160], days: [3, 5], k: [15, 11, 7] },
    radio: { cost: [60, 120], days: [2, 4], k: [0, 1, 2] },
    lab: { cost: [90, 170], days: [4, 6], k: [1, 0.85, 0.7], from: 'priya' },
    store: { cost: [90, 180], days: [3, 5], k: [0.5, 0.56, 0.62] },
  },
  ship: {
    engine: { cost: [320, 700], days: [4, 6], k: [99, 4, 2] },
    hoist: {
      cost: [180, 400],
      days: [3, 4],
      k: [
        [8, 420],
        [5, 340],
        [3, 260],
      ],
    },
    bay: { cost: [300, 640], days: [4, 6], k: [0, 0.15, 0.3] },
    hold: { cost: [220, 480], days: [3, 5], k: [0, 1, 2] },
    berth: { cost: [240, 520], days: [3, 5], k: [1, 0.75, 0.5] },
    lift: { cost: [350, 750], days: [4, 6], k: [170, 240, 320] },
  },
  // for pilots with time off, once the whole island is yours: fights more that somebody back from leave stays calm, experience
  // they bring home, days fewer that somebody sulks, and days fewer in bed
  fun: {
    rods: { cost: [60], days: [2], k: [0, 2] },
    boats: { cost: [120], days: [4], k: [0, 20] },
    swim: { cost: [50], days: [2], k: [0, 11] },
    gym: { cost: [100], days: [3], k: [0, 2] },
  },
  // a job where the airship already is takes this many days less
  near: 1,
};
// Cockatoo Island, a piece at a time (land.js). cost: to buy it. rent: for a day until then, and keep: for a day after. rooms:
// what stands there, which can only be built up on your own ground. grace: days you can owe more than you have before the
// bank takes a piece, and back: the share of its price it counts for. fun: what can be built once all of it is yours, see HOME
const LAND = {
  pieces: {
    cliff: { cost: 200, rent: 2, keep: 1, rooms: ['hall', 'ward', 'bunks', 'radio'] },
    yard: { cost: 350, rent: 1, keep: 0.5, rooms: ['shop'] },
    east: { cost: 400, rent: 1, keep: 0.5, rooms: ['store'] },
    tunnels: { cost: 450, rent: 1, keep: 0.5, rooms: ['lab'] },
    north: { cost: 500, rent: 1, keep: 0.5, rooms: [] },
  },
  fun: ['rods', 'boats', 'swim', 'gym'],
  grace: 7,
  back: 0.6,
};
// Cockatoo Island at headquarters, in metres from its middle, east and north. K: how large it is drawn. TOP, CLIFFTOP: how
// high the shore and the cliff are. The rest is said beside each
const ISLE = {
  COAST: [
    [-284, -107],
    [-280, -112],
    [-256, -109],
    [-260, -83],
    [-254, -82],
    [-251, -108],
    [-86, -83],
    [-41, -89],
    [-40, -99],
    [-81, -116],
    [-257, -135],
    [-269, -139],
    [-269, -145],
    [-241, -155],
    [-244, -162],
    [-99, -210],
    [-95, -198],
    [-82, -208],
    [-80, -203],
    [-71, -206],
    [-57, -183],
    [-48, -183],
    [-49, -191],
    [-45, -186],
    [-39, -186],
    [-39, -192],
    [-14, -193],
    [-14, -181],
    [6, -185],
    [9, -142],
    [41, -144],
    [38, -214],
    [49, -203],
    [49, -210],
    [60, -210],
    [60, -205],
    [64, -224],
    [73, -227],
    [121, -221],
    [138, -208],
    [132, -204],
    [135, -187],
    [160, -197],
    [158, -184],
    [151, -182],
    [149, -165],
    [154, -167],
    [154, -156],
    [134, -148],
    [132, -152],
    [47, -118],
    [7, -96],
    [8, -86],
    [61, -96],
    [181, -147],
    [199, -146],
    [228, -158],
    [288, -115],
    [292, -124],
    [298, -121],
    [219, 42],
    [210, 38],
    [155, 161],
    [157, 170],
    [100, 196],
    [74, 189],
    [63, 193],
    [52, 208],
    [-29, 163],
    [-41, 168],
    [-125, 150],
    [-188, 119],
    [-246, 102],
    [-262, 64],
    [-266, 27],
    [-260, 22],
    [-244, 30],
    [-235, 15],
    [-263, -1],
    [-265, -9],
    [-261, -15],
    [-215, 12],
    [-204, -6],
    [-250, -34],
    [-255, -69],
    [-273, -74],
  ],
  CLIFF: [
    [-121, 26],
    [-158, -10],
    [-206, -36],
    [-202, -81],
    [-211, -84],
    [-209, -94],
    [-39, -74],
    [23, -80],
    [31, -70],
    [28, -59],
    [103, -32],
    [115, -18],
    [68, 108],
    [42, 116],
    [-36, 73],
    [-32, 65],
    [-106, 27],
  ],
  K: 0.55,
  TOP: 3,
  CLIFFTOP: 13,
  GRASS: [
    [-262, 88],
    [-235, 105],
    [-140, 138],
    [-40, 152],
    [45, 192],
    [85, 176],
    [140, 158],
    [196, 48],
    [168, 12],
    [112, 0],
    [60, 112],
    [-110, 28],
    [-205, -32],
    [-232, -18],
    [-212, 12],
    [-255, 34],
  ],
  // each room where something like it stands: east, north, how much larger than on the old picture, its turn, its width
  PLOT: {
    shop: [106, -56, 2.25, 0.33, 24], // the Turbine Shop
    store: [212, 2, 1.55, 0.33, 24], // the General Store
    radio: [30, -14, 1.6, 0, 8], // the water towers
  },
  UP: ['radio'],
  // at the quiet end of the cliff, as far from the workshop as it goes: the academy, the ward and the dormitories stand round a yard, as the Convict Barracks do. Its middle and its turn, how
  // wide and deep it is, and how deep and high each side. In timber they are shorter and do not meet
  QUAD: {
    at: [-76, -25],
    turn: 0.1,
    wide: 52,
    deep: 48,
    side: 11,
    wall: 6.4,
    roof: 3.6,
    timber: { side: 8.5, wall: 5, k: 0.62 },
  },
  // the sides: whose, where they face, and who is round the corner
  SIDES: { hall: ['hall', 0], ward: ['ward', -1], bunks: ['bunks', 1], back: ['bunks', 2] },
  // the mouths of the Main Tunnel, which is the laboratory, and of the Dog-Leg Tunnel
  MAIN: [
    [-48, -75],
    [-75, 43],
  ],
  DOGLEG: [
    [29, -64],
    [73, 94],
  ],
  CRANES: [
    [112, -148, 2.4],
    [150, -128, -0.6],
    [-98, -186, 1.2],
    [-162, -172, 0.5],
    [-184, -2, 2],
    [262, -82, -0.9],
    [-228, -143, 3],
    [127, 150, 2.2],
  ],
  RAIL: [-66, -158],
  // where the airship is moored, and how high. It holds on while the mast is at the back, and hangs free when it is turned
  // further than `hold`, in radians, and all the way at `free`
  MAST: { at: [60, 168], high: 35, hold: 0.12, free: 0.6 },
  TREES: [
    [-235, 70, 1.2],
    [-205, 88, 1.4],
    [-168, 92, 1.1],
    [-130, 112, 1.3],
    [-122, 70, 1.3],
    [-150, 52, 1],
    [-60, 128, 1.2],
    [-20, 138, 1.1],
    [20, 160, 1.3],
    [70, 150, 1],
    [112, 128, 1.3],
    [128, 92, 1.1],
    [152, 62, 1.2],
    [140, 22, 1],
    [-190, -22, 1.2],
    [-160, -4, 1.1],
    [-84, 30, 1.2],
    [-52, 48, 1],
    [-2, 84, 1.3],
    [44, 100, 1.1],
    [66, 72, 1.3],
    [92, 20, 1],
    [98, -18, 1.2],
    [-4, 24, 1.2],
    [18, 58, 1.1],
    [70, 24, 1],
  ],
  // the picture in the units of the page: how wide and high, where in it the island goes, where the airship hangs, and how
  // near it may come. Then how far up and down it turns
  // whose the ground is that lies nearest to each of these. What isn't yours is grey and overgrown, and the slip is nobody's
  LOTS: [
    ['', -66, -160],
    ['', -200, -165],
    ['', -250, -115],
    ['yard', 115, -130],
    ['yard', 60, -60],
    ['east', 225, -40],
    ['tunnels', -48, -88],
    ['tunnels', -95, 62],
    ['tunnels', -225, 40],
    ['north', 60, 168],
    ['north', -10, 140],
    ['north', 140, 120],
  ],
  // metres between weeds, and where the fishing, the boats and the bathing are
  WEEDS: 18,
  FUN: { rods: [124, 217], boats: [-40, 205], swim: [215, 100] },
  PAGE: { size: [1180, 710], isle: [30, 250, 1150, 692], ship: [508, 113], near: 3.3 },
  // the same in a strip along the top, over the page of one of the buildings. There is no room for the airship in it
  STRIP: { size: [1180, 206], isle: [16, 42, 790, 198], ship: [300, 50], near: 3.3, tilt: 0.34 },
  TILT: [0.24, 1.05],
  FRONT: { yaw: 0.1, tilt: 0.52 },
};
// the airship over a fight. high: metres over the ground. stay: seconds it hangs there before it leaves, climbing `rise`
// metres a second and going up to `v`, for `away` seconds. come: seconds it takes to get to the flag. sway: metres
// size: how much larger than its model, which is 85 metres long. nose: from its middle to the tip of its nose, in the model.
// mend: the patches that come off the bag each time it is seen to, by their numbers in the model, from the nose to the tail.
// The sixth is missing: it is the green one, and stays
const AIRSHIP = {
  size: 1.8,
  nose: 43.5,
  mend: [
    [7, 10, 1],
    [11, 5, 3],
    [9, 14, 16],
    [2, 15, 17],
    [4, 12, 18],
    [8, 13],
  ],
  high: 72,
  over: 24,
  stay: 7,
  rise: 2.2,
  v: 38,
  away: 34,
  come: 11,
  from: 520,
  sway: 1.1,
  pass: { off: 380, v: 58 },
};
// a duel for a mech (dare.js and duel.js). first: days into the campaign before anybody offers one. every: days from one offer to the next,
// which then `lasts` so long. days: how long it takes. far: metres between you as it begins. knows: seconds they know
// where you are. yields: share of armour left when they give up. watch: seconds until it is over
const DUEL = { first: 14, every: 12, lasts: 7, days: 2, far: 330, knows: 20, yields: 0.25, watch: 6 };
// a campaign in one go (once.js): a fight is written down every so many seconds
const ONCE = { every: 3 };
// Holsworthy, where things stand: x and z, and for the ruins how wide, deep and high, and on which sides the gaps are. lane: half
// as wide as what is cleared, and from where to where. camp: where the grass is kept short, as x, z, width, depth
const RANGE = {
  lane: { wide: 62, from: 340, to: -640 },
  boards: [150, 300, 450, 600, 800],
  camp: [
    [158, 350, 170, 110],
    [-118, 345, 120, 90],
    [84, -40, 30, 30],
  ],
  towers: [[84, 316]],
  sheds: [
    [124, 376],
    [164, 376],
    [204, 376],
    [226, 326, 1],
  ],
  repair: [[-104, 356]],
  tanks: [[-152, 318]],
  huts: [[84, -40]],
  ruins: [
    [-72, -72, 40, 34, 13, 'se'],
    [0, -74, 36, 30, 11, 's'],
    [72, -70, 42, 34, 14, 'sw'],
    [-76, 2, 34, 40, 12, 'e'],
    [74, 4, 34, 42, 13, 'w'],
    [-70, 74, 42, 34, 12, 'ne'],
    [2, 76, 36, 32, 14, 'n'],
    [72, 74, 40, 34, 11, 'nw'],
  ],
  // the hills round it, and the bank behind the last board
  hills: 42,
  bank: 15,
};
// practice there (practice.js). line: where you shoot from. old: what the targets are, old mechs with the engine out. watch:
// seconds to look at it when it is over. shoot: metres to each target and how far to the side, and seconds until a new one
// stands there. drill and village: how many, their armour as a share of the usual, seconds to get ready, Nan's time and how
// long you have. at, wide: where the next one comes up. spots: where they stand between the walls. xp: for beating her the first time.
// mock: days, how many of your own, metres between you, the share of armour at which somebody is out, how well they shoot,
// and experience for a win and for the rest
const PRACTICE = {
  line: 300,
  old: ['dingo', 'goanna', 'magpie', 'redback'],
  watch: 3,
  shoot: {
    armour: 0.7,
    back: 4,
    at: [
      [150, -26],
      [300, 24],
      [450, -14],
      [600, 30],
      [800, 4],
    ],
  },
  drill: { n: 5, armour: 0.25, ready: 4, par: 30, most: 180, at: [150, 560], wide: 90, xp: 30 },
  village: {
    n: 8,
    armour: 0.2,
    ready: 4,
    par: 120,
    most: 360,
    xp: 30,
    mid: [-430, 120],
    spots: [
      [-72, -72],
      [72, -68],
      [-76, 4],
      [74, 6],
      [2, 78],
      [0, -74],
      [-34, 36],
      [36, -34],
    ],
  },
  mock: { days: 1, most: 4, far: 380, apart: 46, out: 0.34, skill: 1.1, xp: [20, 10] },
};
// what the airship can send in a fight (support.js). calls: how many of either. cost: in the campaign, in thousands. why:
// what the books call it. Shells: cnt of them, one every `every` seconds, up to `stray` metres from the spot, which is
// `near` to `far` metres from you, or on an enemy no more than
// `wide` metres from the middle of your view; each falls for `fly` seconds, and the rest is as in SHELL. The crate comes down
// `ahead` metres in front of you, `fall` metres a second, and is yours within `reach`: every section that is left gets
// `mend` of its armour back, and you cool `cool` times as fast for `chill` seconds
const SUPPORT = {
  calls: 2,
  shells: {
    cost: 30,
    why: 'Shells from the Shearwater',
    cnt: 6,
    every: 0.45,
    stray: 17,
    near: 45,
    far: 700,
    wide: 9,
    fly: 5,
    size: 2.6,
    reach: 20,
    dmg: 34,
    walls: 120,
    trees: 60,
    heat: 8,
    quake: 0.3,
    how: 'shells',
    ours: true,
  },
  crate: {
    cost: 20,
    why: 'A crate of plates and coolant',
    ahead: 45,
    fall: 15,
    reach: 9,
    mend: 0.3,
    chill: 12,
    cool: 2,
  },
};
// the map of the country, 690 by 560, with the coast by longitude and latitude. at: each place. side: the way its jobs
// go from it, across and down. holds: whose country it is
const ATLAS = {
  size: [690, 560],
  west: 110.5,
  north: 8.6,
  x: 12.9,
  y: 14.4,
  at: {
    sydney: [151.2, 33.9],
    mountains: [148.2, 36.5],
    forest: [146.6, 42],
    reef: [145.9, 17],
    outback: [132.6, 24.2],
    yards: [137.5, 32.6],
    menindee: [142.4, 32.4],
    plain: [128.9, 31.7],
    pit: [118.6, 22.4],
    opal: [134.7, 29],
    jungle: [143.1, 14.6],
    gondwana: [143.3, 18.6],
    tasman: [148, 43.2],
    // really next door to Sydney, but then neither could be pressed
    range: [149.3, 34.9],
  },
  side: {
    sydney: [1, 14, 1],
    mountains: [1, 14],
    forest: [1, -6],
    reef: [1, -10],
    outback: [-1, -8],
    yards: [-1, 18],
    menindee: [1, -8],
    plain: [-1, 14],
    pit: [1, 14],
    opal: [1, -6],
    jungle: [1, 0],
    gondwana: [-1, 2],
    tasman: [1, 10],
    range: [-1, 6],
  },
  // where you can fight, but the campaign never goes
  apart: { front: { at: [122.6, 27.6], side: [1, 0] } },
  holds: {
    sydney: 'port',
    menindee: 'port',
    reef: 'port',
    yards: 'rust',
    outback: 'mine',
    mountains: 'mine',
    forest: 'raid',
    plain: 'raid',
    pit: 'mine',
    opal: 'rust',
    jungle: 'root',
    gondwana: 'root',
    tasman: 'raid',
    range: 'port',
  },
  land: [
    [142.5, 10.7],
    [143.5, 12.8],
    [143.8, 14.2],
    [145.3, 14.9],
    [145.4, 16.4],
    [146.1, 17.8],
    [147.4, 19.4],
    [148.8, 20.3],
    [149.7, 22.3],
    [150.8, 23.3],
    [152, 24.5],
    [153.2, 25.3],
    [153.1, 26.8],
    [153.5, 28.5],
    [153, 30.8],
    [152.5, 32.3],
    [151.3, 33.6],
    [150.8, 34.9],
    [150, 37.1],
    [149, 37.8],
    [147.7, 37.9],
    [146.4, 39],
    [145.4, 38.3],
    [144.9, 37.9],
    [144.4, 38.2],
    [143.5, 38.8],
    [141.5, 38.4],
    [140.3, 37.6],
    [139.7, 36.6],
    [139, 35.6],
    [138.2, 35.6],
    [138.5, 34.8],
    [138.1, 34.2],
    [137.7, 35.2],
    [136.9, 35.2],
    [137.5, 34.2],
    [138, 33.1],
    [137.8, 32.5],
    [137.2, 33.6],
    [136, 34.9],
    [135.4, 34.6],
    [134.9, 33.3],
    [134.1, 32.7],
    [133, 32.1],
    [131.2, 31.5],
    [128.9, 31.7],
    [126.1, 32.3],
    [124.3, 33],
    [123.5, 33.9],
    [121, 33.9],
    [119.8, 34.1],
    [117.9, 35.1],
    [116, 34.9],
    [115.1, 34.3],
    [115.7, 33.3],
    [115.7, 31.8],
    [115, 30],
    [114.2, 27.9],
    [113.4, 26.2],
    [114.2, 26.2],
    [113.5, 24.4],
    [113.8, 22.6],
    [114.2, 21.8],
    [115.5, 21.5],
    [117.2, 20.7],
    [119, 20],
    [121.1, 19.5],
    [122.2, 18],
    [122.9, 16.5],
    [123.6, 17.4],
    [124.4, 16.2],
    [125.2, 14.6],
    [126.9, 13.8],
    [128.2, 14.9],
    [129.5, 14.9],
    [130.2, 13.2],
    [130.9, 12.3],
    [132.6, 11.4],
    [133.5, 11.8],
    [135.3, 12.2],
    [136.8, 12.2],
    [136, 13.4],
    [135.5, 14.9],
    [136.8, 15.9],
    [139, 17.2],
    [140.8, 17.5],
    [141.6, 15.5],
    [141.6, 13.5],
    [142.1, 11.2],
  ],
  isle: [
    [144.7, 40.7],
    [146.4, 41.1],
    [148.2, 40.8],
    [148.3, 42.1],
    [147.9, 43.1],
    [146.9, 43.6],
    [146, 43.5],
    [145.3, 42.4],
  ],
};
// the company's pilots. most: how many you can keep. A skill goes from 0 to `top`, and each point is worth `k`:
//   aim      less of the usual error
//   dodge    dodges sooner, and takes less from each hit
//   cool     less heat from each shot, so more shots
//   orders   does what it is told sooner: without it, it takes `slow` seconds
//   guns     its guns jam less often
//   load     loads its guns sooner
//   eyes     sees further
//   ew       jams more, and flies a drone for longer
//   hide     is seen from less far, whatever it drives
//   decoy    sends missiles the wrong way, whatever it drives
// does: what that comes to in a fight, with the share in place of the #
// xp: experience for a fight they stayed in, more if it was won, and for each kill. found, jammed: for an enemy they
// found or jammed and somebody else finished: see HELP. Nearly all of them get jammed, so that is worth less. astray: for each volley of missiles their jammer threw off, `astrays` at most.
// unseen: for doing a quiet job without being caught at it. The first point of skill costs `first`, and each one after
// it `more` than the last. Points they came with count
// cap: the most points one pilot can ever have. ranks: the points at which they are called something else
const CREW = {
  most: 7,
  top: 3,
  cap: 12,
  // k: what each point does. also: the other things it does, by name. `does`: # is k, and #name one of those
  skills: {
    aim: { n: 'Aim', d: 'Shots stray a fifth less for each point', does: 'shots stray # less', k: 0.2 },
    dodge: {
      n: 'Dodging',
      d: 'Dodges sooner, takes a tenth less from each hit for each point, and throws off missiles in any mech',
      does: 'each hit does # less, and #astray of missile salvoes lose their way',
      k: 0.1,
      also: { astray: 0.15 },
    },
    orders: {
      n: 'Teamwork',
      d: 'Does what you say at once, and hits whoever you point at a tenth harder for each point',
      does: 'obeys # sooner, and hits your target #help harder',
      k: 0.33,
      also: { help: 0.1 },
    },
    guns: {
      n: 'Gunnery',
      d: 'Guns load faster, make less heat and jam less often',
      does: 'guns load in # less time, make #heat less heat and jam #jam less often',
      k: 0.08,
      also: { heat: 0.14, jam: 0.3 },
    },
    eyes: {
      n: 'Scouting',
      d: 'Sees enemies 15% further off for each point, jams them harder, and keeps a drone up 3 seconds longer',
      does: 'sees # further, and jams #jam more',
      k: 0.15,
      also: { jam: 0.07 },
    },
    hide: {
      n: 'Stealth',
      d: 'In any mech, enemies have to come 12% closer to see it, for each point',
      does: 'is seen from # less far',
      k: 0.12,
    },
  },
  // there were ten of them, and this is where the points of the other four went. was: the most points a pilot could have
  // then
  merged: { cool: 'guns', load: 'guns', ew: 'eyes', decoy: 'dodge' },
  was: 21,
  // a pilot gets to know a kind of mech by fighting in it, and so do you. after: how many fights for each of the three
  // steps. For each step: aim, less of the usual error. act, quicker to get going and to turn. jam, a stronger jammer
  know: { after: [3, 8, 15], aim: 0.03, act: 0.03, jam: 0.025 },
  slow: 3,
  xp: {
    fought: 10,
    won: 20,
    kill: 10,
    found: 5,
    jammed: 2,
    astray: 1,
    astrays: 10,
    unseen: 10,
    first: 50,
    more: 40,
  },
  ranks: [
    [0, 'Rookie'],
    [2, 'Regular'],
    [4, 'Seasoned'],
    [6, 'Veteran'],
    [8, 'Elite'],
    [10, 'Ace'],
    [12, 'Legend'],
  ],
  // chances when their mech is destroyed: dead, gravely hurt, hurt a little. knock: the chance to be hurt a little when
  // it comes home with less armour than `battered`. days: how long a little takes. again: how much worse if they went
  // out hurt
  hurt: { dead: 0.05, grave: 0.25, light: 0.45, battered: 0.35, knock: 0.25, days: [3, 6], again: 1.6 },
  // for the gravely hurt: rest is safe but slow and costs a point of their best skill, an operation is quick and may
  // kill. you: days you are kept in bed when you are the one shot down
  rest: { days: 15 },
  surgery: { days: 6, cost: 70, risk: 0.09, ward: 0.4 },
  you: 2,
  // the academy: price and days for the first point, twice and three times that for the next, and how many at once
  train: { cost: 60, days: 4, places: 2 },
  // recruits: how many ask, what they cost to sign, and more for each point of skill. days: how often one of them gives up
  // and somebody else asks
  hire: { n: 4, fee: 30, point: 55, days: 5 },
};
// your own experience in the campaign. first, more: what the first point costs, and how much more each one after it. cap:
// the most there can be, which is fewer than there are steps. past: experience for each fight from before there was any.
// xp: for a fight, a win, a kill and a giant, and alone: how many times all that on a job you do by yourself
// ranks: the points each takes, and what it opens. solo: a job for you alone every day, at this share of the pay. asks:
// more people looking for work. pay: what odd jobs pay you, as a share. board: more jobs a day. picks: more things to
// carry home
// What the steps do is in `do`, as shares of the usual. load: time to load a gun. heat: from your guns. act: getting going
// and turning. legs: what hits there do. jets: time to refill. run: what hits do while you run. squad: how far theirs stray. xp: what
// your pilots learn. own: what you learn. cool: heat you shed. lone: damage with nobody near. buy, pay, mend: prices.
// sums: those that are added up instead. clear: seconds until a jammed gun is free. slow: seconds until the squad does
// what you say. heal: days a hurt pilot is away. wreck: days a wreck takes
const YOU = {
  first: 60,
  more: 30,
  cap: 12,
  past: 40,
  xp: { fought: 10, won: 20, kill: 10, giant: 30, alone: 2 },
  // running: this share of the top speed. near: metres within which a squadmate counts as beside you
  running: 0.6,
  near: 200,
  ranks: [
    { at: 0, n: 'Rookie', d: 'Everybody starts here' },
    { at: 2, n: 'Regular', solo: 1.25, d: 'A job for you alone on the board, at 25% more pay' },
    { at: 4, n: 'Seasoned', asks: 1, d: 'One more pilot looking for work' },
    { at: 6, n: 'Veteran', pay: 1.05, d: 'Odd jobs pay 5% more' },
    { at: 8, n: 'Elite', board: 1, d: 'One more job on the board' },
    { at: 10, n: 'Ace', picks: 1, d: 'One more thing carried home from the wrecks' },
    { at: 12, n: 'Legend', pay: 1.1, d: 'Odd jobs pay 10% more' },
  ],
  sums: ['clear', 'slow', 'heal', 'wreck'],
  paths: {
    gunner: {
      n: 'Gunner',
      d: 'Your guns',
      steps: [
        { do: { load: 0.96 }, d: 'Guns load 4% faster' },
        { do: { heat: 0.95 }, d: 'Guns make 5% less heat' },
        { do: { clear: -1.5 }, d: 'A jammed gun is free 1.5 seconds sooner' },
        { do: { load: 0.96 }, d: 'Guns load another 4% faster' },
        { do: { heat: 0.93 }, d: 'Guns make another 7% less heat' },
      ],
    },
    driver: {
      n: 'Driver',
      d: 'Your mech',
      steps: [
        { do: { act: 1.05 }, d: 'Gets going and turns 5% faster' },
        { do: { legs: 0.92 }, d: 'Hits on the legs do 8% less' },
        { do: { jets: 0.88 }, d: 'Jets refill 12% sooner' },
        { do: { spd: 1.04 }, d: 'Runs 4% faster' },
        { do: { run: 0.92 }, d: 'Hits do 8% less while you run' },
      ],
    },
    leader: {
      n: 'Commander',
      d: 'Your squad',
      steps: [
        { do: { squad: 0.96 }, d: 'The squad’s shots stray 4% less' },
        { do: { xp: 1.1 }, d: 'Pilots learn 10% more' },
        { do: { slow: -1 }, d: 'The squad does what you say a second sooner' },
        { do: { squad: 0.96 }, d: 'The squad’s shots stray another 4% less' },
        { do: { heal: -1 }, d: 'Hurt pilots are back a day sooner' },
      ],
    },
  },
  quirks: {
    foot: {
      n: 'Lead foot',
      do: { spd: 1.06, heat: 1.06 },
      good: 'Runs 6% faster',
      bad: 'Guns make 6% more heat',
    },
    cool: {
      n: 'Cool head',
      do: { cool: 1.1, load: 1.05 },
      good: 'Cools 10% faster',
      bad: 'Guns load 5% slower',
    },
    haggler: {
      n: 'Haggler',
      do: { buy: 0.92, pay: 0.95 },
      good: 'The port and the yard ask 8% less',
      bad: 'Odd jobs pay 5% less',
    },
    tinker: {
      n: 'Tinkerer',
      do: { mend: 0.85, wreck: 1 },
      good: 'Repairs cost 15% less',
      bad: 'A wreck takes a day longer',
    },
    leader: {
      n: 'Born leader',
      do: { squad: 0.92, own: 0.85 },
      good: 'The squad’s shots stray 8% less',
      bad: 'You learn 15% less',
    },
    lone: {
      n: 'Lone wolf',
      do: { lone: 1.1, slow: 1 },
      good: 'You do 10% more damage with no squadmate within 200 metres',
      bad: 'The squad does what you say a second later',
    },
  },
};
// what counts as helping. every: seconds between looks. alone: seconds a scout, a hidden mech or a drone must be the only
// one to see an enemy, for it to have been their find. jam: seconds inside a jammer, out of the last so many, for it to
// have made a difference. Not caught: seconds with enemies about before it means anything, the share of them on the job,
// and the largest share of them in somebody's sight
const HELP = { every: 0.5, alone: 3, jam: [5, 15], least: 45, duty: 0.5, seen: 0.25 };
// what a pilot is called for what they are good at: with one skill, and with their best two, in the order of
// CREW.skills. jack: a little of everything. none: nothing yet
const TRADE = {
  none: 'No trade yet',
  jack: 'Jack of all trades',
  one: {
    aim: 'Sharpshooter',
    dodge: 'Dancer',
    orders: 'Right hand',
    guns: 'Armourer',
    eyes: 'Lookout',
    hide: 'Lurker',
  },
  two: {
    aim: { dodge: 'Duellist', orders: 'Fire leader', guns: 'Gunslinger', eyes: 'Sniper', hide: 'Stalker' },
    dodge: { orders: 'Flanker', guns: 'Scrapper', eyes: 'Outrider', hide: 'Phantom' },
    orders: { guns: 'Battery chief', eyes: 'Pathfinder', hide: 'Commando' },
    guns: { eyes: 'Field gunner', hide: 'Bushranger' },
    eyes: { hide: 'Ghost' },
  },
};
// what Wren does, one thing for each job. cost: less than nothing is what you are paid. armour: the enemy's, afterwards
const SPY = {
  count: { cost: 20 },
  soft: { cost: 85, armour: 0.87 },
  trail: { cost: 60 },
  leak: { cost: -70, armour: 1.12 },
};
// Sunny's contracts. pay: share of the usual if you win and keep to them, and `or` if you don't. picks: more parts from
// the wrecks. nine: one contract in so many has something on page nine, and what it costs. counter: parts sold under
// it, and their share of the price, and things for pilots. find: every finished mission since the last one adds this much
// to the chance that something rare turns up there, at the full price. had: each rare part you own makes that slower
const DEAL = {
  kinds: {
    nofee: { pay: 1.45 },
    breakages: { pay: 1.4, each: 12 },
    // not for missions that take their own time
    quick: { pay: 1.4, or: 0.6, minutes: 5, not: ['ferries', 'search', 'fort'] },
    alone: { pay: 1.35, or: 0.5 },
    finders: { pay: 0.75, picks: 3 },
  },
  nine: { one: 4, cost: 45 },
  counter: { n: 2, k: 0.6, stims: 2, find: 0.2, had: 0.25 },
};
// Priya's prototypes, one of each. heat: from your guns. dmg: yours. cut: what gets through to you. aim: how far shots
// at you stray. spd: your top speed. lock: seconds to lock missiles. bare: field repairs do nothing for it. All are
// shares of the usual. flag: it is for the company, not for a mech
const LAB = {
  blood: { cost: 90, days: 4, heat: 0.7, spd: 0.9 },
  loud: { cost: 110, days: 5, dmg: 1.2, heat: 1.25 },
  shell: { cost: 120, days: 6, cut: 0.8, bare: true },
  shy: { cost: 100, days: 5, aim: 1.5, lock: 2 },
  ward: { cost: 80, days: 4, flag: 'ward' },
};
/* ---------- claims on water, and what you owe ---------- */
const CLAIMS = {
  // what each is worth, in thousands, the share of that when its mission was lost, and what one costs to put back
  worth: { menindee: 400, tanks: 350, quench: 300, cutler: 450, spring: 350, harbour: 500 },
  lost: 0.5,
  back: 1.5,
  // what has to be paid: at the end of the first act, at the end of the second, and when Voss makes her offer
  due: { first: 300, second: 500, rest: 500 },
  // what the Auditor leaves in the till when there isn't enough
  leave: 60,
  // repairs with four hundred people living in your sheds, and once the slip is on the bottom
  guests: 1.1,
  sunk: 1.25,
  // what Red Range pays for burning the tanks, and the share of them that has to stand for the moss to live
  burnt: 200,
  whole: 0.5,
  // Sunny's prices while he won't discuss the shoe, and days more for a job outside Sydney without the bridge
  shoe: 1.25,
  detour: 1,
};
// enemy pilots with a name. mercy: share of your core left when a gentleman holds fire, and for how many seconds.
// Breaking off: how much faster they run, seconds before a hit counts as shooting them in the back, metres at which
// they are away, and seconds after which they are if nobody sees them. talk: seconds a line stays, and more a letter.
// grow: more armour each time you meet. tired: share of armour at which one you let go gives up the next time.
// style: metres that count as fighting from afar, and from close. bounty: what Surety's pilots are worth destroyed
const RIVAL = {
  // seconds they wait for Harbour Control to finish
  wait: 4,
  mercy: 0.3,
  hold: 20,
  run: 1.25,
  grace: 2.5,
  gone: 420,
  time: 24,
  talk: [2.6, 0.045],
  grow: 0.12,
  tired: 0.6,
  style: [210, 120],
  bounty: 120,
  // your heat when they mention it, the share of armour at which they are nearly beaten, and seconds after which a line
  // on the radio isn't worth saying any more
  hot: 88,
  low: 0.3,
  stale: 40,
  // on odd jobs: days between chances to meet one you know
  often: 3,
  // share more of the usual error for one whose moves somebody tells you
  told: 1.35,
  // for one who has watched you: what beats somebody who fights from close, and from far. Each mech has some of the slots
  mirror: {
    near: {
      n: 'what keeps you away',
      RA: 'rail',
      LA: 'llaser',
      LT: 'missile',
      RT: 'missile',
      range: 330,
      role: 'standoff',
    },
    far: {
      n: 'what gets under your guns',
      RA: 'cannon',
      LA: 'flak',
      LT: 'llaser',
      RT: 'llaser',
      range: 60,
      role: 'brawl',
    },
  },
};
// what Sunny sells pilots, for one fight. up: points of skill, beyond the usual top if need be. risk: the chance of
// paying for it. bad: how. sick: out of sorts for a few days. fog: they remember nothing, and so learn nothing
const STIM = {
  salts: {
    n: 'Smelling salts',
    cost: 20,
    up: { orders: 2 },
    d: '2 more points of teamwork for one fight. No side effects.',
  },
  drops: {
    n: 'Steady drops',
    cost: 45,
    up: { aim: 1 },
    d: '1 more point of aim for one fight. No side effects.',
  },
  ice: {
    n: 'Blue ice',
    cost: 30,
    up: { guns: 1 },
    risk: 0.35,
    bad: 'fog',
    d: '1 more point of gunnery for one fight, so guns run cooler. 35 in 100 remember nothing of it, and get no experience.',
  },
  magpie: {
    n: 'Magpie drops',
    cost: 35,
    up: { dodge: 1 },
    risk: 0.3,
    bad: 'sick',
    d: '1 more point of dodging for one fight. 30 in 100 are out of sorts for days afterwards.',
  },
  bushfire: {
    n: 'Bushfire',
    cost: 55,
    up: { aim: 1, dodge: 1, orders: 1, guns: 1, eyes: 1, hide: 1 },
    risk: 0.45,
    bad: 'sick',
    d: '1 more point of everything for one fight. 45 in 100 are out of sorts for days afterwards.',
  },
  // and these too
  grog: {
    n: 'Harbour grog',
    by: 'port',
    cost: 40,
    up: { orders: 1, dodge: 1 },
    d: '1 more point of teamwork and of dodging for one fight. No side effects.',
  },
  polish: {
    n: 'Brass polish',
    by: 'rust',
    cost: 40,
    up: { guns: 2 },
    risk: 0.2,
    bad: 'fog',
    d: '2 more points of gunnery for one fight. 20 in 100 remember nothing of it, and get no experience.',
  },
  dust: {
    n: 'Red dust',
    by: 'mine',
    cost: 45,
    up: { eyes: 2 },
    risk: 0.2,
    bad: 'sick',
    d: '2 more points of scouting for one fight. 20 in 100 are out of sorts for days afterwards.',
  },
  moonshine: {
    n: 'Moonshine',
    by: 'raid',
    cost: 35,
    up: { hide: 2 },
    risk: 0.3,
    bad: 'fog',
    d: '2 more points of stealth for one fight. 30 in 100 remember nothing of it, and get no experience.',
  },
  sap: {
    n: 'Warm sap',
    by: 'root',
    cost: 45,
    up: { dodge: 1, hide: 1 },
    risk: 0.2,
    bad: 'sick',
    d: '1 more point of dodging and of stealth for one fight. 20 in 100 are out of sorts for days afterwards.',
  },
};
// what Sunny would give to whom. likes: what a point of each skill is worth to somebody with this job, or fighting this
// way. Gunnery counts for more with guns the mech can't cool. dread: what is taken off for each way it can go wrong, times the
// chance. cost: and for each $k. least: below this the lid stays on
const ADVICE = {
  likes: {
    scout: { eyes: 2, hide: 2, dodge: 1.5, orders: 0.3 },
    jam: { eyes: 3, dodge: 1.5, guns: 0.5, hide: 0.5 },
    guard: { aim: 2, dodge: 1.5, guns: 2, orders: 1 },
    brawl: { dodge: 2, aim: 1.5, guns: 2, orders: 0.5 },
    skirmish: { aim: 2, dodge: 1.5, guns: 2, orders: 0.5 },
    standoff: { aim: 3, dodge: 0.5, guns: 2, eyes: 0.5, orders: 0.5 },
  },
  dread: { sick: 2, fog: 1.4 },
  cost: 0.02,
  least: 0.5,
};
// the way out when you call a fight off. far: metres to it. looks: directions tried. zone: metres of the ring. hold:
// seconds until the ramp is up
const EVAC = { far: 420, looks: 16, zone: 16, hold: 8 };
// the map in the corner: metres from you to its edge, and the size of a mech on it, in pixels
const RADAR = { range: 280, icon: 21 };
// its lines of height. grid: metres between the points they are drawn from. steps: metres of height between two lines,
// the first that needs no more than `most` of them. thick: every how many is a thick one. deep: metres between
// those under water. apart: metres between two lines, below which only thick ones are drawn. tint: how much darker the
// ground gets from the lowest to the highest. most dots: the longest side of the picture. top: hilltops with their
// height, the highest for `near` metres and `over` lines above the land there
const TOPO = {
  grid: 8,
  steps: [1, 2, 5, 10, 20, 50],
  most: 24,
  thick: 5,
  deep: 3,
  apart: 5,
  tint: 0.34,
  dots: 2400,
  top: { near: 90, over: 1.5 },
};
/* ---------- giants ---------- */
// machines too big for one weapon. hp: armour of each part, before the squad's share. gun: the weapon in it, `k` the
// share of that weapon's damage it does and `every` the seconds between shots. plate: the share of damage that gets
// through to the hull while it is whole. It opens up bit by bit as parts are lost, and is bare after `open` of them.
// mass: how much your own weight counts for its armour, where 55 tonnes changes nothing. each and fierce: how
// much of the squad's strength goes into its armour and its guns, on top of what comes with it. Your own weight counts for
// its guns as well, by HEFT.
// with: what comes along, at the start and when it is bare. mend: armour you all get back for each part you break
const HEFT = 0.35;
// seconds a giant's mortar goes on firing at somebody it can no longer see
const KNOWS = 14;
const BOSS = {
  crab: {
    name: 'Coconut Crab',
    t: 600,
    sc: 2.5,
    spd: 12.5,
    turn: 0.38,
    acc: 1.1,
    torso: 0.42,
    plate: 0.25,
    mass: 0.6,
    each: 0.7,
    fierce: 0.22,
    open: 5,
    // with fewer legs than this it falls
    stand: 3,
    weak: 'Vent hit',
    // metres it likes to keep, until its guns are gone
    range: 150,
    parts: {
      CT: { n: 'Hull', hp: 950 },
      GUN: { n: 'Rail guns', hp: 390 },
      RACK: { n: 'Missiles', hp: 290 },
      GL: { n: 'Left claw', hp: 260 },
      GR: { n: 'Right claw', hp: 260 },
      L1: { n: 'Leg', hp: 200, leg: -1 },
      L2: { n: 'Leg', hp: 200, leg: -1 },
      L3: { n: 'Leg', hp: 200, leg: -1 },
      R1: { n: 'Leg', hp: 200, leg: 1 },
      R2: { n: 'Leg', hp: 200, leg: 1 },
      R3: { n: 'Leg', hp: 200, leg: 1 },
    },
    guns: {
      // charge: seconds it glows before it fires. For the last `set` of them it no longer follows you
      GUN: { w: 'rail', k: 0.42, every: 9, far: 800, charge: 2.6, set: 0.7, miss: 0.006 },
      RACK: { w: 'swarm', k: 0.32, every: 12, far: 620, miss: 0.05 },
      GL: { w: 'cannon', k: 0.24, every: 0.6, far: 260, miss: 0.03 },
      GR: { w: 'cannon', k: 0.24, every: 0.6, far: 260, miss: 0.03 },
    },
    // it rears up for `warn` seconds and slams down: jump, or be further off than `far`
    stomp: { near: 34, far: 46, dmg: 36, every: 7, warn: 1.1 },
    // a claw that is still on shuts on whoever is within `reach` of it, once every so many seconds
    pinch: { reach: 7, dmg: 42, every: 4, at: ['LA', 'RA', 'CT'] },
    // mortars in its back, for whoever keeps away: how near and how far, how many shells, seconds between two of them,
    // seconds they are in the air, how far they stray, and seconds between salvos, longer once the missiles are gone.
    // hit: what one does where it lands
    mortar: {
      near: 130,
      far: 900,
      n: 4,
      apart: 0.45,
      fly: 3.4,
      stray: 26,
      every: 9,
      less: 1.7,
      hit: { reach: 17, dmg: 19, walls: 90, trees: 50, heat: 6, size: 2.4, quake: 0.3 },
    },
    // it runs at whoever stays further off than `far` for `wait` seconds: how much faster, for how long, how near it
    // comes, and seconds until the next
    dash: { far: 210, wait: 9, k: 1.7, last: 8, near: 90, every: 15 },
    // now and then it stops and welds a part that is below `at`: how often in a fight, seconds it takes, the share of the
    // part it gives back, seconds between two, and how much damage to its weak spot puts an end to it
    weld: { at: 0.6, times: 3, time: 6, k: 0.45, every: 22, stop: 45 },
    // damage a second to a building in its way
    ram: 160,
    with: [
      ['magpie', 'dingo'],
      ['dingo', 'magpie'],
    ],
    mend: 0.1,
  },
  fox: {
    name: 'Flying Fox',
    t: 200,
    sc: 1.9,
    spd: 36,
    turn: 0.8,
    acc: 1,
    torso: 1.4,
    plate: 0.3,
    mass: 0.6,
    each: 0.65,
    fierce: 0.8,
    open: 3,
    weak: 'Cockpit hit',
    range: 150,
    parts: {
      CT: { n: 'Hull', hp: 560 },
      EL: { n: 'Left engine', hp: 290 },
      ER: { n: 'Right engine', hp: 290 },
      GUN: { n: 'Nose gun', hp: 220 },
      PL: { n: 'Left missiles', hp: 190 },
      PR: { n: 'Right missiles', hp: 190 },
    },
    guns: {
      GUN: { w: 'cannon', k: 0.21, every: 0.22, far: 440, miss: 0.028 },
      PL: { w: 'missile', k: 0.36, every: 9, far: 700, miss: 0.05 },
      PR: { w: 'missile', k: 0.36, every: 9, far: 700, miss: 0.05 },
    },
    // metres up while it circles, while it attacks, and on one engine. One engine leaves this share of its speed
    high: 46,
    low: 27,
    lame: 24,
    limp: 0.8,
    // seconds it circles between attack runs
    circle: 8,
    // dropped on whoever it flies over once a weapon is gone
    bomb: { dmg: 17, far: 13, every: 0.45 },
    with: [
      ['magpie', 'dingo'],
      ['dingo', 'magpie'],
    ],
    mend: 0.12,
  },
  // the digger in the Pilbara, on four legs. It comes straight at you, stands up, and brings its claws down
  diprotodon: {
    name: 'Diprotodon',
    t: 900,
    sc: 2.5,
    spd: 12.5,
    turn: 0.5,
    acc: 1.4,
    torso: 0.8,
    plate: 0.22,
    mass: 0.6,
    each: 0.7,
    fierce: 0.15,
    // it has fewer parts than the others, so each is tougher and three are enough
    open: 3,
    stand: 3,
    weak: 'Belly hit',
    range: 0,
    close: 22,
    parts: {
      CT: { n: 'Hull', hp: 880 },
      WHEEL: { n: 'Tusks', hp: 360 },
      GUN: { n: 'Cannon', hp: 290 },
      L1: { n: 'Left claw', hp: 360, leg: -1 },
      L2: { n: 'Hind leg', hp: 330, leg: -1 },
      R1: { n: 'Right claw', hp: 360, leg: 1 },
      R2: { n: 'Hind leg', hp: 330, leg: 1 },
    },
    // blind: how much worse it aims without its head
    dash: { far: 170, wait: 7, k: 1.8, last: 8, near: 45, every: 14 },
    // lumps of rock, dug up and thrown at whoever keeps away
    mortar: {
      near: 130,
      far: 700,
      n: 3,
      apart: 0.7,
      fly: 3.2,
      stray: 24,
      every: 8,
      less: 1,
      say: 'Rocks coming down. Keep moving',
      hit: { reach: 18, dmg: 17, walls: 120, trees: 60, heat: 2, size: 2.2, quake: 0.3 },
    },
    guns: { GUN: { w: 'cannon', k: 1.4, every: 2.7, far: 640, miss: 0.012, blind: 4 } },
    // steps: metres a foot goes forward and back from where it stands, the share of the time it is down, how high it is
    // lifted, and how much lower the giant walks than it stands
    gait: { far: 5, stance: 0.56, lift: 3.4, low: 1.6 },
    // on its tusks: how near, damage a second, and damage a second to walls. bite: seconds they hold you, and seconds
    // until they can again
    wheel: {
      reach: 11,
      dmg: 16,
      chew: 600,
      bite: [1, 5],
      say: 'Its tusks have you. Get out',
    },
    // on two legs. near: how close you are when it stands up. up, cut, fall: seconds to stand up, for one slash, and to
    // come down. cuts: slashes before it does. reach and arc: how far its claws get, and radians to each side. dmg: of a
    // slash, all told. slam: where it lands in front of it, how far that reaches, and the damage to each leg. every:
    // seconds until it can do it again
    maul: {
      near: 31,
      up: 1,
      cut: 0.6,
      fall: 0.5,
      cuts: 3,
      reach: 33,
      arc: 0.75,
      dmg: 40,
      slam: { ahead: 13, far: 27, dmg: 20 },
      every: 8,
    },
    // it digs when its hull is down to each of `at`, and only with both claws. in: seconds until it is under. down:
    // seconds until it is up again, and never more than `most`. off: how far from you that is. The rest is like the Blind Mole's
    burrow: {
      at: [0.5, 0.25],
      in: 1.4,
      down: [8, 13],
      most: 15,
      off: [42, 74],
      fast: 2.2,
      warn: 1.5,
      far: 26,
      dmg: 21,
      deep: 42,
      claws: 2,
    },
    ram: 200,
    with: [
      ['magpie', 'dingo'],
      ['dingo', 'magpie'],
    ],
    mend: 0.1,
  },
  // the old one, in the river up north. Flesh and hide, plates that somebody bolted on, and a mortar from the laboratory
  croc: {
    name: 'Landlord',
    t: 800,
    sc: 2.4,
    spd: 11,
    turn: 0.42,
    acc: 1.2,
    torso: 0.5,
    plate: 0.24,
    mass: 0.6,
    each: 0.8,
    fierce: 0.3,
    open: 4,
    stand: 3,
    weak: 'Down its throat',
    range: 0,
    close: 31,
    // k: how much faster it is in water. from: from how fast it swims instead of floating. v: how fast the move is
    swim: { k: 2.6, from: 2, v: 18 },
    // how low the ground has to be for it to swim, and how far its feet hang below the water then
    afloat: [-6, -10.3],
    // each way it goes on land: from how many metres a second, and how fast its feet go in the move
    gaits: { Charge: [22, 37.7], Trot: [9.3, 14.3], Walk: [3.6, 6.1], Crawl: [0, 3.2] },
    // where the ground is steeper than this
    climb: { move: 'Climb', from: 0.22, v: 8 },
    // how far its jaws open for a rush, the upper and the lower, and how far apart they show its throat
    gape: [0.42, 0.34, 0.42],
    jaws: 'Its jaws have you. Get out',
    parts: {
      CT: { n: 'Hide', hp: 950 },
      WHEEL: { n: 'Jaws', hp: 460 },
      TAIL: { n: 'Tail', hp: 330 },
      SLING: { n: 'Spore mortar', hp: 250 },
      PL: { n: 'Left plates', hp: 250 },
      PR: { n: 'Right plates', hp: 250 },
      L1: { n: 'Leg', hp: 260, leg: -1 },
      L2: { n: 'Leg', hp: 260, leg: -1 },
      R1: { n: 'Leg', hp: 260, leg: 1 },
      R2: { n: 'Leg', hp: 260, leg: 1 },
    },
    dash: { far: 150, wait: 5, k: 2.7, last: 11, near: 70, every: 9 },
    guns: {},
    // bite: seconds the jaws hold you, and seconds until they can bite again
    wheel: { reach: 13, dmg: 34, chew: 600, bite: [1.5, 5] },
    // the tail: seconds of warning, how near you are when it swings, how far that reaches, damage to each leg
    stomp: {
      warn: 0.9,
      near: 32,
      far: 40,
      every: 13,
      dmg: 18,
      // when the tail comes down in each of its moves
      lands: { TailSwing: 0.6, TailBash: 0.57 },
      part: 'TAIL',
      say: 'It’s swinging its tail. Jump',
    },
    // a rush: from how far, seconds of warning, seconds it lasts, metres a second, and between rushes
    lunge: { near: 34, far: 95, warn: 1.4, last: 1, v: 56, every: 10 },
    // at: when each of its three barrels fires, and last: how long that move is. muzzles: where they are on the mortar
    sling: {
      far: 700,
      near: 50,
      fly: 2.8,
      stray: 13,
      every: 5,
      at: [0.42, 0.68, 0.94],
      last: 1.7,
      muzzles: [
        [1, 1.3, -3.65],
        [0, 1.3, -3.65],
        [-1, 1.3, -3.65],
      ],
      say: 'Spore bombs coming down',
    },
    bomb: { dmg: 17, far: 15, heat: 21 },
    ram: 170,
    with: [
      ['magpie', 'dingo'],
      ['dingo', 'magpie'],
    ],
    mend: 0.1,
  },
  // the tunneller under Coober Pedy. It goes down, and comes up under you
  mole: {
    name: 'Blind Mole',
    // what the panel calls its claws and tracks
    limbs: 'limb',
    t: 700,
    sc: 2.4,
    spd: 10,
    turn: 0.42,
    acc: 1,
    torso: 0.5,
    plate: 0.24,
    mass: 0.6,
    each: 0.8,
    fierce: 0.22,
    open: 4,
    stand: 3,
    weak: 'Fan hit',
    range: 0,
    close: 26,
    parts: {
      CT: { n: 'Hull', hp: 900 },
      WHEEL: { n: 'Drill', hp: 460 },
      RACK: { n: 'Missiles', hp: 270 },
      GL: { n: 'Left guns', hp: 230 },
      GR: { n: 'Right guns', hp: 230 },
      L1: { n: 'Claw', hp: 250, leg: -1 },
      L2: { n: 'Track', hp: 280, leg: -1 },
      R1: { n: 'Claw', hp: 250, leg: 1 },
      R2: { n: 'Track', hp: 280, leg: 1 },
    },
    guns: {
      RACK: { w: 'swarm', k: 0.26, every: 12, far: 520, miss: 0.05 },
      GL: { w: 'cannon', k: 0.17, every: 0.6, far: 260, miss: 0.03 },
      GR: { w: 'cannon', k: 0.17, every: 0.6, far: 260, miss: 0.03 },
    },
    wheel: { reach: 13, dmg: 26, chew: 900 },
    // up: seconds it stays up, down: seconds it can stay down. fast: how much faster it goes down there. warn: seconds
    // the ground shakes before it breaks out. far and dmg: of the breaking out. deep: metres. claws: how many it needs
    // metres a second at which its hands pull it along without slipping, and the wheels turn as fast as they roll
    stroke: 5,
    burrow: { up: [16, 24], shy: 190, down: 14, fast: 2.3, warn: 1.5, far: 24, dmg: 21, deep: 24, claws: 1 },
    ram: 160,
    with: [
      ['magpie', 'dingo'],
      ['dingo', 'magpie'],
    ],
    mend: 0.1,
  },
};
// how your squad takes on a giant: see pack.js. dmg: how much harder they hit something that big. more: the share of
// their strength, and of your weight, that its company grows by. room: metres they keep beyond its reach. far: the
// furthest they stand. apart: radians between two of them, and between two of them when it has quick guns. leash: how
// near it you have to be. wait: how much further out they gather, for no longer than `most` seconds. sore: how much is
// left of one that drops back, and the same when it has quick guns. moment: seconds until the next stamp for somebody with
// a claw to dare. shell: what they run from. legs: how much later they shoot at a leg than at a gun.
// quick: guns that fire again sooner than this many seconds are the ones to fear. first: how much sooner they shoot at
// those. tired: below this share of itself, the one it is after gets out of their range, and `clear` metres more. berth:
// metres more they keep from a giant while they fight somebody else, and three times that while it has such a gun. guns: the share
// of its guns' range from which one with a claw shoots until it can go in
const PACK = {
  dmg: 1.4,
  more: 0.5,
  room: 16,
  far: 320,
  apart: [0.55, 0.9],
  leash: 420,
  wait: 45,
  most: 12,
  sore: [0.4, 0.5],
  moment: 2.5,
  quick: 1,
  clear: 25,
  tired: 0.75,
  berth: 30,
  guns: 0.6,
  first: 0.3,
  shell: { near: 22, time: 3 },
  legs: 0.35,
};
/* ---------- your squad ---------- */
const SQUAD = {
  most: 4,
  pilots: ['Bluey', 'Kez', 'Macca', 'Jaz'],
  // what a 55-tonne squadmate adds to the enemy's strength, where you alone are 1, and how much weight matters
  worth: 0.55,
  heavy: 0.8,
  // how much your own weight counts, where 55 tonnes changes nothing. It never makes a wave weaker than it was
  own: 1,
  // a stronger wave has mostly heavier enemies: one more for each `more` of its strength, never above `foes`, and what is
  // left over goes into their armour, up to this much. same: how many of one kind, if there are others
  foes: 6,
  more: 1.1,
  same: 2,
  armour: 1.6,
  // who takes the place of whom in it, from light to heavy
  rungs: [
    ['magpie', 'dingo', 'geckoR'],
    ['goanna', 'kookaburra', 'wolfspiderR'],
    ['koala', 'kangarooR', 'pelicanR'],
    ['cassowary', 'greatwhiteR'],
  ],
  // kinds that can stand in for each other when a wave grows
  like: [
    ['magpie', 'dingo', 'geckoR'],
    ['goanna', 'kookaburra', 'wolfspiderR'],
    ['koala', 'cassowary', 'kangarooR', 'pelicanR', 'greatwhiteR'],
    // one is plenty of these, so they bring lighter friends
    ['goanna', 'magpie', 'dingo', 'blackrockR'],
    ['dingo', 'magpie', 'dingo', 'redback'],
  ],
  // places beside and behind you
  spots: [
    [-34, 12],
    [34, 12],
    [-62, 38],
    [62, 38],
    [0, 52],
  ],
  // where they stand in the picture on the start screen
  pose: [
    [-24, -8],
    [2, -26],
    [-34, -34],
    [20, -44],
  ],
  // whoever is in your sights looks this much closer to them, and the enemy they have looks this much closer still
  help: 0.6,
  loyal: 0.8,
  // how much further away somebody looks to the enemy for each of them already shooting at them
  crowd: 0.35,
  // share of a weapon's damage on top of the usual for pilots
  dmg: 1.5,
  // the distance each weapon likes
  likes: {
    mg: 75,
    llaser: 170,
    laser: 200,
    cannon: 170,
    flak: 42,
    rail: 420,
    litho: 420,
    rotary: 130,
    burst: 220,
    micron: 180,
    dual: 200,
    typhoon: 160,
    furnace: 32,
    missile: 290,
    swarm: 320,
  },
  // closer than the first is a brawler, further than the second keeps its distance
  manner: [110, 235],
  // ideas for a squad, best mates first: mech and number of the layout in ROLE
  ideas: [
    {
      n: 'One of each',
      d: 'a wall in front, a sniper behind, missiles over the top and a raider round the side.',
      mates: [
        ['wombat', 1],
        ['brolga', 'std'],
        ['pelican', 'std'],
        ['quoll', 2],
      ],
    },
    {
      n: 'The pack',
      d: 'fast and light. They surround one enemy at a time, and few new ones come.',
      mates: [
        ['bilby', 2],
        ['quoll', 1],
        ['wren', 2],
        ['bilby', 1],
      ],
    },
    {
      n: 'The wall',
      d: 'heavy, slow and close. It draws the biggest waves.',
      mates: [
        ['greatwhite', 1],
        ['saltie', 1],
        ['wombat', 1],
        ['pelican', 3],
      ],
    },
    {
      n: 'The long arm',
      d: 'snipers and missiles from far away. Somebody has to keep the enemy off them: you.',
      mates: [
        ['brolga', 'std'],
        ['pelican', 'std'],
        ['frilled', 0],
        ['greatwhite', 0],
      ],
    },
  ],
};
// the one sent ahead. ahead: metres in front of you, towards what the mission wants or where you were looking. keep:
// how far it stays from anybody it has found. fight: how near they must be before it shoots. sore: seconds it fights
// back after a hit. rest: how far from you the others go meanwhile. eyes: how much further it sees while it does nothing else
const SCOUT = { ahead: 280, keep: 200, fight: 60, sore: 5, rest: 90, eyes: 1.25 };
// what a pilot does in every fight, picked before it. n: as short as it must be for the lists. does: after the weapons,
// in a sentence. d: all of it, on a card beside the list. leash, wide: as for an order. role: how they fight, whatever their weapons are good for, and `range`
// how much of the usual distance they want. keeps: stays with it under every order in `KEEP`, and not only the first.
// shadow, station: metres from the enemy it follows, and `shy` how near one may come. A scout stays outside the enemy's
// sight if its own reaches that far. calls: seconds before it names the same one again. sweep: how far to either side a
// scout looks while it has found nobody, and how fast
const JOB = {
  own: {
    n: 'Own judgement',
    does: 'fights as the mech suits best',
    d: 'Stays near you and goes after whatever any of you can see, at the distance their weapons are best at. Jams and sends up a drone when it seems a good idea, if they have them.',
  },
  scout: {
    n: 'Scout',
    does: 'goes ahead, stays out of fights and tells you who is there',
    d: 'Walks ahead of you, then follows the enemy from about 300 metres, so you always know where they are. Sends up a drone early, if they have one. Shoots only at somebody within 60 metres. Hold here and Fall back call them in, With me sends them out again.',
    keeps: true,
    shadow: 340,
    shy: 250,
    calls: 25,
    sweep: [0.8, 0.12],
  },
  jam: {
    n: 'Jam',
    does: 'follows the enemy at a distance, jams them and holds fire',
    d: 'Stays about 180 metres from the enemy nearest to you and jams everybody in reach, so they shoot worse at all of you. Shoots only at somebody within 60 metres. The enemy can see a mech that jams. Hold here and Fall back call them in, With me sends them out again.',
    keeps: true,
    station: 180,
    shy: 140,
  },
  guard: {
    n: 'Guard me',
    does: 'stays at your side and shoots from there',
    d: 'Keeps close beside you wherever you go, and shoots at whoever comes in reach. Never runs after anybody.',
    leash: 140,
    wide: 0.6,
  },
  push: {
    n: 'Go in hard',
    does: 'charges, and fights up close',
    d: 'Closes to half the usual distance and goes further from you to do it. Best with a heavy mech and short-ranged guns. Draws a lot of fire.',
    leash: 420,
    role: 'brawl',
    range: 0.5,
  },
  far: {
    n: 'Hang back',
    does: 'keeps its distance and shoots from far off',
    d: 'Shoots from as far as the weapons allow, and backs away from anybody who comes close. Best with missiles, lasers and rail cannons.',
    role: 'standoff',
    range: 1.25,
  },
};
// the orders under which a scout and a jammer carry on. Hold and Fall back call them in
const KEEP = ['with', 'attack', 'spread', 'scout'];
// what you can tell the squad, in the order of the keys. leash: metres from you they will fight. wide: how much
// further apart they stand. near: they keep to their place and only shoot from it. target: needs somebody in your sights
const ORDER = {
  with: {
    n: 'With me',
    say: 'with me',
    d: 'Everybody does the job you gave them, near you',
    leash: 260,
    wide: 1,
  },
  hold: {
    n: 'Hold here',
    say: 'hold here',
    d: 'Stay where they are, and shoot what comes in reach',
    leash: 1e4,
    wide: 1,
    near: true,
    hold: true,
  },
  attack: {
    n: 'Attack my target',
    say: 'attack the',
    d: 'Everybody goes for the enemy in your sights, however far, until it is down',
    leash: 700,
    // seconds they go on looking for one that is out of sight
    lost: 8,
    wide: 1,
    target: true,
  },
  back: {
    n: 'Fall back',
    say: 'fall back',
    d: 'Break off, come to you and stay close, shooting on the way',
    leash: 0,
    wide: 0.75,
    near: true,
  },
  spread: {
    n: 'Spread out',
    say: 'spread out',
    d: 'Go wide on both sides, and pick a different enemy each',
    leash: 380,
    wide: 2.6,
  },
  scout: {
    n: 'Scout ahead',
    say: 'scout ahead',
    d: 'The best scout goes in front, holds fire, and shows you what is there. The rest stay with you',
    leash: 1e4,
    wide: 1,
    near: true,
    scout: true,
  },
};
// the calls for waves that have grown, which name nobody. These are recorded too
const CROWD = [
  'Wave one. Wee ones, but plenty of them. Stay together.',
  "Wave two. They've brought more this time. Watch for missiles.",
  "Wave three. A proper pack of them. Watch each other's backs.",
  "Wave four. The big brutes are coming, and they've brought company.",
  "Last wave. Everything they've got. This is it, lads.",
];
// seconds before the first wave, between waves, and after choosing to keep fighting
const GAP = { first: 1.6, next: 4.5, more: 2 };
// share of armour given back, and the least any section is left with
const REPAIR = { wave: 0.4, more: 0.6, least: 0.45 };
/* ---------- every mech ---------- */
// armour by section for a mech with hp 1
const ARMOUR = { HD: 40, CT: 125, LT: 75, RT: 75, LA: 55, RA: 55, LL: 80, RL: 80 };
// armour you add or remove in the bay: share a step, steps each way, and points of armour to the tonne
const PLATE = { step: 0.2, max: 2, perTonne: 60 };
/* ---------- what goes inside: engines, plating and extras ---------- */
// slots: room it takes. power: divided by what the chassis needs, then raised to the figures in PUSH. heat: made a
// second at a full run
const ENGINE = {
  none: { n: 'No engine', t: 0, slots: 0, power: 0, heat: 0, d: 'Nothing to make it go.' },
  cicada: {
    n: 'Cicada 60',
    t: 2,
    slots: 2,
    power: 60,
    heat: 0.8,
    d: 'Tiny, light and cool. It leaves room for everything except hurry.',
  },
  possum: { n: 'Numbat 90', t: 3.5, slots: 3, power: 90, heat: 1.4, d: 'What the Bilby was drawn around.' },
  wallaby: {
    n: 'Potoroo 130',
    t: 6.5,
    slots: 4,
    power: 130,
    heat: 2.2,
    d: 'What the Frilled Lizard was drawn around.',
  },
  brumby: {
    n: 'Brumby 180',
    t: 11,
    slots: 5,
    power: 180,
    heat: 3.4,
    d: 'What the Pelican was drawn around. Wild in anything smaller.',
  },
  buffalo: {
    n: 'Buffalo 240',
    t: 16,
    slots: 7,
    power: 240,
    heat: 5.6,
    d: 'Shifts anything. Bring heat sinks.',
  },
  cyclone: {
    n: 'Cyclone 310',
    t: 23,
    slots: 9,
    power: 310,
    heat: 8.6,
    d: 'Fills the core and roasts it. Fast, for as long as you can keep it cool.',
  },
};
const PUSH = { spd: 0.45, acc: 0.7, turn: 0.15 };
// special plating, over the armour every chassis comes with (`none`). It has no weight of its own.
// k: multiplies the armour of every section, from above 0.5 up to 1.5. w: multiplies the weight of that armour.
// slots: taken in every armoured section. cost: 1 cheap to 5 ruinous, not charged yet
const PLATING = {
  none: { n: 'Chassis armour', k: 1, w: 1, slots: 0, cost: 0, d: 'What the chassis comes with.' },
  foam: {
    n: 'Foamed alloy',
    k: 0.6,
    w: 0.35,
    slots: 1,
    cost: 2,
    d: 'Barely there. For mechs that don’t plan to be hit.',
  },
  ceramic: {
    n: 'Ceramic',
    k: 1.25,
    w: 1.4,
    slots: 1,
    cost: 3,
    d: 'Hard tiles over the chassis armour. Heavy for what it stops.',
  },
  weave: {
    n: 'Titanium weave',
    k: 1,
    w: 0.6,
    slots: 2,
    cost: 4,
    d: 'As strong as the chassis armour at three fifths the weight, but bulky.',
  },
  laminate: {
    n: 'Laminate',
    k: 1.5,
    w: 1.3,
    slots: 2,
    cost: 5,
    d: 'The best there is. Thick, and priced like a ferry.',
  },
};
// extras. in: the sections that take one. max: how many in each. They stop working when their section is lost
const MOD = {
  sink: {
    n: 'Heat sink',
    t: 1,
    slots: 1,
    max: 4,
    in: ['CT', 'LT', 'RT', 'LA', 'RA', 'LL', 'RL'],
    cool: 1.6,
    s: 'Sheds 1.6 heat/s',
    d: 'Carries heat out of the engine and the guns. Works better in water.',
  },
  pad: {
    n: 'Shock padding',
    t: 1,
    slots: 1,
    max: 1,
    in: ['CT', 'LT', 'RT', 'LA', 'RA', 'LL', 'RL', 'HD'],
    cut: 0.15,
    s: '15% less damage here',
    d: 'Takes the sting out of every hit on the section it’s in.',
  },
  optics: {
    n: 'Long optics',
    t: 0.5,
    slots: 1,
    max: 1,
    in: ['HD'],
    see: 1.45,
    zoom: 1,
    leaves: 6,
    eye: 1,
    s: 'See 45% further, and past leaves',
    d: 'You make out enemies from 45% further off and through six times as many leaves, and zoom goes one step closer. A head has room for one sight.',
  },
  scope: {
    n: 'Spotting scope',
    t: 0.5,
    slots: 1,
    max: 1,
    in: ['HD'],
    eye: 1,
    far: 1.76,
    zoom: 1,
    s: 'See 76% further, zoomed in',
    d: 'Zoomed in, you make out enemies from 76% further off, but only those you look at. Zoom goes one step closer. A squadmate uses it standing still. A head has room for one sight.',
  },
  fogeye: {
    n: 'Fog glass',
    t: 0.5,
    slots: 1,
    max: 1,
    in: ['HD'],
    eye: 1,
    murk: 2,
    s: 'See twice as far in fog and rain',
    d: 'Plain sight reaches twice as far in fog and dust, and nearly as far in rain as on a clear day. It does nothing in clear weather. A head has room for one sight.',
  },
  cooled: {
    n: 'Cooled thermal',
    t: 1,
    slots: 2,
    max: 1,
    in: ['HD'],
    eye: 1,
    heat: 1.4,
    dry: 1,
    pierce: 1,
    s: 'Thermal: 40% further, and through smoke',
    d: 'Thermal sight reaches 40% further, looks straight through smoke, and no longer minds rain or hot sand. Press N for it. A head has room for one sight.',
  },
  owl: {
    n: 'Owl glass',
    t: 0.5,
    slots: 1,
    max: 1,
    in: ['HD'],
    eye: 1,
    dark: 2,
    s: 'See twice as far in the dark',
    d: 'Plain sight reaches twice as far at night, in its own colours. Night vision still sees further, but only in green. A head has room for one sight.',
  },
  computer: {
    n: 'Aiming computer',
    t: 1,
    slots: 1,
    max: 1,
    in: ['HD'],
    still: 0.5,
    lock: 0.5,
    s: 'Steadier aim, quick lock',
    d: 'Halves how far your shots stray and your zoomed aim wanders, and missiles lock in half the time.',
  },
  scanner: {
    n: 'Ground scanner',
    t: 1,
    slots: 1,
    max: 1,
    in: ['HD'],
    range: 240,
    track: 2,
    s: 'Finds them behind cover',
    d: 'Feels footsteps within 240 metres, through hills, buildings and trees, and tracks lost enemies twice as long.',
  },
  loader: {
    n: 'Quick loader',
    t: 1,
    slots: 1,
    max: 1,
    in: ['LT', 'RT', 'LA', 'RA'],
    cd: 0.85,
    s: 'Reloads 15% faster',
    d: 'Speeds up the weapon in the same section. It heats up faster too.',
  },
  jets: {
    n: 'Jump booster',
    t: 1,
    slots: 1,
    max: 1,
    in: ['LL', 'RL'],
    lift: 0.1,
    burn: 0.2,
    s: '10% stronger jumps',
    d: 'Each one adds 10% to your climb and 20% to how long the jets burn. It does nothing without jump jets.',
  },
  gyro: {
    n: 'Steady gyro',
    t: 1,
    slots: 1,
    max: 1,
    in: ['HP'],
    move: 0.4,
    s: 'Aim well on the move',
    d: 'Running and jumping throw your aim off by 60% less.',
  },
};
// a sight that does the work of three, each a little worse. warm: heat a second it makes
MOD.barn = {
  of: 'cooled',
  n: 'Barn owl',
  rare: 2.8,
  t: 1,
  slots: 2,
  max: 1,
  in: ['HD'],
  eye: 1,
  murk: 1.6,
  dark: 1.6,
  heat: 1.2,
  dry: 1,
  pierce: 1,
  warm: 1.5,
  s: 'Fog, dark and smoke, all in one',
  d: 'Plain sight reaches 60% further in fog and in the dark, and thermal 20% further, straight through smoke. It makes 1.5 heat a second. A head has room for one sight.',
};
MOD.smoke = {
  n: 'Smoke grenades',
  t: 1,
  slots: 1,
  max: 1,
  in: ['LT', 'RT'],
  uses: 3,
  s: 'A wall of smoke, three times',
  d: 'A wall of smoke in front of you for 16 seconds, three times in a fight. Nobody sees through it, you included, except with a Cooled thermal or a Barn owl. Ordinary thermal only sees through thin smoke. Press G.',
};
// electronic warfare. only: the one mech with the aerials for them. of: a rare one, and what it is made from
Object.assign(MOD, {
  jammer: {
    n: 'Jammer',
    t: 2.5,
    slots: 2,
    max: 1,
    in: ['LT', 'RT'],
    only: 'possum',
    jam: 0.2,
    s: 'Spoils their aim by 20%',
    d: 'Enemies within 250 metres shoot worse at all of you, and some of their missiles lose their way. It makes heat, and you can’t hide while it runs. Skill, and knowing the mech, make it stronger. J turns it on and off.',
  },
  hush: {
    of: 'jammer',
    n: 'Lyrebird jammer',
    rare: 2.6,
    t: 2.5,
    slots: 2,
    max: 1,
    in: ['LT', 'RT'],
    only: 'possum',
    jam: 0.3,
    s: 'Spoils their aim by 30%',
    d: 'A jammer that plays their own signals back to them. Half as strong again as the ordinary one, and just as hot. J turns it on and off.',
  },
  drone: {
    n: 'Scanning drones',
    t: 2,
    slots: 2,
    max: 1,
    in: ['LT', 'RT'],
    only: 'possum',
    launches: 2,
    life: 30,
    s: 'Two drones, 30 seconds each',
    d: 'Two for each fight. One flies 150 metres up for 30 seconds, and all of you know what it sees. It sees badly through trees and fog, and they will shoot at it. B sends it the way you look.',
  },
});
// jump jets in a mech that isn't yours are part of it: its own power and time, and this much heat a second, for each weight
// in SIZES. hot: the heat at which any jets cut out, before the mech would shut down. wise: above this no pilot jumps
// unless stuck
const THRUST = { heat: [20, 24, 28], hot: 92, wise: 55 };
// jump jets: one set for each leg, and a single set gives half a jump. They come in three weights, each for mechs from and up
// to so many tonnes, and of three sorts. t: tonnes a set. lift: the share of the jump a mech was drawn with, and burn: of the
// seconds. hot: times the heat for that weight in THRUST, a second of thrust
const SIZES = [
  { id: 'L', n: 'Light', from: 0, to: 45, t: 0.5, slots: 1 },
  { id: 'M', n: 'Medium', from: 46, to: 79, t: 1, slots: 1 },
  { id: 'H', n: 'Heavy', from: 80, to: 1e3, t: 2, slots: 2 },
];
const JUMPS = {
  hop: {
    n: 'Hopper',
    k: 1,
    lift: 1,
    burn: 1,
    hot: 1,
    s: 'Jump jets. The usual sort',
    d: 'The jets most mechs leave the works with.',
  },
  glide: {
    n: 'Glider',
    k: 1.5,
    lift: 0.8,
    burn: 1.7,
    hot: 0.6,
    s: 'Jump jets. Longer, cooler',
    d: 'They push less, for much longer, and stay cooler. Heavier than the others.',
  },
  kick: {
    n: 'Kicker',
    k: 1.5,
    lift: 1.35,
    burn: 0.75,
    hot: 1.7,
    s: 'Jump jets. Stronger, hotter',
    d: 'Up in a blink, hot as a stove, and soon empty.',
  },
};
SIZES.forEach((Z, i) => {
  for (const [x, J] of Object.entries(JUMPS))
    MOD[x + Z.id] = {
      n: `${Z.n} ${J.n}`,
      t: Z.t * J.k,
      slots: Z.slots,
      max: 1,
      in: ['LL', 'RL'],
      from: Z.from,
      to: Z.to,
      jump: x,
      lift: J.lift,
      burn: J.burn,
      hot: J.hot * THRUST.heat[i],
      s: J.s,
      d: `${J.d} Jump jets for mechs ${Z.from ? (Z.to < 1e3 ? `of ${Z.from} to ${Z.to} t` : `of ${Z.from} t and up`) : `up to ${Z.to} t`}. One set goes in each leg, and one alone gives half the jump. Thrust makes ${+(J.hot * THRUST.heat[i]).toFixed(1)} heat a second with both.`,
    };
});
const sizeOf = t => SIZES.find(Z => t <= Z.to);
// every mech of yours that can jump leaves the works with a pair of Hoppers. `base` and `room` in KIND still count them as
// part of the chassis, so here they come off one and out of the other
for (const K of Object.values(KIND))
  if (K.room && K.jv) {
    const Z = sizeOf(K.t),
      x = 'hop' + Z.id;
    K.base = +(K.base - 2 * Z.t).toFixed(2);
    K.room = { ...K.room, LL: K.room.LL + Z.slots, RL: K.room.RL + Z.slots };
    K.mod = { ...K.mod, LL: { ...K.mod?.LL, [x]: 1 }, RL: { ...K.mod?.RL, [x]: 1 } };
  }
// hide: the share of the usual distance taken off, standing still, at a slow walk and from `fast` (a share of top
// speed) up. trees: more with one within `near` metres, and `most` of all. shot: seconds it shows after firing. hot:
// the heat above which it can't hide. fade, show: how fast it goes and comes back, in shares a second.
// ambush: `dmg` times the damage within `near` metres, from more than `behind` radians off where they look, or from
// somebody they haven't noticed. gap: seconds between mentions.
// jam: metres, the most it can ever take, heat a second, and the heat at which it stops.
// drone: metres up, out from you and around, how it climbs, flies and turns, how far it sees, its armour and size.
// skill: seconds longer for each point. sport: the share of the enemy that shoots at it, from `shot` metres, and `miss`
// how much of their usual error they make. mate: what a squadmate goes by: heat to jam from, seconds without a sight of
// anybody before the drone goes up, and how wrong its direction may be
// foe: the raiders' own. jam: the share of your aim their jammer takes, on for `last` seconds and then off for `rest`.
// heard: metres at which a running jammer gives itself away. drones: how many each brings, up for `life` seconds and `r`
// metres to hit. blind: seconds without a sight of you before one goes up, from at most `from` metres. tells: seconds
// everybody knows where you are after it has seen you. static: metres things wander on a jammed map
const EWAR = {
  hide: {
    still: 0.84,
    walk: 0.72,
    run: 0.2,
    fast: 0.75,
    trees: 0.07,
    near: 13,
    most: 0.91,
    shot: 4,
    hot: 65,
    fade: 0.6,
    show: 4,
  },
  ambush: { near: 40, behind: 1.9, dmg: 2.5, gap: 1.5 },
  jam: { range: 250, most: 0.5, heat: 5, hot: 88 },
  drone: {
    high: 150,
    out: 170,
    climb: 45,
    fast: 45,
    slow: 22,
    turn: 0.4,
    see: 480,
    hp: 10,
    r: 3,
    size: 1.7,
    skill: 3,
    sport: 0.4,
    shot: 420,
    miss: 0.25,
  },
  mate: { cool: 45, blind: 3, eager: 1, wild: 0.9 },
  foe: {
    jam: 0.35,
    last: 16,
    rest: 9,
    heard: 500,
    drones: 1,
    life: 40,
    r: 5,
    blind: 4,
    from: 700,
    tells: 2,
    static: 55,
  },
};
// ready-made layouts. arm, sh: weapons for arms and torsos, best first. eng: engine sizes above the usual. mod: extras,
// most wanted first. jets: which sort of JUMPS, or none at all. first: shoulders get first call on the weight. cool: share of the weapons' heat the sinks should carry off
const ROLE = [
  {
    n: 'Long range',
    d: 'sees far, aims well, keeps away. No jump jets.',
    arm: ['litho', 'rail', 'laser', 'cannon', 'llaser'],
    sh: ['laser', 'missile', 'llaser'],
    eng: 0,
    ac: {},
    mod: [
      ['HD', 'optics'],
      ['HD', 'computer'],
      ['RA', 'loader'],
    ],
    cool: 0.7,
  },
  {
    n: 'Brawler',
    d: 'gets close and hits hard.',
    jets: 'hop',
    arm: ['flak', 'cannon', 'mg'],
    sh: ['swarm', 'missile', 'mg'],
    eng: 0,
    ac: { acc: 1 },
    mod: [
      ['CT', 'pad'],
      ['HP', 'gyro'],
      ['LT', 'pad'],
      ['RT', 'pad'],
    ],
    cool: 0.6,
  },
  {
    n: 'Raider',
    d: 'fast, and steady on the run.',
    jets: 'hop',
    arm: ['laser', 'llaser', 'mg'],
    sh: ['missile', 'llaser', 'mg'],
    eng: 1,
    ac: { spd: 2, turn: 1 },
    mod: [
      ['HP', 'gyro'],
      ['LL', 'jets'],
      ['RL', 'jets'],
    ],
    cool: 0.6,
  },
  {
    n: 'Hunter',
    d: 'finds them behind cover, with missiles that lock fast.',
    first: true,
    jets: 'hop',
    arm: ['cannon', 'laser', 'llaser', 'mg'],
    sh: ['swarm', 'missile', 'llaser', 'mg'],
    eng: 0,
    ac: {},
    mod: [
      ['HD', 'scanner'],
      ['HD', 'computer'],
      ['LT', 'loader'],
    ],
    cool: 0.6,
  },
];
// leg and hip motors, up to `max` steps of each. t: share of the mech's own weight a step adds. The rest is what a
// step adds to top speed, to how fast it gets going, and to turning (legs and torso)
const ACTUATOR = { max: 2, t: 0.015, spd: 0.18, acc: 0.6, turn: 0.3 };
// used when a mech doesn't set its own
// twist: how far the torso turns from the legs, in radians
const USUAL = { acc: 1.7, tors: 4.5, burn: 1.9, re: 0.24, twist: 2.2, girth: 3.4 };
// a mech going through its paces in the bay. ready: seconds before a shot. rest: after a move. burst: seconds of a quick
// gun. cool: until a charged gun has cooled. beam: metres of a laser. missile: metres a second. twist, up: how far it aims, in
// radians. jump: seconds in all, and of thrust. hook: metres it flies, and seconds out and back
const PACES = {
  ready: 0.4,
  rest: 1.2,
  burst: 1.4,
  cool: 3.6,
  load: 7,
  fuel: 7.5,
  beam: 90,
  missile: 90,
  twist: 1.2,
  up: 0.35,
  jump: { long: 2.2, burn: 0.09 },
  hook: { far: 22, out: 0.3, haul: 0.8 },
};
// `climb` is speed lost for each metre gained per metre walked, down to `steep`. `tree` is what pushing one over costs
const WALK = {
  back: 0.6,
  wade: 0.72,
  mud: 0.6,
  // on a road: the share of your speed, and how much of any mud you still feel
  road: 1.15,
  firm: 0.25,
  // how muddy open ground gets in the rain
  rain: 0.22,
  // with one leg gone: the share of your speed left, and the most that can be in metres a second, so that a light mech
  // limps too. `limp` is the share left of your turning. With both gone the fight is over
  lame: [0.2, 4.5],
  limp: 0.5,
  hot: 0.8,
  hotAt: 78,
  climb: 0.9,
  steep: 0.3,
  tree: 0.9,
  // how quickly one that was thrown back gets there
  reel: 7,
};
const JET = { lift: 58, top: 21, kick: 9, fall: 34 };
// heat lost a second on land and in the water, and what happens at the limit
// hull: what your own chassis sheds before heat sinks. idle: share of an engine's heat it makes standing still.
// An engine alone never takes you past `run`
// bar: the heat at which the bar on the screen turns from yellow to orange, and to red
const HEAT = {
  cool: 7.5,
  wet: 10.5,
  max: 100,
  off: 10,
  after: 96,
  hull: 6,
  idle: 0.3,
  run: 92,
  bar: [50, 80],
};
// shut down by heat, you can't see. How fast the picture goes and comes back, in shares a second, how far it is
// smeared, as a share of the screen's height, and how much of its light and dark is left
const BLIND = { go: 3, back: 0.9, blur: 0.11, left: 0.3 };
// how far below the surface a mech counts as wading, how far shots carry under water, and the share of
// damage left by then. An explosion in the water reaches everyone wading within `blast` metres
// what is stirred up in the water. n: squares each way, a power of two, and metres to a square. every: seconds between
// repaints. settle, foam: seconds in which most of it is gone. spread: how fast it drifts apart. sleep: seconds after
// the last of it that there is nothing left to do. from: how deep a mech wades before it stirs anything. deep: metres
// at which half of it stays down. mech: metres wide, silt and foam for each metre walked by one of 55 tonnes. ship and
// blast: the same, for each metre sailed and for an explosion
const SILT = {
  n: 256,
  cell: 3,
  every: 0.1,
  settle: 18,
  foam: 3,
  spread: 0.3,
  sleep: 80,
  from: -0.6,
  deep: 9,
  mech: [7, 0.2, 0.13],
  ship: [9, 0, 0.09],
  blast: [9, 0.7, 0.6],
};
const WATER = { depth: -2, reach: 400, shell: 0.55, laser: 0.4, blast: 26, missile: 0.5, rail: 0.35 };
// homing missiles: speed at launch, speed gained, seconds of flight, and how hard they turn far and near. apart: seconds
// between two of a salvo. bend: seconds before one starts to steer. warm: how many times as hard they turn after somebody
// stone cold, and after somebody about to shut down
const HOMING = { v: 70, gain: 60, life: 7, turn: 3.2, near: 7, apart: 0.07, bend: 0.45, warm: [0.88, 1.2] };
// the smoke they leave: metres between puffs, how big each starts, how fast it swells, and seconds until it is gone
const TRAIL = { gap: 1.3, size: 0.3, swell: 0.95, life: 1.5 };
// how far your shots stray, in radians: always, and what running flat out or being in the air adds. Zoomed in, it is
// mostly the view that wanders: `sway` times as much, with `zoomed` of the stray left for the shots themselves
const AIM = { still: 0.007, run: 0.007, air: 0.012, sway: 0.9, zoomed: 0.35 };
const LOCK = { time: 1.5, fade: 1.5 };
/* ---------- enemy pilots ---------- */
// the Litho-Strike: a rail cannon that charges before it fires. fade: seconds until a full charge is gone, when it can't
// fire after all. hold: heat a second while it is kept charged. cool: seconds until its coils are cold after a shot. vent:
// the least time worth opening its vents for. slow: metres a second at which a mech still counts as standing still. What
// a mech does better with one is `litho` in KIND: how much faster it charges standing still, its share of the heat of a
// shot, and of keeping it charged
const LITHO = { fade: 1, hold: 2, cool: 2.2, vent: 0.8, slow: 1 };
// the rail cannon. cool: seconds after a shot until the coil nearest to the body is cold, and apart: how much sooner each
// one further out is
const ETCH = { cool: 2, apart: 0.35 };
// the barrels of the Caliber-Storm. down: seconds until they stand still. steps: how many times you hear them get faster.
// kick: how far each shot pushes them back. It opens its vents after `vent` shots or more, once it has rested `rest` seconds
const SPIN = { down: 1.6, steps: 5, kick: 0.055, vent: 20, rest: 0.8 };
// the shell of the Flak-Strike. life: seconds it flies. fuse: metres from somebody at which it goes off. far: metres its
// pieces reach, where they do `least` of their damage. wide: how many sections of one mech they spread over. hit: share of
// it that goes into what it hits head on. size: of the explosion. mines: metres at which it sets one off
const BURST = { life: 1.4, fuse: 7, far: 14, least: 0.3, wide: 5, hit: 0.5, size: 0.8, mines: 5 };
// how the pulse lasers move and glow. charge: seconds before it is loaded that its lenses begin to glow. fade: seconds they
// take to cool. kick: how far each beam pushes the barrel back, and light: that of the light laser. turn: how far the focus ring winds up. It opens its vents
// once it has been loaded for `rest` seconds
const PULSE = { charge: 0.6, fade: 0.7, kick: 0.16, light: 0.05, turn: 1.05, rest: 0.35 };
// how the plain guns move. kick: how far a barrel of the machine gun jumps back, bolt: and its bolt, and fade: how fast both
// return. feed: how far its drum turns with every shot. out: metres an empty case flies, in `gone` seconds. rest: seconds
// before one is loaded in the bay. up: seconds a launcher takes to open, and hold: how long it stays open after the last
// missile. fill: seconds before it is ready again that the first new missile is in its tube. look: how far its eye turns
const GUNS = {
  kick: 0.06,
  bolt: 0.05,
  fade: 25,
  feed: 0.3927,
  out: 0.4,
  gone: 0.09,
  rest: 0.5,
  up: 0.15,
  hold: 0.5,
  fill: 0.8,
  look: 0.35,
};
// the Typhoon. life: seconds a rocket burns. turn: how fast yours swing round to where you aim. near: metres from there at
// which they stop doing so. cone: how far off that may be, as a cosine: look away and they fly straight on. blast: metres it reaches, and share: how much of the damage others get there, less further out.
// lull: seconds without a shot before the empty tubes are filled again, one by one. down: seconds its doors take to shut.
// doors: how far they open. apart: metres between two tubes, before the size of the mech.
// smoke: how long its trail lasts beside a missile's, so that a dozen don't hide who you are aiming at
const ROCKET = {
  life: 4.4,
  turn: 5,
  near: 8,
  cone: 0.9,
  blast: 9,
  share: 0.5,
  lull: 1.4,
  down: 0.7,
  doors: 2.95,
  apart: 0.348,
  smoke: 0.45,
  across: 4,
};
// the Furnace. far: metres a flame reaches. gap: metres between two puffs of it, size: of the first, and swell: how much
// each metre adds. ragged: how far they stray from a straight line, beside their size. cools: share of its colour that a
// puff has lost for each metre. weigh: the least and the most that the weight of whoever it hits changes the heat. ours: heat at which
// it stops for you and your squad, so that only your own guns can shut you down. hot: seconds until the nozzle glows
// white, and cool: until it is dark again. vent: licks before it has something to cool. rest: seconds before it does.
// lid: how far its cover opens in the bay
const FLAME = {
  far: 45,
  gap: 1.3,
  size: 0.42,
  swell: 0.04,
  ragged: 1.5,
  cools: 0.018,
  weigh: [0.6, 1.4],
  ours: 99,
  hot: 2.5,
  cool: 3,
  vent: 12,
  rest: 0.3,
  lid: 1.5,
};
// the Missile storm, which lies in the shoulder. open: seconds its lid takes to open, before the first missile. smoke: how long
// it stays open after the last one, and wisps: puffs a second meanwhile. Its missiles go straight up, and `bend` seconds later
// they turn for their target. near: how hard they turn close to it, which is less than others do, or a storm would be as good
// at 40 metres as at 400. clear: metres of open air they need over them for that. Under a roof they go off at a slant. lean,
// stray: how far they lean ahead, and apart
const STORM = { open: 0.2, smoke: 0.6, wisps: 14, bend: 0.2, near: 6, clear: 70, lean: 0.12, stray: 0.1 };
// what stands on a shoulder. wide: metres from its middle at which its foot is measured, in eight places. over: how many of
// them may be higher than its foot. deep: how far down its plate reaches at most, and sunk: how far into the armour
const SEAT = { wide: 0.6, over: 4, deep: 1.4, sunk: 0.12 };
// the well of a Missile storm in a shoulder. aside, along: metres it may move to where the armour is flattest, looked at every
// `step` metres, and slide: what a metre of that weighs against a metre it sticks out. half: half its width and length, and
// open: those of its mouth. plate: how high its tubes end. back: metres it keeps from the middle of what rides on the back,
// and clash: what a metre too close to that, or to a storm on the other shoulder, weighs
const NEST = {
  aside: 0.6,
  along: 0.9,
  step: 0.15,
  slide: 0.3,
  half: [0.9, 0.65],
  open: [0.72, 0.46],
  plate: 0.13,
  back: 0.7,
  clash: 3,
};
// a gun on an arm. sunk: how far its back goes into the armour. bite: metres of its back end that count as touching, and least: how
// many of nine lines through that end have to meet armour there. step
// and wide: how far apart, and how far out, it looks for armour if there is none behind it. slide: how much a metre back
// weighs against a metre aside
const GRIP = { sunk: 0.08, bite: 1, least: 4, step: 0.25, wide: 2, slide: 0.5 };
const PILOT = {
  // seconds they remember you, and seconds between rough guesses when they have lost you
  track: 10,
  search: 18,
  // with a wall in the way, how much further round you they look for a spot they can walk to, in radians, and how much
  // closer to you. skin: how much of their width has to fit past. felt: seconds after
  // touching a wall in which being stuck is put down to it
  walls: { round: [0, 0.5, 1, 1.5, 2.2], closer: [0.6, 0.3], skin: 0.9, felt: 8 },
  // metres at which they hear you shoot
  hears: 700,
  // seconds before they shoot in wave one
  grace: 6,
  // they hold fire above this heat, and gain less heat than you
  hot: 85,
  heat: 0.45,
  missiles: { missile: 5, swarm: 9 },
  // the distance at which they start to use each weapon
  range: {
    mg: 125,
    llaser: 420,
    laser: 340,
    cannon: 420,
    flak: 95,
    rail: 640,
    litho: 640,
    rotary: 300,
    burst: 400,
    micron: 400,
    dual: 340,
    typhoon: 320,
    furnace: 43,
    missile: 520,
    swarm: 520,
    claw: 40,
    maul: 29,
    hook: 85,
    spine: 560,
    sting: 15,
  },
  // how much tougher all of them are than their machines, and how much harder they hit, on top of what follows
  armour: 1.2,
  power: 1.15,
  // share of the weapon's damage, and how much longer it takes to reload
  dmg: {
    mg: 0.4,
    llaser: 0.5,
    laser: 0.33,
    cannon: 0.6,
    flak: 0.3,
    rail: 0.3,
    litho: 0.3,
    rotary: 0.4,
    burst: 0.4,
    micron: 0.4,
    dual: 0.33,
    typhoon: 0.4,
    furnace: 0.35,
    missile: 0.62,
    swarm: 0.55,
    claw: 0.5,
    maul: 0.5,
    hook: 0.5,
    spine: 0.53,
    sting: 0.5,
  },
  reload: {
    mg: 1.6,
    llaser: 1.6,
    laser: 1.5,
    cannon: 1.6,
    flak: 1.8,
    rail: 1.8,
    litho: 1.8,
    rotary: 1.6,
    burst: 1.8,
    micron: 1.6,
    dual: 1.5,
    typhoon: 1.6,
    furnace: 1,
    missile: 1.5,
    swarm: 1.6,
    hornet: 1,
    claw: 1.5,
    maul: 1.5,
    hook: 1.5,
    spine: 1.3,
    sting: 1.3,
  },
  // seconds before the first shot, plus up to `more` at random
  first: {
    mg: 1,
    llaser: 1.5,
    laser: 2,
    cannon: 2,
    flak: 1,
    rail: 4,
    litho: 4,
    rotary: 2,
    burst: 2,
    micron: 1.5,
    dual: 2,
    typhoon: 3,
    furnace: 1,
    missile: 4,
    swarm: 5,
    claw: 1,
    maul: 1,
    hook: 3,
    spine: 4,
    more: 1.5,
  },
  // snipers aim better: share of the usual error
  steady: { rail: 0.3, litho: 0.3, spine: 0.3, llaser: 0.7 },
  // how a standoff pilot keeps away: too close below the first share of the range, content between the two
  keep: [0.72, 1.15],
  // an enemy who is crowded walks backwards, facing you, for `time` seconds, and then stands for `rest`. Nearer than
  // `stand`, a share of its range, it gives no more ground
  yield: { time: 5, rest: 8, stand: 0.35 },
  // share of the range they close to while looking for you again: most of them, and standoff pilots
  close: [0.4, 0.65],
  // one sent to break something fights you for `mad` seconds after you hurt it. others: how much further away a ferry
  // looks to those sent for you
  // seconds somebody stands where they meant to and sees nobody, before they try from another side
  blind: 5,
  prey: { mad: 7, others: 2 },
  // how much livelier enemies are than their machines suggest: top speed, getting going, and turning
  nimble: { spd: 1.08, acc: 1.4, turn: 1.2 },
  // they dodge when your aim stays within `aim` metres of them for `notice` seconds, or when they are hit: every
  // `every` seconds or so, for `time` seconds. jump: chance that the dodge is a leap
  evade: { aim: 9, notice: 0.6, every: 3.6, time: 0.8, jump: 0.2 },
  // metres a fortress guard wanders from its post
  post: 70,
  // one with repair drones sends them to whoever of its side is worst off, below this share of a section, this near
  mend: { at: 0.45, far: 200 },
  // countermeasures: seconds to notice missiles, how often they use flares, seconds lost when they don't,
  // and how much longer theirs take to reload
  cm: { notice: 0.8, use: 0.8, missed: 4, reload: 1.2 },
  // aim error: always, for your speed, while you jump, and for distance
  miss: { base: 0.018, speed: 0.0016, air: 0.014, dist: 0.00003, missile: 0.05 },
};
// enemies that work together: see teamwork.js. every: seconds between two looks at who does what. tell: seconds before you
// hear of the same thing again.
// lead: one of at least this weight leads any `of` or more. When it falls, the rest are shaken for so many seconds, and
// their aim is off by `miss` times as much.
// guard: walks `ahead` metres before the leader if it weighs no more than that share of it, until you are `near` it.
// apart: radians each tries to keep between itself and the next one round you, so that they never come in a heap.
// pin: how far it steps aside, in radians.
// flank: goes round one of you by `wide` radians, for no longer than `time`, in steps of `turn` and between those two
// distances (`bow`), and comes in from `in` radians off. Two do it if there are `two` or more, and nobody above `t` tonnes.
// back: falls back `behind` metres behind a friend when less than `at` of it is left, once, for `time` seconds
const TEAM = {
  every: 0.5,
  tell: 25,
  lead: { t: 60, of: 3 },
  shaken: 8,
  miss: 1.6,
  guard: { t: 0.65, ahead: 34, near: 100, time: 40 },
  apart: 0.8,
  pin: { step: 0.14 },
  flank: { wide: 1.9, time: 26, turn: 0.55, bow: [90, 190], in: 0.7, two: 4, t: 76 },
  back: { at: 0.45, behind: 60, time: 12 },
};
/* ---------- seeing ---------- */
// far: metres at which the view fades. see: share of the usual sight range. cool: how much better mechs cool, whatever the
// degrees
const WEATHER = {
  clear: { n: 'Clear', far: 2500, see: 1, rain: 0, murk: 0, cool: 1 },
  drizzle: { n: 'Drizzle', far: 1500, see: 0.85, rain: 0.45, murk: 0.35, cool: 1.05 },
  rain: { n: 'Rain', far: 900, see: 0.65, rain: 1, murk: 0.6, cool: 1.12 },
  pour: { n: 'Heavy rain', far: 480, see: 0.46, rain: 1.5, murk: 0.75, cool: 1.18 },
  fog: { n: 'Fog', far: 230, see: 0.32, rain: 0, murk: 1, cool: 1 },
};
// a storm that comes in during a fight (storm.js). wet: the places that get a cyclone. Dust comes where the place is marked
// `dust`. odds: how often changing weather, or an odd job there, brings one. at: seconds into the fight, and
// soon: when you picked the storm or took a job in one. from: metres off when
// you first see it. comes, goes: seconds it takes from there and back. edge: how near it is when it has you. ease: how
// fast your sight goes, and comes back. wall: how many lumps in how many rows, and how wide, high and big, in metres
// n, says, here, over: what you are told. runs: its parts, each with how long it lasts, what the air is like (see
// WEATHER), and how hard it blows: how fast missiles turn off their way, in radians a second. turned: from the other side.
// cool: as in WEATHER. sway: how many times as far everybody's shots stray, rocked by the gusts. grit: chances a second of
// firing that it jams a gun with moving parts, however cool. heat: how far thermal sight still reaches. dim: how dark it gets, where a night is 1. fly: bits flying past you a second, and how fast. most: trees it takes down,
// and how many a second. lift: metres a second somebody in the air is carried
const GALE = {
  wet: ['jungle', 'reef'],
  odds: { any: 0.35, job: 0.25 },
  at: [30, 80],
  soon: [5, 15],
  from: 1500,
  comes: 30,
  goes: 26,
  edge: 170,
  ease: 2,
  lift: 3,
  wall: { n: 210, rows: 5, wide: 1500, high: 190, size: [46, 96] },
  dust: {
    n: 'A dust storm',
    says: 'Dust storm on its way. Find yersel a friend and stay close tae them.',
    here: 'Dust storm. Missiles fly wild in it',
    over: 'It has blown over',
    runs: [
      {
        secs: 50,
        blows: 2.8,
        sky: {
          far: 120,
          see: 0.2,
          rain: 0,
          murk: 1,
          heat: 0.55,
          roar: 0.8,
          dim: 0.34,
          cool: 0.7,
          grit: 0.03,
        },
      },
    ],
    fly: 70,
    speed: 46,
  },
  cyclone: {
    n: 'A cyclone',
    says: 'There is a cyclone coming in aff the sea. Hold on tae something.',
    here: 'Cyclone. Missiles fly wild in it',
    over: 'The cyclone has gone through',
    runs: [
      {
        secs: 40,
        blows: 2.4,
        sky: { far: 260, see: 0.28, rain: 1.5, murk: 0.85, roar: 1.3, dim: 0.38, cool: 1.4, sway: 1.6 },
      },
      {
        secs: 20,
        calm: 'The eye of it. Dead calm, for a moment',
        says: "That's the eye. The other half's still tae come.",
        sky: { far: 1300, see: 1, rain: 0, murk: 0.12 },
      },
      {
        secs: 30,
        blows: 2.4,
        turned: 1,
        sky: { far: 260, see: 0.28, rain: 1.5, murk: 0.85, roar: 1.3, dim: 0.38, cool: 1.4, sway: 1.6 },
      },
    ],
    inks: ['#8fa3ab', '#62798a', '#41566a'],
    wet: 1,
    fly: 110,
    speed: 60,
    most: 24,
    snaps: 0.6,
  },
};
// share of sight left in the dark: for you, for you with night vision, and for enemy pilots. gloom: metres at which
// the dark swallows things, and how much nearer without a moon (black) or further with a full one (pale). moon: how
// much further everybody sees by it. first: its phase as a campaign begins, where 0 is new and 0.5 full. A moon thinner
// than `least` gives no light
const NIGHT = {
  // how dark it is under a roof by day
  under: 0.62,
  // and how much the opal lights up, where a full moon is 1
  glow: 1.25,
  // how bright the night looks through Owl glass, for each time it doubles your sight
  owl: 0.6,
  see: 0.4,
  goggles: 0.95,
  pilots: 0.6,
  gloom: 230,
  black: 0.85,
  pale: 1.5,
  moon: 1.15,
  first: 0.3,
  least: 0.12,
};
// fireworks on New Year's Eve. most: stars at once. sites: where they go up from, on the water, none nearer than `near`
// metres, and the share of them `ahead` of you. high: metres up, reached in `rise` seconds. wide: metres a second at
// which they burst. gap: seconds between two. Every `every` seconds comes a grand moment of `grand` seconds, with the
// bridge in it: `curtain` sparks a second off the deck, and fans off the arch, whose feet and rise are `arch`. heard:
// metres in which the sound fades. sight: how much further everybody sees by it, and pale: how thin it makes the dark
const SHOW = {
  most: 4200,
  sites: [
    [-120, -380],
    [160, -430],
    [420, -330],
    [700, -420],
    [980, -300],
    [-420, -480],
    [-640, -520],
    [-820, -620],
    [330, 60],
  ],
  near: 260,
  ahead: 0.75,
  high: [190, 330],
  rise: 1.7,
  wide: [130, 200],
  // how thick a star is, before distance makes it thicker
  star: 2.1,
  gap: [0.35, 1.3],
  every: 70,
  grand: 14,
  curtain: 340,
  arch: [64, 70],
  heard: 900,
  sight: 1.15,
  pale: 0.6,
};
// range: metres in clear daylight. track: seconds you keep a contact after losing sight of it. After `hint` seconds
// with no contact, the map shows a rough area of hintSize metres for hintFor seconds. glare: what night vision
// leaves you by day. heat: thermal range in any weather, less in rain. change: chance that
// random weather turns between waves. scope: radians to either side that a scope takes in, before zooming
const SIGHT = {
  range: 620,
  // your share of that without long optics, and the metres of leaves you can see through. Theirs are the same leaves
  mine: 0.78,
  leaves: 4,
  track: 6,
  hint: 22,
  hintSize: 150,
  hintFor: 9,
  glare: 0.5,
  heat: 430,
  scope: 0.7,
  wetHeat: 0.75,
  // thermal sight in warm air, and in cold: how much shorter for each degree over `fair`, and never less or more than so
  air: { step: 0.025, least: 0.5, most: 1.25 },
  // how much further a mech is seen by its heat that has just used its jets, and seconds until they are cold
  jets: { k: 0.6, cool: 9 },
  change: 0.6,
};
// smoke nobody sees through. most: metres of thick smoke plain sight gets through, and thermal: how many times that
// ordinary thermal does. last: seconds it hides anything, getting thick in the first `rise` and thin in the last `fade`.
// r, h: half as wide and half as high as it is, in metres. rate, size, life, grow, up: its puffs.
// wreck: a mech that has just been destroyed. screen: `cnt` grenades side by side, `wide` radians in all, `far` metres
// off, there after `fly` seconds, and seconds to reload. mate: a squadmate lays one when its core is below `hurt` or
// `many` have found it, if they are further off than `near` metres
const SMOKE = {
  most: 9,
  thermal: 1.3,
  wreck: { last: 30, rise: 2, fade: 10, r: 8, h: 13, rate: 9, size: 3, life: 3, grow: 1.6, up: 5 },
  screen: {
    last: 16,
    rise: 1.5,
    fade: 4,
    r: 10,
    h: 13,
    rate: 5,
    size: 4.6,
    life: 3.6,
    grow: 1.2,
    up: 1.2,
    cnt: 5,
    wide: 1.8,
    far: 26,
    fly: 0.5,
    cd: 12,
  },
  mate: { hurt: 0.6, many: 3, near: 35 },
};
/* ---------- roads ---------- */
// out: how many leave the huts for the edge of the map. wide: metres from the middle to the edge. steep: metres up for
// each one along that they can climb. grid: metres from street to street in Sydney, which run askew, `askew` radians. step: metres between their points. lane: metres from the middle that cars keep
// to. The picture of them covers `span` times the playing area, is `dots` wide, and knows distances up to `reach`
// the Darling at Menindee. weir: where the weir stands, along the river. swing and z: how far the river wanders, and
// where its middle lies. half: half its width, in metres. pool: the last water there is once it has gone: x, z and how
// far across. deck: how high the walkway is. gates: how many, and which of them stand open once there is nothing behind them.
// gauges: along the river, and which bank, 1 being the town's. bed: where the tankers drive, along the river
const RIVER = {
  weir: -60,
  swing: [-120, 30],
  z: 60,
  half: 50,
  pool: [-150, -26, 13],
  deck: 18.4,
  gates: 8,
  open: [2, 5],
  gauges: [
    [-300, 1],
    [-24, -1],
    [250, 1],
  ],
  // one more, far down, for whoever walks along the bottom
  post: 540,
  bed: [20, 1290],
};
const ROAD = {
  out: {
    menindee: 5,
    forest: 5,
    outback: 5,
    mountains: 5,
    reef: 8,
    yards: 6,
    pit: 5,
    opal: 5,
    jungle: 5,
    gondwana: 4,
    tasman: 6,
    range: 5,
  },
  wide: {
    sydney: 5,
    forest: 4.2,
    outback: 5.2,
    menindee: 5,
    mountains: 4.4,
    front: 4,
    reef: 4.4,
    yards: 5,
    plain: 6,
    pit: 5.5,
    opal: 4.4,
    jungle: 5,
    gondwana: 4.6,
    tasman: 4.4,
    range: 5,
  },
  steep: 0.3,
  grid: [76, 92],
  askew: 0.2013,
  step: 12,
  lane: 2.2,
  span: 1.2,
  dots: 2048,
  reach: 16,
  // chance that a wave comes marching down a road, how many metres apart, and how near you that road must pass
  march: 0.2,
  apart: 22,
  past: 170,
};
/* ---------- bystanders ---------- */
// how many of each, by place; speeds in metres a second once they flee; and seconds until they are gone
const LIFE = {
  flocks: 5,
  flock: 7,
  birdsGone: 16,
  cars: {
    sydney: 64,
    menindee: 6,
    forest: 6,
    outback: 9,
    mountains: 9,
    front: 0,
    reef: 8,
    yards: 8,
    plain: 7,
    pit: 8,
    opal: 5,
    jungle: 7,
    gondwana: 5,
    tasman: 6,
    range: 5,
  },
  carFlee: 30,
  people: {
    sydney: 90,
    menindee: 14,
    forest: 12,
    outback: 12,
    mountains: 22,
    front: 0,
    reef: 26,
    yards: 16,
    plain: 14,
    pit: 16,
    opal: 12,
    jungle: 14,
    gondwana: 12,
    tasman: 13,
    range: 14,
  },
  roos: {
    menindee: 9,
    forest: 4,
    outback: 7,
    mountains: 3,
    front: 0,
    reef: 0,
    yards: 3,
    plain: 9,
    pit: 5,
    opal: 0,
    jungle: 11,
    gondwana: 9,
    tasman: 8,
    range: 12,
  },
  // people, kangaroos
  run: [6.5, 14],
  hide: 15,
  ferryFlee: 24,
  sailFlee: 11,
};
/* ---------- explosions ---------- */
// crater: metres across the bowl, halved, for a missile; bigger blasts dig wider, up to `widest`. craters: how many
// stay, and for how many seconds each smokes. bits: how many pieces of earth and scrap can be in the air, and for how
// long. litter and splinters: how many of those, and of wood, stay on the ground, a quarter of it on a phone. rough: share of the usual smoke and sparks on a device that is struggling
// the rim of a crater is earth you can stand behind. deep: metres across the middle to the rim at which it starts to
// count, and at which it is as tall as it gets for its size. tall: how much steeper a big one is
const RIM = { from: 4, full: 9, tall: 0.9 };
/* ---------- bridges and fuel ---------- */
// bridges out in the country are in sections `section` metres long, made of timber that takes `timber` damage. More
// than `limit` tonnes on one section and it breaks after `hold` seconds. Harbour Bridge sections take `steel`. Falling
// with one costs your legs `fall` a metre, between `least` and `worst`, and having one land on you costs `crush`
// arch: the steel over the Harbour Bridge. hp: what each of its ten pieces takes. holds: how many sections of the road can
// go before it does too, `wait` seconds after the next one. stays: pieces at each end that reach no further than they can
// carry. each: seconds from one piece to the next, and road: until the road under it goes. spin: how much it turns as it
// falls, and rest: the share of its height that its middle ends up above the bed of the harbour. boxes: in how many short
// pieces each is for shots
const SPAN = {
  section: 17,
  timber: 60,
  limit: 60,
  hold: 1.4,
  steel: 420,
  fall: 0.6,
  least: 8,
  worst: 26,
  crush: 30,
  arch: { hp: 1500, holds: 4, wait: 0.9, stays: 3, each: 0.7, road: 0.25, spin: 0.14, rest: 0.3, boxes: 9 },
};
// a fuel tank: damage it takes, how far its blast reaches, what it does to each part of a mech, to buildings and to
// trees, the heat it adds, and seconds until the next one goes up
const FUEL = {
  hp: 22,
  size: 4.6,
  reach: 38,
  dmg: 30,
  walls: 90,
  trees: 60,
  heat: 45,
  chain: 0.28,
};
const BLAST = {
  crater: 3.3,
  widest: 11,
  craters: 1200,
  smoulder: 14,
  bits: 900,
  lie: 45,
  litter: 12000,
  splinters: 2000,
  rough: 0.5,
};
// a wreck smokes this many puffs a second at first, `calm` seconds later a third of that, and never less than `least`
const WRECK = { smoke: 2.5, calm: 40, least: 0.2 };
/* ---------- shadows ---------- */
// high: degrees the sun stands for them. The one in the sky is at 12, and shadows would be five times as long as things
// are high. dusk: the same at sunset, when they are long. near, far: half the width of the sharp map around you and of the coarse one, in metres. dots: how fine they
// are, and on a phone. every: the coarse one is redrawn once in this many pictures. ahead: how far they are moved the way
// you look, as a share of their half width. deep: metres of the world they hold
// moon: how dark they are under a full moon, where the sun's are 1. cloud: how dark the shadow of a cloud is beside
// that of a thing
const SHADOW = {
  high: 27,
  dusk: 13,
  near: 70,
  far: 420,
  dots: 2048,
  phone: 1024,
  every: 3,
  ahead: 0.6,
  deep: 2400,
  moon: 0.9,
  cloud: 0.5,
};
/* ---------- the cockpit ---------- */
// light, heavy: the size of a mech up to which its canopy is thin, and from which it is thick. range: metres to the
// rim of the scope, and blips: how many of each side it shows. hot, hurt: the heat, and the share of armour on the core
// or cockpit, that light the lamps. name: how far below the middle of its board a dial has its name. zoom: from here on the
// dashboard is out of sight, and the page shows your armour and heat again. cracks: the shares at which the glass cracks. drops: of rain on it. dim: how much
// darker the instruments are at night
const COCKPIT = {
  light: 0.85,
  heavy: 1.1,
  range: 450,
  blips: 16,
  hot: 70,
  hurt: 0.35,
  cracks: [0.7, 0.45, 0.22],
  drops: 60,
  dim: 0.45,
  name: -0.036,
  zoom: 1.02,
};
/* ---------- the view from outside ---------- */
// over: metres it keeps above the ground
const CAMERA = { over: 2 };
/* ---------- skies ---------- */
// how much there is of each sort of cloud in a clear sky, from 0 to 1: long flat bands, heaps with flat bottoms, and
// rows of small ones. shade: how much of the land lies in their shadow. at: which skies a place gets. The rest get any
const SKIES = {
  sorts: {
    bands: { band: 0.8, heap: 0, row: 0, shade: 0.45 },
    streaks: { band: 0.35, heap: 0, row: 0, shade: 0.2 },
    heaps: { band: 0, heap: 0.65, row: 0, shade: 0.5 },
    towers: { band: 0.2, heap: 1, row: 0, shade: 0.7 },
    rows: { band: 0, heap: 0, row: 0.8, shade: 0.35 },
    mixed: { band: 0.4, heap: 0.35, row: 0.35, shade: 0.5 },
    bare: { band: 0.12, heap: 0.12, row: 0, shade: 0 },
  },
  at: {
    outback: ['bare', 'streaks', 'rows', 'heaps'],
    pit: ['bare', 'streaks', 'rows', 'bands'],
    menindee: ['bare', 'streaks', 'rows', 'heaps'],
    plain: ['bare', 'streaks', 'bands', 'heaps'],
    jungle: ['heaps', 'towers', 'mixed'],
    gondwana: ['heaps', 'towers', 'mixed'],
    tasman: ['bands', 'streaks', 'rows', 'mixed'],
    reef: ['heaps', 'towers', 'rows', 'mixed', 'streaks'],
  },
};
// a rainbow, once rain has cleared by day. soaked: how hard it has to have rained. from: how light the rain is by the
// time it shows. last: seconds it stays, and fade: how long it takes to come and go
const BOW = { soaked: 0.6, from: 0.5, last: 75, fade: 5 };
// after rain. dry: seconds until the ground has dried. none, full: where the noise that shapes puddles is cut when it is
// dry and when it pours, so a lower `full` means more of them. far: metres within which mechs show in them, and most: how
// many do
const PUDDLE = {
  dry: 100,
  none: 0.82,
  full: 0.63,
  // and after heavy rain
  flood: 0.59,
  far: 130,
  most: 8,
  // a foot pushes the water away over so many metres, for a mech of size 1. It stays away for `open` seconds, and is
  // back after `fill` more. steps: how many such holes there can be at once
  hole: 2.9,
  open: 0.7,
  fill: 0.9,
  steps: 12,
};
// feet. most: prints kept in a fight. size, dark: how big a print and the dark under a foot are, for a mech of size 1.
// darks: room for that many. off: metres above the ground from which a mech stands on something else. dry: how high the
// ground has to be above the water to take a print
const PRINT = { most: 3000, size: 1.5, dark: 1.7, darks: 200, off: 2.5, dry: 0.4 };
/* ---------- danger ---------- */
// how an enemy is judged against you. rest: what armour outside its core counts for. aim: share of your shots that
// hit. steps: from weak to an even match, to dangerous, to deadly
const DANGER = { rest: 0.35, aim: 0.5, steps: [0.4, 0.62, 0.9] };
/* ---------- wear ---------- */
// share of armour left when a section starts to leak, smoke and burn, and the heat that makes a mech steam.
// The rest is how much of each, a second, and how many wet stains there can be and how long they last. dry: how many stay on land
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
  dry: 1500,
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
  light: { fire: 1, laser: 0.5, missile: 0.3, shell: 0.04, rail: 0.25 },
  // heat a second for a mech standing beside a burning tree
  heat: 5,
};
/* ---------- buildings ---------- */
// Houses in Sydney. near: metres from the camera at which they are drawn in full, small: the same on a small device,
// far: where only a box with a roof is left. step: metres you go before that is worked out again. tints: how many
// sets of colours each shape comes in. apart: metres between two places where a house is tried. empty: the share of
// them left without one, and tower: with a block of flats. shore: those on the water, side by side: the least and the
// most metres between two of them, how often a gap is left for trees and how wide it is, from the terrace to the
// water's edge, how much land must lie behind the terrace, and how high it may be. quay: x, z and radius of the shore
// that has wharves instead. old: The Rocks, as west, east, north and south, where terraces stand wall to wall round
// each block. line, back: metres from the middle of the street, and from the water, to their fences. row: which
// terraces stand there, some oftener than others: the one with a single storey is left out. paints: their sets of
// colours, without the one that prints as pink. tall: where towers stand along the east of Circular Quay, how far
// each row is from the water, and their width, depth and height. knoll: x, z, radius and height of the hill under the
// bridge. benches: how many stand on it. paved: the middle of the city, as west, east, north and south, and other
// ground without lawns, as x, z and radius. trees: metres between the places where one may grow, the same in the
// yards of The Rocks, the share of them where one does, how many are in blossom, how large they are, how large the
// hedges are that grow where there is no room for a tree, and the share of trees where the ground is paved. plain:
// from this far away their leaves are drawn with fewer sides
// Sydney's street lamps and lit windows. apart: metres between lamps, along the streets of each direction. kerb and in: how
// far the post and the lantern are from the middle of the street, tall: how high. pool: metres round a lantern that are lit,
// and sharp: how soon you count as in its light. seen: how much further off that shows somebody. blast: how near an
// explosion takes a lamp, and bulb: how near a shot must pass. block: metres across the parts of the city that have power or
// have none, out: the share without, and own: buildings there with a generator. broken: lamps that never work. near: from
// here on posts are not drawn. bridge: metres between its lamps. low, range and top: heights in the pictures it is kept in
const STREET = {
  apart: [46, 38],
  kerb: 6.1,
  in: 4,
  tall: 9,
  pool: 19,
  sharp: 1.8,
  seen: 0.45,
  blast: 7,
  bulb: 1.1,
  block: 230,
  out: 0.27,
  own: 0.14,
  broken: 0.05,
  near: 420,
  step: 20,
  bridge: 28,
  low: -5,
  range: 100,
  top: 300,
  // dots of the picture of the city's power, and of the one with a dot for each lamp
  dots: 512,
  rows: [128, 64],
};
const SUBURB = {
  near: 340,
  small: 170,
  far: 620,
  step: 20,
  tints: 2,
  apart: 20,
  empty: 0.05,
  tower: 0.018,
  // the mud at the foot of the quays: metres out, and how far it falls for each
  foot: { out: 16, fall: 0.25 },
  shore: { gap: [0.8, 2.6], park: 0.04, wide: 18, back: 2.4, deep: 34, high: 9 },
  quay: [
    [-640, 170, 640],
    [0, 0, 280],
    [1020, 424, 260],
    [-1116, -884, 130],
    [300, -1340, 130],
  ],
  old: {
    at: [-1180, -430, -300, 545],
    line: 7.7,
    back: 7,
    row: ['01', '03', '04', '10', '05', '03', '06', '01', '09', '10', '08', '04', '03'],
    paints: [0, 1, 2, 4, 5, 6, 7],
  },
  tall: { at: [-270, -40, 185, 520], rows: [11, 43], wide: [22, 32], deep: 21, high: [42, 92] },
  knoll: [-592, -111, 92, 14],
  benches: 26,
  paved: {
    city: [
      [-1180, -170, 540, 2100],
      [-275, 0, 140, 560],
      [-440, -170, 470, 560],
    ],
    round: [
      [-720, -1930, 440],
      [0, 0, 170],
      [1020, 424, 260],
    ],
  },
  trees: {
    apart: 18,
    yard: 10,
    share: 0.8,
    bloom: 0.12,
    size: [3.6, 7],
    hedge: [1.5, 2.6],
    paved: 0.12,
    plain: 600,
  },
};
// Where houses stand outside Sydney, laid out as such places are in Australia: which model, metres east and south of
// `huts` in PLACE, which way it faces (0 south, 1.57 east, 3.14 north), and its colours. They move a little from there to level ground. Those
// far from the middle stand alone on the map. Left out are the last colours of the cottages and the fifth of the
// Queenslanders: they print as pink, and pink is the enemy's.
const VILLAGE = {
  // married quarters: one street of the same house, as the army builds them
  range: [
    ['cottage_01', -66, -22, 0, 1],
    ['cottage_01', -22, -22, 0, 1],
    ['cottage_01', 22, -22, 0, 2],
    ['cottage_01', 66, -22, 0, 1],
    ['cottage_06', -44, 26, 3.14, 0],
    ['cottage_06', 0, 26, 3.14, 0],
    ['cottage_06', 44, 26, 3.14, 3],
  ],
  // miners' cottages on both sides of one street, and the last farm before the cliffs
  tasman: [
    ['cottage_01', -104, 16, 0, 2],
    ['cottage_07', -58, 16, 0, 0],
    ['cottage_01', -12, 16, 0, 4],
    ['cottage_06', 36, 16, 0, 1],
    ['cottage_03', 82, 16, 0, 3],
    ['cottage_02', -84, 64, 3.14, 1],
    ['cottage_01', -36, 64, 3.14, 0],
    ['cottage_06', 12, 64, 3.14, 2],
    ['cottage_07', 60, 64, 3.14, 4],
    ['cottage_05', 340, -560, 1.2, 1],
  ],
  // a river town: one street, set back from the bank because the river used to come up it, and a station out on the flat
  menindee: [
    ['cottage_03', -104, 16, 0, 1],
    ['cottage_06', -58, 16, 0, 4],
    ['cottage_01', -12, 16, 0, 2],
    ['cottage_02', 36, 16, 0, 0],
    ['cottage_07', 82, 16, 0, 3],
    ['cottage_01', -84, 64, 3.14, 4],
    ['cottage_07', -36, 64, 3.14, 2],
    ['cottage_08', 12, 64, 3.14, 0],
    ['cottage_06', 60, 64, 3.14, 1],
    ['station_04', -620, 420, 2.4, 1],
  ],
  // a timber town: one street, the houses on both sides of it, and huts in the bush
  forest: [
    ['cottage_01', -92, 20, 0, 0],
    ['cottage_06', -48, 20, 0, 3],
    ['cottage_03', 46, 20, 0, 1],
    ['cottage_02', 88, 20, 0, 4],
    ['cottage_07', -70, 66, 3.14, 2],
    ['cottage_02', -24, 66, 3.14, 4],
    ['cottage_01', 20, 66, 3.14, 3],
    ['cottage_06', 64, 66, 3.14, 0],
    ['cottage_05', -760, -420, 0.9, 2],
    ['cottage_08', 270, -430, 2.2, 1],
  ],
  // a cattle station: homestead, the men's quarters in one long row and the woolshed, all within a shout. Then nobody
  // for a very long way, but for an outstation at another bore and a homestead that somebody gave up
  outback: [
    ['station_08', -8, -58, 0, 1],
    ['cottage_07', -92, 16, 1.57, 2],
    ['station_04', 104, 2, -1.2, 0],
    ['station_06', -760, -520, 0.6, 2],
    ['cottage_08', 560, 760, 2.4, 0],
  ],
  // farms in the valley, each on its own land, and cattlemen's huts up in the hills
  mountains: [
    ['cottage_03', -40, 20, 0.5, 1],
    ['cottage_06', 74, 60, -0.7, 4],
    ['cottage_01', -150, 90, 0.9, 0],
    ['cottage_02', -120, -70, 0.2, 3],
    ['cottage_05', -560, -330, 0.4, 2],
    ['cottage_05', 520, 560, -2.4, 2],
    ['cottage_04', 430, -620, 1.2, 4],
  ],
  // what two years of shells have left of a street
  front: [
    ['cottage_04', -100, 4, 0, 0],
    ['cottage_08', -56, 4, 0, 2],
    ['cottage_08', 44, 4, 0, 4],
    ['cottage_04', 88, 4, 0, 3],
    ['cottage_08', -78, 52, 3.14, 4],
    ['cottage_06', -30, 52, 3.14, 1],
    ['cottage_04', 18, 52, 3.14, 2],
    ['cottage_08', 64, 52, 3.14, 0],
  ],
  // one row along the beach, facing the water, with more across the road behind it
  reef: [
    ['queenslander_04', -138, 0, 3.14, 0],
    ['queenslander_02', -98, 0, 3.14, 1],
    ['queenslander_08', -56, 0, 3.14, 2],
    ['queenslander_01', 40, 0, 3.14, 3],
    ['queenslander_06', 82, 0, 3.14, 5],
    ['queenslander_07', -76, 62, 3.14, 5],
    ['queenslander_03', -28, 62, 3.14, 1],
    ['queenslander_05', 56, 62, 3.14, 0],
  ],
  // the company's houses for its workers: two straight rows, all alike, and the manager's at the end
  yards: [
    ['cottage_07', -78, -14, 0, 0],
    ['cottage_07', -44, -14, 0, 0],
    ['cottage_07', -10, -14, 0, 0],
    ['cottage_07', 24, -14, 0, 0],
    ['cottage_05', -74, 28, 3.14, 0],
    ['cottage_05', -50, 28, 3.14, 0],
    ['cottage_05', -26, 28, 3.14, 0],
    ['cottage_05', -2, 28, 3.14, 0],
    ['cottage_05', 22, 28, 3.14, 0],
    ['cottage_03', 78, 8, -1.57, 1],
  ],
  // the roadhouse has a motel, in rows that face the highway. The railway has a siding, with six houses in one row
  // along the line, as the fettlers had them every 30 kilometres. There is nothing else
  plain: [
    ['cottage_07', -26, -14, 3.14, 4],
    ['cottage_07', 14, -14, 3.14, 4],
    ['cottage_07', 54, -14, 3.14, 4],
    ['station_02', 100, 20, 3.14, 1],
    ['cottage_01', -150, -416, 3.14, 3],
    ['cottage_01', -116, -416, 3.14, 0],
    ['cottage_01', -82, -416, 3.14, 3],
    ['cottage_01', -48, -416, 3.14, 0],
    ['cottage_01', -14, -416, 3.14, 3],
    ['cottage_08', 20, -416, 3.14, 0],
  ],
  // a camp for people who fly in: the same block again and again, in a grid. A cattle station was there before the mine
  pit: [
    ['cottage_07', -40, 34, 0, 4],
    ['cottage_07', 0, 34, 0, 4],
    ['cottage_07', 40, 34, 0, 4],
    ['cottage_07', -40, 64, 0, 4],
    ['cottage_07', 0, 64, 0, 4],
    ['cottage_07', 40, 64, 0, 4],
    ['station_03', 104, 30, -1.57, 2],
    ['station_01', -900, -130, 0.8, 0],
  ],
  // nobody ever planned the opal fields. Every miner put a hut down by the claim, along whatever track there was
  opal: [
    ['cottage_05', -112, 26, 2.6, 2],
    ['cottage_02', -70, -24, 0.4, 0],
    ['cottage_05', -30, 30, 3.5, 4],
    ['cottage_06', 6, -34, -0.3, 1],
    ['cottage_04', 44, 24, 2.9, 3],
    ['cottage_05', 86, -16, 0.7, 4],
    ['cottage_08', 540, -40, 1.9, 2],
  ],
  // high houses strung out along one road, and one that is all alone by the river
  jungle: [
    ['queenslander_05', -96, -20, 0, 2],
    ['queenslander_02', -44, -20, 0, 3],
    ['queenslander_03', 14, -20, 0, 0],
    ['queenslander_07', 66, 32, 3.14, 5],
    ['queenslander_06', -66, 40, 3.14, 1],
    ['queenslander_02', 760, 60, -1.2, 0],
  ],
  // a few houses in clearings, each out of sight of the next
  gondwana: [
    ['queenslander_01', -10, -20, 0.3, 5],
    ['queenslander_04', 78, 30, -1.1, 0],
    ['queenslander_02', -76, 52, 1.5, 2],
    ['queenslander_08', 30, 92, 2.8, 3],
    ['queenslander_06', -640, -20, 1.2, 1],
  ],
};
// lit: the share of that at which its lights go out
const BUILDING = { house: 10, tower: 70, perMetre: 0.45, lit: 0.75 };
// how many pieces a tall tower, a shorter one and a house break into. `rough` is for slower devices, and for
// when a lot is already falling. A building is hollow: `walls` pieces of its four sides, and `each` for every floor and the
// roof. fort: pieces of a fort's wall. wall, thin: how thick walls and floors are, of a tower and of a house. snap: pieces
// that reach at least so many metres from their middle break in three as they land, but not on a slower device. `most` is the limit on pieces in play
const RUBBLE = {
  fine: {
    tall: { walls: 84, floors: 4, each: 4 },
    mid: { walls: 48, floors: 2, each: 4 },
    house: { walls: 18, floors: 0, each: 6 },
    fort: 15,
  },
  rough: {
    tall: { walls: 28, floors: 2, each: 2 },
    mid: { walls: 14, floors: 1, each: 2 },
    house: { walls: 8, floors: 0, each: 2 },
    fort: 6,
  },
  wall: 0.9,
  thin: 0.5,
  snap: 5,
  most: { fine: 460, rough: 190, phone: 90 },
};
// falling masonry: damage for size and speed, its limits, and the share that hurts you
// `fine` is each small piece's share, measured so that a whole fall does the same as one in rough pieces
const MASONRY = { dmg: 0.12, min: 4, max: 30, mine: 0.3, tower: 0.035, fine: 0.2, rough: 0.22 };
// range and per-shot figures come from the same numbers the game fires with
const RNG = {
  mg: [130, '130 m'],
  llaser: [900, '900 m'],
  laser: [900, '900 m'],
  cannon: [1000, '1,000 m'],
  flak: [130, '130 m'],
  rail: [1500, '1,500 m'],
  litho: [1500, '1,500 m'],
  rotary: [450, '450 m'],
  burst: [450, '450 m'],
  micron: [900, '900 m'],
  dual: [900, '900 m'],
  typhoon: [570, '570 m'],
  furnace: [45, '45 m'],
  missile: [750, '40–750 m'],
  swarm: [750, '40–750 m'],
  hornet: [200, '200 m'],
  claw: [35, '35 m'],
  maul: [24, '24 m'],
  hook: [90, '90 m'],
  spine: [1500, '1,500 m'],
  sting: [15, '15 m'],
};
// a rare gun is used like the ordinary one, and so is one that has been tuned
for (const w of Object.keys(WP).filter(w => WP[w].of)) {
  const { of } = WP[w],
    cnt = RARE[w]?.cnt;
  for (const l of [PILOT.range, PILOT.dmg, PILOT.reload, PILOT.first, PILOT.steady, SQUAD.likes, RNG])
    if (l[of] != null) l[w] = l[of];
  if (cnt && PILOT.missiles[of]) PILOT.missiles[w] = Math.round((PILOT.missiles[of] * cnt) / WP[of].cnt);
}
RNG.shearer = [175, '175 m'];
RNG.willy = [320, '320 m'];
RNG.firehawk = [62, '62 m'];
for (const w in WP)
  if (WP[w].tune === 'cool' && WP[w].fa) {
    const n = Math.round(RNG[WP[w].of][0] * 0.8);
    RNG[w] = [n, `${n} m`];
  }
// the mech bay's sounds: loudness of the engines, of work far off and of your own work, how dull they
// are (Hz), and the shortest and longest quiet between two sounds, in seconds
const SHOP = { bed: 0.07, yard: 0.9, own: 0.4, dull: 1100, gap: [7, 20] };
// the sound around you in the field. Loudness of it all, and how far it drops under a voice on the radio
const AMBIENCE = {
  loud: 0.17,
  talk: 0.5,
  // your own engine: standing still, and more for each m/s
  engine: [0.045, 0.003],
  // an enemy you know of within `near` metres makes it a fight, and it lingers for some seconds after
  near: 450,
  linger: 9,
  // heat, and the share of core armour, at which things are critical
  hot: 72,
  core: 0.4,
  // seconds for one layer to fade into another, roughly
  fade: 1.4,
  // the layers of each phase. Critical is laid over the phase you are in
  mix: {
    rest: { reactor: 0.35, air: 0.35 },
    scout: { reactor: 0.5, air: 0.3, thud: 0.9, ping: 0.6, metal: 0.7 },
    fight: { reactor: 0.3, air: 0.12, thud: 1, drone: 0.35, war: 1.2, metal: 1.1, chatter: 0.8 },
    critical: { dread: 0.22, strain: 1.1, drone: 0.4, war: 0.7, ping: 0, chatter: 0 },
  },
  // seconds between strokes of the hydraulics
  beat: { scout: 2.6, fight: 1.3 },
  // shortest and longest quiet between two sounds of a layer, in seconds
  gap: { ping: [8, 14], war: [2.5, 8], metal: [6, 15], chatter: [11, 26], strain: [2.5, 6] },
  // wind for each place: pitch (Hz), how much it whistles, loudness, seconds between gusts
  wind: {
    sydney: [260, 0.7, 1, 13],
    forest: [420, 0.5, 1.2, 19],
    menindee: [280, 1.4, 1.6, 12],
    outback: [330, 1.6, 1.8, 11],
    mountains: [300, 2.6, 2.4, 9],
    front: [240, 1.8, 1.6, 12],
    reef: [280, 0.6, 1.4, 15],
    // it whistles through the girders
    yards: [310, 2.2, 1.7, 10],
    // nothing to stop it for a thousand kilometres
    plain: [270, 1.9, 2.5, 8],
    pit: [290, 1.7, 1.8, 10],
    // it breathes through the holes
    opal: [150, 0.8, 0.8, 16],
    jungle: [330, 1, 1.1, 8],
    // far up in the leaves
    gondwana: [360, 0.9, 0.9, 11],
    // straight off the ice
    tasman: [290, 2.3, 2.3, 8],
    range: [380, 0.6, 1.1, 16],
  },
};

/* ---------- quirks ---------- */
// One good thing and one bad about a mech or somebody who drives one. `do` lists what it changes, each as [what, how much
// of the usual, when]. The times are in WHEN in traits.js, and a number after a colon belongs to them: `far:200` is beyond
// 200 metres. What can be changed:
//   dmg, take      damage done, and damage that gets through
//   stray          how far shots stray. load, heat, jam: time to load a gun, the heat of it, and how often it jams
//   cool, spd, act, turn, twist      heat shed, top speed, getting going, turning, and turning the body
//   seen, sees     how far from it is seen, and how far it sees
//   jets, burn     time the jets take to fill up, and to run dry
//   lock, reveal, jamming, shove, hook      seconds to lock missiles and to hide again, strength of a jammer, how far a
//                  blow throws it, and time until a hook is ready
//   mend, hurt, xp      price of repairs, chance of a bad injury, and experience
// and these are added up instead: astray, the share of missiles that lose their way, wild the same for its own, thorns
// the share of a claw's damage that comes back, drone and slow, seconds
const SUMS = ['astray', 'wild', 'thorns', 'drone', 'slow'];
// by kind of mech. A raider's has the same as yours
const MECH_QUIRK = {
  wren: {
    good: 'Seen from 15% less far while it runs',
    bad: 'Hits on the legs do 20% more',
    do: [
      ['seen', 0.85, 'run'],
      ['take', 1.2, 'leg'],
    ],
  },
  bilby: {
    good: 'Sees 15% further',
    bad: 'Hits on the legs do 15% more',
    do: [
      ['sees', 1.15],
      ['take', 1.15, 'leg'],
    ],
  },
  lorikeet: {
    good: 'Jets refill 20% sooner',
    bad: 'Seen from 15% further off',
    do: [
      ['jets', 0.8],
      ['seen', 1.15],
    ],
  },
  stingray: {
    good: 'Shots stray 20% less in the air',
    bad: 'Hits from the side do 15% more',
    do: [
      ['stray', 0.8, 'air'],
      ['take', 1.15, 'side'],
    ],
  },
  gecko: {
    good: 'Shots stray 20% less standing still',
    bad: 'Gets going 15% slower',
    do: [
      ['stray', 0.8, 'still'],
      ['act', 0.85],
    ],
  },
  quoll: {
    good: '15% more damage within 60 metres',
    bad: '15% less damage beyond 200 metres',
    do: [
      ['dmg', 1.15, 'near:60'],
      ['dmg', 0.85, 'far:200'],
    ],
  },
  possum: {
    good: 'Hides again a quarter sooner after a shot',
    bad: 'Hits from the front do 15% more',
    do: [
      ['reveal', 0.75],
      ['take', 1.15, 'front'],
    ],
  },
  wallaby: {
    good: 'Shots stray 15% less in the air',
    bad: 'Jets run dry 20% sooner',
    do: [
      ['stray', 0.85, 'air'],
      ['burn', 0.8],
    ],
  },
  brolga: {
    good: 'Sees 15% further from high ground',
    bad: 'A blow throws it 25% further',
    do: [
      ['sees', 1.15, 'high'],
      ['shove', 1.25],
    ],
  },
  funnelweb: {
    good: 'Hits on the legs do 25% less',
    bad: 'Jets take 20% longer to refill',
    do: [
      ['take', 0.75, 'leg'],
      ['jets', 1.2],
    ],
  },
  frilled: {
    good: 'Cools 20% faster below half armour',
    bad: 'Seen from 15% further off',
    do: [
      ['cool', 1.2, 'low:0.5'],
      ['seen', 1.15],
    ],
  },
  wolfspider: {
    good: '20% more damage to drones and flyers',
    bad: 'The hook takes 20% longer to be ready',
    do: [
      ['dmg', 1.2, 'flyer'],
      ['hook', 1.2],
    ],
  },
  cockatosaurus: {
    good: 'Guns jam 30% less often',
    bad: 'Hits on the head do 15% more',
    do: [
      ['jam', 0.7],
      ['take', 1.15, 'head'],
    ],
  },
  wombat: {
    good: 'Hits from behind do 25% less',
    bad: 'The body turns 15% slower',
    do: [
      ['take', 0.75, 'back'],
      ['twist', 0.85],
    ],
  },
  echidna2: {
    good: 'Whoever claws it takes 20% of that damage back',
    bad: 'Shots stray 20% more beyond 200 metres',
    do: [
      ['thorns', 0.2],
      ['stray', 1.2, 'far:200'],
    ],
  },
  cockatoo: {
    good: 'Cannons and machine guns load 10% faster',
    bad: 'Guns make 10% more heat standing still',
    do: [
      ['load', 0.9, 'gun:cannon,mg,rotary'],
      ['heat', 1.1, 'still'],
    ],
  },
  pelican: {
    good: 'Missiles load 15% faster',
    bad: 'Missiles that hit it do 20% more',
    do: [
      ['load', 0.85, 'gun:missile,swarm,hornet,micron'],
      ['take', 1.2, 'gun:missile,swarm,hornet,micron'],
    ],
  },
  kangaroo: {
    good: 'Shots stray 15% less in the air',
    bad: 'Jets run dry 25% sooner',
    do: [
      ['stray', 0.85, 'air'],
      ['burn', 0.75],
    ],
  },
  greatwhite: {
    good: '10% faster straight ahead',
    bad: 'Turns 15% slower at full speed',
    do: [
      ['spd', 1.1, 'straight'],
      ['turn', 0.85, 'run'],
    ],
  },
  saltie: {
    good: 'Cools twice as fast in water',
    bad: 'Cools 15% slower where it is dry and dusty',
    do: [
      ['cool', 2, 'wading'],
      ['cool', 0.85, 'desert'],
    ],
  },
  thylacine: {
    good: 'Gets going 20% faster',
    bad: 'Hits on the side torsos do 15% more',
    do: [
      ['act', 1.2],
      ['take', 1.15, 'torso'],
    ],
  },
  tassie: {
    good: '15% more damage below half armour',
    bad: 'In the squad it does what you say a second later',
    do: [
      ['dmg', 1.15, 'low:0.5'],
      ['slow', 1],
    ],
  },
  redbelly: {
    good: '20% more damage just after it lands',
    bad: 'Hits on the legs do 15% more just after it lands',
    do: [
      ['dmg', 1.2, 'landed:1.5'],
      ['take', 1.15, 'leglanded:3'],
    ],
  },
  python: {
    good: 'Lasers make 10% less heat',
    bad: 'Gets going 20% slower',
    do: [
      ['heat', 0.9, 'gun:laser,llaser,dual'],
      ['act', 0.8],
    ],
  },
  blackrock: {
    good: 'Hits from the front do 15% less',
    bad: 'Hits from behind do 25% more',
    do: [
      ['take', 0.85, 'front'],
      ['take', 1.25, 'back'],
    ],
  },
  magpie: {
    good: 'Repairs cost 30% less',
    bad: 'Guns jam 20% more often',
    do: [
      ['mend', 0.7],
      ['jam', 1.2],
    ],
  },
  dingo: {
    good: '10% faster below half armour',
    bad: 'Shots stray 15% more while it runs',
    do: [
      ['spd', 1.1, 'low:0.5'],
      ['stray', 1.15, 'run'],
    ],
  },
  kookaburra: {
    good: 'Shots stray 15% less beyond 300 metres',
    bad: 'The body turns 15% slower',
    do: [
      ['stray', 0.85, 'far:300'],
      ['twist', 0.85],
    ],
  },
  redback: {
    good: 'Its jammer is 15% stronger',
    bad: 'Hits from behind do 20% more',
    do: [
      ['jamming', 1.15],
      ['take', 1.2, 'back'],
    ],
  },
  goanna: {
    good: 'Missiles lock 15% sooner',
    bad: '10% slower uphill',
    do: [
      ['lock', 0.85],
      ['spd', 0.9, 'uphill'],
    ],
  },
  koala: {
    good: 'Flak does 15% more damage',
    bad: 'Gets going 15% slower',
    do: [
      ['dmg', 1.15, 'gun:flak'],
      ['act', 0.85],
    ],
  },
  cassowary: {
    good: 'Kicks and rams do 25% more',
    bad: 'Turns 15% slower',
    do: [
      ['dmg', 1.25, 'gun:claw,maul,hook,kick,ram'],
      ['turn', 0.85],
    ],
  },
};
// what one mech of the company's own picks up. every, chance: after so many fights, and from a wreck that is rebuilt.
// wrecked: how often that is a bad one. most: how many it can have, where one more takes the place of the oldest. fix: days
// Dot takes to get rid of a bad one, and what it costs as a share of the mech. given: what one with no price counts as,
// by weight: from so much at 20 tonnes and more for each tonne
const OWN_QUIRK = {
  every: 10,
  chance: 0.35,
  rebuilt: 0.3,
  wrecked: 0.65,
  most: 2,
  days: 4,
  given: { from: 80, at: 20, more: 6.5 },
  all: {
    lucky: { n: 'Lucky', good: 'The first deadly hit in a fight does half the damage', do: [] },
    worn: { n: 'Well run in', good: 'Guns make 5% less heat', do: [['heat', 0.95]] },
    dots: { n: 'Dot’s favourite', good: 'Repairs cost 20% less', do: [['mend', 0.8]] },
    bones: { n: 'Good bones', good: 'Hits on the legs do 8% less', do: [['take', 0.92, 'leg']] },
    trigger: {
      n: 'Sticky trigger',
      good: 'Guns load 8% faster',
      bad: 'Guns jam 30% more often',
      do: [
        ['load', 0.92],
        ['jam', 1.3],
      ],
      wreck: 1,
    },
    patchwork: {
      n: 'Patchwork',
      good: 'Repairs cost 25% less',
      bad: 'Hits do 6% more',
      do: [
        ['mend', 0.75],
        ['take', 1.06],
      ],
      wreck: 1,
    },
    knee: { n: 'Bad knee', bad: '7% slower', do: [['spd', 0.93]], fix: 0.5 },
    pipes: { n: 'Leaky pipes', bad: 'Cools 8% slower', do: [['cool', 0.92]], fix: 0.4 },
    sight: { n: 'Crooked sight', bad: 'Shots stray 10% more', do: [['stray', 1.1]], fix: 0.3 },
    rattle: { n: 'Rattle', bad: 'Seen from 10% further off', do: [['seen', 1.1]], fix: 0.25 },
  },
};
// what each pilot is like. Beside `do`, some of them have something of their own: see TEMPER
//   bold       chance that they charge ahead for the first seconds of a fight
//   sport      chance that they shoot at a drone first
//   rest       days off after each fight
//   picky      won't work for a faction that dislikes you
//   off        never on this day of every seven
//   picks      more parts carried home. heal: everybody is well so many days sooner. scout: a look at the first of those
//              who come. calm: never Shaken or Gun shy. clear: guns only jam above this heat, and never from damage
//   chase      chance that they go after whoever hit them. mourn: seconds they hold fire when a squadmate falls
//   save       share of the chance that a squadmate who is shot down dies
//   luck       chance of a good fight, and of a bad one, and what that is worth either way
//   aura       what they do for the rest of the squad, and `within` how many metres
const PILOT_QUIRK = {
  Bluey: {
    good: 'The first shot of a fight does 30% more',
    bad: 'Charges ahead at the start of one fight in five',
    do: [['dmg', 1.3, 'first']],
    bold: 0.2,
  },
  Kez: {
    good: 'Hits do 12% less while she moves',
    bad: 'Shots stray 15% more standing still',
    do: [
      ['take', 0.88, 'moving'],
      ['stray', 1.15, 'still'],
    ],
  },
  Macca: {
    good: 'Guns make 15% less heat',
    bad: 'Guns load 8% slower',
    do: [
      ['heat', 0.85],
      ['load', 1.08],
    ],
  },
  Jaz: {
    good: '25% more damage to drones and flyers',
    bad: 'Would sooner shoot at those than at a mech',
    do: [['dmg', 1.25, 'flyer']],
    sport: 0.6,
  },
  Tilly: {
    good: 'Earns 50% more experience',
    bad: 'Shots stray 25% more below 40% armour',
    do: [
      ['xp', 1.5],
      ['stray', 1.25, 'low:0.4'],
    ],
  },
  'Old Stan': {
    good: 'Squadmates within 100 metres stray 10% less',
    bad: 'Needs a day off after each fight',
    do: [],
    aura: { do: [['stray', 0.9]], within: 100 },
    rest: 1,
  },
  Bronte: {
    good: 'Drones stay up 5 seconds longer',
    bad: '10% slower among trees and buildings',
    do: [
      ['drone', 5],
      ['spd', 0.9, 'hemmed'],
    ],
  },
  Davo: {
    good: 'Half as likely to be badly hurt or killed',
    bad: 'Shots stray 10% more',
    do: [
      ['hurt', 0.5],
      ['stray', 1.1],
    ],
  },
  Lin: {
    good: 'Does what you say at once',
    bad: 'Won’t work for a faction that dislikes you',
    do: [['slow', -9]],
    picky: 1,
  },
  Marnie: {
    good: '20% more damage with claws, kicks and rams',
    bad: '15% less damage beyond 250 metres',
    do: [
      ['dmg', 1.2, 'gun:claw,maul,hook,kick,ram'],
      ['dmg', 0.85, 'far:250'],
    ],
  },
  Percy: {
    good: 'Shots stray 20% less with nobody of ours within 150 metres',
    bad: 'Shots stray 10% more in a full squad',
    do: [
      ['stray', 0.8, 'alone:150'],
      ['stray', 1.1, 'full'],
    ],
  },
  Noor: {
    good: '10% faster in rain, fog and dust',
    bad: 'Turns 10% slower',
    do: [
      ['spd', 1.1, 'rough'],
      ['turn', 0.9],
    ],
  },
  Wes: {
    good: 'Everybody on the job earns 10% more experience',
    bad: 'Does what you say a second later',
    do: [['slow', 1]],
    aura: { do: [['xp', 1.1]], all: 1 },
  },
  Oskar: {
    good: 'His jammer is 20% stronger',
    bad: '10% less damage while it is on',
    do: [
      ['jamming', 1.2],
      ['dmg', 0.9, 'jamming'],
    ],
  },
  Ada: {
    good: 'Repairs to her mech cost 20% less',
    bad: 'Guns jam 20% more often',
    do: [
      ['mend', 0.8],
      ['jam', 1.2],
    ],
  },
  Dazza: {
    good: 'You carry home one more part after a win',
    bad: '10% slower',
    do: [['spd', 0.9]],
    picks: 1,
  },
  Merle: {
    good: 'The squad does 8% more damage to whoever you point at',
    bad: 'Never works on a Thursday',
    do: [],
    aura: { do: [['dmg', 1.08, 'marked']], all: 1 },
    off: 4,
  },
  Pip: {
    good: '8% faster',
    bad: 'Hits do 8% more',
    do: [
      ['spd', 1.08],
      ['take', 1.08],
    ],
  },
  Gwen: {
    good: 'Never shaken or gun shy',
    bad: 'The others do what you say half a second later: she corrects them',
    do: [],
    aura: { do: [['slow', 0.5]], all: 1, others: 1 },
    calm: 1,
  },
  Tomasz: {
    good: 'Guns only jam when they are nearly too hot to fire',
    bad: 'Shots stray 10% more for 3 seconds after an explosion close by',
    do: [['stray', 1.1, 'shocked']],
    clear: 85,
  },
  Shaz: {
    good: '25% more damage with claws, kicks and rams',
    bad: 'Now and then goes after whoever hit her',
    do: [['dmg', 1.25, 'gun:claw,maul,hook,kick,ram']],
    chase: 0.15,
  },
  Ravi: {
    good: 'Shots at somebody who hasn’t seen him do 25% more',
    bad: 'Guns load 8% slower',
    do: [
      ['dmg', 1.25, 'unseen'],
      ['load', 1.08],
    ],
  },
  Col: {
    good: 'Squadmates who are shot down die half as often',
    bad: 'Stops shooting for 10 seconds when one falls',
    do: [],
    save: 0.5,
    mourn: 10,
  },
  Bea: {
    good: 'Enemies come 10% closer before they notice',
    bad: '10% less damage in the first 20 seconds',
    do: [
      ['seen', 0.9],
      ['dmg', 0.9, 'early:20'],
    ],
  },
  Hamish: {
    good: 'Shots stray 20% less beyond 300 metres',
    bad: 'Shots stray 20% more in rain',
    do: [
      ['stray', 0.8, 'far:300'],
      ['stray', 1.2, 'rain'],
    ],
  },
  Trudy: {
    good: 'Everybody is well again a day sooner',
    bad: 'Does what you say a second later',
    do: [['slow', 1]],
    heal: 1,
  },
  Felix: {
    good: 'A fifth of the missiles aimed at him lose their way',
    bad: 'So do a tenth of his own',
    do: [
      ['astray', 0.2],
      ['wild', 0.1],
    ],
  },
  Jo: {
    good: 'Hits do 15% less in caves, pits and gorges',
    bad: 'Sees 15% less far in bright desert sun',
    do: [
      ['take', 0.85, 'dug'],
      ['sees', 0.85, 'glare'],
    ],
  },
  Ines: {
    good: 'Tells you before a job who comes first',
    bad: 'Shots stray 15% more for 10 seconds after a surprise',
    do: [['stray', 1.15, 'startled']],
    scout: 1,
  },
  Kev: {
    good: 'One fight in ten, everything he fires does 25% more',
    bad: 'One fight in ten, it does 25% less',
    do: [],
    luck: [0.1, 1.25, 0.1, 0.75],
  },
  Ivan: {
    good: 'The squad does what you say a second sooner. It’s quicker than arguing with him',
    bad: 'Always stressed: guns make 10% more heat, and cooling is 5% slower',
    do: [
      ['heat', 1.1],
      ['cool', 0.95],
    ],
    aura: { do: [['slow', -1]], all: 1 },
  },
};
// quirks a pilot earns beside those two. most: how many at once. for: fights it lasts. The rest are the chances and the
// counts that bring it on
const EARNED = {
  most: 2,
  shaken: { chance: 0.4, for: 3 },
  hard: { downs: 3 },
  giant: { kills: 2 },
  mates: { fights: 10, near: 150 },
  grieving: { for: 5 },
  owl: { nights: 5 },
  shy: { graves: 2, back: 50 },
  over: { wins: 5, left: 0.5 },
  all: {
    grudge: {
      n: 'Grudge',
      good: '20% more damage to #, until one of them is beaten',
      do: [['dmg', 1.2, 'grudge']],
    },
    shaken: { n: 'Shaken', bad: 'Shots stray 20% more for a few fights', do: [['stray', 1.2]] },
    hard: { n: 'Hard to kill', good: 'Half as likely to die', do: [] },
    giant: { n: 'Giant killer', good: '10% more damage to giants', do: [['dmg', 1.1, 'giant']] },
    mates: {
      n: 'Best mates',
      good: 'Shots stray 10% less within 150 metres of #',
      do: [['stray', 0.9, 'mate:150']],
    },
    grieving: { n: 'Grieving', bad: 'Shots stray 15% more for a few fights', do: [['stray', 1.15]] },
    owl: { n: 'Night owl', good: 'Sees 15% further at night', do: [['sees', 1.15, 'night']] },
    shy: { n: 'Gun shy', bad: 'Stays 50 metres further back', do: [] },
    over: {
      n: 'Overconfident',
      good: '10% more damage',
      bad: 'Hits do 10% more, until the next loss',
      do: [
        ['dmg', 1.1],
        ['take', 1.1],
      ],
    },
  },
};
// how long things last that belong to quirks. startled: after a hit from somebody nobody had seen. shock: after something
// blew up this near. rash: somebody goes off after an enemy by themselves, when they are hit or as a fight starts, makes up
// their mind about it once in so many seconds, and goes as far as the leash
const QUIRKS = {
  startled: 10,
  shock: { for: 3, near: 25 },
  rash: { chase: 8, bold: 15, gap: 10, leash: 500 },
};

/* ---------- leave ---------- */
// every: days until somebody asks for some. warn: how often they ask, instead of leaving a note. own: how often it is a
// reason of their own. second: how often another one goes the same day. most: how many can be away at once, in a company of
// `many` or more. stay: what it costs to keep them, and more for each point of skill. calm: how far their shots stray for
// the first fights back when you let them go. sulk: for how many days, and what that does. back: what they come home with,
// and how often. tip: what the job they heard of pays. solo: and the one for you alone while somebody is away. rusty: after
// so many days without a fight, the next one teaches them more
const LEAVE = {
  every: [8, 20],
  warn: 0.7,
  own: 0.75,
  second: 0.2,
  most: 2,
  many: 4,
  stay: { cost: 15, point: 5 },
  calm: { stray: 0.9, fights: 2 },
  sulk: { days: 21, stray: 1.1, slow: 1, xp: 0.5 },
  back: [
    ['story', 0.5],
    ['xp', 0.2],
    ['part', 0.12],
    ['tip', 0.1],
    ['quirk', 0.05],
    ['bruise', 0.03],
  ],
  xp: 30,
  tip: 1.2,
  solo: 1.25,
  bruise: 3,
  rusty: { days: 10, k: 1.5 },
};

// two jobs at once (second.js). most: pilots in the second crew, lift: tonnes the trucks carry, haul: thousands for each of
// them, and pay: the share of its price a job brings when you don't come yourself. needs: what a job takes in each act,
// in tonnes of mech that are whole, armed and well driven, for one that pays `usual`. guns: tonnes of guns that are enough
// for each tonne of mech. skill: how much more somebody is worth for each point, helps: and for each in the skill that
// suits the job, from kinds. even: the chance with just what it takes, slope: how steeply that changes, odds: never less
// or more than so. down: the chance for each that the mech is shot down, when it goes well and when it doesn't. hurt: the
// share of its armour it loses, lost: a section with less than this is gone. foe: tonnes to one of theirs, some: the share
// that falls when it goes wrong
const SECOND = {
  most: 3,
  lift: 180,
  haul: 0.25,
  pay: 0.8,
  needs: [95, 145, 200],
  usual: 240,
  guns: 0.16,
  skill: 0.03,
  helps: 0.05,
  kinds: {
    waves: 'guns',
    bridge: 'guns',
    town: 'guns',
    ferries: 'guns',
    fort: 'aim',
    trucks: 'aim',
    train: 'aim',
    lamps: 'hide',
    plans: 'hide',
    search: 'eyes',
    samples: 'eyes',
    retreat: 'dodge',
    haul: 'orders',
  },
  even: 0.62,
  slope: 0.55,
  odds: [0.1, 0.92],
  down: [0.06, 0.3],
  hurt: [0.28, 0.5],
  lost: 0.12,
  foe: 40,
  some: 0.5,
};
// mending away from Headquarters, see field.js. rack: tonnes of plate the airship carries, and locker: parts, both by the
// steps of the cargo pod. cost: for a tonne of plate, some: tonnes, when it isn't filled up. patch: how much of its armour a mech can be patched up to, by the
// steps of the repair bay. yield: the share of a piece of a wreck that makes plate. friend: a faction's workshop. from: how
// much they have to like you, as a step in FACTION, to: how far they mend, price: beside what it costs at home. home: the
// flight back. deg: degrees of the map in a day, most: days, engine: flights of so many days and more take one less
const FIELD = {
  rack: [12, 18, 24],
  locker: [3, 5, 7],
  cost: 8,
  some: 5,
  patch: [0.7, 0.8, 0.9],
  yield: 0.4,
  friend: { from: 3, to: 0.9, price: 1.15 },
  home: { deg: 12, most: 3, engine: [99, 3, 2] },
};

// why somebody went down, on the page after a fight (cause.js). span: how many seconds back it looks. burst: hits this close
// together are one. step: how often a mech's place is written down. most: so many of those who did it are listed. still:
// hardly moved is less than so many metres, for so many seconds. cold: a shutdown this many steps back still counts. close:
// nearer than this is right next to them. crowd: so many at once are worth a word. quick: over this soon after the first hit.
// view: half the width of the map, in metres. names: what isn't a gun, alone and behind somebody's name
const CAUSE = {
  span: 25,
  burst: 0.6,
  step: 0.5,
  most: 5,
  still: { metres: 9, secs: 6 },
  cold: 8,
  close: 25,
  crowd: 3,
  quick: 6,
  view: [60, 420],
  count: ['None', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'],
  names: {
    thorns: ['your own claw', 'thorns'],
    hook: ['a grapple claw', 'grapple claw'],
    kick: ['a kick', 'kick'],
    ram: ['a ram', 'ram'],
    recoil: ['the ram', 'ram'],
    sting: ['a tail sting', 'tail sting'],
    bridge: ['a falling bridge'],
    fuel: ['an explosion', 'explosion'],
    shells: ['shellfire', 'shellfire'],
    mine: ['a mine'],
    train: ['a train'],
    truck: ['a mine truck'],
    blast: ['the blast in the pit'],
    gas: ['a gas pocket'],
    croc: ['a crocodile'],
    wall: ['falling masonry'],
    cliff: ['the fall off the cliff'],
  },
};

// what a mech of the company's carries on its armour (scars.js). from: a section that comes home with less than this of its
// armour is patched for good. each: so many of them on one section at most. letters: how long a name may be. tally: a stroke for each kill, up to `most`,
// `per` in a row, `step` apart and `high` from row to row. grid: how closely the chest is searched for a flat place, and
// wide, tall: where it would be best
const SCARS = {
  from: 0.35,
  each: 3,
  letters: 14,
  tally: {
    most: 20,
    per: 5,
    apart: 1.5,
    step: 0.27,
    high: 0.5,
    size: [0.12, 0.38],
    grid: 0.38,
    wide: 1.5,
    tall: 2.3,
  },
};

export {
  TUNE,
  PAD,
  FITS,
  AIR,
  JUMPS,
  SIZES,
  THRUST,
  sizeOf,
  SCARS,
  GALE,
  CAUSE,
  KICK,
  RAM,
  LEAVE,
  SECOND,
  SUMS,
  MECH_QUIRK,
  OWN_QUIRK,
  PILOT_QUIRK,
  EARNED,
  QUIRKS,
  CLASSES,
  BURST,
  LITHO,
  PULSE,
  FLAME,
  ROCKET,
  SEAT,
  GRIP,
  SPIN,
  SPINE,
  BARRED,
  STORM,
  NEST,
  CLAIMS,
  STREET,
  SUBURB,
  VILLAGE,
  BOW,
  CAMERA,
  COCKPIT,
  SHADOW,
  SKIES,
  AIRSHIP,
  ATLAS,
  FACTION,
  HOME,
  LAND,
  ADVICE,
  SHOW,
  BREACH,
  EVAC,
  FRONT,
  YARDS,
  MINE,
  SHELL,
  JAM,
  SILT,
  STIM,
  ESCORT,
  FILM,
  PROPS,
  PUMPS,
  RAID,
  LAMPS,
  PLANS,
  LESSON,
  LEVEL,
  RETREAT,
  TRUCKS,
  BLAST,
  FUEL,
  RIM,
  RIVER,
  ROAD,
  SPAN,
  KNOWS,
  BOSS,
  GUARD,
  COMPANY,
  DEAL,
  LAB,
  SPY,
  CREW,
  RIVAL,
  RANGE,
  PRACTICE,
  SEARCH,
  CONVOY,
  TRAIL,
  BLIND,
  ACTUATOR,
  AIM,
  AMBIENCE,
  AMS,
  ARMOUR,
  ATTACK,
  HEFT,
  PACK,
  TACTICS,
  BUILDING,
  CM,
  CROWD,
  ENDLESS,
  ENGINE,
  ETCH,
  EWAR,
  FLARE,
  FORT,
  FRAME,
  GAP,
  HEAD,
  HELP,
  TRADE,
  HEAT,
  HOMING,
  MENDER,
  JET,
  KIND,
  LIFE,
  LOCK,
  MASONRY,
  MELEE,
  MERCY,
  HABIT,
  SPELL,
  COAT,
  GAZETTE,
  PHOTO,
  TIDE,
  FIELD,
  HAUL,
  CLUB,
  MOD,
  NIGHT,
  JOB,
  KEEP,
  ORDER,
  SCOUT,
  PACES,
  PILOT,
  GUNS,
  PLACE,
  OPAL,
  SAMPLES,
  WET,
  GROVE,
  PIT,
  PLAIN,
  PRINT,
  PUDDLE,
  RAILS,
  PLATE,
  PLATING,
  PUSH,
  RADAR,
  TOPO,
  REPAIR,
  RNG,
  ROLE,
  ROTOR,
  RUBBLE,
  SEC,
  SUPPORT,
  ONCE,
  DUEL,
  SHOP,
  SIGHT,
  SMOKE,
  ISLE,
  SQUAD,
  STEEP,
  TAIL,
  LEAP,
  TASMAN,
  TEAM,
  STRANGERS,
  TREES,
  TURRET,
  USUAL,
  WALK,
  WATER,
  WAVES,
  WEAR,
  WRECK,
  DANGER,
  WEATHER,
  WP,
  YOU,
};
