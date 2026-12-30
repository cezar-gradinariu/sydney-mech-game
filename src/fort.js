// The fortress mission: walls, turrets, guards, the flag, and the landing zone you bring it back to.
import * as T from 'three';
import { V, dice } from './core.js';
import { MAP } from './maps.js';
import { FORT, SEC } from './balance.js';
import { S, foes, game, mechs, note, ours, title } from './state.js';
import { C, GRN, PINK, U, ink, scene } from './ink.js';
import { boxG, solids, surf } from './geometry.js';
import { enter, leave, terrain } from './collision.js';
import { hurt } from './damage.js';
import { boom, emit, smoke } from './effects.js';
import { clearTrees } from './trees.js';
import { mkTurret, pose } from './mechs.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { send, wakeUp } from './waves.js';
import { muster } from './squad.js';
import { moment } from './rivals.js';
import { guess } from './contacts.js';
import { mission } from './missions.js';

const mWall = ink({ mode: 1, local: 1, c: C('#8d8577'), id: 0.8, lo: 0.3, hi: 0.78, ink: 0.35 }),
  mCrack = ink({ mode: 1, local: 1, c: C('#5d564c'), id: 0.8, lo: 0.5, hi: 0.92, ink: 0.5 }),
  mCap = ink({ c: C('#4b4740'), id: 0.95, lo: 0.45, hi: 0.9, ink: 0.4 }),
  mPole = ink({ c: C('#262626'), id: 0.95, lo: 0.6, hi: 0.95, ink: 0.4 }),
  mFlag = ink({ c: PINK, id: 0.4, lo: 0.65, hi: 0.95, ink: 0.12, two: 1, hot: 0.2 }),
  mHome = ink({ c: GRN, id: 0.4, lo: 0.65, hi: 0.95, ink: 0.12, two: 1 }),
  mRing = ink({ c: GRN, id: 0.2, lo: 0.6, hi: 0.8, ink: 0.1, soft: 1, two: 1 });
const [FX, FZ] = MAP.fort,
  LZ = MAP.start,
  // the gate looks towards where you start
  RY = Math.atan2(FX - LZ[0], FZ - LZ[1]),
  at = (x, z) => [FX + x * Math.cos(RY) + z * Math.sin(RY), FZ - x * Math.sin(RY) + z * Math.cos(RY)];

const flagOn = (mt, h) => {
  const g = new T.Group(),
    pole = new T.Mesh(boxG, mPole),
    cloth = new T.Mesh(
      surf(8, 3, (i, j) => V(i * h * 0.42, h * (0.68 + j * 0.3), Math.sin(i * 6) * 0.5 * i)),
      mt,
    );
  pole.scale.set(0.35, h, 0.35);
  pole.position.y = h / 2;
  g.add(pole, cloth);
  return g;
};
const box = (x, z, w, h, d, hp, base) => {
  const y = base ?? terrain(x, z) - 2,
    g = new T.Group(),
    b = new T.Mesh(boxG, mWall),
    c = new T.Mesh(boxG, mCap);
  b.scale.set(w, h + 2, d);
  b.position.y = (h + 2) / 2;
  c.scale.set(w + 0.5, 1.2, d + 1.4);
  c.position.y = h + 2.2;
  g.add(b, c);
  g.position.set(x, y, z);
  g.rotation.y = RY;
  scene.add(g);
  const s = {
    x,
    z,
    w: w / 2,
    d: d / 2,
    c: Math.cos(RY),
    s: Math.sin(RY),
    y0: y,
    y1: y + h + 2.8,
    h,
    ref: 0,
    kind: 'w',
    hp,
    full: hp,
    g,
    face: b,
    box: [x, y + (h + 2) / 2, z, w, h + 2, d, RY],
  };
  solids.push(s);
  enter(s);
  return s;
};
const gun = (type, x, z, on) => {
  const m = mkTurret(type);
  m.p.set(x, on ? on.y1 : terrain(x, z), z);
  m.g = m.p.y;
  m.yaw = m.ty = RY;
  if (on) on.gun = m;
  mechs.push(m);
  wakeUp(m);
  pose(m, 0);
};
const startFort = () => {
  clearFort();
  const F = (S.fort = { parts: [], flag: null, home: null, state: 'home', opened: false }),
    H = FORT.half,
    W = FORT.wall,
    P = FORT.tower;
  clearTrees(FX, FZ, H + 45);
  clearTrees(LZ[0], LZ[1], 24);
  // four sides of eight pieces. The middle two in front are left out for the gate
  const n = 8,
    w = (H * 2) / n;
  for (let i = 0; i < n; i++) {
    const u = -H + (i + 0.5) * w;
    for (const [x, z, turn] of [
      [u, -H, 0],
      [u, H, 0],
      [-H, u, 1],
      [H, u, 1],
    ]) {
      if (z === -H && !turn && (i === 3 || i === 4)) continue;
      F.parts.push(box(...at(x, z), turn ? W.d : w, W.h, turn ? w : W.d, W.hp));
    }
  }
  // towers: the corners, then the gate
  [
    [-H, -H],
    [H, -H],
    [H, H],
    [-H, H],
    [-w - 6, -H - 3],
    [w + 6, -H - 3],
  ].forEach(([x, z], i) => {
    const s = box(...at(x, z), P.w, P.h, P.w, P.hp);
    F.parts.push(s);
    if (i < (mission().turrets ?? 9)) gun(FORT.turrets[i], s.x, s.z, s);
  });
  if (!mission().turrets) FORT.yard.forEach((t, i) => gun(t, ...at(i ? 34 : -34, 6)));
  // a blockhouse behind the flag
  F.parts.push(box(...at(0, 40), 40, 10, 16, P.hp));
  // a bigger squad finds more of them at home
  const home = muster((mission().guard ?? FORT.guard).map(k => k[(dice() * k.length) | 0]));
  home.f.forEach((k, i) => {
    const [x, z] = at(i % 2 ? 38 : -38, i % 4 < 2 ? -H - 45 : 24),
      m = send(k, x, z, home.armour);
    m.ai.home = [m.p.x, m.p.z];
    [m.ai.kx, m.ai.kz] = m.ai.home;
  });
  F.flag = flagOn(mFlag, 15);
  F.at = at(0, 8);
  F.flag.position.set(F.at[0], terrain(...F.at), F.at[1]);
  scene.add(F.flag);
  // the landing zone: a ring to stand in, and your own flag
  F.home = new T.Group();
  const ring = new T.Mesh(
    new T.RingGeometry(FORT.reach.zone - 1.6, FORT.reach.zone, 48, 1).rotateX(-Math.PI / 2),
    mRing,
  );
  const mast = flagOn(mHome, 13);
  mast.position.x = FORT.reach.zone;
  F.home.add(ring, mast);
  // in the harbour the zone floats
  F.home.position.set(LZ[0], Math.max(terrain(LZ[0], LZ[1]), 0) + 0.9, LZ[1]);
  scene.add(F.home);
  guess({ p: { x: FX, z: FZ } });
  moment('start');
  title('Storm the fort', 'Take the flag, or leave nobody to guard it');
  snd.horn();
  say('ctl', 'Fortress ahead. Flatten it, or pinch their flag and bring it home.', 2, 'fort', 1, 12);
};
const clearFort = () => {
  const F = S.fort;
  if (!F) return;
  for (const s of F.parts) {
    scene.remove(s.g);
    if (!s.dead) leave(s);
    game.physics?.drop(s);
    s.dead = true;
    const i = solids.indexOf(s);
    if (i >= 0) solids.splice(i, 1);
  }
  F.flag.parent?.remove(F.flag);
  scene.remove(F.home);
  S.fort = null;
};
// a wall or tower that has taken all it can
const breach = (s, dir) => {
  s.dead = true;
  scene.remove(s.g);
  leave(s);
  game.physics?.drop(s);
  game.physics?.shatter(s, dir);
  snd.boom(s, 1);
  for (let i = 0; i < 9; i++)
    emit(
      smoke,
      s.x + (dice() - 0.5) * 14,
      s.y0 + 2 + dice() * s.h,
      s.z + (dice() - 0.5) * 14,
      7,
      3,
      2.6,
      2.2,
      3,
    );
  if (s.gun?.alive) hurt(s.gun, 'CT', 1e6);
  if (S.fort && !S.fort.opened) {
    S.fort.opened = true;
    note('The wall is down');
    say('ctl', "The wall's doon. In you go.", 1, 'wall', 60);
  }
};
const near = (p, r) => Math.hypot(game.pos.x - p[0], game.pos.z - p[1]) < r;
const win = how => {
  S.fort.state = how;
  S.won = true;
  S.fin = 2.4;
  note(how === 'won' ? 'The flag is home' : 'Nobody left to guard it');
};
const fortStep = dt => {
  if (!S.fort) startFort();
  const F = S.fort;
  for (const s of F.parts)
    if (!s.dead && s.hp < s.full * 0.5 && s.face.material !== mCrack) {
      s.face.material = mCrack;
      boom(V(s.x, s.y1 - 3, s.z), 1);
    }
  if (F.state === 'home') {
    F.flag.rotation.y = Math.sin(U.uT.value * 0.7) * 0.3;
    // only from the ground: flying over it isn't taking it
    if (near(F.at, FORT.reach.flag) && !game.me.air) {
      F.state = 'carried';
      game.me.torso.add(F.flag);
      F.flag.position.set(0, 2.5, 2.6);
      F.flag.scale.setScalar(0.62 / game.me.K.sc);
      for (const m of mechs)
        if (m.ai && !m.ally) {
          // everybody knows, and nobody goes home
          m.ai.home = null;
          m.ai.lost = 99;
        }
      note('You have the flag');
      snd.horn();
      say('ctl', "You've got the flag! Back to the landing zone!", 3, 'flag', 30);
      moment('flag');
    }
  } else if (F.state === 'carried' && near(LZ, FORT.reach.zone)) return win('won');
  if (S.won) return;
  if (!foes().length) return win('cleared');
  // patched up at the landing zone, as long as nobody is looking
  if (near(LZ, FORT.reach.zone) && !foes().some(m => m.ai?.see)) {
    let hurtNow = false;
    for (const m of mechs)
      if (ours(m) && m.alive && Math.hypot(m.p.x - LZ[0], m.p.z - LZ[1]) < FORT.reach.zone * 3)
        for (const s of SEC) {
          const { hp, max } = m;
          // what is gone stays gone
          if (hp[s] <= 0 || hp[s] >= max[s]) continue;
          hp[s] = Math.min(max[s], hp[s] + max[s] * FORT.patch * dt);
          hurtNow ||= m === game.me;
        }
    if (hurtNow && game.noteTime <= 0) note('Repairing');
  }
};
/* ---------- on the panel ---------- */
// two ways to win: at the end only the one you took is left
const fortAims = () => {
  const F = S.fort;
  if (!F) return [];
  const n = foes().length,
    flag = [
      ['Step on their flag', F.state === 'home' ? 'now' : 'done'],
      ['Carry it to your landing zone', F.state === 'won' ? 'done' : F.state === 'home' ? 'next' : 'now'],
    ];
  if (F.state === 'won') return flag;
  if (F.state === 'cleared') return [['Destroy every defender', 'done']];
  return [...flag, [`Or destroy every defender: ${n} left`, 'now']];
};
const fortGoal = () => (S.fort?.state === 'carried' ? LZ : null);
const fortWords = alive => {
  const F = S.fort,
    guns = alive.filter(m => m.K.fixed).length,
    legs = alive.length - guns,
    d = p => Math.round(Math.hypot(game.pos.x - p[0], game.pos.z - p[1]));
  return [
    F.state === 'carried' ? `Flag aboard: landing zone ${d(LZ)} m` : `Fortress: flag ${d(F.at)} m`,
    `${guns} ${guns === 1 ? 'turret' : 'turrets'} and ${legs} ${legs === 1 ? 'mech' : 'mechs'} left`,
  ];
};
// X, Y: true places on the map. cx, cy: the same, kept inside it
const fortMap = (mc, X, Y, cx, cy) => {
  const F = S.fort,
    H = FORT.half;
  mc.lineWidth = 3;
  mc.strokeStyle = '#222';
  mc.beginPath();
  for (const [i, p] of [
    [-H, -H],
    [H, -H],
    [H, H],
    [-H, H],
  ].entries()) {
    const [x, z] = at(...p);
    mc[i ? 'lineTo' : 'moveTo'](X(x), Y(z));
  }
  mc.closePath();
  mc.stroke();
  if (F.state === 'home') {
    mc.fillStyle = '#cf4d76';
    const x = cx(F.at[0]),
      y = cy(F.at[1]);
    mc.fillRect(x - 1, y - 12, 2.5, 14);
    mc.fillRect(x, y - 12, 9, 6);
  }
  mc.strokeStyle = '#4c7657';
  mc.lineWidth = 4;
  mc.beginPath();
  mc.arc(cx(LZ[0]), cy(LZ[1]), 10, 0, 7);
  mc.stroke();
};

export {
  fortAims,
  flagOn,
  mHome,
  mRing,
  breach,
  clearFort,
  fortGoal,
  fortMap,
  fortStep,
  fortWords,
  startFort,
};
