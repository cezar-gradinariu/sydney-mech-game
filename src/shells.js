// The enemy's great guns: when they fire, what is on its way down, the warning on the ground, and the ground shaking.
import * as T from 'three';
import { R1, V, clamp, dice } from './core.js';
import { SHELL } from './balance.js';
import { S, game, note } from './state.js';
import { GRN, PINK, C, ink, scene } from './ink.js';
import { ground, terrain } from './collision.js';
import { sd } from './geography.js';
import { STEEL, boom, emit, fire, fling, smoke, soot } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { shock } from './hazards.js';

// {x, z, y, t: seconds left, by, ring, body}
const falling = [];
const idle = [];
const mMark = ink({ c: PINK, id: 0.2, lo: 0.7, hi: 0.9, ink: 0.08, soft: 1, two: 1, glow: 1 }),
  // ours are green
  mOurs = ink({ c: GRN, id: 0.2, lo: 0.7, hi: 0.9, ink: 0.08, soft: 1, two: 1, glow: 1 }),
  mBody = ink({ c: C('#2b2b2b'), id: 0.9, lo: 0.6, hi: 0.95, ink: 0.4, hot: 1 });
const ringG = new T.RingGeometry(0.86, 1, 40, 1).rotateX(-Math.PI / 2),
  dotG = new T.CircleGeometry(0.16, 16).rotateX(-Math.PI / 2),
  bodyG = new T.ConeGeometry(0.9, 6, 8).rotateX(Math.PI);
const pair = () => {
  const q = idle.pop();
  if (q) return q;
  const ring = new T.Group();
  ring.add(new T.Mesh(ringG, mMark), new T.Mesh(dotG, mMark));
  return { ring, body: new T.Mesh(bodyG, mBody) };
};
const up = V(0, 1, 0),
  n = V(0, 0, 0);
// a shell on its way to a place
// Q: what it does, if it isn't one of the great guns'
const lob = (x, z, by, fly = SHELL.fly, Q = SHELL) => {
  const s = {
    Q,
    warn: Math.min(SHELL.warn, fly),
    x,
    z,
    y: Math.max(0, ground(x, z, terrain(x, z) + 2)),
    t: fly,
    by,
    ...pair(),
    told: false,
  };
  for (const o of s.ring.children) o.material = Q.ours ? mOurs : mMark;
  // the ring lies along the slope
  n.set(terrain(x - 6, z) - terrain(x + 6, z), 12, terrain(x, z - 6) - terrain(x, z + 6)).normalize();
  s.ring.quaternion.setFromUnitVectors(up, sd(x, z) > 0 ? n : up);
  s.ring.position.set(x, s.y + 1.1, z);
  s.ring.visible = s.body.visible = false;
  scene.add(s.ring, s.body);
  falling.push(s);
};
const put = s => {
  scene.remove(s.ring, s.body);
  idle.push({ ring: s.ring, body: s.body });
};
const land = s => {
  const p = V(s.x, s.y + 1, s.z),
    d = p.distanceTo(game.pos),
    Q = SHELL.quake,
    // how big it is beside one of the great guns'
    big = s.Q.quake?.most ? 1 : s.Q.quake;
  boom(p, s.Q.size);
  boom(V(s.x, s.y + 8, s.z), s.Q.size * 0.4);
  fling(p, big < 1 ? 5 : 14, 26, 0.5, STEEL, 0.5);
  for (let i = 0; i < (big < 1 ? 4 : 10); i++)
    emit(soot, s.x + R1() * 6, s.y + 4 + i, s.z + R1() * 6, 4, 10 + i, 2.6, 4.5, 2.2);
  snd.boom(p, 1.8);
  // the ground carries it much further than the blast
  const k = d < Q.felt * big ? big * Math.max(Q.least, Q.most * Math.exp(-d / Q.fade)) : 0;
  if (k) {
    game.quake = Math.max(game.quake, game.me.air ? k * 0.4 : k);
    snd.quake(Math.min(1, k));
  }
  if (shock({ x: s.x, y: s.y, z: s.z }, s.Q, s.by) && game.noteTime <= 0)
    note(s.Q.ours ? 'Your own shells. Keep clear' : 'Shellfire. Keep moving');
};
// one of the guns, taking its turn. Nobody told it to stop when it can't see you: it has your place off a map
const gunStep = (g, dt) => {
  g.kick = Math.max(0, (g.kick ?? 0) - dt * 0.7);
  const { x, z } = game.pos,
    { me } = game,
    far = Math.hypot(x - g.p.x, z - g.p.z);
  // it turns slowly towards you
  const want = Math.atan2(-(x - g.p.x), -(z - g.p.z)),
    by = Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw));
  g.yaw = g.ty = g.yaw + clamp(by, -0.25 * dt, 0.25 * dt);
  if ((g.next -= dt) > 0 || S.fin) return;
  g.next = SHELL.every * (0.67 + dice() * 0.66);
  g.kick = 1;
  const a = dice() * 6.283,
    wild = far < SHELL.least || dice() < SHELL.wild,
    r = wild ? 90 + dice() * 150 : SHELL.stray * Math.sqrt(dice()),
    // where you will be if you go on as you are
    walk = wild ? 0 : -me.v * SHELL.fly * SHELL.lead;
  let X = x + Math.sin(me.yaw) * walk + Math.cos(a) * r,
    Z = z + Math.cos(me.yaw) * walk + Math.sin(a) * r;
  // it can't be brought down on its own feet
  const q = Math.hypot(X - g.p.x, Z - g.p.z);
  if (q < SHELL.least) {
    const o = SHELL.least / Math.max(1, q);
    X = g.p.x + (X - g.p.x) * o;
    Z = g.p.z + (Z - g.p.z) * o;
  }
  lob(X, Z, g);
  const m = g.muzzle.getWorldPosition(V(0, 0, 0));
  emit(fire, m.x, m.y, m.z, 0, 0, 5, 0.18, 30);
  for (let i = 0; i < 16; i++)
    emit(i % 2 ? fire : smoke, m.x, m.y, m.z, 14, 16, 2, 0.7 + (i % 2 ? 0 : 1.6), 3);
  for (let i = 0; i < 14; i++) emit(smoke, g.p.x + R1() * 9, g.p.y + 1, g.p.z + R1() * 9, 12, 2, 2, 1.9, 2.6);
  snd.boom(g.p, 1);
  snd.quake(0.22 * Math.exp(-far / 600));
};
const shellStep = dt => {
  for (let i = falling.length - 1; i >= 0; i--) {
    const s = falling[i];
    s.t -= dt;
    if (s.t <= 0) {
      falling.splice(i, 1);
      put(s);
      land(s);
      continue;
    }
    if (s.t < s.warn) {
      s.ring.visible = true;
      // it closes in on the spot as the time runs out
      const k = s.t / s.warn;
      s.ring.scale.setScalar(5 + s.Q.reach * 0.55 * k);
      if (!s.told) {
        s.told = true;
        snd.shell(V(s.x, s.y, s.z));
        if (
          S.mode === 'play' &&
          !s.Q.ours &&
          Math.hypot(s.x - game.pos.x, s.z - game.pos.z) < s.Q.reach + 6
        ) {
          note('Incoming');
          say('ctl', 'Incoming! Keep moving!', 2, 'incoming', 25);
        }
      }
    }
    if (s.t < 0.9) {
      s.body.visible = true;
      s.body.position.set(s.x, s.y + s.t * 260, s.z);
    }
  }
};
// where they will land, so that you can plan without looking down
const shellMap = (mc, X, Y, k) => {
  for (const s of falling) {
    if (s.t > s.warn) continue;
    mc.beginPath();
    mc.arc(X(s.x), Y(s.z), s.Q.reach * k, 0, 7);
    const c = s.Q.ours ? '#4c7657' : '#cf4d76';
    mc.fillStyle = c + '40';
    mc.fill();
    mc.strokeStyle = c;
    mc.lineWidth = 3;
    mc.stroke();
  }
};
const hush = () => {
  for (const s of falling) put(s);
  falling.length = 0;
  game.quake = 0;
};

export { falling as shells, gunStep, hush, lob, shellMap, shellStep };
