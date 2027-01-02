// Every mission, and what is different about each. The rest of the game asks `mission()` and knows no names.
//
//   n         its name on the start screen
//   place     the only place it can happen, if it needs one. wild: anywhere but the city
//   brief     what the start screen says about it
//   type      what sort of mission it is, in a word or two, and `task`, given the details: what to do, for the campaign's
//             cards, where the title and the brief are jokes
//   foes      with a squad: what comes, given a way to count a line of enemies
//   start     where you begin, if not where the place says
//   step      every frame while you fight. It sets S.fin when it is over, and S.won or S.failed
//   waves     its own lines of enemies, if it doesn't use the usual ones
//   words     two lines for the panel, given who is left. Without it, the panel counts waves
//   aims      what to do, must and may, and how it's going: see aims.js
//   goal      a point to be led to, or nothing
//   map       draws on the map
//   clear     takes away what it brought
//   quiet     true while your squad should stay close and hold its fire
//   time      the only time of day for it
//   story     only a campaign can send you on it
//   open      more of them may come, so nobody calls the last one the last
//   won, lost   [title at the end, what Harbour Control says], and `tale`, one more line for the end screen
import {
  BOSS,
  BREACH,
  CONVOY,
  FORT,
  GUARD,
  HAUL,
  LAMPS,
  PLACE,
  PRACTICE,
  PLANS,
  PUMPS,
  SAMPLES,
  RAILS,
  RETREAT,
  SEARCH,
  TRUCKS,
  WAVES,
} from './balance.js';
import {
  clearPractice,
  drillAims,
  drillStep,
  drillTale,
  drillWords,
  goHome,
  mockAims,
  mockStep,
  mockWords,
  shootAims,
  shootStep,
  shootWords,
} from './practice.js';
import { clearDuel, duelAims, duelStep, duelWords } from './duel.js';
import { MAP } from './maps.js';
import { S, game } from './state.js';
import { WANT } from './weather.js';
import { waveAims, waveStep } from './waves.js';
import { clearFort, fortGoal, fortMap, fortStep, fortWords, fortAims } from './fort.js';
import { bossStep, bossAims, bossWords, clearBoss } from './bosses.js';
import { clearGuard, guardMap, guardStep, guardTale, guardWords, guardAims } from './guard.js';
import {
  clearSearch,
  searchGoal,
  searchMap,
  searchStep,
  searchTale,
  searchWords,
  searchAims,
} from './search.js';
import {
  clearTrucks,
  trucksGoal,
  trucksMap,
  trucksStep,
  trucksTale,
  trucksWords,
  trucksAims,
} from './trucks.js';
import { clearRaid, raidAims, raidGoal, raidMap, raidStep, raidWords } from './raid.js';
import { clearPumps, pumpsAims, pumpsMap, pumpsStep, pumpsTale, pumpsWords } from './pumps.js';
import { clearHaul, haulAims, haulGoal, haulMap, haulStep, haulTale, haulWords } from './haul.js';
import { clearLamps, lampsGoal, lampsStep, lampsWords, lampsAims } from './lamps.js';
import {
  clearPlans,
  plansAims,
  plansGoal,
  plansMap,
  plansStep,
  plansTale,
  plansWords,
  quiet,
} from './plans.js';
import {
  breachGoal,
  breachMap,
  breachStep,
  breachTale,
  breachWords,
  breachAims,
  clearBreach,
} from './breach.js';
import {
  clearSamples,
  samplesAims,
  samplesGoal,
  samplesMap,
  samplesStep,
  samplesTale,
  samplesWords,
} from './samples.js';
import { clearRails, railsAims, railsGoal, railsMap, railsStep, railsTale, railsWords } from './rails.js';
import { clearRetreat, retreatGoal, retreatMap, retreatStep, retreatWords, retreatAims } from './retreat.js';
import {
  clearConvoy,
  convoyGoal,
  convoyMap,
  convoyStep,
  convoyTale,
  convoyWords,
  convoyAims,
} from './convoy.js';

const PINT = "Cracking work, lad. First pint's on me.",
  ALL = `That's all of them. ${PINT}`;
const mechs = n => `${n} ${n === 1 ? 'mech' : 'mechs'}`;
// small numbers are written out
const word = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] ?? n;
const inWaves = count => {
  const l = lines(),
    long = q => Math.round(q.reduce((a, w) => a + count(w.f), 0) / q.length);
  return `about ${mechs(long(l[0]))} in the first wave and ${long(l.at(-1))} in the last`;
};
// just outside a town, on the side you would have come from
const beside = ([x, z]) => {
  const [sx, sz] = MAP.start,
    d = Math.hypot(sx - x, sz - z) || 1;
  return [x + ((sx - x) / d) * 125, z + ((sz - z) / d) * 125, Math.atan2(sx - x, sz - z)];
};
const ambushes = () => mission().groups ?? CONVOY.groups;
const giant = (kind, n, brief) => ({
  n,
  type: 'Big game',
  task: () => 'Bring down one giant machine. Shoot its guns and limbs away first.',
  brief,
  foes: count => `a tougher giant, with about ${count(BOSS[kind].with.map(g => g[0]))} mechs beside it`,
  step: dt => bossStep(dt, kind),
  words: left => bossWords(left.length),
  aims: () => bossAims(),
  clear: () => clearBoss(),
  won: () => [`${S.boss?.m.K.name} down`, ALL],
});
const GUARDED = {
  words: left => guardWords(left),
  aims: () => guardAims(),
  map: (...a) => guardMap(...a),
  clear: () => clearGuard(),
  tale: () => guardTale(),
};
const MISSIONS = {
  waves: {
    n: 'Hold off five waves',
    type: 'Hold the line',
    task: M =>
      `Fight off ${word((M.waves ?? WAVES).length)} ${(M.waves ?? WAVES).length === 1 ? 'wave' : 'waves, one after another'}.`,
    brief: 'Five waves of hostile mechs are closing in. You’re what stands in the way.',
    foes: inWaves,
    step: dt => waveStep(dt),
    aims: () => waveAims(),
    won: () => (MAP.city ? ['The harbour holds', `The harbour holds. ${PINT}`] : ['The line holds', ALL]),
  },
  bridge: {
    n: 'Hold the Harbour Bridge',
    type: 'Defend the bridge',
    task: M =>
      `Stop ${word(M.waves.length)} waves from shooting the Harbour Bridge down. Keep ${GUARD.least * 10} of its ten spans standing.`,
    place: 'sydney',
    brief: `Raiders want the Harbour Bridge in the water. Some will ignore you and shoot at the deck until you make them stop. Keep at least ${GUARD.least * 10} of its ten spans standing.`,
    foes: inWaves,
    start: GUARD.start,
    waves: GUARD.waves,
    step: dt => guardStep(dt, 'bridge'),
    ...GUARDED,
    won: () => ['The bridge holds', `The bridge holds. ${PINT}`],
    lost: () => ['The bridge is down', "The bridge is doon. That's the north cut off. Come home, lad."],
  },
  ferries: {
    n: 'Escort the ferries',
    type: 'Escort',
    task: () => `Stay close to four ferries as they cross. Get at least ${word(CONVOY.need)} through.`,
    place: 'sydney',
    brief: `Four ferries full of families are making for the heads, and somebody wants to stop them. Stay close, or they wait for you. Get at least ${CONVOY.need} through.`,
    foes: count => `about ${count(ambushes().flat())} mechs, in ${ambushes().length} ambushes`,
    start: CONVOY.start,
    step: dt => convoyStep(dt),
    words: left => convoyWords(left),
    aims: () => convoyAims(),
    goal: () => convoyGoal(),
    map: (...a) => convoyMap(...a),
    clear: () => clearConvoy(),
    tale: () => convoyTale(),
    won: () => ['The ferries are clear', `The ferries are clear. ${PINT}`],
    lost: () => ['The ferries are lost', "That's too many gone. Come home, lad."],
  },
  town: {
    n: 'Guard the town',
    type: 'Defend a town',
    task: M =>
      `Stop ${word(M.waves.length)} waves from shooting up the houses. Keep more than half of the town standing.`,
    wild: true,
    brief:
      'Raiders are coming for a little town. Some will ignore you and shoot at the houses until you make them stop. Keep more than half of it standing.',
    foes: inWaves,
    waves: GUARD.town,
    // between the town and whoever comes
    start: MAP.huts && beside(MAP.huts),
    step: dt => guardStep(dt, 'town'),
    ...GUARDED,
    won: () => ['The town is safe', `The town is safe. ${PINT}`],
    lost: () => ['The town is gone', "There's no town left tae guard. Come home, lad."],
  },
  search: {
    n: 'Search for a lost pilot',
    type: 'Search and rescue',
    task: M =>
      `Look for a missing pilot in ${word((M.groups ?? SEARCH.groups).length)} places. Raiders wait at each of them.`,
    wild: true,
    brief:
      'A pilot went missing out here. A green marker leads you to each of three places they were last seen, and it is on your map. Walk into the ring round the flag, and expect somebody to have got there first.',
    foes: count => `about ${count((mission().groups ?? SEARCH.groups).flat())} mechs, in three groups`,
    step: dt => searchStep(dt),
    words: left => searchWords(left),
    aims: () => searchAims(),
    goal: () => searchGoal(),
    map: (...a) => searchMap(...a),
    clear: () => clearSearch(),
    tale: () => searchTale(),
    won: () => ['Search over', ALL],
    // only when there is something that can be lost
    lost: () => ['The crate is gone', "That's the crate gone. Come home, lad."],
  },
  haul: {
    n: 'Carry it home',
    type: 'Recovery',
    task: M =>
      `Drag ${word((M.loads ?? HAUL.loads).length)} loads to the green flag, one at a time. Somebody comes for each of them.`,
    wild: true,
    brief:
      'Three loads were dropped a long way short of where they were going. Stand beside one, put it on the cable and drag it to the green flag. With a load on the cable you are slow and can’t jump. Every time you hook one, raiders come for it. Wrecks can be dragged home as well.',
    foes: count => `about ${mechs(count((mission().groups ?? HAUL.groups).flat()))}, some for each load`,
    open: true,
    step: dt => haulStep(dt),
    words: left => haulWords(left),
    aims: () => haulAims(),
    goal: () => haulGoal(),
    map: (...a) => haulMap(...a),
    clear: () => clearHaul(),
    tale: () => haulTale(),
    won: () => ['All of it is home', `That's the lot home. ${PINT}`],
  },
  trucks: {
    n: 'Stop the trucks',
    type: 'Convoy raid',
    task: () =>
      `Destroy at least ${word(TRUCKS.need)} of ${word(TRUCKS.trucks)} trucks before they get away.`,
    wild: true,
    brief: `Five trucks are taking the raiders their supplies, with mechs beside them. The road passes close to you. Stop at least ${TRUCKS.need} before they get away.`,
    foes: count =>
      `about ${mechs(count(mission().escort ?? TRUCKS.escort))} beside the trucks, and more if they call for help`,
    open: true,
    step: dt => trucksStep(dt),
    words: left => trucksWords(left),
    aims: () => trucksAims(),
    goal: () => trucksGoal(),
    map: (...a) => trucksMap(...a),
    clear: () => clearTrucks(),
    tale: () => trucksTale(),
    won: () => ['The trucks are stopped', `The trucks are stopped. ${PINT}`],
    lost: () => ['The trucks got away', 'Too many got through. Come home, lad.'],
  },
  train: {
    n: 'Stop the armoured train',
    type: 'Train raid',
    task: () =>
      `Wreck the engine of an armoured train before it has crossed the plain ${word(RAILS.passes)} times.`,
    place: 'plain',
    // the goods train stays at home
    rails: true,
    brief: `An armoured train goes back and forth across the plain, and nobody has been able to stop it. Its engine shrugs off most shots while it pulls anything. Break the wagon behind it and the rest are left standing, but then it runs a good deal faster. You have ${RAILS.passes} passes. Don’t stand on the rails.`,
    foes: count =>
      `${word(RAILS.vans.filter(Boolean).length)} guns on wagons, and about ${mechs(count((mission().crew ?? RAILS.crew)[1]))} getting out at each pass`,
    open: true,
    step: dt => railsStep(dt),
    words: left => railsWords(left),
    aims: () => railsAims(),
    goal: () => railsGoal(),
    map: (...a) => railsMap(...a),
    clear: () => clearRails(),
    tale: () => railsTale(),
    won: () => ['The train is stopped', `The train is stopped. ${PINT}`],
    lost: () => ['The train got away', 'The train got through. Come home, lad.'],
  },
  lamps: {
    n: 'Put out the lights',
    type: 'Night raid',
    task: () => 'Break three lamps in a guarded camp. The darker it is, the less the guards see.',
    time: 'dark',
    brief:
      'A camp in the dark, and three lamps that light it up. Break the lamps and its guards can hardly see you. If they do see you, they call for help: the more lamps are lit, the more of them come. Night vision is N.',
    foes: count =>
      `about ${mechs(count((mission().guards ?? LAMPS.guards).flat()))} on guard, and more if they see you`,
    open: true,
    step: dt => lampsStep(dt),
    words: left => lampsWords(left),
    aims: () => lampsAims(),
    goal: () => lampsGoal(),
    clear: () => clearLamps(),
    won: () => ['Lights out', `Lights oot. ${PINT}`],
  },
  // the campaign's two: neither is offered anywhere else
  raid: {
    n: 'Put out the lights',
    type: 'Night raid',
    task: () => 'Break three lamps in a guarded camp. The darker it is, the less the guards see.',
    place: 'forest',
    time: 'dark',
    story: true,
    brief: 'A camp in the dark, and three lamps that light it up. Put them out. Night vision is N.',
    foes: count => `about ${mechs(count((mission().guards ?? LAMPS.guards).flat()))} on guard`,
    open: true,
    step: dt => raidStep(dt),
    words: left => raidWords(left),
    aims: () => raidAims(),
    goal: () => raidGoal(),
    map: (...a) => raidMap(...a),
    clear: () => clearRaid(),
    won: () =>
      S.how === 'turned' ? ['The hall stands', 'Nobody else is coming.'] : ['Lights out', 'Lights oot.'],
    lost: () => ['Lights out', 'Come home, lad.'],
  },
  pumps: {
    n: 'The sum',
    type: 'Big game',
    task: () =>
      `Bring the digger down, away from the ten pumps. At least ${word(PUMPS.need)} of them have to be left standing.`,
    place: 'outback',
    den: PUMPS.den,
    story: true,
    brief: 'Ten pumps, and a digger the size of a hill that walks among them. Lead it away.',
    foes: () => 'the Diprotodon, those who walk beside it, and somebody for every empty chair',
    open: true,
    step: dt => pumpsStep(dt),
    words: left => pumpsWords(left),
    aims: () => pumpsAims(),
    map: (...a) => pumpsMap(...a),
    clear: () => clearPumps(),
    tale: () => pumpsTale(),
    won: () => ['It has stopped', 'Everybody stand still.'],
  },
  plans: {
    n: 'Steal the plans',
    type: 'Stealth',
    task: () =>
      `Stand beside ${word(PLANS.need)} of ${word(PLANS.masts)} radio masts to copy the plans, without being seen, then get to the green flag.`,
    wild: true,
    time: 'dark',
    brief:
      'Three radio masts, and somebody’s plans on every one. Stand beside a mast for a few seconds to copy what is on it, and don’t shoot: that is how they find you. If they see you, they wipe the masts one by one. Two copies are enough. Then get to the green flag. Night vision is N.',
    foes: count =>
      `about ${mechs(count([...(mission().guards ?? PLANS.guards), ...(mission().rounds ?? PLANS.rounds)].flat()))} on guard, and more if they see you`,
    open: true,
    step: dt => plansStep(dt),
    // the squad stays close and holds its fire
    quiet: () => quiet(),
    words: left => plansWords(left),
    aims: () => plansAims(),
    goal: () => plansGoal(),
    map: (...a) => plansMap(...a),
    clear: () => clearPlans(),
    tale: () => plansTale(),
    won: () => ['You have the plans', `We have the plans. ${PINT}`],
    lost: () => ['The plans are gone', "They've wiped the lot. Come home, lad."],
  },
  duel: {
    n: 'A duel',
    type: 'Duel for a mech',
    story: true,
    task: () => 'Beat them on your own. The winner keeps the other’s mech.',
    brief: 'One against one, for a mech.',
    foes: () => 'one mech, and somebody you’ve met in it',
    open: true,
    step: dt => duelStep(dt),
    words: () => duelWords(),
    aims: () => duelAims(),
    clear: () => clearDuel(),
    won: () => ['The mech is yours', "That's a fair win, and a free mech. Bring them both home."],
    lost: () => ['They keep the mech', 'Ach. Well, walk home, lad. We have others.'],
  },
  shoot: {
    n: 'The shooting range',
    type: 'Range',
    place: 'range',
    practice: true,
    start: [0, PRACTICE.line, 0],
    task: () => 'Shoot at old mechs, 150 to 800 metres away, for as long as you like.',
    brief:
      'Five old mechs stand out on the lane, 150 to 800 metres away. None of them shoots back. See what your guns do at each distance. Another is put up when one falls. Press X when you have had enough.',
    foes: () => 'five targets, and none of them armed',
    open: true,
    step: dt => shootStep(dt),
    words: () => shootWords(),
    aims: () => shootAims(),
    clear: () => clearPractice(),
    leave: () => goHome(),
    won: () => ['Enough for today', 'Range is closed. Mind the kangaroos on your way oot.'],
  },
  drill: {
    n: 'Five down',
    type: 'Drill',
    place: 'range',
    practice: true,
    start: [0, PRACTICE.line, 0],
    task: () => `Knock down five targets, one after another. Nan’s time is ${PRACTICE.drill.par} seconds.`,
    brief:
      'Targets come up on the lane one at a time, near and far by turns. Knock down all five. Nan has a stopwatch, and a time of her own to beat.',
    foes: () => 'five targets, and none of them armed',
    open: true,
    step: dt => drillStep(dt, 'drill'),
    words: () => drillWords('drill'),
    aims: () => drillAims('drill'),
    clear: () => clearPractice(),
    leave: () => goHome(),
    tale: () => drillTale(),
    won: () => ['All five down', 'That’s the lot. Nan’s writing it doon.'],
    lost: () => ['Not today', 'Clock’s stopped. Have another go, lad.'],
  },
  village: {
    n: 'The empty village',
    type: 'Drill',
    place: 'range',
    practice: true,
    start: [PRACTICE.village.mid[0], PRACTICE.village.mid[1] + 200, 0],
    task: () => `Find eight targets between the walls. Nan’s time is ${PRACTICE.village.par} seconds.`,
    brief:
      'Nobody has ever lived here: it was built to be fought through. Eight targets stand between the walls. Go in and find them all, against the clock.',
    foes: () => 'eight targets, and none of them armed',
    open: true,
    step: dt => drillStep(dt, 'village'),
    words: () => drillWords('village'),
    aims: () => drillAims('village'),
    clear: () => clearPractice(),
    leave: () => goHome(),
    tale: () => drillTale(),
    won: () => ['All eight down', 'Village is clear. Not that anybody was in.'],
    lost: () => ['Not today', 'Clock’s stopped. Have another go, lad.'],
  },
  mock: {
    n: 'A mock fight',
    type: 'Mock fight',
    story: true,
    practice: true,
    task: () => 'Put your own spare mechs out of it. Nothing that happens here lasts.',
    brief: 'Your squad against the mechs you left at home.',
    foes: () => 'your own spare mechs',
    open: true,
    step: () => mockStep(),
    words: () => mockWords(),
    aims: () => mockAims(),
    clear: () => clearPractice(),
    leave: () => goHome(),
    won: () => ['You won', 'That’ll do. Everybody up. Nobody’s bleeding, and the paint comes off.'],
    lost: () => ['You’re out', 'You’re out, lad. Sit there and think aboot it.'],
  },
  retreat: {
    n: 'Get out alive',
    type: 'Escape',
    task: () => 'Don’t try to win. Get to the green flag and hold out there until the ramp is up.',
    brief:
      'There are too many of them, and they keep coming. Don’t try to win. Follow the green arrow to the flag, and hold out there until the ramp is up.',
    foes: count =>
      `groups of about ${mechs(count((mission().groups ?? RETREAT.groups)[1]))}, one after another`,
    open: true,
    step: dt => retreatStep(dt),
    words: left => retreatWords(left),
    aims: () => retreatAims(),
    goal: () => retreatGoal(),
    map: (...a) => retreatMap(...a),
    clear: () => clearRetreat(),
    won: () => ['You got away', `Ramp's up. We're away! ${PINT}`],
  },
  breach: {
    n: 'Through the wire',
    type: 'Breakthrough',
    task: () => 'Destroy three targets behind mines and guns, then get to the green flag.',
    place: 'front',
    brief:
      'Go through the enemy’s line, over the mines and under their guns. Destroy three targets before their reserves come, then get to the green flag. Pink on the ground is where the next shell lands. The guns are up on the ridge, and can be broken too.',
    foes: count =>
      `about ${mechs(count([...(mission().pickets ?? BREACH.pickets), ...(mission().guards ?? BREACH.guards)].flat()))} along the way, and more if you are slow`,
    open: true,
    step: dt => breachStep(dt),
    words: left => breachWords(left),
    aims: () => breachAims(),
    goal: () => breachGoal(),
    map: (...a) => breachMap(...a),
    clear: () => clearBreach(),
    tale: () => breachTale(),
    won: () => ['You got through', `Ramp's up. We're away! ${PINT}`],
  },
  fort: {
    n: 'Take the fortress',
    type: 'Assault',
    task: () =>
      'Break into a fortress. Destroy every defender, or carry their flag back to your landing zone.',
    brief:
      'Break into the fortress and destroy every defender, or step on their flag and carry it back to your landing zone.',
    foes: count =>
      `about ${count((mission().guard ?? FORT.guard).map(g => g[0]))} mechs guarding the fortress`,
    step: dt => fortStep(dt),
    words: left => S.fort && fortWords(left),
    aims: () => fortAims(),
    goal: () => fortGoal(),
    map: (...a) => S.fort && fortMap(...a),
    clear: () => clearFort(),
    won: () => ['Fortress taken', `Fortress is ours. ${PINT}`],
  },
  crab: giant(
    'crab',
    'Hunt the Coconut Crab',
    'A fortress on six legs is coming for you. Its hull shrugs off most shots until you have broken its guns, claws and legs away. Keep out of reach of the claws.',
  ),
  fox: giant(
    'fox',
    'Hunt the Flying Fox',
    'A gunship is hunting you. Shoot out its weapons to change how it attacks, and its engines to bring it down.',
  ),
  croc: {
    ...giant(
      'croc',
      'Evict the Landlord',
      'The oldest crocodile in the river has been drinking downstream of the laboratory for years, and somebody has bolted a mortar on it. It is quicker in water than you are on land, so make it come out. It opens its mouth before it rushes: shoot there, then get out of the way.',
    ),
    place: 'jungle',
  },
  samples: {
    n: 'The last one out',
    type: 'Rescue',
    task: () =>
      'Collect three samples along the river, fetch the scientist from the tower, and get her to the airship.',
    place: 'jungle',
    brief:
      'Everybody left the laboratory but one, and she won’t go without her samples. Stand by each trap until it is aboard, then by the tower. The tanks are worth money to somebody, and they are also what is wrong with the place. Burn them or leave them. Mind the river.',
    foes: count =>
      `about ${count((mission().guards ?? SAMPLES.guards).flat())} mechs by the traps, and more later`,
    open: true,
    step: dt => samplesStep(dt),
    words: left => samplesWords(left),
    aims: () => samplesAims(),
    goal: () => samplesGoal(),
    map: (...a) => samplesMap(...a),
    clear: () => clearSamples(),
    tale: () => samplesTale(),
    won: () => ['She is out', `She's safe. ${PINT}`],
  },
  mole: {
    ...giant(
      'mole',
      'Stop the Blind Mole',
      'Something is digging under Coober Pedy, and it isn’t for opal. When it goes down, move: it comes up where you are. Break its drill, then its claws. Without claws it can’t dig.',
    ),
    place: 'opal',
  },
  diprotodon: {
    ...giant(
      'diprotodon',
      'Stop the Diprotodon',
      'The biggest digger in the mine has walked off on all fours. Up close it stands on two and brings its claws down, but then its belly is open. Hurt it, and it digs itself in and comes up near you. It needs both claws for that.',
    ),
    place: 'pit',
  },
};
const fits = (k, at = MAP.id) =>
  !MISSIONS[k].story &&
  (!MISSIONS[k].place || MISSIONS[k].place === at) &&
  !(MISSIONS[k].wild && at === 'sydney') &&
  // nothing with wings gets under a roof
  !(k === 'fox' && PLACE[at].under);
// the one that was asked for, or the waves where it can't happen
const job = () => game.plan?.kind ?? (MISSIONS[WANT.mission] && fits(WANT.mission) ? WANT.mission : 'waves'),
  // a campaign changes the details: see `with` in paper.js
  mission = () => (game.plan ? { ...MISSIONS[job()], ...game.plan.with } : MISSIONS[job()]),
  // the lines of enemies it sends, one after another
  lines = () => mission().waves ?? WAVES,
  clearMissions = () => Object.values(MISSIONS).forEach(m => m.clear?.());

export { MISSIONS, clearMissions, fits, job, lines, mission };
