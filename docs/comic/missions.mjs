// The scene that opens each page of talk in the campaign, posed in the game itself: every mission in its own place, weather
// and hour. node docs/comic/missions.mjs [mission ...]     then docs/comic/missions.py makes assets/comic
// go: your mech and what lies ahead. foes: whoever is coming, against the sun. won, lost: afterwards
import fs from 'node:fs';
import { start } from './tallwood/open.mjs';
import { player } from '../../tools/player.mjs';

const O = new URL('../../tests/shots/scenes/', import.meta.url).pathname,
  { open, stop } = await start(),
  only = process.argv.slice(2),
  // the campaign so far, for the missions that go another way because of it
  FLAGS = { menindeeKept: 1, bedWon: 1, elevenWon: 1, lenCame: 1, menindeeMet: 1 },
  J = JSON.parse(fs.readFileSync(new URL('missions.json', import.meta.url)));
fs.mkdirSync(O, { recursive: true });

const pose = () => {
  const g = __g,
    all = () => g.mechs.filter(m => m !== g.me && !m.ally && !m.ship && m.alive),
    // those that walk, before turrets, trucks, lamps and the like
    foes = () => all().filter(m => g.KIND[m.kind] || m.boss),
    steps = (n, dt = 1 / 30) => {
      for (let i = 0; i < n; i++) g.step(dt);
    },
    put = (m, x, z, a) => {
      m.p.set(x, g.terrain(x, z) + 1, z);
      m.yaw = m.ly = a;
      m.v = 0;
    };
  // somewhere with nothing in the way for 80 m, looking d. mid: near where
  const spot = (mid, d, far = 420, len = 80) => {
    const n = [-d[1], d[0]],
      T = [
        ...g.trees.map(t => [t.x ?? t[0], t.z ?? t[1], 3]),
        ...g.solids.map(s => [s.x, s.z, s.r ?? Math.max(s.w ?? 6, s.d ?? 6) / 2]),
      ].filter(t => isFinite(t[0]) && isFinite(t[2]));
    let best = null;
    for (let x = mid[0] - far; x < mid[0] + far; x += 14)
      for (let z = mid[1] - far; z < mid[1] + far; z += 14) {
        const y0 = g.terrain(x, z);
        if (y0 < 0.6 || (g.sd(x, z) < 12 && g.MAP.id === 'sydney')) continue;
        let c = 30;
        for (const [a, b, r] of T) {
          const u = (a - x) * d[0] + (b - z) * d[1];
          if (u > -8 && u < len) c = Math.min(c, Math.abs((a - x) * n[0] + (b - z) * n[1]) - r - 3 - u * 0.3);
          if (c < 0) break;
        }
        if (c < 0) continue;
        let bad = 0;
        for (let u = 8; u <= len; u += 8) {
          const y = g.terrain(x + d[0] * u, z + d[1] * u);
          bad += Math.max(0, y - y0 - 2 - u * 0.03) * 2 + Math.max(0, y0 - y - 5) + (y < 0 ? 4 : 0);
        }
        const q = c * 0.2 - bad - Math.hypot(x - mid[0], z - mid[1]) * 0.004;
        if (!best || q > best.q) best = { q, x, z };
      }
    return best;
  };
  // where you are being led to: a point, a list, or something that stands there
  const goal = () => {
    const q = g.mission().goal?.(),
      l = q && [q, q.p, q.at, { x: q[0], z: q[2] ?? q[1] }].find(o => o && isFinite(o.x) && isFinite(o.z));
    return l && { x: l.x, z: l.z };
  };
  const look = (a, b, fov) => {
    g.cam.fov = fov;
    g.cam.updateProjectionMatrix();
    g.cam.position.set(...a);
    g.cam.lookAt(...b);
    g.cam.updateMatrixWorld();
    g.draw();
  };
  const show = on => {
    g.me.root.visible = on;
    if (g.me.disc) g.me.disc.visible = on;
  };
  Object.assign(window, { P: { goal, all, foes, steps, put, spot, look, show } });
};
const setUp = ({ id, wait, sky, flags }) => {
  const g = __g;
  playGame({
    kind: 'frilled',
    squad: 0,
    mission: `c:${id}`,
    hand: 0.4,
    level: 'normal',
    safe: true,
    flags,
    watch: () => g.S.time > 1,
  });
  if (sky) [g.WANT.weather, g.WANT.time] = sky;
  g.turn(true);
  g.settle();
  const at = g.me.p.toArray(),
    n = () => P.foes().length;
  let there = at;
  for (let i = 0; i < (wait ?? 40) * 30 && n() < 2 && !P.foes().some(m => m.boss); i++) {
    g.step(1 / 30);
    // nobody shows up until you are where you were sent
    const q = P.goal();
    if (i > 90 && !n() && q) there = [q.x, 0, q.z];
    g.me.p.set(there[0], Math.max(g.terrain(there[0], there[2]), g.me.p.y), there[2]);
  }
  g.me.p.set(at[0], at[1], at[2]);
  const q = P.goal();
  return {
    map: g.MAP.id,
    start: at.map(Math.round),
    goal: q && [q.x, q.z].map(Math.round),
    foes: P.foes().map(m => [m.kind, ...m.p.toArray().map(Math.round), m.boss ? 1 : 0]),
  };
};
const take = async ({ pic, view, opt = {} }) => {
  const g = __g,
    { U } = await import('/src/ink.js'),
    T = await import('three'),
    s = U.uSun.value,
    l = Math.hypot(s.x, s.z) || 1,
    sun = [s.x / l, s.z / l],
    size = m => new T.Box3().setFromObject(m.root).getSize(new T.Vector3()).y,
    boss = P.foes().find(m => m.boss);
  if (opt.empty) for (const m of P.all()) m.root.visible = false;
  if (view?.from) {
    P.show(!!view.me);
    if (view.me) {
      P.put(g.me, view.me[0], view.me[1], view.me[2]);
      g.aim.y = view.me[2];
      __g.S.cock = false;
      P.steps(3, 1 / 60);
    }
    if (view.steps) P.steps(view.steps);
    // along the river, when they give no third number
    const X = ([a, b, c = g.river.mid(a)]) => [a, Math.max(0, g.terrain(a, c)) + b, c];
    P.look(X(view.from), X(view.to), view.fov ?? 40);
    return 'view';
  }
  if (boss) {
    const h = Math.max(12, Math.min(60, size(boss))),
      p = boss.p,
      turn = { go: 0.9, foes: 0, won: 0.5, lost: -0.4 }[pic] + (opt.round ?? 0),
      far = { go: 5, foes: 3, won: 3.2, lost: 2 }[pic] * h;
    P.show(false);
    if (pic === 'won') {
      for (const q of boss.hs) g.hurt(boss, q.sec, 1e6);
      g.hurt(boss, 'CT', 1e6);
      P.steps(420);
    }
    const c = Math.cos(turn),
      e = Math.sin(turn),
      d = [sun[0] * c - sun[1] * e, sun[0] * e + sun[1] * c],
      x = p.x - d[0] * far,
      z = p.z - d[1] * far,
      y = Math.max(g.terrain(x, z), 0) + 4;
    P.look([x, y, z], [p.x, Math.max(p.y + h * 0.45, y), p.z], 40);
    return ['boss', boss.kind, Math.round(h)];
  }
  // no airship over it, and no flag and ring where you are to go
  const ship = (await import('/src/airship.js')).airship()?.at;
  for (const o of g.scene.children) {
    if (o.position === ship) o.visible = false;
    let ring = false;
    o.traverse(q => (ring ||= q.geometry?.type === 'RingGeometry'));
    if (ring) o.visible = false;
  }
  const goal = P.goal(),
    mid = [g.me.p.x, g.me.p.z];
  if (pic === 'go') {
    const f = P.foes()[0]?.p,
      to = goal ?? f ?? { x: mid[0] + 1, z: mid[1] },
      a = Math.atan2(-(to.x - mid[0]), -(to.z - mid[1])),
      d = [-Math.sin(a), -Math.cos(a)],
      o = P.spot(mid, d, 160, 60) ?? { x: mid[0], z: mid[1] },
      n = [-d[1], d[0]];
    P.show(true);
    P.put(g.me, o.x + d[0] * 20 + n[0] * 8, o.z + d[1] * 20 + n[1] * 8, a);
    g.aim.y = a;
    __g.S.cock = false;
    P.steps(3, 1 / 60);
    P.look(
      [o.x, g.terrain(o.x, o.z) + 5, o.z],
      [o.x + d[0] * 40, g.terrain(o.x, o.z) + 9, o.z + d[1] * 40],
      44,
    );
    return 'go';
  }
  if (pic === 'there') {
    // whatever this one is about, from where there is least in the way, and best against the sun
    const o = opt.vats
        ? (v => v.p ?? v)(g.jungle.vats[0] ?? {})
        : opt.kind
          ? P.all().find(m => m.kind === opt.kind).p
          : (goal ?? P.foes()[0].p),
      R = opt.far ?? 62,
      up = opt.up ?? 5,
      y0 = Math.max(0, g.terrain(o.x, o.z)),
      L = [
        ...g.trees.map(t => [t.x ?? t[0], t.z ?? t[1], 3]),
        ...g.solids.map(q => [q.x, q.z, q.r ?? Math.max(q.w ?? 6, q.d ?? 6) / 2]),
      ].filter(t => isFinite(t[0]) && isFinite(t[2]));
    let best = null;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2,
        d = [Math.cos(a), Math.sin(a)],
        x = o.x - d[0] * R,
        z = o.z - d[1] * R,
        y = Math.max(0, g.terrain(x, z)) + up;
      let q = opt.sun === 0 ? 0 : (d[0] * sun[0] + d[1] * sun[1]) * 6 * (opt.sun ?? 1);
      for (const [tx, tz, r] of L) {
        const u = (tx - x) * d[0] + (tz - z) * d[1],
          v = Math.abs((tz - z) * d[0] - (tx - x) * d[1]);
        if (u > -r - 4 && u < R - 14 && v < r + 2 + u * 0.35) q -= u < 25 ? 12 : 5;
      }
      for (let u = 6; u < R; u += 6) q -= Math.max(0, g.terrain(x + d[0] * u, z + d[1] * u) - (y - 1.5)) * 3;
      q -= Math.max(0, y - up - y0 - 8) * 0.4;
      if (!best || q > best.q) best = { q, p: [x, y, z] };
    }
    P.show(false);
    P.steps(2, 1 / 60);
    P.look(best.p, [o.x, y0 + (opt.at ?? 7), o.z], opt.fov ?? 42);
    return ['there', +best.q.toFixed(1), Math.round(o.x), Math.round(o.z)];
  }
  const t = { foes: 0, won: 1.1, lost: -1 }[pic],
    d = [sun[0] * Math.cos(t) - sun[1] * Math.sin(t), sun[0] * Math.sin(t) + sun[1] * Math.cos(t)],
    n = [-d[1], d[0]],
    o = P.spot(mid, d);
  if (!o) return 'no spot';
  const at = (u, v) => [o.x + d[0] * u + n[0] * v, o.z + d[1] * u + n[1] * v],
    here = Math.atan2(d[0], d[1]),
    f = P.foes();
  for (const m of f.slice(3)) P.put(m, o.x - d[0] * 400, o.z - d[1] * 400, 0);
  const eye = up => [o.x, g.terrain(o.x, o.z) + up, o.z];
  if (pic === 'foes') {
    P.show(false);
    f.slice(0, 3).forEach((m, i) =>
      P.put(m, ...at([36, 46, 60][i], [-9, 10, -24][i]), here + [0.2, -0.15, 0][i]),
    );
    P.steps(4, 1 / 60);
    P.look(eye(2.6), [...at(40, 0)].toSpliced(1, 0, g.terrain(...at(40, 0)) + 9), 42);
  } else if (pic === 'won') {
    P.put(f[0], ...at(44, -13), here);
    P.steps(2);
    g.hurt(f[0], 'CT', 1e6);
    P.steps(230);
    P.show(true);
    P.put(g.me, ...at(30, 9), here + 0.7);
    g.aim.y = here + 0.7;
    __g.S.cock = false;
    P.steps(3, 1 / 60);
    P.look(eye(4), [...at(36, 0)].toSpliced(1, 0, g.terrain(...at(36, 0)) + 8), 42);
  } else {
    // one of theirs lies there too, and the rest have come to look at you
    if (f[2]) {
      P.put(f[2], ...at(56, 16), here);
      P.steps(2);
      g.hurt(f[2], 'CT', 1e6);
      P.steps(230);
    }
    f.slice(0, 2).forEach((m, i) => P.put(m, ...at([44, 58][i], [2, -16][i]), here + [0.1, 0.3][i]));
    P.show(true);
    P.put(g.me, ...at(25, -8), here + 0.5);
    g.aim.y = here + 0.5;
    g.aim.p = -0.5;
    __g.S.cock = false;
    for (const q of ['LA', 'RT']) {
      g.me.hp[q] = 1;
      g.hurt(g.me, q, 1e6);
    }
    P.steps(50);
    P.put(g.me, ...at(25, -8), here + 0.5);
    f.slice(0, 2).forEach((m, i) => P.put(m, ...at([44, 58][i], [2, -16][i]), here + [0.1, 0.3][i]));
    P.steps(2, 1 / 60);
    P.look(eye(2.4), [...at(36, 0)].toSpliced(1, 0, g.terrain(...at(36, 0)) + 9), 42);
  }
  return [pic, f.map(m => m.kind).join(), Math.round(o.x), Math.round(o.z), +o.q.toFixed(1)];
};
const list = Object.entries(J).filter(([k]) => !only.length || only.includes(k));
const work = async () => {
  while (list.length) {
    const [id, j] = list.shift();
    try {
      // each from the beginning, so that no wreck is in the next one
      const page = await open(j.place, { size: [1600, 640] });
      await page.evaluate(player);
      await page.evaluate(pose);
      await page.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}' });
      for (const [pic, view] of Object.entries(j.pics)) {
        const r = await page.evaluate(setUp, {
          id: j.mission ?? id,
          wait: view.wait ?? j.wait,
          sky: view.sky ?? j.sky,
          flags: j.flags ?? FLAGS,
        });
        const t = await page.evaluate(take, { pic: view.as ?? pic, view, opt: view === 1 ? {} : view });
        await page.screenshot({ path: `${O}${id}-${pic}.png` });
        console.log(id, pic, JSON.stringify(t), pic === Object.keys(j.pics)[0] ? JSON.stringify(r) : '');
      }
      await page.context().close();
    } catch (e) {
      console.log(id, 'FAILED', e.message.slice(0, 400));
    }
  }
};
await Promise.all([1, 2, 3].map(work));
await stop();
