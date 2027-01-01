// A mech in the bay goes through its paces: everything it can do in a fight, one move after the other or one again and again.
// It is posed as in a fight, by the same code, but it stays on the turntable, hits nobody and uses nothing up.
import { $, J1, V, clamp, lerp, mdev } from './core.js';
import { jets } from './kit.js';
import { FLAME, JET, MELEE, MENDER, PACES, HOMING, STORM, USUAL, WALK, WP } from './balance.js';
import { braced } from './claw.js';
import { O, beamI, emit, fire, mslI, puff, run, shotI, smoke, sparks, trail } from './effects.js';
import { cut, draw } from './grapple.js';
import { scene } from './ink.js';
import { heavyStep, kicked, launch, mouth, salvo, spin, tube } from './heavies.js';
import { lithoStep, spent, wind } from './litho.js';
import { fired, show, spineStep } from './spine.js';
import { pose } from './mechs.js';
import { model } from './model.js';
import { snd } from './sound.js';
import { game } from './state.js';
import { lens, loads } from './weapons.js';

const FAR = V(1e6, 0, 1e6),
  at = V(0, 0, 0),
  dir = V(0, 0, 0),
  // smoke, flames and shots belong to the fight, and are lent to the bay for as long as it lasts
  POOLS = [smoke, fire, sparks, trail],
  SHOTS = [shotI, beamI, mslI],
  LENT = [...POOLS, ...SHOTS];
const P = { on: false, all: true, i: 0, t: 0, m: null, list: [], fly: [] };

/* ---------- guns ---------- */
// beam: which one of a pulse laser
const shoot = (m, w, sl, beam = 0) => {
  const D = WP[w],
    like = D.of ?? w;
  (m.pods[sl] || m.arms[sl]).mz.getWorldPosition(at);
  dir.set(0, Math.sin(m.pitch), -Math.cos(m.pitch)).transformDirection(m.torso.matrixWorld).normalize();
  const one = D.gap && launch(m, w, sl);
  if (one) {
    at.copy(tube(m, w, sl, one.n));
    m.cd[sl] = one.wait;
  } else if (!beam) m.cd[sl] = loads(m, w, sl) - (D.charge ? spent(m, w, sl) : 0);
  if (like === 'mg') mouth(m, sl, null, at);
  if (D.ty === 'missile') salvo(m, sl, D.cnt);
  else if (D.ty !== 'claw') kicked(m, sl, beam);
  if (D.pulse) at.copy(lens(m, w, sl, beam));
  if (m.claw && sl === 'RA') braced(m, D);
  // wait: seconds until it leaves
  const fly = (I, v, l, wide, long, d = dir, wait = 0) =>
      P.fly.push({ I, p: at.clone(), d: d.clone(), v, l, wide, long, wait }),
    flash = (n, s, l) => {
      while (n--) emit(fire, at.x + dir.x, at.y + dir.y, at.z + dir.z, 3, 0, s, l, 3);
    };
  if (D.rail) {
    fly(shotI, D.v, 0.3, 0.6, 16);
    flash(6, 0.8, 0.16);
    snd.rail(m);
  } else if (like === 'rotary') {
    fly(shotI, D.v, 0.2, 0.24, 6);
    flash(1, 0.55, 0.06);
    snd.rotary(m);
  } else if (like === 'burst') {
    fly(shotI, D.v, 0.3, 0.55, 4);
    flash(5, 1, 0.13);
    for (let i = 0; i < 5; i++) emit(smoke, at.x + dir.x * i, at.y, at.z + dir.z * i, 5, 3, 0.9, 1, 2.4);
    snd.lob(m);
  } else if (like === 'mg') {
    fly(shotI, D.v, 0.2, 0.16, 4);
    flash(1, 0.5, 0.07);
    snd.mg(m);
  } else if (like === 'cannon') {
    fly(shotI, D.v, 0.3, 0.3, 7);
    flash(1, 1.1, 0.12);
    emit(smoke, at.x, at.y, at.z, 2, 2, 0.7, 0.7, 1.6);
    snd.gun(m);
  } else if (like === 'flak') {
    flash(9, 0.7, 0.13);
    for (let i = 0; i < 6; i++) emit(smoke, at.x + dir.x * i, at.y, at.z + dir.z * i, 6, 3, 0.9, 1.1, 2.6);
    snd.flak(m);
  } else if (one) {
    fly(mslI, PACES.missile, 0.6, 1, 1);
    flash(1, 0.8, 0.1);
    snd.rocket(m);
  } else if (D.ty === 'fire') {
    for (let u = 0.6; u < 13; u += FLAME.gap) puff(at.clone().addScaledVector(dir, u), dir, u);
    if (m.works[sl].fired % 3 === 1) snd.flame(m);
  } else if (D.ty === 'laser') {
    fly(beamI, 0, 0.26, 0.75 * (D.bw || 1), PACES.beam);
    D.pulse ? snd.pulse(m, D.min) : snd.zap(m);
  } else {
    emit(smoke, at.x, at.y, at.z, 3, 2, 0.8, 0.9, 1.8);
    if (D.ty === 'missile')
      for (let i = 0; i < D.cnt; i++) {
        const storm = like === 'swarm',
          d = storm ? V(0, 1, 0).addScaledVector(dir, STORM.lean) : dir.clone();
        d.x += J1() * 0.15;
        if (!storm) d.y += 0.25 + J1() * 0.1;
        mouth(m, sl, i, at);
        fly(mslI, PACES.missile, 0.6, 1, 1, d.normalize(), (storm ? STORM.open : 0) + i * HOMING.apart);
      }
    snd.whoosh(m);
  }
};
const flyStep = dt => {
  P.fly = P.fly.filter(s => (s.wait -= dt) > 0 || (s.l -= dt) > 0);
  for (const I of SHOTS) I.count = 0;
  for (const s of P.fly) {
    const { I } = s;
    if (s.wait > 0 || I.count >= I.instanceMatrix.count) continue;
    s.p.addScaledVector(s.d, s.v * dt);
    if (I === mslI) emit(trail, s.p.x, s.p.y, s.p.z, 1, 0.8, 0.5, 0.6, 1);
    O.up.set(0, 1, 0);
    O.position.copy(s.p);
    // a missile's nose is at the other end of it
    O.lookAt(at.copy(s.p).addScaledVector(s.d, I === mslI ? -1 : 1));
    // a beam reaches out from the gun
    if (I === beamI) O.position.addScaledVector(s.d, s.long / 2);
    O.scale.set(s.wide, s.wide, s.long);
    O.updateMatrix();
    I.setMatrixAt(I.count++, O.matrix);
  }
  for (const I of SHOTS) I.instanceMatrix.needsUpdate = true;
};
// the box opens, and its drones have a look round
const drones = (w, sls) => ({
  n: WP[w].n,
  long: PACES.ready + MENDER.open + MENDER.show + 5.5,
  after: (m, t, from) => {
    if (from > PACES.ready || t <= PACES.ready) return;
    for (const sl of sls) kicked(m, sl);
    snd.whoosh(m);
  },
});
// every gun of one sort, together
const firing = (w, sls) => {
  const D = WP[w],
    // seconds between two shots
    every = D.gap ?? D.cd,
    n = D.gap ? D.cnt : D.cd < 1 ? Math.ceil(PACES.burst / D.cd) : 1,
    // it has to spin up first
    ready = PACES.ready + (D.spin ?? 0),
    // and one with vents, or a shell to load, takes its time afterwards
    rest =
      D.gap || D.ty === 'missile'
        ? PACES.load
        : D.spin || D.rail || ['burst', 'cannon', 'mg', 'flak'].includes(D.of ?? w)
          ? PACES.cool
          : D.pulse
            ? D.cd + PACES.cool
            : D.ty === 'fire' || ['llaser', 'laser'].includes(D.of ?? w)
              ? PACES.fuel
              : PACES.rest;
  return {
    n: `Fire: ${D.min || D.pulse || D.ty === 'fire' ? D.n : D.n.toLowerCase()}`,
    long: ready + (n - 1) * every + (D.charge ? D.charge + PACES.cool : rest),
    start: m =>
      sls.forEach(sl => {
        m.cd[sl] = 0;
        if (D.gap) delete m.works?.[sl];
      }),
    step: (m, t) => {
      if (D.spin && t < ready + n * every) for (const sl of sls) spin(m, w, sl, true);
    },
    after: (m, t, from) => {
      if (D.charge) {
        for (const sl of sls) if (wind(m, w, sl, from === 0)) shoot(m, w, sl);
        return;
      }
      for (let i = 0; i < n; i++) {
        const due = ready + i * every;
        for (let b = 0; b < (D.pulse ? D.cnt : 1); b++) {
          const then = due + b * (D.pulse ?? 0);
          if (from <= then && t > then) for (const sl of sls) shoot(m, w, sl, b);
        }
      }
    },
  };
};

/* ---------- blows, and the hook ---------- */
const spoken = s => s.replace(/(?!^)[A-Z]/g, c => ' ' + c.toLowerCase());
const blow = (m, move) => {
  const { time } = model(m.kind).joints.claw.moves[move];
  return {
    n: spoken(move),
    long: time + PACES.rest,
    start: m => {
      m.blow = { move, t: 0, long: time };
      snd.swing(m);
    },
    step: (m, t) => {
      if (m.blow) m.blow.t = t;
      if (t >= time) m.blow = null;
    },
  };
};
// nobody is at the other end of it
const grapple = G => {
  const { out, haul } = PACES.hook,
    far = PACES.hook.far;
  return {
    n: spoken(G.move),
    long: G.at + out + haul + 0.3 + PACES.rest,
    start: m => {
      m.blow = { move: G.move, hook: true, t: 0 };
      m.hook = { G, state: 'wind', t: 0, shut: 0, from: far, best: far, p: V(0, 0, 0) };
      snd.swing(m);
    },
    step: (m, t) => {
      const H = m.hook;
      if (!H) return;
      const u = t - G.at;
      if (u > 0 && H.state === 'wind') snd.cable(m);
      H.state = u < 0 ? 'wind' : u < out ? 'out' : u < out + haul ? 'haul' : 'back';
      H.t = u < 0 ? t : u < out ? u : u - out;
      H.shut = u < out ? 0 : H.t * 8;
      H.best = lerp(far, MELEE.reach, clamp((u - out) / haul, 0, 1));
    },
    after: (m, t) => {
      const H = m.hook;
      if (!H || H.state === 'wind') return;
      const u = t - G.at,
        k = u < out ? u / out : 1 - clamp((u - out) / (haul + 0.3), 0, 1);
      if (u > out + haul + 0.3) {
        cut(m);
        return;
      }
      m.arms.LA.mz.getWorldPosition(H.p);
      dir.set(0, 0, -1).transformDirection(m.torso.matrixWorld);
      H.p.addScaledVector(dir, far * k);
      draw(m);
    },
  };
};

/* ---------- what a mech can do ---------- */
const jump = {
  n: 'Jump',
  long: PACES.jump.long,
  start: m => {
    m.air = true;
    m.vy = JET.kick;
    snd.jet(m);
  },
  step: (m, t, dt) => {
    if (!m.air) return;
    const jv = (m.K.jv || 1) * jets(m).lift;
    if (t < PACES.jump.burn) m.vy = Math.min(JET.top * jv, m.vy + JET.lift * jv * dt);
    else m.vy -= JET.fall * dt;
    m.p.y += m.vy * dt;
    if (m.p.y > 0 || m.vy > 0) return;
    m.land = clamp(-m.vy / 22, 0, 1);
    m.p.y = m.vy = 0;
    m.air = false;
    snd.step(m, 0);
  },
  after: (m, t) => {
    if (t > PACES.jump.burn) return;
    for (const s of [-1, 1]) {
      m.torso.localToWorld(at.set(s * 1.4, 0, 2.4));
      emit(fire, at.x, at.y, at.z, 3, -20, 1, 0.25, 2);
      emit(smoke, at.x, at.y, at.z, 3, -14, 1.1, 1, 2);
    }
  },
};
// down on its legs, a charge and a shot. And the sting, with nobody in its claws
const rail = {
    n: `Fire: ${WP.spine.n.toLowerCase()}`,
    long: WP.spine.charge + PACES.cool,
    start: m => (m.cd.CT = 0),
    step: (m, t) => (m.spine.want = t < WP.spine.charge + 1.2),
    after: (m, t, from) => {
      if (!wind(m, 'spine', 'CT', from === 0)) return;
      shoot(m, 'spine', 'CT');
      fired(m);
    },
  },
  stings = { n: WP.sting.n, long: 3.6, start: show };
const movesOf = m => {
  const { K } = m,
    l = [
      { n: 'Stand', long: 2 },
      { n: 'Walk', long: 4, go: 0.5 },
      { n: 'Full speed', long: 4, go: 1 },
      { n: 'Walk back', long: 3, go: -WALK.back },
      // one way, and back again
      { n: 'Turn', long: 4, step: (m, t) => (m.turning = t < 2 ? 1 : -1) },
      {
        n: 'Aim',
        long: 5,
        step: (m, t) => {
          m.want = Math.sin((t / 5) * Math.PI * 2) * PACES.twist;
          m.pitch = Math.max(0, Math.sin((t / 5) * Math.PI * 4)) * PACES.up;
        },
      },
      ...(jets(m).lift ? [jump] : []),
    ],
    guns = {};
  for (const sl of K.slots) if (m.sl[sl] !== 'none') (guns[m.sl[sl]] ??= []).push(sl);
  for (const w in guns) l.push((WP[w].uses ? drones : firing)(w, guns[w]));
  if (m.spine) l.push(rail, stings);
  const B = m.claw && MELEE[K.built?.LA];
  if (B) {
    for (const move of new Set([...B.blows, ...(B.leap ? [B.leap] : [])].map(b => b.move)))
      l.push(blow(m, move));
    if (B.grab) l.push(grapple(B.grab));
  }
  return l;
};

/* ---------- the show ---------- */
const paint = () =>
  [...$('moves').children].forEach((b, i) => {
    b.setAttribute('aria-pressed', P.all ? i === 0 : i === P.i + 1);
    b.classList.toggle('now', i === P.i + 1);
  });
const start = i => {
  const m = P.m;
  if (m.hook) cut(m);
  m.blow = null;
  m.want = m.pitch = m.turning = m.p.y = m.vy = 0;
  m.air = false;
  if (m.spine) Object.assign(m.spine, { want: false, does: null });
  Object.assign(P, { i, t: 0, now: P.list[i], fresh: true });
  paint();
};
const button = (n, f) => {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = f;
  return b;
};
// another mech, or the same one with another gun
const meet = m => {
  P.m = m;
  m.show = true;
  P.fly.length = 0;
  P.list = movesOf(m);
  $('moves').replaceChildren(
    button('All in turn', () => {
      P.all = true;
      start(0);
    }),
    ...P.list.map(({ n }, i) =>
      button(n, () => {
        P.all = false;
        start(i);
      }),
    ),
  );
  start(Math.max(0, P.all ? 0 : P.list.findIndex(l => l.n === P.now?.n)));
};
const lend = to => {
  for (const I of POOLS) for (const q of I.p) q.l = 0;
  for (const I of LENT) {
    I.count = 0;
    to.add(I);
  }
  P.fly.length = 0;
};
const paces = (on, room) => {
  if (on === P.on) return;
  // whoever asked for less movement picks a move instead
  Object.assign(P, { on, all: !mdev, m: null, now: null });
  $('moves').hidden = !on;
  lend(on ? room : scene);
};
// `yaw`: how far the turntable has turned. hushed: nobody hears it
const paceStep = (m, dt, yaw, hushed) => {
  if (P.m !== m) meet(m);
  const { x } = m.root.position,
    heard = game.pos,
    K = m.K;
  // you hear it from where you stand, wherever the fight was
  game.pos = hushed ? FAR : m.p;
  let from = P.t;
  if (P.fresh) {
    P.fresh = false;
    from = 0;
    P.now.start?.(m);
  }
  P.t += dt;
  for (const k in m.cd) m.cd[k] -= dt;
  const { go = 0, step, after, long } = P.now;
  m.v = lerp(m.v, go * K.spd, 1 - Math.exp(-dt * (K.acc || USUAL.acc)));
  step?.(m, P.t, dt);
  m.yaw = P.now.n === 'Turn' ? m.yaw - m.turning * K.turn * dt : m.yaw * Math.exp(-dt * 4);
  const most = (K.tors || USUAL.tors) * dt;
  m.ty = m.yaw + clamp(m.want, m.ty - m.yaw - most, m.ty - m.yaw + most);
  lithoStep(m, dt);
  if (m.spine) spineStep(m, dt);
  heavyStep(m, dt);
  pose(m, dt);
  m.root.position.x = x;
  m.root.rotation.y = yaw + m.yaw;
  m.root.updateMatrixWorld(true);
  after?.(m, P.t, from);
  for (const I of POOLS) run(I, dt);
  flyStep(dt);
  game.pos = heard;
  if (P.t >= long) start(P.all ? (P.i + 1) % P.list.length : P.i);
};

export { LENT, P, paceStep, paces };
