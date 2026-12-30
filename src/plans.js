// Steal the plans: three radio masts in the dark, and what is on them. Stand by one long enough and you have a copy.
// If the guards notice you, they wipe the masts one after another. Two copies are enough, and then there is a flag to
// get to.
import { dice } from './core.js';
import { PLANS } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game, mechs, note, ours, title } from './state.js';
import { scene } from './ink.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { approach, place, send } from './waves.js';
import { muster } from './squad.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { gauge, mast } from './still.js';
import { moment } from './rivals.js';
import { person, put } from './props.js';
import { GAUGES, post as gaugePost, showGauges, top } from './weir.js';
import { mid } from './maps.js';
import { raise, stand } from './breach.js';

let Q = null;
const copies = () => Q.marks.filter(m => m.copy >= 1).length,
  // still there, and not copied yet
  open = () => Q.marks.filter(m => m.alive && !m.wiped && m.copy < 1),
  far = p => Math.hypot(game.pos.x - p[0], game.pos.z - p[1]),
  eyes = () => (Q && !Q.alarm ? PLANS.dark : 1),
  // the squad holds its fire until somebody has seen you
  quiet = () => !!Q && !Q.alarm;
const post = (e, x, z) => {
  e.ai.home = [x, z];
  [e.ai.kx, e.ai.kz] = e.ai.home;
};
const begin = () => {
  const [cx, cz] = MAP.fort,
    M = mission(),
    turn = dice() * 6.283;
  // three masts anywhere, or the three gauges along the river
  const G = M.gauges && GAUGES;
  Q = { G, marks: [], rounds: [], seen: 0, alarm: false, wipe: PLANS.wipe, sent: 0, hold: PLANS.hold };
  for (let i = 0; i < PLANS.masts; i++) {
    const a = turn + (i * 6.283) / PLANS.masts;
    if (G) {
      const [x, z] = G[i],
        m = gauge(PLANS.hp);
      gaugePost(m.torso, top(x, z) - terrain(x, z) + 1.5);
      stand(m, [x, z], 0);
      Object.assign(m, { leave: true, copy: 0 });
      Q.marks.push(m);
      continue;
    }
    const at = openGround(cx + Math.sin(a) * PLANS.wide, cz + Math.cos(a) * PLANS.wide),
      m = mast(PLANS.hp);
    clearTrees(...at, 22);
    stand(m, at, a);
    // nobody on your side shoots at it unless you tell them to
    Object.assign(m, { leave: true, copy: 0 });
    Q.marks.push(m);
  }
  const at = i => Q.marks[i % Q.marks.length].p;
  (M.guards ?? PLANS.guards).forEach((g, i) => {
    const { f, armour } = muster(g),
      b = dice() * 6.283;
    f.forEach((k, n) => {
      const e = send(k, at(i).x + Math.sin(b + n) * PLANS.off, at(i).z + Math.cos(b + n) * PLANS.off, armour);
      place(e, e.p.x, e.p.z);
      post(e, e.p.x, e.p.z);
      e.ai.eyes = eyes;
    });
  });
  // these walk from one mast to the next, and round again
  (M.rounds ?? PLANS.rounds).forEach((g, i) => {
    const { f, armour } = muster(g);
    f.forEach((k, n) => {
      const p = at(i),
        q = at(i + 1),
        e = send(k, (p.x + q.x) / 2 + n * 20, (p.z + q.z) / 2, armour);
      place(e, e.p.x, e.p.z);
      e.ai.eyes = eyes;
      const r = { e, to: i + 1, wait: PLANS.wait, by: 30 + n * 16 };
      Q.rounds.push(r);
      post(e, q.x + r.by, q.z + r.by);
    });
  });
  if (G) {
    showGauges(false);
    title('Along the weir', 'Read two of the three gauges');
    moment('start');
    say('ctl', 'Quiet as a mouse, lad. Stand by a gauge, and I can read it from here.', 2, 'plans', 1, 12);
    return;
  }
  title('Break in', 'Copy what is on their masts');
  say('ctl', 'Quiet as a mouse, lad. Stand by a mast, and I can copy what is on it.', 2, 'plans', 1, 12);
};
const patrol = dt => {
  for (const r of Q.rounds) {
    const { e } = r;
    if (!e.alive || !e.ai.home || e.ai.mem > 0) continue;
    if (Math.hypot(e.p.x - e.ai.home[0], e.p.z - e.ai.home[1]) > PLANS.there || (r.wait -= dt) > 0) continue;
    r.wait = PLANS.wait;
    const { p } = Q.marks[++r.to % Q.marks.length];
    post(e, p.x + r.by, p.z + r.by);
  }
};
const more = () => {
  const l = mission().more ?? PLANS.more,
    { x, z } = approach(1),
    { f, armour } = muster(l[Math.min(Q.sent++, l.length - 1)]);
  f.forEach((k, i) => send(k, x + i * 22, z, armour));
};
const alarm = () => {
  Q.alarm = true;
  snd.horn();
  note('They have seen you');
  for (const m of foes()) if (m.ai && !m.still) m.ai.home = null;
  more();
  if (Q.flag) return;
  say(
    'ctl',
    Q.G
      ? "They've seen ye! Quick, lad, before they paint them over!"
      : "They've seen ye! They're wiping the masts. Quick, lad!",
    3,
    'alarm',
    1,
  );
};
// somebody has been sitting under the next one all this time, with a thermos
const sitter = () => {
  const m = open().sort((a, b) => far([a.p.x, a.p.z]) - far([b.p.x, b.p.z]))[0];
  if (!m) return;
  const up = Math.sign(m.p.z - mid(m.p.x)),
    g = put(m.p.x + 5, m.p.z + up * 13);
  person(g, 0, 0.2, 0, '#7a6a8a', true);
};
const wayOut = () => {
  const [cx, cz] = MAP.fort,
    back = Math.atan2(MAP.start[0] - cx, MAP.start[1] - cz),
    side = dice() < 0.5 ? 1 : -1,
    // off to the side, not back the way you came. Beyond the edge of the map, open ground can turn out to be right
    // beside you, so then it is the next direction that is far enough away
    l = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7]
      .flatMap(d => [side, -side].map(s => back + s * (PLANS.aside + d)))
      .map(a => openGround(cx + Math.sin(a) * PLANS.out, cz + Math.cos(a) * PLANS.out));
  Q.at = l.find(p => far(p) >= PLANS.away) ?? l.reduce((a, b) => (far(b) > far(a) ? b : a));
  Q.flag = raise(Q.at, PLANS.zone);
  title('Get out', 'Get to the green flag');
  snd.horn();
  say(
    'ctl',
    Q.G
      ? "That's enough. Now get tae the green flag."
      : "That's enough tae hang them. Now get tae the green flag.",
    3,
    'out',
    1,
  );
};
const plansStep = dt => {
  if (!Q) begin();
  patrol(dt);
  for (const m of Q.marks) {
    if (m.alive || m.told) continue;
    m.told = true;
    if (Q.G) note(m.copy >= 1 ? 'Gauge down. You have read it' : 'Gauge down, and nobody will read it now');
    else note(m.copy >= 1 ? 'Mast down. You have what was on it' : 'Mast down, and what was on it is gone');
  }
  // the town's own are on guard, and somebody will ask
  if (Q.G && !S.tally && mechs.some(m => m.ai && !m.still && !ours(m) && m.hp.CT < m.max.CT * 0.9))
    S.tally = { harm: 1 };
  if (S.fin) return;
  if (!Q.alarm) {
    const seen =
      foes().some(m => !m.still && m.ai?.see && m.ai.foe && ours(m.ai.foe)) ||
      // breaking one is no secret
      Q.marks.some(m => !m.alive);
    Q.seen = Math.max(0, Q.seen + (seen ? dt : -dt * 0.4));
    if (Q.seen > PLANS.nerve) alarm();
  } else if (!Q.flag && open().length && (Q.wipe -= dt) <= 0) {
    Q.wipe = PLANS.wipe;
    // the one you are furthest from goes first
    const m = open().sort((a, b) => b.p.distanceTo(game.pos) - a.p.distanceTo(game.pos))[0];
    m.wiped = true;
    note(Q.G ? 'They have taken the marks off a gauge' : 'They have wiped a mast');
    more();
  }
  if (!Q.flag) {
    const m = open().find(m => far([m.p.x, m.p.z]) < PLANS.reach);
    if (m && !game.me.air && !(game.me.off > 0)) {
      m.copy = Math.min(1, m.copy + dt / PLANS.copy);
      if (m.copy >= 1) {
        note(`${Q.G ? 'Read' : 'Copied'}. ${copies()} of ${Q.marks.length} ${Q.G ? 'gauges' : 'masts'}`);
        snd.order();
        const told = moment(`copy:${copies()}`);
        if (Q.G && copies() === 1) sitter();
        if (copies() < PLANS.need && !told) say('ctl', "That's a copy. On ye go.", 2, 'copy', 1);
      } else if (game.noteTime <= 0) note(`${Q.G ? 'Reading' : 'Copying'}: ${Math.floor(m.copy * 100)}%`);
    }
    if (copies() >= PLANS.need) wayOut();
    else if (copies() + open().length < PLANS.need) {
      S.failed = true;
      S.fin = 2.6;
    }
    return;
  }
  if (far(Q.at) > PLANS.zone || game.me.air) return;
  Q.hold -= dt;
  if (game.noteTime <= 0) note(`Ramp up in ${Math.ceil(Math.max(0, Q.hold))}`);
  if (Q.hold <= 0) {
    S.won = true;
    S.fin = 2;
  }
};
const clearPlans = () => {
  if (Q?.G) showGauges(true);
  if (Q?.flag) scene.remove(Q.flag);
  Q = null;
};
const plansWords = left => {
  if (!Q) return null;
  const many = left.filter(m => !m.still).length,
    m = open().find(m => m.copy > 0 && far([m.p.x, m.p.z]) < PLANS.reach);
  return [
    Q.flag
      ? far(Q.at) > PLANS.zone
        ? `Way out: ${Math.round(far(Q.at))} m`
        : `Hold on: ${Math.ceil(Math.max(0, Q.hold))} seconds`
      : m
        ? `${Q.G ? 'Reading' : 'Copying'}: ${Math.floor(m.copy * 100)}%`
        : `${Q.G ? 'Gauges read' : 'Copies'}: ${copies()} of ${PLANS.need}`,
    Q.alarm
      ? `They know you are here. ${Q.flag || !open().length ? `${many} about` : `Next ${Q.G ? 'gauge painted over' : 'mast wiped'} in ${Math.ceil(Q.wipe)} s`}`
      : Q.seen > 0.5
        ? 'Somebody has seen something'
        : 'Nobody has seen you',
  ];
};
const plansAims = () => {
  if (!Q) return [];
  const n = copies(),
    there = Q.flag && far(Q.at) <= PLANS.zone;
  return [
    [
      `${Q.G ? 'Stand beside two gauges and read them' : 'Copy what is on two masts'}: ${Math.min(n, PLANS.need)} of ${PLANS.need}`,
      n >= PLANS.need ? 'done' : S.failed ? 'lost' : 'now',
    ],
    ['Get to the green flag', there ? 'done' : Q.flag ? 'now' : 'next'],
    [`Wait for the ramp${Q.hold > 0 ? `: ${Math.ceil(Q.hold)} s` : ''}`, there ? 'now' : 'next'],
    ['Don’t raise the alarm', Q.alarm ? 'lost' : 'keep', 'also'],
    ...(Q.G ? [['Don’t shoot anybody’s cousin', S.tally?.harm ? 'lost' : 'keep', 'also']] : []),
  ];
};
const plansGoal = () => {
  if (!Q) return null;
  if (Q.flag) return far(Q.at) > PLANS.zone ? Q.at : null;
  const m = open().sort((a, b) => a.p.distanceTo(game.pos) - b.p.distanceTo(game.pos))[0];
  return m && far([m.p.x, m.p.z]) > PLANS.reach ? [m.p.x, m.p.z] : null;
};
// a square for a mast, filled once you have what is on it and crossed out once it is wiped
const plansMap = (mc, X, Y, cx, cy) => {
  if (!Q) return;
  mc.lineWidth = 4;
  mc.strokeStyle = mc.fillStyle = '#4c7657';
  if (Q.flag) {
    mc.beginPath();
    mc.arc(cx(Q.at[0]), cy(Q.at[1]), 10, 0, 7);
    mc.stroke();
  }
  for (const m of Q.marks) {
    if (!m.alive && m.copy < 1) continue;
    const x = cx(m.p.x),
      y = cy(m.p.z);
    if (m.copy >= 1) mc.fillRect(x - 9, y - 9, 18, 18);
    else mc.strokeRect(x - 8, y - 8, 16, 16);
    if (!m.wiped) continue;
    mc.beginPath();
    mc.moveTo(x - 8, y - 8);
    mc.lineTo(x + 8, y + 8);
    mc.moveTo(x + 8, y - 8);
    mc.lineTo(x - 8, y + 8);
    mc.stroke();
  }
};
const plansTale = () =>
  Q
    ? `${copies()} ${Q.G ? 'gauges read' : 'copies made'}, and ${Q.alarm ? 'they know who made them' : 'nobody knows you were there'}.`
    : '';

export { clearPlans, plansAims, plansGoal, plansMap, plansStep, plansTale, plansWords, quiet };
