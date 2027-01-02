// Carry it home: loads lie about the map, and you drag them to a green flag one at a time. With one on the cable you are
// slow and can't jump, and every time you hook one, somebody comes to stop you. What you shoot down on the way can be
// brought home as well, for more room on the truck in a campaign. U hooks and lets go: see club.js. The numbers are HAUL
// in balance.js.
import * as T from 'three';
import { R1, V, clamp, dice, lerp } from './core.js';
import { HAUL } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game, mechs, note, ours, title } from './state.js';
import { C, GRN, ink, scene } from './ink.js';
import { mesh } from './geometry.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { emit, smoke } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { flagOn, mHome, mRing } from './fort.js';
import { approach, send } from './waves.js';
import { muster } from './squad.js';
import { moment } from './rivals.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { keyName } from './keys.js';

// loads: { g, x, z, a, n, done }. on: what is on the cable. extra: wrecks brought home
let Q = null;
const at = V(0, 0, 0),
  to = V(0, 0, 0),
  AHEAD = V(0, 0, 1);
const flat = (c, id) => ink({ c: C(c), id, lo: 0.3, hi: 0.85, ink: 0.32, flat: 1 });
let paint = null;
// a crate of parts, a tank of water and a stack of timber, each on runners
const LOOK = {
  parts: g => {
    mesh(new T.BoxGeometry(4.4, 3.6, 6), paint.wood, [0, 2.4, 0], 0, null, g);
    for (const z of [-2, 2]) mesh(new T.BoxGeometry(4.6, 3.8, 0.5), paint.dark, [0, 2.4, z], 0, null, g);
    mesh(new T.BoxGeometry(4.5, 1, 1.6), paint.cloth, [0, 2.8, 0], 0, null, g);
  },
  water: g => {
    mesh(new T.CylinderGeometry(2, 2, 6.4, 14).rotateX(Math.PI / 2), paint.pale, [0, 2.7, 0], 0, null, g);
    for (const z of [-2.2, 2.2])
      mesh(
        new T.CylinderGeometry(2.1, 2.1, 0.4, 14).rotateX(Math.PI / 2),
        paint.cloth,
        [0, 2.7, z],
        0,
        null,
        g,
      );
    mesh(new T.CylinderGeometry(0.5, 0.5, 0.7, 8), paint.dark, [0, 4.9, 0], 0, null, g);
  },
  timber: g => {
    for (let i = 0; i < 6; i++)
      mesh(
        new T.CylinderGeometry(0.75, 0.75, 7.5, 9).rotateX(Math.PI / 2),
        i % 2 ? paint.wood : paint.pale,
        [[-1.5, 0, 1.5, -0.75, 0.75, 0][i], [1.3, 1.3, 1.3, 2.6, 2.6, 3.9][i], 0],
        0,
        null,
        g,
      );
    for (const z of [-2, 2]) mesh(new T.BoxGeometry(4.6, 0.3, 0.4), paint.cloth, [0, 2, z], 0, null, g);
  },
};
const NAMES = { parts: 'the crate', water: 'the water tank', timber: 'the timber' };
const build = k => {
  paint ??= {
    wood: flat('#b08a55', 0.5),
    pale: flat('#cdbb94', 0.6),
    dark: flat('#2b2b2b', 0.9),
    cloth: ink({ c: GRN, id: 0.4, lo: 0.45, hi: 0.9, ink: 0.2, flat: 1 }),
  };
  const g = new T.Group();
  for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.5, 0.5, 8), paint.dark, [s * 1.6, 0.25, 0], 0, null, g);
  LOOK[k](g);
  scene.add(g);
  return g;
};
const away = (p, q = game.pos) => Math.hypot(p.x - q.x, p.z - q.z);
const lie = l => {
  const y = Math.max(-1, terrain(l.x, l.z));
  if (l.m) {
    l.m.p.set(l.x, y + 1.2, l.z);
    l.m.root.position.copy(l.m.p);
  } else {
    // along the slope it stands on
    const s = 3,
      up =
        terrain(l.x + Math.sin(l.a) * s, l.z + Math.cos(l.a) * s) -
        terrain(l.x - Math.sin(l.a) * s, l.z - Math.cos(l.a) * s);
    l.g.position.set(l.x, y, l.z);
    l.g.rotation.set(-Math.atan2(up, s * 2), l.a, 0, 'YXZ');
  }
};
const begin = () => {
  const [sx, sz] = MAP.start,
    home = openGround(sx, sz),
    a0 = Math.atan2(-50 - sx, 100 - sz),
    mark = new T.Group(),
    ring = new T.Mesh(new T.RingGeometry(HAUL.zone - 1.6, HAUL.zone, 48, 1).rotateX(-Math.PI / 2), mRing),
    mast = flagOn(mHome, 16);
  mast.position.x = HAUL.zone;
  mark.add(ring, mast);
  clearTrees(...home, HAUL.zone + 8);
  mark.position.set(home[0], terrain(...home) + 0.9, home[1]);
  scene.add(mark);
  Q = { home: { x: home[0], z: home[1] }, mark, loads: [], on: null, sent: 0, extra: 0, line: null };
  (mission().loads ?? HAUL.loads).forEach((k, i, l) => {
    const a = a0 + (i - (l.length - 1) / 2) * HAUL.wide,
      r = HAUL.far[0] + (HAUL.far[1] - HAUL.far[0]) * (i / Math.max(1, l.length - 1)),
      [x, z] = openGround(home[0] + Math.sin(a) * r, home[1] + Math.cos(a) * r);
    clearTrees(x, z, 10);
    const q = { g: build(k), x, z, a: dice() * 6.283, n: NAMES[k], done: false };
    lie(q);
    Q.loads.push(q);
  });
  moment('start');
  title('Carry it home', `${keyName('KeyU')} hooks a load`);
  snd.horn();
  say('ctl', 'Get it all back tae the green flag, lad. One at a time, and mind the cable.', 2, 'haul', 1, 12);
};
const come = () => {
  const l = mission().groups ?? HAUL.groups;
  if (Q.sent >= l.length || foes().length >= HAUL.most) return;
  const { x, z } = approach(0.8),
    { f, armour } = muster(l[Q.sent++]);
  f.forEach((k, i) => send(k, x + i * 24, z, armour));
  snd.horn();
  moment(`load:${Q.sent}`);
  say('ctl', 'They want it as well. Company, lad!', 2, 'haulers', 20);
};

/* ---------- the cable ---------- */
const wrecks = () =>
  mechs.filter(
    m => !m.alive && !ours(m) && !m.boss && !m.K.fixed && !m.home && m.die >= HAUL.cold && !m.gone,
  );
const nearest = () => {
  const l = [
    ...Q.loads.filter(q => !q.done).map(q => [away(q), q]),
    ...wrecks().map(m => [away(m.p), { m, x: m.p.x, z: m.p.z, a: m.yaw, n: `the ${m.K.name}` }]),
  ].sort((a, b) => a[0] - b[0]);
  return l[0]?.[0] < HAUL.reach + game.me.K.sc * 3 ? l[0][1] : null;
};
const loose = () => {
  Q.on = null;
  game.me.haul = 0;
  if (Q.line) Q.line.visible = false;
};
const hook = l => {
  const { t } = game.me.K;
  Q.on = l;
  // the heavier the mech, the less it notices
  game.me.haul = lerp(...HAUL.pull, clamp((t - HAUL.tonnes[0]) / (HAUL.tonnes[1] - HAUL.tonnes[0]), 0, 1));
  snd.cable(game.me);
  note(`You have ${l.n} on the cable. No jumping`);
  if (!l.had && !l.m) {
    l.had = true;
    come();
  }
};
// hooks what is near, or lets go of what is on it. False if there is nothing of the sort here
const grapple = () => {
  if (!Q || S.fin) return false;
  if (Q.on) {
    note(`You let go of ${Q.on.n}`);
    loose();
    return true;
  }
  const l = nearest();
  if (!l) return false;
  hook(l);
  return true;
};
const cable = () => {
  const { me } = game,
    l = Q.on;
  Q.line ??= mesh(
    new T.CylinderGeometry(0.1, 0.1, 1, 5).rotateX(Math.PI / 2),
    paint.dark,
    [0, 0, 0],
    0,
    null,
    scene,
  );
  Q.line.visible = true;
  Q.line.frustumCulled = false;
  at.copy(me.p);
  at.y += 5 * me.K.sc;
  to.set(l.x, Math.max(-1, terrain(l.x, l.z)) + 1.6, l.z).sub(at);
  const long = to.length() || 1;
  Q.line.position.copy(at).addScaledVector(to, 0.5);
  Q.line.quaternion.setFromUnitVectors(AHEAD, to.divideScalar(long));
  Q.line.scale.set(1, 1, long);
};
const tow = dt => {
  const l = Q.on,
    p = game.pos,
    d = away(l),
    over = d - HAUL.cable;
  if (over > 0) {
    const dx = (p.x - l.x) / d,
      dz = (p.z - l.z) / d;
    l.x += dx * over;
    l.z += dz * over;
    // it swings round behind you
    const want = Math.atan2(dx, dz);
    l.a += Math.atan2(Math.sin(want - l.a), Math.cos(want - l.a)) * Math.min(1, over * 0.25);
    if (dice() < over * 6 * dt + 0.1)
      emit(smoke, l.x + R1() * 2, terrain(l.x, l.z) + 0.6, l.z + R1() * 2, 4, 2, 1.1, 1, 2);
  }
  lie(l);
  cable();
  if (away(l, Q.home) > HAUL.zone) return;
  loose();
  snd.order();
  if (l.m) {
    l.m.home = true;
    Q.extra++;
    return note(`The ${l.m.K.name} is home. Dot will find something in it`);
  }
  l.done = true;
  const left = Q.loads.filter(q => !q.done).length;
  moment(`home:${Q.loads.length - left}`);
  if (left) return note(`${l.n[0].toUpperCase()}${l.n.slice(1)} is home. ${left} to go`);
  note('That is the lot');
  S.won = true;
  S.fin = 2.4;
};
const haulStep = dt => {
  if (!Q) begin();
  if (game.me.hp.LL <= 0 && game.me.hp.RL <= 0) return;
  if (Q.on) return tow(dt);
  if (S.fin || game.noteTime > 0) return;
  const l = nearest();
  if (l && Q.said !== l.n) {
    Q.said = l.n;
    note(`${keyName('KeyU')} to hook ${l.n}`);
  }
};
const clearHaul = () => {
  game.me.haul = 0;
  if (!Q) return;
  for (const q of Q.loads) scene.remove(q.g);
  scene.remove(Q.mark);
  if (Q.line) scene.remove(Q.line);
  Q = null;
};
const spot = q => [q.x, q.z],
  haulGoal = () => {
    if (!Q) return null;
    // the load comes behind you, so you have to go well past the edge
    if (Q.on) return away(Q.home) > HAUL.zone - HAUL.cable ? spot(Q.home) : null;
    const q = Q.loads.filter(l => !l.done).sort((a, b) => away(a) - away(b))[0];
    return q && away(q) > HAUL.reach ? spot(q) : null;
  },
  brought = () => Q.loads.filter(q => q.done).length,
  haulWords = left =>
    Q && [
      Q.on ? `Towing ${Q.on.n}` : `Loads home: ${brought()} of ${Q.loads.length}`,
      left.length ? `${left.length} hostile${left.length > 1 ? 's' : ''} about` : 'Nobody about',
    ],
  haulAims = () =>
    Q
      ? [
          [
            `Drag the loads to the green flag: ${brought()} of ${Q.loads.length}`,
            brought() === Q.loads.length ? 'done' : 'now',
          ],
          [`Bring a wreck home as well${Q.extra ? `: ${Q.extra}` : ''}`, Q.extra ? 'done' : 'now', 'also'],
        ]
      : [],
  haulMap = (mc, X, Y, cx, cy) => {
    if (!Q) return;
    mc.fillStyle = mc.strokeStyle = '#4c7657';
    mc.lineWidth = 4;
    mc.beginPath();
    mc.arc(cx(Q.home.x), cy(Q.home.z), 10, 0, 7);
    mc.stroke();
    for (const q of Q.loads) if (!q.done) mc.fillRect(cx(q.x) - 7, cy(q.z) - 7, 14, 14);
  },
  haulTale = () => (Q?.extra ? `${Q.extra === 1 ? 'A wreck' : `${Q.extra} wrecks`} came home as well.` : ''),
  // more things to be taken out of the wrecks, in a campaign
  hauled = () => Math.min(HAUL.picks, Q?.extra ?? 0);

export { clearHaul, grapple, haulAims, haulGoal, haulMap, haulStep, haulTale, haulWords, hauled };
