// Turns the 3D models in tools/models/mechs, and the giants in tools/models/bosses, into src/models/mechs, which the
// game can build mechs from at once.
// Run with: node tools/model.mjs, or with the names of the ones that changed
//
// A model has a joint for every limb, but its armour, drums and guns are welded together inside each. Here they are
// taken apart again, so that the bay can explode them and another gun can go on an arm. Left out: its outlines, because
// the game draws its own, and one of its legs, because the other one in a mirror does for both.
import fs from 'node:fs';

const DIR = new URL('models/mechs/', import.meta.url),
  OUT = new URL('../src/models/mechs/', import.meta.url),
  // how high the shoulders of every model are made to stand: the weight class makes a mech big or small, not its file
  TALL = 9.76,
  // a loose piece of armour smaller than this has no number of its own. It goes where the piece nearest to it goes
  BOLT = 0.16,
  // shapes with this many triangles are turned on a lathe: drums, barrels, rams and thrusters
  ROUND = new Set([92, 108, 124, 156, 188, 248, 312, 392, 624]);

// and on the second squad these too: tubes, belts and the drums that feed them
const RINGS = new Set([...ROUND, 84, 108, 112, 116, 132, 140, 172]);
// but on the Palm Cockatoo these are plates
const PLAIN = new Set([92, 124, 248, 624]);

/* What each piece of armour is for. Pieces have numbers, in the order they come in the file.
   torso: which pieces are the prow and which the lid of the cockpit. The rest sorts itself by where it is
   arms, for each side: strut: the first piece of the upper arm, before it is the shoulder. fore: the first one below the
   elbow. house: those of them that stay when another gun goes on. top: a gun on the shoulder. mark: pieces in a colour
   of their own. lamp, rack: on the left
   flank, where a laser and missiles go. aim: two pieces on the line the gun points along, the second at its muzzle. tubes: where missiles leave

   The second squad was built from one kit, so an arm comes in four kinds, told apart by its first piece above the elbow and
   the first below it. face: a flat piece across the line the arm points along, for launchers without a barrel. more: parts
   with a joint of their own in the file, and what they belong to here. six: it walks on six legs */
const KIT = {
    a: { strut: 5, fore: 13 },
    b: { strut: 4, fore: 12 },
    c: { strut: 6, fore: 14 },
    d: { strut: 3, fore: 11 },
  },
  // an arm that holds a gun on the end of its forearm, one with a hand, and one that is all launcher
  gun = (k, aim, more) => {
    const f = KIT[k].fore;
    return {
      ...KIT[k],
      house: [f, f + 1, f + 2, f + 3],
      mark: [k === 'a' || k === 'b' ? 2 : 1],
      aim,
      ...more,
    };
  },
  hand = (k, aim, more) => ({
    ...KIT[k],
    hand: KIT[k].fore + 2,
    mark: [k === 'a' || k === 'b' ? 2 : 1],
    aim,
    ...more,
  }),
  launcher = (k, face, more) => ({
    ...KIT[k],
    house: [],
    mark: [k === 'a' || k === 'b' ? 2 : 1],
    face,
    ...more,
  }),
  CHEST = [1, 2, 3, 4, 5, 6, 7, 8],
  second = m => ({ second: true, ...m, torso: { lid: [], ...m.torso } });
// every number from a to b
const run = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// what the materials of a gun are called here
const PAINTS = {
  Armor: 'plate',
  Steel: 'steel',
  Copper: 'coil',
  Recess: 'dark',
  Dark: 'dark',
  CapLight: 'mark',
  Lens: 'lens',
  Mark: 'mark',
};
// the six barrels of the Caliber-Storm turn together, with the rings that hold them. In the bay each kind is a part of its own
const SIX = [1, 2, 3, 4, 5, 6].map(n => `barrel_${n}`),
  VENTS = { vent1: ['vent_1'], vent2: ['vent_2'], vent3: ['vent_3'] };
// what moves on a flamethrower, or has a colour of its own
const FLAMER = {
    liner: ['liner'],
    needle: ['needle'],
    ...Object.fromEntries([1, 2, 3].map(n => [`prong${n}`, [`prong_${n}`]])),
    ...Object.fromEntries([1, 2].map(n => [`tank${n}`, [`tank_${n}`]])),
    ...Object.fromEntries([1, 2, 3, 4].map(n => [`vent${n}`, [`vent_${n}`]])),
  },
  LICK = ['barrel', 'prong1', 'prong2', 'prong3', 'vent1', 'vent2', 'vent3', 'vent4', 'needle'],
  FLAMING = {
    Ignite: [10, ...LICK],
    Burn: [19, ...LICK, 'tank1', 'tank2'],
    Stop: [13, ...LICK],
    Vent: [18, 'vent1', 'vent2', 'vent3', 'vent4'],
  };
// the parts of the Litho-Strike that move or light up. What no part names belongs to its body
const LITHO = {
  body: ['cradle', 'mount', 'bolt', 'sensor', 'sensor_head'],
  rings: [1, 2, 3, 4].map(n => `ring_${n}`),
  barrel: ['barrel', 'rail_top', 'rail_bottom'],
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [`coil${n}`, [`coil_T${n}`, `coil_B${n}`]])),
  slug: ['projectile'],
  vent1: ['vent_1'],
  vent2: ['vent_2'],
  vent3: ['vent_3'],
};
// the box of the repair drones, and one of them. Everything on a drone folds up but its body
const LIDS = Object.fromEntries([1, 2, 3, 4].map(n => [`lid${n}`, [`lid_${n}`]])),
  FOLDS = ['arm1', 'arm2', 'nozzle'];
const FINS = { vent1: ['fin_1'], vent2: ['fin_2'], vent3: ['fin_3'] };
// the Broadline has five of them, and two power cells
const FIVE = Object.fromEntries([1, 2, 3, 4, 5].map(n => [`vent${n}`, [`fin_${n}`]]));
const COILS = Object.fromEntries([1, 2, 3].map(n => [`coil${n}`, [`coil_${n}`]]));
// what the parts of the plain guns are called here
const numbered = (part, joint, n, each = 1) =>
  Object.fromEntries(
    Array.from({ length: n / each }, (_, i) => [
      `${part}${i + 1}`,
      Array.from({ length: each }, (_, k) => `${joint}_${i * each + k + 1}`),
    ]),
  );
const TWO = { barrel1: ['barrel_L'], barrel2: ['barrel_R'] },
  FLAPS = { flap1: ['flap_L'], flap2: ['flap_R'] },
  // the lid of the Missile storm, and the ram on each side that lifts it
  HATCH = {
    lid: ['lid'],
    sleeve1: ['sleeve_L'],
    sleeve2: ['sleeve_R'],
    rod1: ['rod_L'],
    rod2: ['rod_R'],
  };
const GOUGE = {
  body: ['cradle', 'mount'],
  break: ['break'],
  barrel: ['barrel'],
  shells: ['shells'],
  latch: ['latch'],
  rams: ['rams'],
};
const MODELS = {
  // a gun, for fights and in more detail for the bay. bodies: which joints of its file make one part here. moves: how many
  // moments of each move are kept
  litho: {
    file: '../weapons/litho-strike.glb',
    out: '../guns/',
    bodies: LITHO,
    moves: { Fire: 13, Vent: 13 },
  },
  // frames: how many moments of each move are kept for the parts named, with where they are, how they are turned and
  // whether they can be seen. A name before that number is what the file calls the move
  rotary: {
    file: '../weapons/caliber-storm.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'sensor', 'sensor_head'],
      barrel: ['barrel'],
      rotor: ['rotor', ...SIX, 'ring_1', 'ring_2', 'muzzle'],
      ...VENTS,
    },
    frames: { Vent: [13, 'vent1', 'vent2', 'vent3'] },
  },
  'rotary-bay': {
    file: '../weapons/caliber-storm-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      rotor: ['rotor'],
      six: SIX,
      hoops: ['ring_1', 'ring_2'],
      shroud: ['muzzle'],
      sight: ['sensor', 'sensor_head'],
      cover: ['feed_cover'],
      sprocket: ['sprocket'],
      belt: ['belt', ...Array.from({ length: 15 }, (_, i) => `belt_${i + 1}`)],
      box: ['ammo_box'],
      ...VENTS,
    },
  },
  burst: {
    file: '../weapons/flak-strike.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'sensor', 'sensor_head'],
      barrel: ['barrel', 'recoil_rod', 'muzzle'],
      ...VENTS,
    },
    frames: {
      Fire: [15, 'barrel', 'vent1', 'vent2', 'vent3'],
      Vent: [13, 'vent1', 'vent2', 'vent3'],
    },
  },
  'burst-bay': {
    file: '../weapons/flak-strike-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel', 'recoil_rod'],
      brake: ['muzzle'],
      sight: ['sensor', 'sensor_head'],
      port: ['port'],
      bolt: ['bolt'],
      shell: ['shell'],
      case: ['case'],
      mag: ['mag'],
      round: ['round'],
      ...VENTS,
    },
    // a fight doesn't show how it loads
    frames: { Cycle: [25, 'port', 'bolt', 'shell', 'case', 'round'] },
  },
  // the two pulse lasers. Their charge and their kick are made in the game, so only the vents come from the file
  // the light laser, the Fineline
  llaser: {
    file: '../weapons/fineline.glb',
    out: '../guns/',
    bodies: { body: ['cradle', 'mount', 'cell'], barrel: ['barrel'], lens1: ['lens'], ...FINS },
    frames: { Vent: [13, ...Object.keys(FINS)] },
  },
  'llaser-bay': {
    file: '../weapons/fineline-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      lens1: ['lens'],
      cell: ['cell'],
      crystal: ['crystal'],
      ...FINS,
    },
    frames: { Vent: [13, ...Object.keys(FINS)], Reload: [25, 'cell'] },
  },
  // the heavy laser, the Broadline
  laser: {
    file: '../weapons/broadline.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'cell_L', 'cell_R'],
      barrel: ['barrel'],
      lens1: ['lens'],
      ...FIVE,
    },
    frames: { Vent: [13, ...Object.keys(FIVE)] },
  },
  'laser-bay': {
    file: '../weapons/broadline-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      lens1: ['lens'],
      cell1: ['cell_L'],
      cell2: ['cell_R'],
      crystal1: ['crystal_L'],
      crystal2: ['crystal_R'],
      ...FIVE,
    },
    frames: { Vent: [13, ...Object.keys(FIVE)], Reload: [25, 'cell1', 'cell2'] },
  },
  micron: {
    file: '../weapons/micron-pulse.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'sensor'],
      barrel: ['barrel', 'piston', 'head'],
      ring: ['focus_ring'],
      lens1: ['lens'],
      ...VENTS,
    },
    frames: { Vent: [13, 'vent1', 'vent2', 'vent3'] },
  },
  'micron-bay': {
    file: '../weapons/micron-pulse-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      ram: ['piston'],
      ring: ['focus_ring'],
      head: ['head'],
      lens1: ['lens'],
      core: ['core'],
      sight: ['sensor'],
      ...VENTS,
    },
    frames: { Vent: [13, 'core', 'vent1', 'vent2', 'vent3'] },
  },
  dual: {
    file: '../weapons/dual-pulse.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'sensor'],
      barrel: ['barrel', 'piston', 'head'],
      lens1: ['lens_1'],
      lens2: ['lens_2'],
      ...VENTS,
    },
    frames: { Vent: [13, 'vent1', 'vent2', 'vent3'] },
  },
  'dual-bay': {
    file: '../weapons/dual-pulse-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      ram: ['piston'],
      head: ['head'],
      lens1: ['lens_1'],
      lens2: ['lens_2'],
      core: ['core'],
      sight: ['sensor'],
      ...VENTS,
    },
    frames: { Vent: [13, 'core', 'vent1', 'vent2', 'vent3'] },
  },
  // the rocket launcher. Its doors and louvres are moved in the game
  typhoon: {
    file: '../weapons/typhoon.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'sensor'],
      ...Object.fromEntries([1, 2, 3].map(n => [`door${n}`, [`door_${n}`]])),
      ...Object.fromEntries(run(1, 12).map(n => [`rocket${n}`, [`rocket_${n}`]])),
      ...VENTS,
    },
  },
  'typhoon-bay': {
    file: '../weapons/typhoon-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      sight: ['sensor'],
      ...Object.fromEntries([1, 2, 3].map(n => [`door${n}`, [`door_${n}`]])),
      ...Object.fromEntries(run(1, 12).map(n => [`rocket${n}`, [`rocket_${n}`]])),
      hatch: ['hatch'],
      rack: ['rack'],
      ...Object.fromEntries([1, 2, 3].map(n => [`spare${n}`, [`spare_${n}`]])),
      ...VENTS,
    },
    frames: { Reload: [33, 'hatch', 'rack', 'spare1', 'spare2', 'spare3'] },
  },
  // the repair drones, the Mender
  hornet: {
    file: '../support/mender-box.glb',
    out: '../guns/',
    bodies: { body: ['body'], cross: ['cross'], ...LIDS },
    frames: { Open: [19, ...Object.keys(LIDS)], Close: [13, ...Object.keys(LIDS)] },
  },
  'hornet-bay': {
    file: '../support/mender-box-bay.glb',
    out: '../guns/',
    bodies: { body: ['body'], cross: ['cross'], ...LIDS, door: ['door'] },
    frames: { Service: [25, 'door'] },
  },
  mender: {
    file: '../support/mender-drone.glb',
    out: '../guns/',
    bodies: {
      body: ['body'],
      ringL: ['ring_L'],
      ringR: ['ring_R'],
      rotorL: ['rotor_L'],
      rotorR: ['rotor_R'],
      arm1: ['arm_1'],
      arm2: ['arm_2'],
      nozzle: ['nozzle'],
      plate: ['plate'],
    },
    frames: { Unfold: [13, 'ringL', 'ringR', ...FOLDS], Weld: [25, ...FOLDS] },
  },
  // the ordinary rail cannon, the Etch-Strike
  rail: {
    file: '../weapons/etch-strike.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'cable'],
      barrel: ['barrel', 'rail_top', 'rail_bottom', 'frame'],
      ...COILS,
      ...VENTS,
    },
    frames: { Fire: [15, 'barrel'], Vent: [13, 'vent1', 'vent2', 'vent3'] },
  },
  'rail-bay': {
    file: '../weapons/etch-strike-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      top: ['rail_top'],
      bottom: ['rail_bottom'],
      frame: ['frame'],
      ...COILS,
      cable: ['cable'],
      hatch: ['hatch'],
      slug: ['slug'],
      caps: ['cap_1', 'cap_2'],
      ...VENTS,
    },
    frames: { Reload: [31, 'hatch', 'slug'] },
  },
  // the flamethrower
  furnace: {
    file: '../weapons/furnace.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'hose'],
      barrel: ['barrel', 'shield', 'pipe', 'nozzle'],
      ...FLAMER,
    },
    frames: FLAMING,
  },
  'furnace-bay': {
    file: '../weapons/furnace-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel', 'shield', 'pipe'],
      nozzle: ['nozzle'],
      ...FLAMER,
      hose: ['hose'],
      cover: ['cover'],
      pump: ['pump'],
      valves: ['valve_1', 'valve_2'],
    },
    frames: { ...FLAMING, Refuel: [41, 'tank1', 'tank2', 'hose', 'needle'] },
  },
  'litho-bay': {
    file: '../weapons/litho-strike-bay.glb',
    out: '../guns/',
    bodies: {
      ...LITHO,
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      top: ['rail_top'],
      bottom: ['rail_bottom'],
      bolt: ['bolt'],
      sight: ['sensor', 'sensor_head'],
      loader: ['loader', 'feed'],
      drum: ['mag_hinge', 'mag', 'mag_drum'],
      rounds: [1, 2, 3, 4, 5, 6, 7].map(n => `round_${n}`),
    },
  },
  // the plain guns. What fires fast is moved in the game, the rest by the file. In a fight missiles go in twos and threes,
  // so that there is less to draw
  cannon: {
    file: '../weapons/keyblock.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount', 'row_1', 'row_2', 'row_3', 'row_4'],
      barrel: ['barrel'],
      spring: ['spring'],
      breech: ['breech'],
      case: ['case'],
    },
    frames: { Fire: [23, 'barrel', 'breech', 'case'] },
  },
  'cannon-bay': {
    file: '../weapons/keyblock-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      barrel: ['barrel'],
      spring: ['spring'],
      breech: ['breech'],
      case: ['case'],
      ...numbered('row', 'row', 4),
    },
    frames: { Reload: [61, 'breech', 'row1', 'row2', 'row3', 'row4'] },
  },
  mg: {
    file: '../weapons/stipple.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      ...TWO,
      drum: ['drum'],
      lid: ['lid'],
      bolt: ['bolt'],
      case: ['case'],
    },
  },
  'mg-bay': {
    file: '../weapons/stipple-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['cradle', 'mount'],
      ...TWO,
      drum: ['drum'],
      lid: ['lid'],
      shells: ['shells'],
      bolt: ['bolt'],
      case: ['case'],
    },
    frames: { Reload: [61, 'drum', 'lid', 'bolt'] },
  },
  flak: {
    file: '../weapons/gouge.glb',
    out: '../guns/',
    bodies: GOUGE,
    frames: { Fire: [13, 'barrel', 'rams'], Reload: [31, 'break', 'shells', 'latch'] },
  },
  'flak-bay': {
    file: '../weapons/gouge-bay.glb',
    out: '../guns/',
    bodies: GOUGE,
    frames: { Reload: [61, 'break', 'shells', 'latch'] },
  },
  missile: {
    file: '../weapons/crosshatch.glb',
    out: '../guns/',
    bodies: {
      body: ['base'],
      pods: ['pods'],
      ...FLAPS,
      eye: ['eye'],
      lens: ['lens'],
      ...numbered('rocket', 'missile', 10, 2),
    },
    frames: { Raise: [13, 'pods', 'flap1', 'flap2'], Lower: [13, 'pods', 'flap1', 'flap2'] },
  },
  'missile-bay': {
    file: '../weapons/crosshatch-bay.glb',
    out: '../guns/',
    bodies: {
      body: ['base'],
      pods: ['pods'],
      ...FLAPS,
      eye: ['eye'],
      lens: ['lens'],
      ...numbered('rocket', 'missile', 10),
    },
    frames: { Reload: [61, 'flap1', 'flap2', ...run(1, 10).map(n => `rocket${n}`)] },
  },
  swarm: {
    file: '../weapons/cloudburst.glb',
    out: '../guns/',
    bodies: { body: ['base'], ...HATCH, ...numbered('rocket', 'missile', 18, 3) },
    frames: { Open: [10, ...Object.keys(HATCH)], Close: [10, ...Object.keys(HATCH)] },
  },
  'swarm-bay': {
    file: '../weapons/cloudburst-bay.glb',
    out: '../guns/',
    bodies: { body: ['base'], ...HATCH, ...numbered('rocket', 'missile', 18) },
    frames: { Reload: [61, ...Object.keys(HATCH), ...run(1, 18).map(n => `rocket${n}`)] },
  },
  cockatoo: {},
  bilby: second({
    torso: { prow: [1, 2, 3] },
    more: { mast_L: 'mast', mast_R: 'mast' },
    L: gun('c', [18, 23]),
    R: gun('c', [18, 23]),
  }),
  brolga: second({
    torso: { prow: CHEST },
    more: { mast: 'mast' },
    L: launcher('a', 32, { muzzle: 28, tubes: 15 }),
    R: gun('a', [17, 22]),
  }),
  frilled: second({
    torso: { prow: CHEST },
    more: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`frill_${i + 1}`, 'mast'])),
    L: gun('b', [16, 19]),
    R: gun('b', [16, 20]),
  }),
  gecko: second({ torso: { prow: CHEST }, L: hand('a', [20, 21]), R: gun('a', [17, 22]) }),
  goanna: second({ torso: { prow: CHEST }, L: launcher('a', 37, { tubes: 15 }), R: gun('a', [17, 21]) }),
  koala: second({
    rack: [2.32, 3.57, -0.6],
    torso: { prow: CHEST },
    more: { pod_L: 'flankL' },
    L: hand('a', [20, 21]),
    R: gun('a', [17, 22]),
  }),
  kookaburra: second({ torso: { prow: CHEST }, L: launcher('a', 24, { muzzle: 14 }), R: gun('a', [17, 22]) }),
  magpie: second({
    torso: { prow: CHEST },
    L: launcher('d', 32, { tubes: 16 }),
    R: gun('d', [13, 17], { house: [11, 12] }),
  }),
  pelican: second({
    torso: { prow: [11, 12, 13, 14, 15, 16, 17, 18] },
    more: { bin: 'prow' },
    L: hand('a', [20, 21]),
    R: gun('a', [17, 22]),
  }),
  possum: second({ torso: { prow: CHEST }, L: hand('d', [16, 19]), R: gun('d', [15, 20]) }),
  python: second({
    torso: { prow: [1] },
    L: hand('a', [18, 19], { spin: 'drill_L' }),
    // a cannon in the jaws of a claw
    R: {
      ...KIT.a,
      house: [13, 14, 15],
      mark: [2],
      aim: [16, 17],
      muzzle: 18,
      more: ['jaw_top', 'jaw_bottom'],
    },
  }),
  quoll: second({
    torso: { prow: CHEST },
    // with tubes on the back of its hand
    L: { ...KIT.d, hand: 27, mark: [1], face: 38, tubes: 31 },
    R: { ...KIT.d, fore: 15, house: [15, 16, 17, 18], mark: [1], aim: [19, 24] },
  }),
  redbelly: second({
    torso: { prow: [3, 5, 9, 10, 17, 18, 19], lid: [4, 6, 7, 8, 11, 12] },
    L: gun('c', [18, 23]),
    R: gun('c', [18, 22]),
  }),
  saltie: second({
    jaw: -0.1,
    lamp: [1.67, 2.78, 0.7],
    rack: [1.73, 3.55, -0.3],
    torso: { prow: run(154, 163), mast: run(150, 153), core: run(89, 111), jets: [...run(65, 86)] },
    more: Object.fromEntries(
      ['L', 'R'].flatMap(S => ['sleeve', 'mid', 'rod'].map(n => [`waist_${S}_${n}`, 'core'])),
    ),
    rams: ['calf1', 'calf2'],
    claw: {
      moves: { TwistStrike: 14, Breach: 14, BraceFire: 13, Leap: 5, Land: 8 },
      house: [...run(0, 7), 13, 14, 15],
      barrel: 'barrel_R',
      muzzle: 3.79,
      sink: true,
    },
  }),
  // the hunter. Its bolts are left out, or they would be noise from any distance. Its eight eyes are of glass. wide: how far
  // from the middle its flanks begin. as: what the game calls a move that has another name in the file. hook: what its
  // grapple is made of, and the two moments of a move when its prongs are open and shut
  wolfspider: second({
    bolts: false,
    jaw: -0.3,
    lamp: [1.62, 1.1, 1.8],
    rack: [1.9, 3.2, 0.1],
    torso: {
      prow: [...run(8, 11), 18, 19, ...run(26, 49)],
      mast: run(189, 191),
      jets: [...run(139, 145), ...run(172, 178)],
    },
    more: {
      fang_L: 'fang',
      fang_R: 'fang',
      ...Object.fromEntries(
        ['L', 'R'].flatMap(S => ['sleeve', 'mid', 'rod'].map(n => [`waist_${S}_${n}`, 'core'])),
      ),
    },
    rams: ['calf'],
    claw: {
      moves: { ClawStrike: 14, FangRam: 11, Breach: 14, Grapple: 18, BraceFire: 13, Air: 5, Land: 8 },
      as: { Air: 'Leap' },
      house: [0, 1, 2, 4, 6, 7, 8, 9, 20, 23],
      barrel: 'barrel_R',
      muzzle: 3.64,
      sink: true,
      hook: { parts: ['grapple_L', 'prong_1', 'prong_2', 'prong_3', 'prong_4'], open: 0.62, shut: 2.6 },
    },
  }),
  tassie: second({
    torso: { prow: [2, 16, 17, 18, 19, 20, 21, 22], lid: [3, 4, 12, 13, 14, 15] },
    L: hand('a', [16, 18], { muzzle: 19 }),
    R: gun('a', [17, 21]),
  }),
  wren: second({ torso: { prow: CHEST }, L: launcher('b', 23, { muzzle: 13 }), R: gun('b', [16, 21]) }),
  // guns on trunnions
  funnelweb: second({
    six: 1.25,
    torso: { prow: [1, 2, 3, 16, 17, 28, 29, 30, 31, 32, 33, 34, 35, 36], lid: [4, 5, 6, 18, 19, 27] },
    more: { fang_L: 'hips', fang_R: 'hips', fangtip_L: 'hips', fangtip_R: 'hips' },
    L: { fore: 1, house: [1, 2, 3], mark: [], aim: [7, 9] },
    R: { fore: 1, house: [], mark: [], tubes: 7 },
  }),
  redback: second({
    six: 1.25,
    torso: { prow: [1, 2, 3, 20, 21, 22, 23, 24, 25, 27, 29], lid: [4, 5, 6, 31, 32, 33, 34] },
    more: { head: 'mast', chin_L: 'hips', chin_R: 'hips' },
    L: { fore: 1, house: [], mark: [], tubes: 3 },
    R: { fore: 1, house: [1, 5, 7], mark: [] },
  }),
  // a brawler. Its left arm keeps every joint of the file, down to the claws, and the moves it makes with them. core:
  // the bands of its back and what stands on them. claw: for each move, how many moments of it are kept
  echidna2: second({
    rack: [2.45, 3.66, 0.32],
    torso: { prow: run(0, 12), core: run(68, 148) },
    more: { pod_R: 'flankR' },
    claw: {
      moves: { SpikeCharge: 13, ClawSwipe: 12, PistonPunch: 11, Uppercut: 13 },
      // 5 and up are its belt
      house: run(0, 4),
      barrel: 'barrels_R',
      muzzle: 3.1,
    },
  }),
  // the giant. It is one body with a turret, a box of missiles and two claws on it, each with a joint of its own
  crab: { file: '../bosses/crab.glb', second: true, six: 3.4, giant: true },
  // the giant that walks on four legs and stands up on two. It keeps the joints of its file, and its moves
  diprotodon: {
    file: '../bosses/diprotodon.glb',
    second: true,
    beast: 3,
    moves: { RearUp: 13, Claw: 25 },
    // pieces of the hull with a colour of their own: the panels on its back, its shoulder plates, its belly and the
    // middle of that. A tusk without what holds it
    own: {
      torso: {
        back: run(1, 18),
        glow: [21, 24, 27],
        belly: run(19, 30),
        mark: [...run(62, 65), ...run(72, 75)],
      },
      tusk_L: { ivory: [9] },
    },
  },
  // the giant crocodile: half animal and half machine, and not the same half on each side. paints: what its materials are
  // called here. The hide comes in three, by how light it was painted. own: another paint for the same material on one part
  croc: {
    file: '../bosses/croc.glb',
    second: true,
    beast: 3,
    sides: /^(foreleg|forearm|paw|hindleg|shin|foot)_/,
    paints: {
      Steel: 'steel',
      Trim: 'trim',
      Recess: 'dark',
      Rubber: 'dark',
      Pupil: 'dark',
      Bone: 'bone',
      Mouth: 'mouth',
      Eye: 'eye',
      SporeGlow: 'spore',
      Glass: 'vial',
      WeakSpot: 'weak',
      Hide: [
        [0.085, 'back'],
        [0.22, 'hide'],
        [9, 'belly'],
      ],
    },
    own: { mortar: { Steel: 'polished' } },
    moves: {
      ...{ Idle: 9, Crawl: 13, Walk: 13, Trot: 13, Charge: 11, Climb: 13, Swim: 13, Float: 9 },
      ...{ Bite: 14, Lunge: 15, Thrash: 20, DeathRoll: 24, TailSwing: 16, TailBash: 15, Brake: 11 },
      ...{ MortarFire: 24, Hit: 8, Collapse: 12, Collapsed: 9, Death: 20 },
    },
  },
  // the tunneller. It keeps every joint of its file too, and is as big there as it is in the game
  blindmole: {
    file: '../bosses/blindmole.glb',
    second: true,
    beast: 1,
    paints: {
      Armor: 'armour',
      ArmorB: 'brass',
      Steel: 'steel',
      Recess: 'dark',
      Dark: 'dark',
      Tooth: 'tooth',
      Trim: 'trim',
      Hot: 'weak',
    },
    moves: { Idle: 13, Crawl: 17, DigIn: 19, BreakOut: 15, Collapse: 13 },
  },
  // the scorpion, which you can drive. It keeps every joint and every move too. A strike lasts a fifth of a second, so the
  // two stings keep nearly all of their moments
  blackrock: {
    second: true,
    beast: 1,
    paints: {
      Armor: 'plate',
      Coil: 'coil',
      Steel: 'steel',
      Muzzle: 'muzzle',
      Claw: 'claw',
      Dark: 'dark',
      Glass: 'glass',
      Mark: 'mark',
    },
    moves: {
      ...{ Idle: 13, Walk: 25, Brace: 16, Fire: 25, Unbrace: 16, Grab: 10, StingReady: 9 },
      ...{ StingHit: 49, StingMiss: 53, Release: 10, Hit: 9, Collapse: 21 },
    },
  },
  cassowary: {
    rack: [1.51, 2.15, 0.9],
    torso: { prow: [2, 6, 7], lid: [3, 4] },
    L: { strut: 6, fore: 14, house: [14, 15], mark: [1], aim: [16, 19], tubes: 26 },
    R: { strut: 6, fore: 14, house: [14, 15], mark: [1], aim: [16, 25] },
  },
  cockatosaurus: {
    lamp: [0.85, 0.99, 1.83],
    torso: { prow: [2, 6, 7, 8, 9, 10], lid: [3, 4, 11] },
    L: { strut: 6, fore: 14, house: [], mark: [1], aim: [36, 35], tubes: 42 },
    R: { strut: 6, fore: 14, house: [14, 15, 27], mark: [1], aim: [22, 23] },
  },
  dingo: {
    rack: [1.57, 3.17, -0.01],
    torso: { prow: [2, 5, 6, 7, 8, 9], lid: [3, 4] },
    L: { strut: 4, fore: 12, house: [12, 13, 14, 15, 24], mark: [2], aim: [16, 19] },
    R: { strut: 4, fore: 12, house: [12, 13, 14, 15, 24], mark: [2], aim: [16, 19] },
  },
  greatwhite: {
    lamp: [1.86, 2, 1.6],
    torso: { prow: [2, 9, 10, 14, 15, 16, 17, 18], lid: [3, 4, 5, 6, 7, 8], mast: [19, 20, 21] },
    L: { strut: 5, fore: 13, house: [13, 14], mark: [2], aim: [18, 20], tubes: 24 },
    // in the file this upper arm is over a metre longer than the other one
    R: { strut: 5, fore: 13, house: [13, 14, 15, 16, 17], mark: [2], aim: [18, 22], like: 'L' },
  },
  // the Red Roo. It came with a name for every part and every paint, so nothing has to be told apart by its number.
  // wide: how far from the middle its flanks begin. prow: how far ahead its nose does. arm: how far below the shoulder the
  // upper arm begins. mount: where another gun goes on each arm, from the elbow.
  // shelf: where a launcher stands on its left forearm. leap: three moves that came with it
  kangaroo: {
    named: {
      paints: {
        Armor: 'plate',
        Armor2: 'drum',
        Steel: 'steel',
        Dark: 'dark',
        Glass: 'lens',
        Mark: 'mark',
      },
      wide: 1.45,
      prow: 1.5,
      arm: -0.9,
      mount: { L: [0, 0.1], R: [0, 0] },
      shelf: [0.35, 1.5, 1.3],
      leap: { up: 'JumpLaunch', air: 'Air', land: 'Land' },
    },
  },
  lorikeet: {
    lamp: [1.21, 2.1, 0.53],
    torso: { prow: [3, 4, 6], lid: [] },
    L: { strut: 5, fore: 13, house: [13, 14, 21, 22, 23, 24], mark: [2], aim: [15, 16] },
    R: { strut: 5, fore: 13, house: [13, 14, 21, 22, 23, 24], mark: [2], aim: [15, 16] },
  },
  stingray: {
    lamp: [2.2, 1.4, 1.75],
    torso: { prow: [1, 4], lid: [2, 3], mast: [6, 7] },
    // its arms are the ends of its wings, with a gun pod under each
    L: { limb: 'wing', fore: 2, until: 7, house: [2, 3], mark: [1] },
    R: { limb: 'wing', fore: 2, until: 7, house: [2, 3], mark: [1] },
  },
  thylacine: {
    lamp: [1.55, 0.9, 1.65],
    // the hoops over its back. Its prow is the lower half of its head
    jaw: -0.55,
    torso: { prow: [], lid: [], mast: [1, 2, 3, 4, 5, 6, 7] },
    L: { strut: 6, fore: 14, house: [14, 15, 16, 24, 25], mark: [1], aim: [17, 20] },
    R: { strut: 6, fore: 14, house: [14, 15, 31, 32, 33], mark: [1], aim: [17, 21] },
  },
  wallaby: {
    lamp: [1.42, 0.73, 1.93],
    torso: { prow: [2, 5, 6, 10, 11], lid: [3, 4, 7, 8, 9] },
    L: { strut: 4, fore: 18, hand: 33, mark: [2], top: [12, 17], aim: [18, 20], muzzle: 35 },
    R: { strut: 4, fore: 18, hand: 33, mark: [2], top: [12, 17], aim: [35, 36], muzzle: 38 },
  },
  wombat: {
    // the three tubes beside its cockpit
    lamp: [1.89, 2.84, 0],
    rack: [1.89, 2.84, 0],
    torso: { prow: [2, 3, 4, 6], lid: [5, 7], mast: [42] },
    L: { strut: 3, fore: 11, hand: 26, mark: [1], aim: [29, 31] },
    R: { strut: 3, fore: 11, hand: 26, mark: [1], aim: [29, 31] },
  },
};

const sub = (a, b) => a.map((n, i) => n - b[i]),
  plus = (a, b) => a.map((n, i) => n + b[i]),
  unit = a => a.map(n => n / Math.hypot(...a)),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a.reduce((s, n, i) => s + n * b[i], 0);
// which way a flat piece faces: across its first triangle that has any size
const across = l => {
  let n = [0, 0, 0];
  for (let i = 0; i < l.length; i += 3) {
    const q = cross(sub(l[i + 1], l[i]), sub(l[i + 2], l[i]));
    if (Math.hypot(...q) > Math.hypot(...n)) n = q;
  }
  return n[2] < 0 ? n.map(a => -a) : n;
};
// the shortest turn that takes one direction to straight ahead
const ahead = d => {
  const u = unit(d),
    v = cross(u, [0, 0, 1]),
    c = u[2];
  return q =>
    plus(
      plus(q, cross(v, q)),
      cross(v, cross(v, q)).map(n => n / (1 + c)),
    );
};

// how far up the crab's turret points in its model
const RAISED = 0.43;

const convert = kind => {
  const file = fs.readFileSync(new URL(MODELS[kind].file ?? `${kind}.glb`, DIR)),
    head = file.readUInt32LE(12),
    gltf = JSON.parse(file.subarray(20, 20 + head)),
    bin = file.subarray(28 + head),
    node = n => gltf.nodes.find(q => q.name === n);
  const read = i => {
    const a = gltf.accessors[i],
      v = gltf.bufferViews[a.bufferView],
      at = (v.byteOffset || 0) + (a.byteOffset || 0),
      [get, size] = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2] }[
        a.componentType
      ];
    return Array.from({ length: a.count * ({ VEC3: 3, VEC4: 4 }[a.type] ?? 1) }, (_, k) =>
      bin[get](at + k * size),
    );
  };
  // the loose pieces a mesh is made of: triangles that share corners
  const pieces = name => {
    const round = M.second ? RINGS : ROUND,
      out = [],
      specks = [];
    for (const p of gltf.meshes[node(`${name}_mesh`).mesh].primitives) {
      const P = read(p.attributes.POSITION),
        ids = new Map(),
        spots = [],
        up = [],
        root = k => {
          while (up[k] !== k) k = up[k] = up[up[k]];
          return k;
        },
        id = Array.from({ length: P.length / 3 }, (_, i) => {
          const q = P.slice(i * 3, i * 3 + 3),
            key = q.map(n => Math.round(n * 1000)).join();
          if (!ids.has(key)) {
            ids.set(key, spots.length);
            up.push(spots.length);
            spots.push(q);
          }
          return ids.get(key);
        }),
        I = p.indices === undefined ? id : read(p.indices).map(i => id[i]);
      for (let i = 0; i < I.length; i += 3) for (const q of [1, 2]) up[root(I[i + q])] = root(I[i]);
      const by = new Map();
      for (let i = 0; i < I.length; i += 3) {
        const r = root(I[i]);
        if (!by.has(r)) by.set(r, []);
        by.get(r).push(...I.slice(i, i + 3).map(k => spots[k]));
      }
      for (const l of by.values()) {
        const lo = [0, 1, 2].map(a => l.reduce((m, q) => Math.min(m, q[a]), Infinity)),
          hi = [0, 1, 2].map(a => l.reduce((m, q) => Math.max(m, q[a]), -Infinity)),
          what = gltf.materials[p.material].name,
          armour = what === 'armor';
        const paint =
          what === 'optic'
            ? 'lens'
            : !armour
              ? 'dark'
              : round.has(l.length / 3) && (kind !== 'cockatoo' || !PLAIN.has(l.length / 3))
                ? 'drum'
                : 'plate';
        const speck = armour && Math.max(...sub(hi, lo)) < BOLT;
        // or a hole or a hinge hardly bigger than one
        if (M.bolts === false && what !== 'optic' && Math.max(...sub(hi, lo)) < BOLT * (armour ? 1.2 : 2))
          continue;
        (speck ? specks : out).push({
          i: out.length,
          l,
          lo,
          hi,
          mid: lo.map((n, a) => (n + hi[a]) / 2),
          paint,
          speck,
        });
      }
    }
    // how far a speck is from the box around a piece
    const off = (q, c) =>
      Math.hypot(...q.mid.map((n, a) => Math.max(c.lo[a] - n, 0, n - c.hi[a]))) +
      Math.hypot(...sub(q.mid, c.mid)) / 100;
    for (const q of specks) {
      const near = out.filter(c => c.paint !== 'dark').sort((a, b) => off(q, a) - off(q, b))[0];
      if (near) q.near = near;
      q.i = near?.i ?? 0;
    }
    return [...out, ...specks];
  };

  const M = MODELS[kind],
    parts = {},
    add = (name, paint, l) => (parts[`${name}.${paint}`] ??= []).push(...l);
  // sorts pieces into parts. `move` puts each corner where its part turns
  const sort = (list, name, move = q => q) => {
    for (const c of typeof list === 'string' ? pieces(list) : list) {
      const n = typeof name === 'function' ? name(c) : name;
      if (n) add(n, c.paint, c.l.map(move));
    }
  };
  // where a corner of one joint is, measured from another that holds it
  const place = (name, upto) => {
    let n = node(name);
    const chain = [];
    while (n && n.name !== upto) {
      chain.push(n);
      const i = gltf.nodes.indexOf(n);
      n = gltf.nodes.find(q => q.children?.includes(i));
    }
    return q =>
      chain.reduce((p, { translation: t = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1] }) => {
        const v = [x, y, z],
          u = cross(v, p).map(a => 2 * a);
        return plus(
          plus(
            plus(
              p,
              u.map(a => a * w),
            ),
            cross(v, u),
          ),
          t,
        );
      }, q);
  };
  if (M.bodies) return weapon(kind, M, { gltf, node, read, parts });
  if (M.named) return named(kind, M.named, { gltf, node, read, parts });
  if (M.beast) return beast(kind, M, { gltf, node, pieces, sort, read, parts });
  const from = o => q => sub(q, o),
    limb = M.L?.limb ?? 'arm',
    shoulder = node(`${limb}_L`).translation,
    SIZE = M.six ?? (kind === 'cockatoo' ? 1.35 : TALL / (node('torso').translation[1] + shoulder[1])),
    // it looks along +z and the game along -z, so everything turns half a turn
    game = ([x, y, z]) => [-x, y, -z].map(n => +(n * SIZE).toFixed(4)),
    joints = {};

  // the hips stand turned, in the middle of a step. Here they face forward
  const hip = M.six ? [0, node('coxa_L2').translation[1], 0] : node('thigh_L').translation,
    turn = M.six ? 0 : Math.atan2(hip[2], hip[0]),
    [c, s] = [Math.cos(turn), Math.sin(turn)];
  sort('pelvis', 'hips', ([x, y, z]) => [x * c + z * s, y - hip[1], z * c - x * s]);
  Object.assign(joints, {
    // from the middle of the hips
    hip: [+(-Math.hypot(hip[0], hip[2]) * SIZE).toFixed(4), 0, 0],
    torso: +((node('torso').translation[1] - hip[1]) * SIZE).toFixed(4),
    arm: game(shoulder),
    ...(M.lamp && { lamp: game(M.lamp) }),
    ...(M.rack && { rack: game(M.rack) }),
  });

  if (M.six) {
    // three legs, each a pair with its mirror. What is below the knee moves as one
    joints.stand = +(hip[1] * SIZE).toFixed(3);
    const turned = ([x, y, z, w]) => [-x, y, -z, w].map(n => +n.toFixed(4));
    joints.legs = [1, 2, 3].map(i => {
      const at = n => node(`${n}_L${i}`);
      for (const n of ['coxa', 'femur', 'shin']) sort(`${n}_L${i}`, `${n}${i}`);
      sort(`foot_L${i}`, `shin${i}`, place(`foot_L${i}`, `shin_L${i}`));
      const end = pieces(`foot_L${i}`).flatMap(q => q.l.map(place(`foot_L${i}`, `coxa_L${i}`)));
      return {
        coxa: game(sub(at('coxa').translation, hip)),
        femur: game(at('femur').translation),
        turn: turned(at('femur').rotation),
        shin: game(at('shin').translation),
        // the middle of its foot, from the coxa
        foot: game([0, 1, 2].map(a => end.reduce((m, q) => m + q[a], 0) / end.length)),
      };
    });
  } else {
    // one leg stands ahead and one behind. The one whose thigh and shin are nearest to parallel is used for both
    const slope = v => Math.atan2(v[2], -v[1]),
      bent = S => Math.abs(slope(node(`knee_${S}`).translation) - slope(node(`foot_${S}`).translation)),
      S = kind === 'cockatoo' || bent('L') <= bent('R') ? 'L' : 'R',
      side = ([x, y, z]) => (S === 'L' ? [x, y, z] : [-x, y, z]),
      // half of the angle is in the turn, and all of it once doubled
      lean = 2 * node('thigh_L').rotation[2];
    let sole = Infinity;
    for (const n of ['thigh', 'knee', 'shin', 'foot'])
      for (const q of pieces(`${n}_${S}`)) {
        const l = q.l.map(side);
        // a mirror turns every triangle inside out
        if (S === 'R') for (let i = 0; i < l.length; i += 3) [l[i + 1], l[i + 2]] = [l[i + 2], l[i + 1]];
        add(n, q.paint, l);
        if (n === 'foot')
          for (const [x, y] of l) sole = Math.min(sole, x * Math.sin(lean) + y * Math.cos(lean));
      }
    // rams behind the ankle: the sleeve goes with the shin, the rod with the foot
    for (const n of M.rams ?? [])
      for (const [p, to] of [
        ['sleeve', 'shin'],
        ['mid', 'shin'],
        ['rod', 'foot'],
      ]) {
        const put = place(`${n}_${S}_${p}`, `${to}_${S}`);
        for (const q of pieces(`${n}_${S}_${p}`)) {
          const l = q.l.map(put).map(side);
          if (S === 'R') for (let i = 0; i < l.length; i += 3) [l[i + 1], l[i + 2]] = [l[i + 2], l[i + 1]];
          add(to, q.paint, l);
        }
      }
    for (const n of ['knee', 'shin', 'foot']) joints[n] = game(side(node(`${n}_${S}`).translation));
    joints.lean = +lean.toFixed(3);
    // how much further its ankle is off the ground than the game's own, which is 0.9
    joints.sole = +(-sole * SIZE - 0.9).toFixed(3);
  }

  if (kind === 'cockatoo') first({ pieces, sort, add, from, node, game, joints });
  else if (M.giant) {
    // where each part turns, from the middle of the hips. Everything points ahead at rest
    const at = n => place(n)([0, 0, 0]);
    // louvres that look backwards are its vents
    sort(
      'torso',
      ({ paint, mid: [, , z] }) => (paint === 'dark' && z < -2 ? 'vent' : 'core'),
      from([0, hip[1] - at('torso')[1], 0]),
    );
    for (const [n, name] of [
      ['arm_R', 'rack'],
      ['arm_L', 'mount'],
      ['guns_L', 'guns'],
      ['clawarm_L', 'upper'],
      ['claw_L', 'claw'],
      ['clawtop_L', 'top'],
      ['clawbot_L', 'bottom'],
    ]) {
      const o = at(n);
      // the turret's barrels stand up at rest. Here they lie level, and the game aims them
      const level = name === 'guns' ? ahead([0, Math.sin(RAISED), Math.cos(RAISED)]) : q => q;
      sort(n, name, q => level(sub(place(n)(q), o)));
      joints[name] = game(sub(o, hip));
    }
  } else {
    const { prow, lid, mast = [], core = [], jets = [] } = M.torso;
    // everything that is not armour goes with what is around it
    const chest = q => {
      const {
        i,
        paint,
        mid: [x, y, z],
        lo,
        hi,
        l,
      } = q.near ?? q;
      const L = x < 0 ? 'R' : 'L',
        wide = Math.abs(x) > (kind === 'stingray' ? 1.1 : 0.98);
      if (jets.includes(i)) return `jets${L}`;
      if (paint !== 'dark') {
        if (prow.includes(i)) return 'prow';
        if (lid.includes(i)) return 'lid';
        if (mast.includes(i)) return 'mast';
        // a spike has this many corners
        if (core.includes(i)) return l.length === 300 ? 'mast' : 'core';
      }
      if (wide && hi[2] < -0.4 && lo[1] < 0.9 && (l.length === 468 || l.length === 114)) return `jets${L}`;
      if (wide || (Math.abs(x) > 0.6 && z < 1.4 && paint !== 'plate')) return `flank${L}`;
      return paint === 'dark' && z > 0.2 && y > 0.8 ? 'eye' : 'core';
    };
    sort('torso', chest);
    for (const [n, to] of Object.entries(M.more ?? {})) {
      // what the hips hold can still go with the torso, as the ends of its rams do
      const put = place(n, to === 'hips' ? 'pelvis' : 'torso'),
        off = to === 'hips' ? hip : /_rod$/.test(n) ? node('torso').translation : [0, 0, 0];
      sort(n, to, q => sub(put(q), off));
    }
    for (const n of gltf.nodes.map(q => q.name)) {
      if (M.more?.[n] || !/^(head|crest|vane_[LR]\d)$/.test(n)) continue;
      const at = node(n).translation;
      sort(
        n,
        ({ paint, mid }) =>
          n !== 'head'
            ? 'mast'
            : paint === 'dark' || paint === 'lens'
              ? 'eye'
              : M.jaw && mid[1] < M.jaw
                ? 'prow'
                : 'lid',
        q => plus(q, at),
      );
    }
    if (M.claw)
      brawler(M.claw, {
        ...{ gltf, read, pieces, sort, node, place, game, joints, SIZE, hip },
        turn: ([x, y, z]) => [x * c + z * s, y - hip[1], z * c - x * s],
      });
    else
      for (const L of ['L', 'R']) {
        const A = M[L],
          all = pieces(`${limb}_${L}`),
          by = i => all.find(q => q.i === i),
          // these belong to the other side of the torso, and were joined to the wrong limb
          lost = q => M.second && Math.abs(q.mid[0]) > 4,
          // what is dark goes with the armour around it
          by2 = q =>
            all
              .filter(c => c.paint !== 'dark' && !c.speck)
              .map(c => [
                Math.hypot(...q.mid.map((n, a) => Math.max(c.lo[a] - n, 0, n - c.hi[a]))) +
                  Math.hypot(...sub(q.mid, c.mid)) / 100,
                c,
              ])
              .sort((a, b) => a[0] - b[0])[0][1],
          low = q =>
            M.second && q.paint === 'dark'
              ? by2(q).i >= A.fore
              : q.paint === 'dark'
                ? A.until
                  ? false
                  : A.strut
                    ? q.mid[1] < (A.top ? -1.2 : -0.9) - (kind === 'cassowary' ? 0.4 : 0)
                    : Math.abs(q.mid[0]) > 1.6
                : q.i >= A.fore && q.i < (A.until ?? 1e9),
          hinge = A.strut ? all.find(q => q.i > A.strut && q.l.length === 468) : null,
          pod = by(A.fore),
          // where it turns up and down: the pin of the elbow, or the middle of the gun
          elbow = hinge
            ? [pod.mid[0], hinge.mid[1], hinge.mid[2]]
            : [pod.mid[0], limb === 'wing' ? by(3).mid[1] : 0, limb === 'wing' ? by(3).mid[2] : 0],
          // in the file the forearms hang any way they like. Here they point where the mech looks
          level = A.aim
            ? ahead(sub(by(A.aim[1]).mid, by(A.aim[0]).mid))
            : A.face
              ? ahead(across(by(A.face).l))
              : q => q,
          put = q => level(sub(q, elbow));
        sort(
          all.filter(lost),
          () => (kind === 'quoll' ? 'flankL' : 'flankR'),
          q => plus(q, L === 'L' ? shoulder : [-shoulder[0], shoulder[1], shoulder[2]]),
        );
        // `like`: this upper arm is the other one in a mirror, and the forearm hangs from its elbow
        const twin =
          A.like &&
          (() => {
            const B = M[A.like],
              l = pieces(`${limb}_${A.like}`),
              pin = l.find(q => q.i > B.strut && q.l.length === 468);
            return {
              elbow: [-l.find(q => q.i === B.fore).mid[0], pin.mid[1], pin.mid[2]],
              upper: l
                .filter(q => (q.paint === 'dark' ? q.mid[1] >= -0.9 : q.i < B.fore))
                .map(q => ({
                  ...q,
                  // the other way round, or they would face inwards
                  l: q.l.map((_, i) => q.l[i - (i % 3) + ((3 - (i % 3)) % 3)]).map(([x, y, z]) => [-x, y, z]),
                })),
            };
          })();
        let far = null;
        for (const q of [...all.filter(q => !lost(q) && !(twin && !low(q))), ...(twin?.upper ?? [])]) {
          if (!twin?.upper.includes(q) && low(q)) {
            const stays = q.paint !== 'dark' && (A.hand ? q.i <= A.hand : A.house.includes(q.i)),
              l = q.l.map(put),
              // the fingers and the thumb: what is left of a hand after the forearm and the wrist
              fist = A.hand && q.i > A.fore + 2;
            add(stays ? (fist ? `hand${L}` : `fore${L}`) : `gun${L}`, q.paint, l);
            // the end of the barrel, and of the forearm without it
            const end = l.reduce((m, p) => Math.max(m, p[2]), -Infinity),
              mid = [0, 1].map(a => (Math.min(...l.map(p => p[a])) + Math.max(...l.map(p => p[a]))) / 2);
            if (!q.speck && q.i === (A.muzzle ?? A.aim?.[1])) joints[`muzzle${L}`] = game([...mid, end]);
            if (!q.speck && q.i === A.tubes) joints[`tubes${L}`] = game([...mid, end]);
            if (stays) far = Math.max(far ?? -Infinity, end);
          } else {
            const n = A.top && ((q.i >= A.top[0] && q.i <= A.top[1]) || q.paint === 'dark') ? 'top' : null;
            add(
              (n ??
                (A.mark.includes(q.i)
                  ? 'mark'
                  : q.i < (A.strut ?? 99) || q.paint === 'dark'
                    ? 'pad'
                    : 'arm')) + L,
              q.paint,
              q.l,
            );
          }
        }
        joints[`elbow${L}`] = game(twin?.elbow ?? elbow);
        if (far !== null) joints[`front${L}`] = +(-far * SIZE).toFixed(4);
        // barrels that turn have a joint of their own
        const own = M.second || limb === 'wing',
          turns = own ? `barrels_${L}` : 'barrels';
        for (const n of A.more ?? []) sort(n, `gun${L}`, q => put(place(n, `arm_${L}`)(q)));
        if (node(`grip_${L}`)) sort(`grip_${L}`, `hand${L}`, q => put(place(`grip_${L}`, `arm_${L}`)(q)));
        if (A.spin) {
          sort(A.spin, `spin${L}`);
          joints[`spin${L}`] = game(put(node(A.spin).translation));
        }
        if (node(turns) && (own || L === 'R')) {
          const at = put(node(turns).translation);
          sort(turns, `turn${L}`);
          joints[`turn${L}`] = game(at);
          const end = Math.max(...pieces(turns).map(q => q.hi[2]));
          joints[`muzzle${L}`] = game(plus(at, [0, 0, end]));
        }
      }
    // a tail is a chain, each piece held by the one before
    joints.tail = [];
    for (let i = 1; node(`tail_${i}`); i++) {
      sort(`tail_${i}`, `tail${i}`);
      joints.tail.push(
        game(i > 1 ? node(`tail_${i}`).translation : sub(node('tail_1').translation, [0, hip[1], 0])),
      );
    }
  }
  write(kind, parts, joints, SIZE, game);

  const w = ((-joints.arm[0] - 0.5) / 3.35).toFixed(3);
  if (M.six) return console.log(`${kind}: w ${w}, stands at ${joints.stand}`);
  const long = Math.hypot(...plus(joints.knee, joints.foot)),
    short = Math.hypot(...joints.shin);
  console.log(
    `${kind}: size ${SIZE.toFixed(3)}, w: ${w}, leg: ${((hip[1] * SIZE) / 6.74).toFixed(3)}, low: ${(long - short + 1 + joints.sole).toFixed(1)}, shoulders ${joints.arm[1]}, long ${long.toFixed(2)} + ${short.toFixed(2)}, lean ${joints.lean}, sole ${joints.sole}`,
  );
};

// a mech whose file says what everything is. Its parts get the names frames.js asks for
const named = (kind, M, { gltf, node, read, parts }) => {
  const at = n => node(n).translation,
    hip = at('pelvis'),
    // from the hips, the shoulder stands at the height every mech's does
    SIZE = TALL / (hip[1] + at('torso')[1] + at('arm_L')[1]),
    game = ([x, y, z]) => [-x, y, -z].map(n => +(n * SIZE).toFixed(4)),
    // the closed pieces of one part, each with its paint and its middle. What is loose inside another goes by itself
    pieces = n =>
      gltf.meshes[node(`${n}_mesh`).mesh].primitives.flatMap(p => {
        const P = read(p.attributes.POSITION),
          I = read(p.indices),
          spot = i => P.slice(i * 3, i * 3 + 3),
          up = new Map(),
          root = k => {
            while (up.get(k) !== k) k = up.get(k);
            return k;
          },
          keys = I.map(i => {
            const k = spot(i)
              .map(v => Math.round(v * 1000))
              .join();
            if (!up.has(k)) up.set(k, k);
            return k;
          }),
          by = new Map();
        for (let i = 0; i < I.length; i += 3)
          for (const q of [1, 2]) up.set(root(keys[i + q]), root(keys[i]));
        for (let i = 0; i < I.length; i += 3) {
          const r = root(keys[i]);
          if (!by.has(r)) by.set(r, []);
          by.get(r).push(...I.slice(i, i + 3).map(spot));
        }
        return [...by.values()].map(l => ({
          paint: M.paints[gltf.materials[p.material].name],
          l,
          mid: [0, 1, 2].map(a => (Math.min(...l.map(q => q[a])) + Math.max(...l.map(q => q[a]))) / 2),
        }));
      }),
    // `to`: the part it belongs to, or how to tell. off: where the joint is, from the one it is measured from
    sort = (n, to, off = [0, 0, 0]) => {
      for (const q of pieces(n)) {
        const name = typeof to === 'function' ? to(q) : to;
        (parts[`${name}.${q.paint === 'mark' ? 'plate' : q.paint}`] ??= []).push(
          ...q.l.map(p => plus(p, off)),
        );
      }
    };
  sort('pelvis', 'hips');
  sort('torso', ({ mid: [x, , z], paint }) =>
    Math.abs(x) > M.wide ? `flank${x < 0 ? 'R' : 'L'}` : z > M.prow && paint !== 'steel' ? 'prow' : 'core',
  );
  sort('head', ({ paint }) => (paint === 'dark' || paint === 'lens' ? 'eye' : 'lid'), at('head'));
  sort('laser_L', 'flankL', at('laser_L'));
  const mouth = n => {
      const l = node(n).extras.muzzles;
      return [0, 1, 2].map(a => l.reduce((m, q) => m + q[a], 0) / l.length);
    },
    joints = {
      hip: [+(-at('thigh_L')[0] * SIZE).toFixed(4), 0, 0],
      torso: +(at('torso')[1] * SIZE).toFixed(4),
      arm: game(at('arm_L')),
      lamp: game(plus(at('laser_L'), mouth('laser_L'))),
      mount: Object.fromEntries(Object.entries(M.mount).map(([S, [x, y]]) => [S, [-x * SIZE, y * SIZE]])),
      shelf: game(M.shelf),
      lean: 0,
      tail: [],
    };
  for (const S of ['L', 'R']) {
    sort(`jet_${S}`, `jets${S}`, at(`jet_${S}`));
    sort(`arm_${S}`, ({ mid, paint }) => `${paint === 'mark' ? 'mark' : mid[1] < M.arm ? 'arm' : 'pad'}${S}`);
    sort(`forearm_${S}`, `fore${S}`);
    sort(`gun_${S}`, `gun${S}`, at(`gun_${S}`));
    joints[`elbow${S}`] = game(at(`forearm_${S}`));
    joints[`muzzle${S}`] = game(plus(at(`gun_${S}`), mouth(`gun_${S}`)));
    joints[`front${S}`] = +(
      -Math.max(...pieces(`forearm_${S}`).flatMap(q => q.l.map(p => p[2]))) * SIZE
    ).toFixed(4);
  }
  const palm = at('hand_L');
  sort('hand_L', 'handL', palm);
  for (const n of ['finger_L1', 'finger_L2', 'finger_L3', 'thumb_L']) sort(n, 'handL', plus(palm, at(n)));
  for (const n of ['thigh', 'knee', 'shin', 'foot']) {
    sort(`${n}_L`, n);
    if (n !== 'thigh') joints[n] = game(at(`${n}_L`));
  }
  const sole = Math.min(...pieces('foot_L').flatMap(q => q.l.map(p => p[1])));
  joints.sole = +(-sole * SIZE - 0.9).toFixed(3);

  // its leap, as what the left foot does: for each moment how far ahead of the hip and how far below it the ankle is, how far the toes
  // hang, how far the whole mech leans forward, and how high its hips are, from where they are at rest
  const leap = (joints.leap = {});
  for (const [to, name] of Object.entries(M.leap)) {
    const { channels, samplers } = gltf.animations.find(a => a.name === name),
      track = (n, path) => {
        const c = channels.find(q => gltf.nodes[q.target.node].name === n && q.target.path === path),
          l = read(samplers[c.sampler].output),
          w = path === 'rotation' ? 4 : 3;
        return Array.from({ length: l.length / w }, (_, i) => l.slice(i * w, i * w + w));
      },
      turn = n => track(n, 'rotation').map(([x, , , w]) => 2 * Math.atan2(x, w)),
      [lean, thigh, knee, shin, foot] = ['pelvis', 'thigh_L', 'knee_L', 'shin_L', 'foot_L'].map(turn),
      // how far a joint hangs from the one before it, turned by everything above
      hang = (n, a) => {
        const [, y, z] = at(n);
        return [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
      };
    leap[to] = {
      time: gltf.accessors[samplers[0].input].max[0],
      l: track('pelvis', 'translation').map((p, i) => {
        // the way the game holds them, the thigh stays below hips that don't lean
        const a = lean[i] + thigh[i],
          b = a + knee[i],
          c = b + shin[i],
          steps = [hang('knee_L', a), hang('shin_L', b), hang('foot_L', c)];
        return [
          steps.reduce((m, q) => m + q[1], 0) * SIZE,
          -steps.reduce((m, q) => m + q[0], 0) * SIZE,
          c + foot[i],
          lean[i],
          (p[1] - hip[1]) * SIZE,
        ].map(v => +v.toFixed(3));
      }),
    };
  }
  write(kind, parts, joints, SIZE, game, ['plate', 'drum', 'steel', 'dark', 'lens']);
  const long = Math.hypot(...plus(joints.knee, joints.foot)),
    short = Math.hypot(...joints.shin);
  console.log(
    `${kind}: size ${SIZE.toFixed(3)}, w: ${((-joints.arm[0] - 0.5) / 3.35).toFixed(3)}, leg: ${((hip[1] * SIZE) / 6.74).toFixed(3)}, low: ${(long - short + 1 + joints.sole).toFixed(1)}`,
  );
};

// the Palm Cockatoo came first, and is sorted by where its pieces are
const first = ({ pieces, sort, add, from, node, game, joints }) => {
  // where both elbows are, from the shoulder
  const ELBOW = { L: [0, -1.555, 0.07], R: [0, -1.64, 0.445] };
  sort('torso', ({ mid: [x], lo, hi }) => {
    const S = x < 0 ? 'R' : 'L';
    if (hi[1] < 0.95 && hi[2] < -0.5 && Math.abs(x) > 1.1) return `jets${S}`;
    if (hi[2] > 2.15 && Math.abs(x) < 0.9) return 'prow';
    return Math.abs(x) > 0.9 && lo[1] > 0.4 ? `flank${S}` : 'core';
  });
  sort('head', ({ mid: [x], lo, hi }) =>
    hi[1] > 1.8 || (lo[2] < -0.3 && Math.abs(x) < 1 && lo[1] > 0.2) || (lo[1] > 0.45 && hi[2] < 0.85)
      ? 'crest'
      : 'head',
  );
  const upper = ({ mid: [, y], lo }) => (y > 0.8 ? 'top' : lo[1] > -0.8 ? 'pad' : lo[1] > -1.55 ? 'arm' : '');
  const armR = c => upper(c) || (c.lo[2] > 0.97 || c.hi[1] < -2.5 ? 'cannon' : 'fore'),
    armL = c =>
      upper(c) || (c.paint === 'dark' || (c.paint === 'plate' && c.lo[1] < -2.05) ? 'pod' : 'elbow');
  for (const [S, name] of [
    ['R', armR],
    ['L', armL],
  ])
    for (const q of pieces(`arm_${S}`)) {
      const n = name(q),
        low = /cannon|fore|pod|elbow/.test(n);
      add(low ? n : n + S, q.paint, low ? q.l.map(from(ELBOW[S])) : q.l);
    }
  sort('barrels', 'barrels');
  Object.assign(joints, {
    head: game(node('head').translation),
    elbowL: game(ELBOW.L),
    elbowR: game(ELBOW.R),
    barrels: game(sub(node('barrels').translation, ELBOW.R)),
  });
};

// one arm that is a gun, and one that is a claw. Its shoulder plates turn with the arm
const brawler = (
  { moves, as = {}, house, barrel, muzzle, sink, hook },
  { gltf, read, pieces, sort, node, place, game, joints, SIZE, hip, turn },
) => {
  const turned = ([x, y, z, w]) => [-x, y, -z, w].map(n => +n.toFixed(4)),
    // the spikes are in a colour of their own
    guard =
      L =>
      ({ l }) =>
        (l.length === 300 ? 'mark' : 'pad') + L,
    // a turn after another
    after = ([a, b, c, d], [x, y, z, w]) => [
      d * x + a * w + b * z - c * y,
      d * y - a * z + b * w + c * x,
      d * z + a * y - b * x + c * w,
      d * w - a * x - b * y - c * z,
    ],
    back = ([x, y, z, w]) => [-x, -y, -z, w];
  // measured from the shoulder, round which they turn
  for (const L of ['L', 'R']) {
    const off = sub(node(`pauldron_${L}`).translation, node(`arm_${L}`).translation);
    sort(`pauldron_${L}`, guard(L), q => plus(q, off));
  }
  // the gun: its forearm points where its barrels do
  sort('arm_R', 'armR');
  const elbow = node('forearm_R').translation,
    bore = place(barrel, 'arm_R'),
    level = ahead(sub(bore([0, 0, 1]), bore([0, 0, 0]))),
    put = n => q => level(sub(place(n, 'arm_R')(q), elbow));
  sort('forearm_R', ({ i, near }) => (house.includes(near?.i ?? i) ? 'foreR' : 'gunR'), put('forearm_R'));
  sort(barrel, 'gunR', put(barrel));
  joints.elbowR = game(elbow);
  joints.frontR = game([
    0,
    0,
    Math.max(
      ...pieces('forearm_R')
        .slice(0, 1)
        .flatMap(q => q.l.map(p => put('forearm_R')(p)[2])),
    ),
  ])[2];
  joints.muzzleR = game(put(barrel)([0, 0, muzzle]));
  // a belt of ammunition from the hip to the gun, one link after another. See belt.js
  const feed = node('pelvis').extras?.feed;
  if (feed) {
    const list = Array.from({ length: feed.links }, (_, i) => `link_${i + 1}`),
      far = l => l.map(n => +(n * SIZE).toFixed(3));
    // they are all alike
    sort(list[0], 'link');
    joints.belt = {
      from: game(turn(feed.start)),
      out: game(turn(plus(feed.out, [0, hip[1], 0]))),
      to: game(put('forearm_R')(feed.end)),
      back: game(sub(put('forearm_R')(plus(feed.end, feed.back)), put('forearm_R')(feed.end))),
      long: far([feed.length])[0],
      links: feed.links,
    };
  }
  // the claw: each joint with what holds it, where, and how it is turned while it waits
  const below = n => [
      n.name,
      ...(n.children ?? [])
        .map(i => gltf.nodes[i])
        .filter(q => q.mesh === undefined)
        .flatMap(below),
    ],
    // a grapple flies off, and is no part of the arm
    bones = below(node('arm_L')).filter(n => !hook || !/^(grapple|prong|cable)/.test(n)),
    holds = n => gltf.nodes.find(q => q.children?.includes(gltf.nodes.indexOf(node(n)))).name,
    // one joint through a whole move
    track = (move, n, path) => {
      const { channels, samplers } = gltf.animations.find(a => a.name === move),
        c = channels.find(({ target }) => gltf.nodes[target.node].name === n && target.path === path),
        w = path === 'rotation' ? 4 : 3;
      if (!c) return null;
      const l = read(samplers[c.sampler].output);
      // what stands still has only its first and last moment
      const all = Math.max(...samplers.map(q => gltf.accessors[q.output].count)),
        own = l.length / w;
      return Array.from({ length: all }, (_, k) => {
        const i = Math.round((k * (own - 1)) / (all - 1));
        return l.slice(i * w, i * w + w);
      });
    },
    // and at one moment of it
    when = (move, n, t) => {
      const l = track(move, n, 'rotation'),
        long = gltf.accessors[gltf.animations.find(a => a.name === move).samplers[0].input].max[0];
      return turned(l[Math.round((t / long) * (l.length - 1))]);
    },
    few = (l, n) => Array.from({ length: n }, (_, k) => l[Math.round((k * (l.length - 1)) / (n - 1))]);
  joints.claw = { bones: {}, moves: {}, wait: turned(track('Idle', 'pauldron_L', 'rotation')[0]) };
  for (const n of bones) {
    sort(n, n);
    joints.claw.bones[n] = [
      n === 'arm_L' ? null : holds(n),
      n === 'arm_L' ? [0, 0, 0] : game(node(n).translation),
      turned(track('Idle', n, 'rotation')?.[0] ?? node(n).rotation),
    ];
  }
  if (hook) {
    const [base, ...prongs] = hook.parts;
    sort(base, 'hook');
    // the prongs are all alike
    sort(prongs[0], 'prong');
    joints.hook = {
      // where the two cables leave the forearm
      from: ['cable_L1', 'cable_L2'].map(n => game(node(n).translation)),
      prongs: prongs.map(n => game(node(n).translation)),
      open: prongs.map(n => when('Grapple', n, hook.open)),
      shut: prongs.map(n => when('Grapple', n, hook.shut)),
    };
  }
  // the whole body turns with a blow: hips and torso together, from how they stand while they wait
  const body = move => {
      const [a, b] = ['pelvis', 'torso'].map(n => track(move, n, 'rotation'));
      return a.map((q, i) => after(q, b[i]));
    },
    [rest] = body('Idle');
  for (const [name, n] of Object.entries(moves)) {
    const { samplers } = gltf.animations.find(a => a.name === name),
      move = (joints.claw.moves[as[name] ?? name] = {
        time: +gltf.accessors[samplers[0].input].max[0].toFixed(3),
        body: few(body(name), n).map(q => turned(after(back(rest), q))),
        guard: few(track(name, 'pauldron_L', 'rotation'), n).map(turned),
      });
    for (const b of bones) {
      const l = track(name, b, 'rotation');
      // the pistons shoot out, and turn with nothing
      if (l) move[b] = few(l, n).map(turned);
    }
    if (node('piston_L')) move.out = few(track(name, 'piston_L', 'translation'), n).map(game);
    // how far the hips go down with it
    if (sink) {
      const y = track('Idle', 'pelvis', 'translation')[0][1];
      move.sink = few(track(name, 'pelvis', 'translation'), n).map(q => +((q[1] - y) * SIZE).toFixed(3));
    }
  }
};

// a giant that keeps every joint of its file, and the moves that came with it. Its left side does for both
const beast = (kind, M, { gltf, node, pieces, sort, read, parts }) => {
  const SIZE = M.beast,
    game = ([x, y, z]) => [-x, y, -z].map(n => +(n * SIZE).toFixed(4)),
    turned = ([x, y, z, w] = [0, 0, 0, 1]) => [-x, y, -z, w].map(n => +n.toFixed(4)),
    bones = gltf.nodes.filter(n => n.mesh === undefined && n.translation),
    holds = n => gltf.nodes.find(q => q.children?.includes(gltf.nodes.indexOf(n))),
    joints = { tree: {}, moves: {} },
    own = (n, i, paint) =>
      (paint !== 'dark' && Object.entries(M.own?.[n] ?? {}).find(([, l]) => l.includes(i))?.[0]) || n,
    // for a model that came painted: every triangle in the paint it was given
    painted = n =>
      gltf.meshes[node(`${n}_mesh`).mesh].primitives.flatMap(p => {
        const { name } = gltf.materials[p.material],
          paint = M.own?.[n]?.[name] ?? M.paints[name];
        if (!paint) return [];
        const P = read(p.attributes.POSITION),
          tint = Array.isArray(paint) && read(p.attributes.COLOR_0),
          I = read(p.indices),
          by = {};
        for (let i = 0; i < I.length; i += 3) {
          const l = I.slice(i, i + 3),
            // how light it is, on average
            k =
              tint &&
              l.reduce((a, q) => a + (tint[q * 4] + tint[q * 4 + 1] * 3 + tint[q * 4 + 2]) / 5, 0) /
                3 /
                65535,
            to = tint ? paint.find(([most]) => k < most)[1] : paint;
          (by[to] ??= []).push(...l.map(q => P.slice(q * 3, q * 3 + 3)));
        }
        return Object.entries(by).map(([paint, l]) => ({ paint, l }));
      });
  let sole = Infinity;
  // each joint: what holds it, where, and how it is turned at rest. In that order, so the holder is always there
  const add = n => {
    const by = holds(n);
    joints.tree[n.name] = [bones.includes(by) ? by.name : null, game(n.translation), turned(n.rotation)];
    // where its shots leave
    if (n.extras?.muzzles) (joints.mouths ??= {})[n.name] = n.extras.muzzles.map(game);
    if ((!/_R\d?(_|$)/.test(n.name) || M.sides?.test(n.name)) && node(`${n.name}_mesh`))
      if (M.paints) sort(painted(n.name), n.name);
      else sort(n.name, ({ i, near, paint }) => own(n.name, near?.i ?? i, paint));
    for (const i of n.children ?? []) if (bones.includes(gltf.nodes[i])) add(gltf.nodes[i]);
  };
  add(bones.find(n => !bones.includes(holds(n))));
  // the feet: how far their soles are below the ankle
  if (node('foot_L')) {
    for (const q of pieces('foot_L')) sole = Math.min(sole, q.lo[1]);
    joints.sole = +(-sole * SIZE).toFixed(3);
  }
  // some moments of each move, evenly apart. The rams follow the limbs, so they are left out
  for (const [name, n] of Object.entries(M.moves)) {
    const { channels, samplers } = gltf.animations.find(a => a.name === name),
      move = (joints.moves[name] = {});
    if (M.paints) move.time = +gltf.accessors[samplers[0].input].max[0].toFixed(3);
    for (const { sampler, target } of channels) {
      const at = gltf.nodes[target.node].name,
        turns = target.path === 'rotation';
      if (at.startsWith('ram_') || (!turns && at !== 'pelvis' && !M.paints)) continue;
      const l = read(samplers[sampler].output),
        w = turns ? 4 : 3,
        last = l.length / w - 1,
        // what stands still through a whole move is said once, and not at all if that is how it rests
        key = turns ? at : at === 'pelvis' ? 'at' : `${at}@`,
        same = M.paints && l.every((q, i) => Math.abs(q - l[i % w]) < 1e-3);
      if (same) {
        const one = (turns ? turned : game)(l.slice(0, w)),
          rest = joints.tree[at][turns ? 2 : 1];
        if (one.some((q, i) => Math.abs(q - rest[i]) > 2e-3)) move[key] = [one];
        continue;
      }
      move[key] = Array.from({ length: n }, (_, k) => {
        const i = Math.round((k * last) / (n - 1)) * w;
        return (turns ? turned : game)(l.slice(i, i + w));
      });
    }
  }
  write(
    kind,
    parts,
    joints,
    SIZE,
    game,
    M.paints && [...new Set(Object.keys(parts).map(n => n.split('.')[1]))],
  );
};

// a gun: every corner where it is while the gun waits, measured from the joint its part turns on
const weapon = (kind, M, { gltf, node, read, parts }) => {
  const game = ([x, y, z]) => [-x, y, -z].map(n => +n.toFixed(4)),
    turned = ([x, y, z, w]) => [-x, y, -z, w].map(n => +n.toFixed(4)),
    joints = { at: {}, moves: {} },
    holds = n => gltf.nodes.find(q => q.children?.includes(gltf.nodes.indexOf(n))),
    spin = ([x, y, z, w], [a, b, c]) => {
      const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
      return [
        a + w * t[0] + y * t[2] - z * t[1],
        b + w * t[1] + z * t[0] - x * t[2],
        c + w * t[2] + x * t[1] - y * t[0],
      ];
    },
    // from a joint out to the whole gun
    out = (n, q) => {
      for (; n; n = holds(n)) {
        // what the file hides by making it tiny is there all the same, if its moves say when it is seen
        if (n.scale && !(M.frames && n.scale[0] < 0.001)) q = q.map((v, a) => v * n.scale[a]);
        if (n.rotation) q = spin(n.rotation, q);
        if (n.translation) q = q.map((v, a) => v + n.translation[a]);
      }
      return q;
    };
  for (const [part, l] of Object.entries(M.bodies)) {
    const at = out(node(l[0]), [0, 0, 0]);
    joints.at[part] = game(at);
    for (const n of l) {
      if (!node(`${n}_mesh`)) continue;
      for (const p of gltf.meshes[node(`${n}_mesh`).mesh].primitives) {
        const P = read(p.attributes.POSITION),
          paint = PAINTS[gltf.materials[p.material].name];
        (parts[`${part}.${paint}`] ??= []).push(
          ...read(p.indices).map(i => sub(out(node(`${n}_mesh`), P.slice(i * 3, i * 3 + 3)), at)),
        );
      }
    }
  }
  // where the shot leaves
  const mouth = node(node('barrel')?.extras?.muzzle ? 'barrel' : 'cradle') ?? node('base');
  if (mouth) joints.muzzle = game(out(mouth, mouth.extras.muzzle));
  // and each missile
  const tubes = M.bodies.rocket1 && (node('pods') ?? node('base'));
  if (tubes?.extras?.muzzles) joints.tubes = tubes.extras.muzzles.map(q => game(out(tubes, q)));
  // and where their smoke comes out
  if (tubes?.extras?.exhausts) joints.exhausts = tubes.extras.exhausts.map(q => game(out(tubes, q)));
  // and where drones lie in their box
  const { nests } = node('body')?.extras ?? {};
  if (nests) joints.nests = nests.map(game);
  for (const [name, n] of Object.entries(M.moves ?? {})) {
    const { channels, samplers } = gltf.animations.find(a => a.name === name),
      move = (joints.moves[name] = {
        time: +Math.max(...samplers.map(q => gltf.accessors[q.input].max[0])).toFixed(3),
      });
    for (const [part, [joint]] of Object.entries(M.bodies)) {
      if (!/^(barrel|slug|vent)/.test(part)) continue;
      const turns = part.startsWith('vent'),
        path = turns ? 'rotation' : 'translation',
        c = channels.find(q => gltf.nodes[q.target.node].name === joint && q.target.path === path);
      if (!c) continue;
      const l = read(samplers[c.sampler].output),
        w = turns ? 4 : 3,
        rest = node(joint).translation;
      move[part] = Array.from({ length: n }, (_, k) => {
        const i = Math.round((k * (l.length / w - 1)) / (n - 1)) * w,
          q = l.slice(i, i + w);
        return turns ? turned(q) : game(sub(q, rest));
      });
    }
  }
  for (const [name, of] of Object.entries(M.frames ?? {})) {
    const its = typeof of[0] === 'string' ? of[0] : name,
      [n, ...list] = its === name ? of : of.slice(1),
      { channels, samplers } = gltf.animations.find(a => a.name === its),
      move = (joints.moves[name] = {
        time: +Math.max(...samplers.map(q => gltf.accessors[q.input].max[0])).toFixed(3),
      });
    for (const part of list) {
      const [joint] = M.bodies[part],
        rest = node(joint).translation ?? [0, 0, 0],
        // what a joint does in this move, at `n` moments of it, or nothing if it stays as it is
        track = (path, w, f) => {
          const c = channels.find(q => gltf.nodes[q.target.node].name === joint && q.target.path === path);
          if (!c) return undefined;
          const { input, output, interpolation } = samplers[c.sampler],
            l = read(output),
            times = read(input),
            got = Array.from({ length: n }, (_, k) => {
              // what only appears or goes may have a few moments of its own, and stays as it is until the next
              const t = (k * move.time) / (n - 1),
                next = times.findIndex(q => q > t + 1e-4),
                i =
                  interpolation === 'STEP'
                    ? (next < 0 ? times.length : Math.max(1, next)) - 1
                    : Math.round((k * (times.length - 1)) / (n - 1));
              return f(l.slice(i * w, i * w + w));
            });
          return got.some(q => JSON.stringify(q) !== JSON.stringify(got[0])) ? got : undefined;
        };
      move[part] = {
        at: track('translation', 3, q => game(sub(q, rest))),
        turn: track('rotation', 4, turned),
        seen: track('scale', 3, q => (q[0] > 0.001 ? 1 : 0)),
      };
    }
  }
  write(kind, parts, joints, 1, game, [...new Set(Object.values(PAINTS))], M);
};

const write = (kind, parts, joints, SIZE, game, paints, M = {}) => {
  // the furthest any corner is, which is what the largest number stands for
  const far =
    Object.values(parts)
      .flat(2)
      .reduce((a, n) => Math.max(a, Math.abs(n)), 0) *
    SIZE *
    1.001;
  const list = {},
    box = {},
    spots = [],
    tris = [];
  for (const [n, l] of Object.entries(parts)) {
    const seen = new Map(),
      from = [spots.length / 3, tris.length],
      b = (box[n.split('.')[0]] ??= [Array(3).fill(Infinity), Array(3).fill(-Infinity)]);
    for (const q of l) {
      const at = game(q),
        p = at.map(v => Math.round((v / far) * 32767)),
        key = p.join();
      at.forEach((v, a) => {
        b[0][a] = Math.min(b[0][a], v);
        b[1][a] = Math.max(b[1][a], v);
      });
      if (!seen.has(key)) {
        seen.set(key, seen.size);
        spots.push(...p);
      }
      tris.push(seen.get(key));
    }
    list[n] = [...from, tris.length - from[1]];
  }
  const data = Buffer.concat(
    [Int16Array.from(spots), Uint16Array.from(tris)].map(a => Buffer.from(a.buffer)),
  );
  fs.writeFileSync(
    new URL(`${M.out ?? ''}${kind}.js`, OUT),
    `// Made by tools/model.mjs out of tools/models/${MODELS[kind].file?.slice(3) ?? `mechs/${kind}.glb`}. Don't edit it here.
// joints: where each limb is held by the one before. box: the lowest and highest corner of each part. far: what the
// largest number stands for. spots: how many numbers are corners, three to a corner. parts: first corner, first index,
// how many indices
export default ${JSON.stringify({ joints, box, ...(paints && { paints }), far: +far.toFixed(5), spots: spots.length, parts: list, data: data.toString('base64') })};
`,
  );
  if (process.env.LIST) for (const n in list) console.log(`  ${n}: ${list[n][2] / 3}`);
  console.log(
    `  ${Object.keys(list).length} parts, ${tris.length / 3} triangles, ${(data.length / 1e3) | 0} kB`,
  );
};

const asked = process.argv.slice(2);
for (const k of asked.length ? asked : Object.keys(MODELS)) convert(k);
