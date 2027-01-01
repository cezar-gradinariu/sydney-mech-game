// A storm that comes in while you fight: dust where the land is dry, a cyclone in the far north. You see the wall of it coming,
// then it is on top of you, and then it is suddenly clear. What it does to eyes is in weather.js, which also says where
// it can happen. The numbers are GALE in balance.js.
import * as T from 'three';
import { R1, V, clamp, dice, lerp } from './core.js';
import { GALE } from './balance.js';
import { S, game, note } from './state.js';
import { TINT, ink, scene } from './ink.js';
import { MAP } from './maps.js';
import { emit, smoke, spray } from './effects.js';
import { say } from './radio.js';
import { fell, trees } from './trees.js';
import { weather as sky, stormy } from './weather.js';

const { sin, cos, PI, hypot, min } = Math;
const WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const between = ([a, b]) => lerp(a, b, dice());

/* ---------- the wall ---------- */
// a bank of round lumps, in three flat inks of the land or the cloud, darker at the foot
let wall = null;
const lumps = [];
const at = new T.Object3D();
const raise = kind => {
  if (wall?.kind === kind) return wall;
  const Q = GALE.wall,
    g = new T.IcosahedronGeometry(1, 2),
    I = new T.InstancedMesh(g, ink({ c: new T.Color('#ffffff'), lo: 0.9, hi: 1, ink: 0.25, flat: 1 }), Q.n),
    inks = (GALE[kind].inks ?? [TINT.ground, TINT.dirt, TINT.rock]).map(c => new T.Color(c));
  for (let i = 0; i < Q.n; i++) {
    const up = (i % Q.rows) / Q.rows,
      r = lerp(...Q.size, 1 - up) * (0.8 + Math.random() * 0.5);
    lumps[i] = {
      s: ((i / Q.n) * 2 - 1) * Q.wide,
      y: up * Q.high * (0.75 + Math.random() * 0.5),
      b: R1() * 60 + up * 50,
      r,
      w: Math.random() * 6,
    };
    I.setColorAt(i, inks[min(2, ((1 - up) * 2 + Math.random()) | 0)]);
  }
  I.frustumCulled = false;
  I.small = true;
  I.visible = false;
  scene.add(I);
  return (wall = { I, kind });
};
// d: how far off it is, before it comes and behind you once it has gone
const stand = (d, way) => {
  const { I } = wall,
    x = -sin(way),
    z = -cos(way);
  I.visible = Math.abs(d) < GALE.from * 1.02;
  if (!I.visible) return;
  lumps.forEach((l, i) => {
    const off = d + l.b + sin(game.time * 0.5 + l.w) * 8 + (l.s * l.s) / 9000;
    at.position.set(game.pos.x + x * off + z * l.s, l.y, game.pos.z + z * off - x * l.s);
    at.rotation.set(0, l.w + game.time * 0.25, sin(game.time * 0.4 + l.w) * 0.2);
    const k = l.r * (1 + 0.12 * sin(game.time * 0.9 + l.w * 2));
    at.scale.set(k * 1.25, k, k);
    at.updateMatrix();
    I.setMatrixAt(i, at.matrix);
  });
  I.instanceMatrix.needsUpdate = true;
};

/* ---------- what it does ---------- */
// brighter than the land, because the smoke they colour is grey
const GRIT = [TINT.dirt, TINT.ground].map(c => new T.Color(c).multiplyScalar(1.9));
// what flies by while you are in it
const fly = (Q, dt, way) => {
  const x = sin(way),
    z = cos(way);
  for (let n = Q.fly * dt + Math.random(); n >= 1; n--) {
    const a = R1() * 55,
      b = 20 + Math.random() * 45,
      px = game.pos.x - x * b + z * a,
      pz = game.pos.z - z * b - x * a,
      q = emit(
        Q.wet ? spray : smoke,
        px,
        game.pos.y + Math.random() * 16,
        pz,
        6,
        0,
        Q.wet ? 0.35 : 1.1,
        1.1,
        Q.wet ? 0 : 1.2,
      );
    q.vx += x * Q.speed;
    q.vz += z * Q.speed;
    if (!Q.wet) q.c = GRIT[+(Math.random() < 0.5)];
  }
};
// and what the wind takes down, never too many
const snap = (Q, F) => {
  if (F.felled >= Q.most || !trees.length) return;
  for (let i = 0; i < 12; i++) {
    const t = trees[(dice() * trees.length) | 0],
      d = hypot(t.x - game.pos.x, t.z - game.pos.z);
    if (!t.h || t.down || d < 30 || d > 260) continue;
    fell(t, sin(F.way) + R1() * 0.4, cos(F.way) + R1() * 0.4);
    F.felled++;
    return;
  }
};
// metres a second squared for a missile, metres a second for somebody in the air, at this moment
const wind = V(0, 0, 0);
const gust = () => wind;

const stormStep = dt => {
  const F = sky.front;
  wind.set(0, 0, 0);
  if (!F || S.mode !== 'play') {
    if (wall) wall.I.visible = false;
    return;
  }
  const kind = stormy();
  if (!kind) return void (sky.front = null);
  const Q = GALE[kind];
  F.at ??= S.time + between(GALE.at);
  F.way ??= dice() * PI * 2;
  F.felled ??= 0;
  if (F.i == null) {
    if (S.time < F.at || S.dead) return;
    Object.assign(F, { i: -1, t: 0 });
    raise(kind);
    // the way it blows is not the way it comes from
    const from = WAYS[Math.round((-F.way / (PI / 4) + 16) % 8) % 8];
    note(`${Q.n} coming in from the ${from}`);
    say('ctl', Q.says, 3, 'storm', 60);
  }
  F.t += dt;
  if (F.i < 0) {
    const d = GALE.from * (1 - F.t / GALE.comes);
    stand(d, F.way);
    if (d > GALE.edge) return;
    Object.assign(F, { i: 0, t: 0 });
    note(Q.here);
  }
  const P = Q.runs[F.i];
  if (!P) {
    // gone, and its back is seen for a while
    const d = F.t * (GALE.from / GALE.goes);
    if (d > GALE.from) return void (sky.front = null);
    return stand(-d, F.way);
  }
  // the last of the wall goes over your head
  stand(GALE.edge - F.t * (GALE.from / GALE.comes), F.way);
  if (GALE.edge - F.t * (GALE.from / GALE.comes) < 0) wall.I.visible = false;
  sky.over = P.sky;
  if (P.calm && !F.told) {
    F.told = true;
    note(P.calm);
    say('ctl', P.says, 3, 'eye', 60);
  }
  if (P.blows) {
    // it comes in gusts, and swings a little
    const k = P.blows * (0.7 + 0.3 * sin(game.time * 1.1) + 0.3 * sin(game.time * 2.7 + 1)),
      w = F.way + 0.35 * sin(game.time * 0.5) + (P.turned ? PI : 0);
    wind.set(sin(w) * k, 0, cos(w) * k);
    fly(Q, dt, w);
    if (Q.most && dice() < dt * Q.snaps) snap(Q, F);
  }
  if (F.t > P.secs) {
    F.i++;
    F.t = 0;
    if (Q.runs[F.i]) return;
    sky.over = null;
    sky.kind = 'clear';
    note(Q.over);
  }
};

export { gust, stormStep };
