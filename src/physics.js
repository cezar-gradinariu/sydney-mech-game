// Rapier: breaking towers and tumbling wreckage. Optional; loads after the game starts.
import * as T from 'three';
import { CDN, J1 as R1, V, clamp, tmp } from './core.js';
import { MAP } from './maps.js';
import { game, mechs, note, ours } from './state.js';
import { MASONRY, RUBBLE } from './balance.js';
import { G, drowned } from './geography.js';
import { C, ink, scene } from './ink.js';
import { solids } from './geometry.js';
import { ROOF, TOWER, WALL, houses, towerCol, towers } from './city.js';
import { near, terrain } from './collision.js';
import { chip, emit, smoke, splash } from './effects.js';
import { hitSolid } from './demolition.js';
import { bake, unbake } from './litter.js';
import { shell, slab } from './shards.js';
import { snd } from './sound.js';
import { FL } from './mechs.js';
import { say } from './radio.js';
import { hurt } from './damage.js';

(async () => {
  let RP;
  try {
    RP = await import(CDN + '@dimforge/rapier3d-compat@0.19.3/rapier.mjs');
    RP = RP.default?.World ? RP.default : RP;
    const cw = console.warn;
    console.warn = (...a) =>
      /deprecated parameters for the initialization/.test(a[0]) || cw.apply(console, a);
    try {
      await RP.init();
    } finally {
      console.warn = cw;
    }
  } catch (e) {
    console.info('Physics unavailable, towers will sink instead', e);
    return;
  }
  const world = new RP.World({ x: 0, y: -19 * MAP.grav, z: 0 });
  world.timestep = 1 / 60;
  const small = matchMedia('(pointer:coarse)').matches,
    most = () => RUBBLE.most[small ? 'phone' : game.smooth ? 'fine' : 'rough'];
  // sea bed, streets and hills, as far out as anything stands that can fall
  {
    let [x0, x1, z0, z1] = [-1900, 1800, -1800, 1900];
    for (const { x, z } of solids) {
      x0 = Math.min(x0, x - 200);
      x1 = Math.max(x1, x + 200);
      z0 = Math.min(z0, z - 200);
      z1 = Math.max(z1, z + 200);
    }
    const w = x1 - x0,
      d = z1 - z0,
      n = Math.ceil(d / 21.8),
      m = Math.ceil(w / 21.8),
      h = new Float32Array((n + 1) * (m + 1));
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) h[i * (n + 1) + j] = terrain(x0 + (i / m) * w, z0 + (j / n) * d);
    world.createCollider(
      RP.ColliderDesc.heightfield(n, m, h, { x: w, y: 1, z: d })
        .setTranslation(x0 + w / 2, 0, z0 + d / 2)
        .setFriction(0.9),
    );
  }
  const G_FIX = 0x0001ffff,
    G_CH = 0x0002ffff,
    G_ME = 0x00040002;
  // break a few blocks once, then stretch the pieces to fit whatever falls
  const front = c => ink({ mode: 1, c, id: 0.7, lo: 0.2, hi: 0.66, ink: 0.42, flat: 1, local: 1 }),
    outM = front(C('#8d8577')),
    // the pieces of a tower match the tower
    fronts = new Map(TOWER.map(c => [c, front(c)])),
    inM = FL('#6b625a', 0.95, 0.4, 0.8, 0.45),
    hoM = ink({ c: WALL[1], id: 0.6, lo: 0.3, hi: 0.8, ink: 0.3, flat: 1 }),
    hoP = ink({ c: ROOF, id: 0.6, lo: 0.45, hi: 0.9, ink: 0.2, flat: 1 });
  // chance of a thud when a piece lands, so finer cuts aren't louder
  const kind = (o, f) => ({ ...o, pop: 8 / f.length, f }),
    hollow = o => kind(o, shell(o)),
    solid = o => kind(o, slab(o));
  // the same blocks cut twice: fine for most falls, rough when the device or the scene is already busy
  const cuts = {},
    kinds = {
      tallA: n => hollow({ w: 32, h: 130, d: 32, t: RUBBLE.wall, ...n.tall, seed: 3 }),
      tallB: n => hollow({ w: 32, h: 130, d: 32, t: RUBBLE.wall, ...n.tall, seed: 11 }),
      mid: n => hollow({ w: 32, h: 60, d: 32, t: RUBBLE.wall, ...n.mid, seed: 5 }),
      house: n => hollow({ w: 16, h: 10, d: 14, t: RUBBLE.thin, ...n.house, seed: 8 }),
      // the walls of a fort
      wall: n => solid({ w: 16, h: 10, d: 14, n: n.fort, seed: 8 }),
    };
  for (const k in kinds) cuts[k] = { rough: kinds[k](RUBBLE.rough) };
  // cutting takes a moment, so the fine set is made one block at a time once the game is running
  const sharpen = ks => {
    if (!ks.length) return;
    const k = ks[0],
      f = kinds[k](RUBBLE.fine);
    f.share = MASONRY.fine;
    cuts[k].fine = f;
    setTimeout(() => sharpen(ks.slice(1)), 120);
  };
  if (!small) setTimeout(() => sharpen(Object.keys(kinds)), 400);
  const pick = k =>
    cuts[k].fine && game.smooth && chunks.length < most() * 0.6 ? cuts[k].fine : cuts[k].rough;
  const chunks = [],
    fixed = new Map(),
    lims = [],
    q0 = new T.Quaternion(),
    e0 = new T.Euler();
  // neighbours become solid only when something is about to hit them
  const wake = (x, z, r) => {
    for (const s of solids) {
      if (
        fixed.has(s) ||
        s.dead ||
        s.kind === 'h' ||
        s.of ||
        s.y1 - s.y0 < 4 ||
        Math.hypot(s.x - x, s.z - z) > r + s.w
      )
        continue;
      const b = world.createCollider(
        RP.ColliderDesc.cuboid(s.w, (s.y1 - s.y0) / 2, s.d)
          .setTranslation(s.x, (s.y0 + s.y1) / 2, s.z)
          .setRotation(q0.setFromEuler(e0.set(0, Math.atan2(s.s, s.c), 0)))
          .setFriction(0.5)
          .setCollisionGroups(G_FIX),
      );
      fixed.set(s, b);
    }
  };
  /* ---------- rubble that has come to rest ---------- */
  // pieces that lie still are joined into a few large meshes, and keep a body that nothing moves: shots still stop at
  // them. They are there until the fight is over
  const bedded = [],
    waiting = [],
    piles = [];
  const freeze = c => {
    c.b.setBodyType(RP.RigidBodyType.Fixed, false);
    c.o.updateMatrixWorld(true);
    c.still = true;
    waiting.push(c);
  };
  const settle = () => {
    piles.push(...bake(waiting.map(c => c.o)));
    for (const c of waiting) {
      scene.remove(c.o);
      bedded.push(c.b);
    }
    waiting.length = 0;
  };
  const retire = c => {
    if (c.b) {
      world.removeRigidBody(c.b);
      c.b = null;
      c.sink = 0;
    }
  };
  const add = (tp, q, sx, sy, sz, pos, rot, vel, ang, mats) => {
    const v = q.v,
      pts = new Float32Array(v.length);
    for (let i = 0; i < v.length; i += 3) {
      pts[i] = v[i] * sx * 0.95;
      pts[i + 1] = v[i + 1] * sy * 0.95;
      pts[i + 2] = v[i + 2] * sz * 0.95;
    }
    const cd = RP.ColliderDesc.convexHull(pts);
    if (!cd) return null;
    const b = world.createRigidBody(
      RP.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y, pos.z)
        .setRotation(rot)
        .setLinvel(vel.x, vel.y, vel.z)
        .setAngvel(ang)
        .setLinearDamping(0.04)
        .setAngularDamping(0.25),
    );
    try {
      world.createCollider(cd.setFriction(0.75).setRestitution(0.08).setCollisionGroups(G_CH), b);
    } catch {
      // now and then a sliver is too thin to be a solid, and Rapier only says so here
      world.removeRigidBody(b);
      return null;
    }
    const o = new T.Mesh(q.g, mats);
    o.scale.set(sx, sy, sz);
    o.position.copy(pos);
    o.quaternion.copy(rot);
    scene.add(o);
    const bb = q.g.boundingBox,
      long = [(bb.max.x - bb.min.x) * sx, (bb.max.y - bb.min.y) * sy, (bb.max.z - bb.min.z) * sz].sort(
        (a, b) => b - a,
      ),
      r = Math.cbrt(long[0] * long[1] * long[2]) / 2;
    const c = {
      o,
      b,
      r,
      // half as wide as its flat side: a thin piece hits as broadly as a thick one
      broad: Math.sqrt(long[0] * long[1]) / 2,
      t: 0,
      hit: new Set(),
      pv: 0,
      wet: false,
      pop: tp.pop,
      share: tp.share ?? MASONRY.rough,
      q,
    };
    chunks.push(c);
    if (chunks.length > most()) {
      // too many moving at once: the slowest is laid to rest where it is, or sinks if it is still in the air
      const old = chunks.reduce((a, k) => (k.b && !k.still && k.t > 1 && (!a || k.pv < a.pv) ? k : a), null);
      if (old) old.pv < 1.5 ? (old.rest = true) : chunks.length > most() * 1.5 && retire(old);
    }
    return c;
  };
  const p1 = V(0, 0, 0),
    v1 = V(0, 0, 0),
    ax = V(0, 0, 0),
    up = V(0, 1, 0);
  const shatter = (s, dir) => {
    const e = s.box || towers[s.ref],
      hh = e[4],
      base = e[1] - hh / 2,
      tp = pick(s.box ? 'wall' : hh > 78 ? (s.ref % 2 ? 'tallB' : 'tallA') : 'mid');
    // a fort's wall is cut along x: one that runs along z is turned
    const turn = !!s.box && e[3] < e[5];
    q0.setFromAxisAngle(up, (e[6] || 0) + (turn ? Math.PI / 2 : 0));
    const rot = q0.clone();
    dir = dir ? dir.clone() : V(R1(), 0, R1());
    dir.y = 0;
    if (dir.lengthSq() < 0.01) dir.set(1, 0, 0);
    dir.normalize();
    ax.crossVectors(up, dir);
    const om = 0.2 + Math.random() * 0.16;
    fixed.has(s) && (world.removeCollider(fixed.get(s), false), fixed.delete(s));
    wake(s.x, s.z, 60 + hh * 0.75);
    for (const q of tp.f) {
      const sx = e[turn ? 5 : 3] / tp.w,
        sy = hh / tp.h,
        sz = e[turn ? 3 : 5] / tp.d;
      p1.set(q.p.x * sx, q.p.y * sy, q.p.z * sz);
      const ry = p1.y + hh / 2;
      if (!s.box && ry < Math.max(9, hh * 0.1)) {
        continue;
      }
      p1.applyQuaternion(rot).add(v1.set(e[0], e[1], e[2]));
      const k = om * ry * 0.55 + 3;
      add(
        tp,
        q,
        sx,
        sy,
        sz,
        p1,
        rot,
        { x: dir.x * k + R1() * 3, y: -Math.random() * 5, z: dir.z * k + R1() * 3 },
        { x: ax.x * om + R1() * 0.2, y: R1() * 0.2, z: ax.z * om + R1() * 0.2 },
        [s.box ? outM : fronts.get(towerCol(s.ref)), inM],
      );
    }
    return base;
  };
  // a big thin piece snaps when it lands hard
  const snap = (c, v) => {
    if (!game.smooth || !c.q.kids?.length || c.broad < RUBBLE.snap || chunks.length > most() * 0.6)
      return false;
    const { scale: k, quaternion, position, material } = c.o,
      rot = quaternion.clone();
    for (const q of c.q.kids) {
      p1.copy(q.p).multiply(k).applyQuaternion(rot).add(position);
      const kid = add(
        { pop: 0, share: 0 },
        q,
        k.x,
        k.y,
        k.z,
        p1,
        rot,
        { x: v.x * 0.6 + R1() * 3, y: Math.abs(v.y) * 0.25 + Math.random() * 3, z: v.z * 0.6 + R1() * 3 },
        { x: R1() * 1.5, y: R1() * 1.5, z: R1() * 1.5 },
        material,
      );
      // too light to hurt anybody
      if (kid) kid.small = true;
    }
    world.removeRigidBody(c.b);
    c.b = null;
    scene.remove(c.o);
    return true;
  };
  const home = (s, from) => {
    if (chunks.length > most() * 0.85 || Math.hypot(s.x - game.pos.x, s.z - game.pos.z) > 260) return;
    const e = houses[s.ref],
      tp = pick('house');
    q0.setFromAxisAngle(up, e[6] || 0);
    const rot = q0.clone();
    for (const q of tp.f) {
      const sx = e[3] / tp.w,
        sy = (e[4] * 1.3) / tp.h,
        sz = e[5] / tp.d;
      p1.set(q.p.x * sx, q.p.y * sy, q.p.z * sz)
        .applyQuaternion(rot)
        .add(v1.set(e[0], e[1] + e[4] * 0.65 + 0.6, e[2]));
      const dx = p1.x - from.x,
        dz = p1.z - from.z,
        l = Math.hypot(dx, dz) || 1;
      const c = add(
        tp,
        q,
        sx,
        sy,
        sz,
        p1,
        rot,
        { x: (dx / l) * 11 + R1() * 4, y: 5 + Math.random() * 7, z: (dz / l) * 11 + R1() * 4 },
        { x: R1() * 2, y: R1() * 2, z: R1() * 2 },
        [q.flat ? hoP : hoM, inM],
      );
      if (c) c.small = true;
    }
  };
  // torn-off limbs
  const limb = (g, v, sc) => {
    const b = world.createRigidBody(
      RP.RigidBodyDesc.dynamic()
        .setTranslation(g.position.x, g.position.y, g.position.z)
        .setRotation(g.quaternion)
        .setLinvel(v.x, v.y, v.z)
        .setAngvel({ x: R1() * 4, y: R1() * 4, z: R1() * 4 })
        .setAngularDamping(0.4),
    );
    world.createCollider(
      RP.ColliderDesc.cuboid(1 * sc, 1.6 * sc, 2.4 * sc)
        .setTranslation(0, -1.3 * sc, -1 * sc)
        .setFriction(0.8)
        .setRestitution(0.2)
        .setCollisionGroups(G_CH),
      b,
    );
    wake(g.position.x, g.position.z, 60);
    lims.push({ g, b, t: 0 });
  };
  const kick = (p, r, k) => {
    for (const c of chunks) {
      if (!c.b) continue;
      const t = c.b.translation(),
        dx = t.x - p.x,
        dy = t.y - p.y,
        dz = t.z - p.z,
        d = Math.hypot(dx, dy, dz),
        R = r + c.r;
      if (d > R) continue;
      const f = (k * (1 - d / R) * Math.min(1.6, 5 / c.r)) / (d || 1),
        v = c.b.linvel();
      c.b.setLinvel(
        {
          x: v.x + dx * f,
          y: v.y + Math.abs(dy) * f * 0.5 + k * 0.25 * Math.min(1, 4 / c.r),
          z: v.z + dz * f,
        },
        true,
      );
    }
  };
  const rr = new RP.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  const shot = (o, d, len, push) => {
    if (!chunks.length && !bedded.length) return null;
    rr.origin = o;
    rr.dir = d;
    const h = world.castRay(rr, len, true, undefined, 0xffff0002);
    if (!h) return null;
    const b = h.collider.parent();
    if (b?.isDynamic() && push) {
      const v = b.linvel(),
        k = push / Math.max(2, Math.cbrt(b.mass()));
      b.setLinvel({ x: v.x + d.x * k, y: v.y + d.y * k + k * 0.2, z: v.z + d.z * k }, true);
    }
    return h.timeOfImpact ?? h.toi;
  };
  let acc = 0;
  const step = dt => {
    if (chunks.some(c => c.b) || lims.some(l => l.b)) {
      for (const m of mechs) {
        if (!m.alive || m.gone) {
          if (m.kb) {
            world.removeRigidBody(m.kb);
            m.kb = null;
          }
          continue;
        }
        if (!m.kb) {
          m.kb = world.createRigidBody(
            RP.RigidBodyDesc.kinematicPositionBased().setTranslation(m.p.x, m.p.y + 7 * m.K.sc, m.p.z),
          );
          world.createCollider(
            RP.ColliderDesc.capsule(3.4 * m.K.sc, 3.5 * m.K.sc).setCollisionGroups(G_ME),
            m.kb,
          );
        }
        const t = m.kb.translation(),
          far = Math.hypot(t.x - m.p.x, t.z - m.p.z) > 8;
        m.kb[far ? 'setTranslation' : 'setNextKinematicTranslation'](
          { x: m.p.x, y: m.p.y + 7 * m.K.sc, z: m.p.z },
          true,
        );
      }
      acc = Math.min(acc + dt, 0.05);
      while (acc >= 1 / 60) {
        world.step();
        acc -= 1 / 60;
      }
    }
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i];
      c.t += dt;
      if (!c.b) {
        c.sink += dt;
        c.o.position.y -= dt * (2 + c.r * 0.35);
        if (c.sink > 6) {
          scene.remove(c.o);
          chunks.splice(i, 1);
        }
        continue;
      }
      const t = c.b.translation(),
        r = c.b.rotation(),
        v = c.b.linvel(),
        sp = Math.hypot(v.x, v.y, v.z);
      c.o.position.set(t.x, t.y, t.z);
      c.o.quaternion.set(r.x, r.y, r.z, r.w);
      if (t.y < -40) {
        retire(c);
        continue;
      }
      // it has had its time to tumble, and stays where it came to rest
      if (c.rest || (c.t > (c.small ? 5 : 8) && (sp < 0.4 || c.b.isSleeping())) || c.t > 40) {
        freeze(c);
        chunks.splice(i, 1);
        continue;
      }
      if (t.y - G.sea < c.r * 0.5 && !c.wet && drowned(t.x, t.z)) {
        c.wet = true;
        splash(t.x, t.z, Math.min(5, c.r * 0.6));
        c.b.setLinearDamping(1.4);
      }
      // landing: dust, thud, tremor
      const dv = c.pv - sp;
      if (dv > 7 && c.t > 0.15) {
        const n = Math.min(4, (1 + c.r * 0.3) | 0);
        for (let k = 0; k < n; k++)
          emit(smoke, t.x + R1() * c.r, t.y - c.r * 0.6, t.z + R1() * c.r, 7, 2, c.r * 0.28, 1.7, 2.4);
        if (!c.small) {
          const d = Math.hypot(t.x - game.pos.x, t.z - game.pos.z);
          game.shake = Math.max(game.shake, Math.min(0.6, dv * 0.02) * Math.exp(-d / 130));
          if (Math.random() < c.pop) snd.pop({ x: t.x, z: t.z });
        }
        if (snap(c, v)) {
          chunks.splice(chunks.indexOf(c), 1);
          continue;
        }
      }
      c.pv = sp;
      if (sp > 8 && !c.small) {
        // falling masonry hurts machines and other towers
        for (const m of mechs) {
          if (!m.alive || c.hit.has(m)) continue;
          const y = t.y - (m.p.y + 8 * m.K.sc);
          if (
            Math.hypot(t.x - m.p.x, t.z - m.p.z) < c.broad * 0.9 + 2.5 * m.K.sc &&
            Math.abs(y) < c.broad + 6 * m.K.sc
          ) {
            c.hit.add(m);
            hurt(
              m,
              m.hs[(Math.random() * m.hs.length) | 0].sec,
              clamp(c.broad * sp * MASONRY.dmg, MASONRY.min, MASONRY.max) *
                c.share *
                (m === game.me ? MASONRY.mine : 1),
              null,
              false,
              'wall',
            );
            chip(tmp.set(t.x, t.y, t.z));
            m.v *= 0.4;
            if (!ours(m)) say('ctl', 'Ha! You dropped a building on it!', 2, 'drop', 30);
            if (m === game.me || (!m.ally && m.alive))
              note(m === game.me ? 'Falling masonry' : 'Masonry hit: ' + m.K.name);
          }
        }
        if (sp > 13)
          for (const s of near(t.x, t.z)) {
            if (s.kind === 'r' || s.dead || c.hit.has(s) || (!s.ref && s.ref !== 0) || t.y - c.broad > s.y1)
              continue;
            const dx = t.x - s.x,
              dz = t.z - s.z;
            if (
              Math.abs(dx * s.c - dz * s.s) < s.w + c.broad &&
              Math.abs(dx * s.s + dz * s.c) < s.d + c.broad
            ) {
              c.hit.add(s);
              p1.set(v.x, 0, v.z);
              hitSolid(s, c.broad * sp * MASONRY.tower * c.share, p1);
            }
          }
      }
    }
    // a pile at a time, so that there are few meshes
    if (waiting.length > 90 || (waiting.length && !chunks.length)) settle();
    for (let i = lims.length - 1; i >= 0; i--) {
      const l = lims[i];
      l.t += dt;
      if (l.b) {
        const t = l.b.translation(),
          r = l.b.rotation();
        l.g.position.set(t.x, t.y, t.z);
        l.g.quaternion.set(r.x, r.y, r.z, r.w);
      }
      if (l.g.parent !== scene) {
        if (l.b) world.removeRigidBody(l.b);
        lims.splice(i, 1);
      } else if (l.b && (l.t > 30 || (l.t > 6 && l.b.isSleeping()))) {
        // it lies where it fell
        world.removeRigidBody(l.b);
        l.b = null;
      }
    }
  };
  const drop = s => {
    if (fixed.has(s)) {
      world.removeCollider(fixed.get(s), false);
      fixed.delete(s);
    }
  };
  const clear = () => {
    for (const c of chunks) {
      if (c.b) world.removeRigidBody(c.b);
      scene.remove(c.o);
    }
    chunks.length = 0;
    for (const c of waiting) {
      world.removeRigidBody(c.b);
      scene.remove(c.o);
    }
    waiting.length = 0;
    for (const b of bedded) world.removeRigidBody(b);
    unbake(piles);
    bedded.length = 0;
    for (const l of lims) {
      if (l.b) world.removeRigidBody(l.b);
      if (l.g.parent === scene) scene.remove(l.g);
    }
    lims.length = 0;
  };
  {
    const g = cuts.house.rough.f[0].g,
      w = new T.Mesh(g, [outM, inM]),
      w2 = new T.Mesh(g, [hoM, hoP]);
    for (const o of [w, w2]) {
      o.position.y = -300;
      o.frustumCulled = false;
      scene.add(o);
    }
    setTimeout(() => scene.remove(w, w2), 3000);
  }
  game.physics = {
    bedded,
    waiting,
    piles,
    cuts,
    shatter,
    home,
    limb,
    kick,
    shot,
    step,
    drop,
    clear,
    chunks,
    lims,
    world,
    fixed,
  };
})();
