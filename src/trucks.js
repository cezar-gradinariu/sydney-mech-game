// Stopping the enemy's trucks: a road past where you start, five trucks on it, and whoever walks beside them.
import * as T from 'three';
import { R1, V, clamp, lerp, dice } from './core.js';
import { C, TINT, ink } from './ink.js';
import { mesh } from './geometry.js';
import { emit, spray } from './effects.js';
import { put } from './props.js';
import { RIVER, TRUCKS } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game, mechs, note, title } from './state.js';
import { near } from './collision.js';
import { sd, terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { country, lay } from './roads.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { send } from './waves.js';
import { muster, strength } from './squad.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { free } from './mechs.js';
import { truck } from './still.js';
import { mid } from './maps.js';
import { bring, coming, moment } from './rivals.js';

/* ---------- a way across country ---------- */
const ways = () => {
  const R = MAP.edge * 0.92;
  return country(
    R,
    (a, b) =>
      Math.hypot(a + 50, b - 100) < R &&
      sd(a, b) > 8 &&
      !near(a, b).some(s => !s.dead && !s.deck && Math.hypot(s.x - a, s.z - b) < Math.hypot(s.w, s.d) + 7),
  );
};
// in from one side, past you, and out on another
const survey = () => {
  const [sx, sz] = MAP.start,
    { at, back, spread } = ways();
  let best = null;
  for (let go = 0; go < 6 && !(best?.score > 1.2); go++) {
    const a = dice() * 6.283,
      [mx, mz] = openGround(sx + Math.sin(a) * TRUCKS.near, sz + Math.cos(a) * TRUCKS.near),
      { far, from } = spread(mx, mz);
    let top = 0;
    for (const d of far) if (d < 1e8 && d > top) top = d;
    // some places have no room for the whole of it
    const pick = want => {
        const w = Math.min(want, top * 0.9),
          l = [];
        for (let i = 0; i < far.length; i++) if (Math.abs(far[i] - w) < 30) l.push(i);
        return l;
      },
      ins = pick(TRUCKS.before),
      outs = pick(TRUCKS.after);
    for (let k = 0; k < 60 && ins.length && outs.length; k++) {
      const p = ins[(dice() * ins.length) | 0],
        q = outs[(dice() * outs.length) | 0],
        [px, pz] = at(p),
        [qx, qz] = at(q),
        turn = Math.abs(
          Math.atan2(
            Math.sin(Math.atan2(px - mx, pz - mz) - Math.atan2(qx - mx, qz - mz)),
            Math.cos(Math.atan2(px - mx, pz - mz) - Math.atan2(qx - mx, qz - mz)),
          ),
        ),
        score = turn * Math.min(1, top / TRUCKS.after);
      if (!best || score > best.score)
        best = { score, l: [...back(from, p), ...back(from, q).reverse().slice(1)].map(at) };
    }
  }
  return best.l;
};

const bed = () => {
  const [from, to] = RIVER.bed,
    l = [];
  for (let x = from; x <= to; x += 14) l.push([x, mid(x)]);
  return l;
};

/* ---------- on the road ---------- */
const mPool = ink({ c: C(TINT.shallow), id: 0.2, lo: 0.5, hi: 0.9, ink: 0.2, two: 1 });
let way = null,
  L = 0,
  fleet = null,
  need = 0,
  called = 0,
  helped = false;
const point = s => way.getPointAt(clamp(s / L, 0, 1)),
  heading = s => way.getTangentAt(clamp(s / L, 0, 1));
const rolling = () => fleet.filter(m => m.alive && !m.away),
  stopped = () => fleet.filter(m => !m.alive).length,
  // the one in front
  lead = () => rolling().sort((a, b) => b.s - a.s)[0];
const drive = (m, dt) => {
  const p = point(m.s),
    d = heading(m.s);
  // round whatever is left of the ones that were stopped
  const block = fleet.some(q => !q.alive && q.s > m.s - 14 && q.s - m.s < 34);
  m.side = lerp(m.side, block ? 9 : 0, 1 - Math.exp(-dt * 1.4));
  const x = p.x - d.z * m.side,
    z = p.z + d.x * m.side,
    y = terrain(x, z),
    nose = terrain(x + d.x * 6, z + d.z * 6),
    tail = terrain(x - d.x * 6, z - d.z * 6);
  m.p.set(x, Math.max(y, (nose + tail) / 2), z);
  m.yaw = m.ty = Math.atan2(-d.x, -d.z);
  m.tilt = Math.atan2(nose - tail, 12);
  m.g = m.p.y;
};
const begin = () => {
  // along the bottom of a river that isn't there, or across country
  const l = mission().road === 'bed' ? bed() : survey();
  way = new T.CatmullRomCurve3(
    l.filter((_, i) => i % 3 === 0 || i === l.length - 1).map(([x, z]) => V(x, 0, z)),
  );
  L = way.getLength();
  // they have worn a track, which shows
  lay(Array.from({ length: Math.ceil(L / 10) + 1 }, (_, i) => point(i * 10)).map(p => [p.x, p.z]));
  for (let s = 0; s <= L; s += 14) {
    const p = point(s);
    clearTrees(p.x, p.z, 10);
  }
  need = TRUCKS.need;
  called = 0;
  helped = false;
  const hp = TRUCKS.hp * (1 + (strength() - 1) * TRUCKS.each);
  fleet = [];
  for (let i = 0; i < TRUCKS.trucks; i++) {
    const m = truck(hp, mission().tankers);
    m.s = (TRUCKS.trucks - 1 - i) * TRUCKS.gap;
    m.side = 0;
    fleet.push(m);
    drive(m, 1);
    m.pose();
  }
  const { f, armour } = muster(mission().escort ?? TRUCKS.escort);
  f.forEach((k, i) => {
    const m = fleet[i % fleet.length],
      d = heading(m.s),
      side = i % 2 ? 26 : -26,
      e = send(k, m.p.x - d.z * side, m.p.z + d.x * side, armour);
    // it goes where its truck goes, until it sees you
    e.ai.mind = m;
    e.ai.lost = 99;
    e.ai.home = [e.p.x, e.p.z];
    [e.ai.kx, e.ai.kz] = e.ai.home;
    e.yaw = e.ty = m.yaw;
  });
  // pilots with a name go in front
  coming(1).forEach((r, i) => {
    const m = fleet[i],
      d = heading(m.s + 40),
      p = point(m.s + 70),
      e = bring(r, p.x - d.z * (i ? 18 : -18), p.z + d.x * (i ? 18 : -18));
    Object.assign(e.ai, { mind: m, lost: 99, home: [e.p.x, e.p.z], kx: e.p.x, kz: e.p.z });
  });
  moment('start');
  title(
    'Ambush',
    mission().tankers ? 'Stop the tankers before they get away' : 'Stop the trucks before they get away',
  );
  snd.horn();
  say('ctl', 'Trucks on the road, lad. Stop them before they get away.', 2, 'trucks', 1, 12);
};
const help = () => {
  helped = true;
  const m = lead();
  if (!m) return;
  // from where the trucks are going
  const p = point(m.s + 330),
    { f, armour } = muster(mission().more ?? TRUCKS.more);
  f.forEach((k, i) => send(k, p.x + (i % 2 ? 24 : -24), p.z + i * 9, armour));
  snd.horn();
  note('They have called for help');
  moment('help');
  say('ctl', "They've called for help. Watch yersel.", 2, 'help', 1);
};
// what was in it runs back the way it came
const spill = m => {
  for (let i = 0; i < 70; i++)
    emit(spray, m.p.x + R1() * 4, m.p.y + 3 + dice() * 3, m.p.z + R1() * 4, 11, 4, 1.5, 2.4);
  const g = put(m.p.x, m.p.z);
  g.position.y += 0.14;
  mesh(new T.CircleGeometry(1, 26).rotateX(-Math.PI / 2), mPool, [0, 0, 0], dice() * 3, [15, 1, 8], g);
};
const trucksStep = dt => {
  if (!fleet) begin();
  const before = stopped();
  if (!called && fleet.some(m => !m.alive || m.hp.CT < m.max.CT)) called = TRUCKS.call;
  if (called && !helped && !S.fin && (called -= dt) <= 0) help();
  let ahead = 1e9;
  for (const m of [...fleet].sort((a, b) => b.s - a.s)) {
    if (m.away) continue;
    if (!m.alive) {
      if (!m.told) {
        m.told = true;
        note(before >= need ? 'Another truck stopped' : `Truck stopped. ${need - before} to go`);
        if (mission().tankers) spill(m);
        if (!moment(`truck:${before}`) && !S.fin) say('ctl', "That's a truck stopped.", 2, 'truck', 3);
      }
      continue;
    }
    const want = ahead - m.s < TRUCKS.gap * 0.6 ? 0 : called || helped ? TRUCKS.run : TRUCKS.speed;
    m.v = lerp(m.v, want, 1 - Math.exp(-dt * 0.9));
    m.s += m.v * dt;
    ahead = m.s;
    if (m.s >= L) {
      // over the hill and gone
      m.away = true;
      m.alive = false;
      free(m);
      mechs.splice(mechs.indexOf(m), 1);
      note('A truck got away');
      if (!S.fin) say('ctl', 'One of them got away!', 2, 'away', 3);
    } else drive(m, dt);
  }
  for (const m of foes()) if (m.ai?.mind) m.ai.home = [m.ai.mind.p.x + 24, m.ai.mind.p.z];
  if (S.fin) return;
  const gone = fleet.filter(m => m.away).length;
  if (gone > fleet.length - need) {
    S.failed = true;
    S.fin = 3;
  } else if (!rolling().length) {
    S.won = true;
    S.fin = 2.6;
  }
};
const clearTrucks = () => {
  if (fleet) lay(null);
  fleet = null;
};
const got = () => fleet.filter(m => !m.alive && !m.away).length;
const trucksWords = left => {
  if (!fleet) return null;
  const m = lead(),
    n = left.filter(q => !q.still).length;
  return [
    `Trucks: ${got()} of ${need} stopped${m ? `, the first ${Math.max(0, Math.round((L - m.s) / 10) * 10)} m from safety` : ''}`,
    n ? `${n} hostile${n > 1 ? 's' : ''} about` : 'Nobody beside them',
  ];
};
const trucksAims = () => {
  if (!fleet) return [];
  const n = got(),
    all = fleet.length,
    away = fleet.filter(m => m.away).length;
  return [
    [
      `Stop ${need} trucks: ${Math.min(n, need)} of ${need}`,
      n >= need ? 'done' : away > all - need ? 'lost' : 'now',
    ],
    [`Stop all ${all}: ${n} of ${all}`, away ? 'lost' : n === all ? 'done' : 'now', 'also'],
  ];
};
const trucksGoal = () => {
  const m = fleet && rolling().sort((a, b) => a.p.distanceTo(game.pos) - b.p.distanceTo(game.pos))[0];
  return m && m.p.distanceTo(game.pos) > 150 ? [m.p.x, m.p.z] : null;
};
const trucksMap = (mc, X, Y) => {
  if (!fleet) return;
  mc.strokeStyle = '#cf4d7699';
  mc.lineWidth = 3;
  mc.setLineDash([9, 8]);
  mc.beginPath();
  for (let s = 0; s <= L; s += 30) {
    const p = point(s);
    mc[s ? 'lineTo' : 'moveTo'](X(p.x), Y(p.z));
  }
  mc.stroke();
  mc.setLineDash([]);
};
const trucksTale = () => (fleet ? `${got()} of ${fleet.length} trucks stopped.` : '');

export { trucksAims, clearTrucks, trucksGoal, trucksMap, trucksStep, trucksTale, trucksWords };
