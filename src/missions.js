// Every mission, and what is different about each. The rest of the game asks `mission()` and knows no names.
//
//   n         its name on the start screen
//   place     the only place it can happen, if it needs one
//   brief     what the start screen says about it
//   foes      with a squad: what comes, given a way to count a line of enemies
//   start     where you begin, if not where the place says
//   step      every frame while you fight. It sets S.fin when it is over, and S.won or S.failed
//   waves     its own lines of enemies, if it doesn't use the usual ones
//   words     two lines for the panel, given who is left. Without it, the panel counts waves
//   goal      a point to be led to, or nothing
//   map       draws on the map
//   clear     takes away what it brought
//   won, lost   [title at the end, what Harbour Control says], and `tale`, one more line for the end screen
import { BOSS, BRIDGE, CONVOY, FORT, WAVES } from './balance.js';
import { MAP } from './maps.js';
import { S } from './state.js';
import { WANT } from './weather.js';
import { waveStep } from './waves.js';
import { clearFort, fortGoal, fortMap, fortStep, fortWords } from './fort.js';
import { bossStep, bossWords, clearBoss } from './bosses.js';
import { bridgeMap, bridgeStep, bridgeTale, bridgeWords, clearBridge } from './bridge.js';
import { clearConvoy, convoyGoal, convoyMap, convoyStep, convoyTale, convoyWords } from './convoy.js';

const PINT = "Cracking work, lad. First pint's on me.",
  ALL = `That's all of them. ${PINT}`;
const inWaves = l => count => {
  const long = q => Math.round(q.reduce((a, w) => a + count(w.f), 0) / q.length);
  return `about ${long(l[0])} mechs in the first wave and ${long(l.at(-1))} in the last`;
};
const giant = (kind, n, brief) => ({
  n,
  brief,
  foes: count => `a tougher giant, with about ${count(BOSS[kind].with.map(g => g[0]))} mechs beside it`,
  step: dt => bossStep(dt, kind),
  words: left => bossWords(left.length),
  clear: () => clearBoss(),
  won: () => [`${S.boss?.m.K.name} down`, ALL],
});
const MISSIONS = {
  waves: {
    n: 'Hold off five waves',
    brief: MAP.city
      ? 'Five waves of hostile mechs are wading into Sydney Harbour. You’re what stands in the way.'
      : 'Five waves of hostile mechs are closing in. You’re what stands in the way.',
    foes: inWaves(WAVES),
    step: dt => waveStep(dt),
    won: () => (MAP.city ? ['The harbour holds', `The harbour holds. ${PINT}`] : ['The line holds', ALL]),
  },
  bridge: {
    n: 'Hold the Harbour Bridge',
    place: 'sydney',
    brief: `Raiders want the Harbour Bridge in the water. Some will ignore you and shoot at the deck until you make them stop. Keep at least ${BRIDGE.least} of its ten spans standing.`,
    foes: inWaves(BRIDGE.waves),
    start: BRIDGE.start,
    waves: BRIDGE.waves,
    step: dt => bridgeStep(dt),
    words: left => bridgeWords(left),
    map: (...a) => bridgeMap(...a),
    clear: () => clearBridge(),
    tale: () => bridgeTale(),
    won: () => ['The bridge holds', `The bridge holds. ${PINT}`],
    lost: () => ['The bridge is down', "The bridge is doon. That's the north cut off. Come home, lad."],
  },
  ferries: {
    n: 'Escort the ferries',
    place: 'sydney',
    brief: `Four ferries full of families are making for the heads, and somebody wants to stop them. Stay close, or they wait for you. Get at least ${CONVOY.need} through.`,
    foes: count => `about ${count(CONVOY.groups.flat())} mechs, in ${CONVOY.groups.length} ambushes`,
    start: CONVOY.start,
    step: dt => convoyStep(dt),
    words: left => convoyWords(left),
    goal: () => convoyGoal(),
    map: (...a) => convoyMap(...a),
    clear: () => clearConvoy(),
    tale: () => convoyTale(),
    won: () => ['The ferries are clear', `The ferries are clear. ${PINT}`],
    lost: () => ['The ferries are lost', "That's too many gone. Come home, lad."],
  },
  fort: {
    n: 'Take the fortress',
    brief:
      'Break into the fortress and destroy every defender, or step on their flag and carry it back to your landing zone.',
    foes: count => `about ${count(FORT.guard.map(g => g[0]))} mechs guarding the fortress`,
    step: dt => fortStep(dt),
    words: left => S.fort && fortWords(left),
    goal: () => fortGoal(),
    map: (...a) => S.fort && fortMap(...a),
    clear: () => clearFort(),
    won: () => ['Fortress taken', `Fortress is ours. ${PINT}`],
  },
  devil: giant(
    'devil',
    'Hunt the Thorny Devil',
    'A fortress on six legs is coming for you. Its hull shrugs off most shots until you have broken its guns and legs away.',
  ),
  fox: giant(
    'fox',
    'Hunt the Flying Fox',
    'A gunship is hunting you. Shoot out its weapons to change how it attacks, and its engines to bring it down.',
  ),
};
const fits = k => !MISSIONS[k].place || MISSIONS[k].place === MAP.id;
// the one that was asked for, or the waves where it can't happen
const job = () => (MISSIONS[WANT.mission] && fits(WANT.mission) ? WANT.mission : 'waves'),
  mission = () => MISSIONS[job()],
  // the lines of enemies it sends, one after another
  lines = () => mission().waves ?? WAVES,
  clearMissions = () => Object.values(MISSIONS).forEach(m => m.clear?.());

export { MISSIONS, clearMissions, fits, job, lines, mission };
