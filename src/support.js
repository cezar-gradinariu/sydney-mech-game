// What you can ask of the Shearwater in a fight: a few shells on the spot you look at, or a crate with coolant and
// plates. So many calls a fight, whichever they are. In the campaign each costs money, taken off when you come home. The
// numbers are SUPPORT in balance.js.
import * as T from 'three';
import { $, R1, V, dice } from './core.js';
import { SEC, SUPPORT } from './balance.js';
import { S, aim, foes, game, note } from './state.js';
import { C as INK, GRN, ink, scene } from './ink.js';
import { cast, ground, terrain } from './collision.js';
import { mesh } from './geometry.js';
import { MAP } from './maps.js';
import { airship, pass } from './airship.js';
import { C } from './company.js';
import { tape } from './waves.js';
import { job, mission } from './missions.js';
import { leaving } from './evac.js';
import { openGround } from './search.js';
import { lob } from './shells.js';
import { emit, smoke, sparks } from './effects.js';
import { clearTrees } from './trees.js';
import { snd } from './sound.js';

// calls made: 'shells' or 'crate'. due: shells still to be fired. box: the crate, in the air or waiting
let Q = { calls: [], due: [], box: null };
const at = V(0, 0, 0),
  way = V(0, 0, 0);
const now = () => Q,
  bill = () => Q.calls.reduce((n, k) => n + SUPPORT[k].cost, 0),
  paying = () => !!(C.on && C.d?.going),
  left = () => SUPPORT.calls - Q.calls.length;
const price = k => (paying() ? `, for $${SUPPORT[k].cost}k` : '');
// why it can't be done just now, or nothing
const no = k =>
  MAP.under
    ? 'The Shearwater can’t reach you down here'
    : mission().practice
      ? 'The Shearwater doesn’t come to practice'
      : job() === 'duel'
        ? 'No help in a duel'
        : left() <= 0
          ? 'The Shearwater has nothing left to send'
          : Q.due.length || (Q.box && !Q.box.down)
            ? 'The Shearwater is still busy'
            : k === 'crate' && (leaving() || airship())
              ? 'The Shearwater is busy picking up or dropping off'
              : paying() && bill() + SUPPORT[k].cost > C.d.money
                ? `That costs $${SUPPORT[k].cost}k, and you haven’t got it`
                : '';
// the spot in the middle of your view
const spot = () => {
  way.set(-Math.sin(aim.y) * Math.cos(aim.p), Math.sin(aim.p), -Math.cos(aim.y) * Math.cos(aim.p));
  const { far } = SUPPORT.shells,
    o = at.copy(game.me.p);
  o.y += 9 * game.me.K.sc;
  const h = cast(o, way, far),
    d = Math.min(far, h?.t ?? far);
  // or on somebody you look at, as the view goes past them to the ground behind
  let on = null,
    best = d + 30;
  // on the map, as nobody holds the view level with them
  const flat = Math.hypot(way.x, way.z);
  for (const m of foes()) {
    const x = m.p.x - o.x,
      z = m.p.z - o.z,
      l = (way.x * x + way.z * z) / flat,
      off = Math.abs(way.x * z - way.z * x) / flat;
    if (l > 0 && l < best && off < SUPPORT.shells.wide * m.K.sc) [on, best] = [m, l];
  }
  if (on) return { x: on.p.x, z: on.p.z, d: Math.hypot(on.p.x - o.x, on.p.z - o.z) };
  return { x: o.x + way.x * d, z: o.z + way.z * d, d };
};
const shells = () => {
  const D = SUPPORT.shells,
    p0 = game.me.p,
    { x, z, d } = spot();
  if (d >= D.far) return (note('Too far for the Shearwater’s guns. Look at a nearer spot'), false);
  if (d < D.near) return (note('Too close to you. Look further out'), false);
  Q.calls.push('shells');
  for (let i = 0; i < D.cnt; i++) {
    const a = dice() * 6.283,
      r = D.stray * Math.sqrt(dice());
    // the first one goes where you looked
    Q.due.push({ t: i * D.every, x: x + (i ? Math.cos(a) * r : 0), z: z + (i ? Math.sin(a) * r : 0) });
  }
  snd.boom(V(p0.x + 160, 90, p0.z + 160), 0.6);
  note(`Shells on the way, ${Math.round(d)} m out${price('shells')}. Keep clear of the green rings`);
  return true;
};
let look = null;
const build = () => {
  const wood = ink({ c: INK('#b9995f'), id: 0.5, lo: 0.3, hi: 0.85, ink: 0.3, flat: 1 }),
    dark = ink({ c: INK('#2b2b2b'), id: 0.9, lo: 0.6, hi: 0.95, ink: 0.3, flat: 1 }),
    cloth = ink({ c: GRN, id: 0.4, lo: 0.45, hi: 0.9, ink: 0.2, two: 1, flat: 1 }),
    g = new T.Group(),
    chute = new T.Group(),
    beam = new T.Mesh(
      new T.CylinderGeometry(0.35, 0.35, 60, 6, 1, true).translate(0, 30, 0),
      ink({ c: GRN, id: 0.2, lo: 0.7, hi: 0.9, ink: 0.05, soft: 1, two: 1, glow: 1 }),
    ),
    add = (geo, m, p, to = g) => mesh(geo, m, p, 0, null, to);
  add(new T.BoxGeometry(4, 3, 4), wood, [0, 1.5, 0]);
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(4.2, 0.4, 4.2), dark, [0, 1.5 + s * 1.3, 0]);
    add(new T.BoxGeometry(0.5, 3, 4.15), cloth, [s * 0.9, 1.5, 0]);
  }
  add(new T.SphereGeometry(5.4, 12, 5, 0, 6.2832, 0, 1.25), cloth, [0, 9, 0], chute);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.785,
      l = new T.CatmullRomCurve3([
        V(Math.cos(a) * 1.9, 3, Math.sin(a) * 1.9),
        V(Math.cos(a) * 5, 10.7, Math.sin(a) * 5),
      ]);
    add(new T.TubeGeometry(l, 1, 0.07, 3), dark, [0, 0, 0], chute);
  }
  g.add(chute, beam);
  return { g, chute, beam };
};
const crate = () => {
  const D = SUPPORT.crate,
    { p, yaw } = game.me,
    [x, z] = openGround(p.x - Math.sin(yaw) * D.ahead, p.z - Math.cos(yaw) * D.ahead);
  take();
  clearTrees(x, z, 8);
  Q.calls.push('crate');
  Q.box = { x, z, y: 0, wait: pass(x, z), down: false };
  note(`The Shearwater is coming over with a crate${price('crate')}`);
  return true;
};
const take = () => {
  if (look) scene.remove(look.g);
  Q.box = null;
};
const call = k => {
  if (S.mode !== 'play' || S.dead || S.fin) return false;
  const why = no(k);
  if (why) return (note(why), false);
  return k === 'shells' ? shells() : crate();
};
// plates on what is still there, and the heat out of it
const patch = m => {
  const D = SUPPORT.crate;
  // the worst it ever was, for the report
  tape(m);
  for (const s of SEC)
    if (m.hp[s] > 0 && !m.out?.has(s))
      m.hp[s] = Math.max(m.hp[s], Math.min(m.max[s], m.hp[s] + m.max[s] * D.mend));
  m.heat = 0;
  m.chill = D.chill;
  for (let i = 0; i < 16; i++)
    emit(i % 2 ? sparks : smoke, m.p.x + R1() * 4, m.p.y + 3 + i * 0.5, m.p.z + R1() * 4, 5, 4, 0.8, 1, 1);
  snd.flare(m);
  note(`Plates on, and cold for ${D.chill} seconds`);
};
const supportStep = dt => {
  const { me } = game;
  if (me.chill > 0) me.chill -= dt;
  const D = SUPPORT.shells;
  for (let i = Q.due.length - 1; i >= 0; i--) {
    const q = Q.due[i];
    if ((q.t -= dt) > 0) continue;
    Q.due.splice(i, 1);
    lob(q.x, q.z, me, D.fly, D);
  }
  const b = Q.box,
    K = SUPPORT.crate;
  if (!b) return;
  if (b.wait > 0) {
    if ((b.wait -= dt) > 0) return;
    look ??= build();
    b.y = airship()?.at.y - 20 || terrain(b.x, b.z) + 50;
    look.chute.visible = true;
    look.beam.visible = false;
    scene.add(look.g);
  }
  const low = Math.max(0, ground(b.x, b.z, terrain(b.x, b.z) + 2));
  if (!b.down) {
    b.y -= K.fall * dt;
    if (b.y <= low) {
      b.down = true;
      look.chute.visible = false;
      look.beam.visible = true;
      for (let i = 0; i < 10; i++) emit(smoke, b.x + R1() * 4, low + 1, b.z + R1() * 4, 7, 2, 1.4, 1.2, 2);
      snd.step(me, Math.hypot(me.p.x - b.x, me.p.z - b.z));
      note('The crate is down. Walk over it');
    }
  }
  look.g.position.set(b.x, Math.max(low, b.y), b.z);
  if (!b.down || S.dead) return;
  if (Math.hypot(me.p.x - b.x, me.p.z - b.z) < K.reach && me.p.y < low + 6) {
    take();
    patch(me);
  }
};
const clearSupport = () => {
  take();
  Q = { calls: [], due: [], box: null };
  game.me.chill = 0;
};
// the two lines beside the weapons: what it is, the key, and whether it can be had
const supportRows = () =>
    MAP.under || job() === 'duel' || mission().practice
      ? []
      : [['ship', 'Shells or crate', '[KeyL], [KeyR]']],
  supportHud = put => {
    // the rows are made before a mission is chosen
    if ($('w-ship')) $('w-ship').hidden = !!mission().practice;
    put('ship', `Shells or crate: ${left()}`, left() / SUPPORT.calls);
  },
  supportMap = (mc, X, Y) => {
    if (!Q.box?.down) return;
    mc.fillStyle = '#4c7657';
    mc.fillRect(X(Q.box.x) - 7, Y(Q.box.z) - 7, 14, 14);
  },
  // what it all came to, for the books
  supportBill = () =>
    ['shells', 'crate']
      .map(k => [SUPPORT[k].why, Q.calls.filter(q => q === k).length * SUPPORT[k].cost])
      .filter(q => q[1]);
addEventListener('keydown', e => {
  if (S.mode !== 'play' || game.paused || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyL') call('shells');
  if (e.code === 'KeyR') call('crate');
});

export { call, now as support, clearSupport, supportBill, supportHud, supportMap, supportRows, supportStep };
