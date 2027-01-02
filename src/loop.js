// One step of the game: move, aim, fire, camera, waves.
import { lastAims } from './aims.js';
import { $, R1, V, clamp, lerp, mdev, tmp, wrap, dice } from './core.js';
import { G1, S, aim, btn, game, keys, mechs, note, ours, steepest } from './state.js';
import { WRECK, AIM, AMBIENCE, CAMERA, FILM, LOCK, SHELL, USUAL, WP } from './balance.js';
import { U, cam, sea, sky } from './ink.js';
import { wheel } from './landmarks.js';
import { showStep } from './fireworks.js';
import { lifeStep } from './life.js';
import { streetStep } from './streets.js';
import { cast, near, terrain } from './collision.js';
import { craterStep } from './craters.js';
import { hulks } from './litter.js';
import {
  clods,
  sparks,
  blaze,
  blots,
  boom,
  emit,
  fire,
  oil,
  run,
  smoke,
  soot,
  spray,
  trail,
  wood,
} from './effects.js';
import { fallStep } from './demolition.js';
import { hazardStep } from './hazards.js';
import { hum, snd } from './sound.js';
import { propStep } from './props.js';
import { pose } from './mechs.js';
import { ambienceTick } from './ambience.js';
import { radioTick, say } from './radio.js';
import { counterStep } from './counter.js';
import { struck } from './damage.js';
import { flameStep } from './flamer.js';
import { heavyStep, spin } from './heavies.js';
import { lithoStep, press } from './litho.js';
import { drive, pull, spineStep } from './spine.js';
import { can, fireW, pulseStep, shotStep, tB, tC2 } from './weapons.js';
import { move } from './movement.js';
import { barredStep } from './barred.js';
import { leafy, lockTime, mounts, stray } from './kit.js';
import { trait, world } from './traits.js';
import { blowStep } from './melee.js';
import { cut, hookStep } from './grapple.js';
import { inView } from './claw.js';
import { pad } from './keys.js';
import { cock, cockStep } from './cockpit.js';
import { cur, drop, letGo, maxZoom } from './controls.js';
import { bayStep } from './bay.js';
import { think } from './enemies.js';
import { tacticStep } from './tactics.js';
import { teamStep } from './teamwork.js';
import { hud } from './hud.js';
import { stainStep, wear } from './wear.js';
import { fireStep, treesNear, veil } from './trees.js';
import { evacStep } from './evac.js';
import { airshipStep } from './airship.js';
import { siltStep } from './silt.js';
import { mates, squadTally } from './squad.js';
import { orderStep } from './orders.js';
import { contactStep, known } from './contacts.js';
import { assistStep } from './assists.js';
import { job, mission } from './missions.js';
import { report } from './base.js';
import { showReport } from './report.js';
import { causeStep } from './cause.js';
import { filmCam, filmStep } from './film.js';
import { rivalStep } from './rivals.js';
import { ewarStep } from './ewar.js';
import { onceStep } from './once.js';
import { supportStep } from './support.js';
import { G } from './geography.js';
import { tideStep } from './tide.js';
import { clubHint, clubStep } from './club.js';
import { mercyStep, mercyTale, trigger, waiting } from './mercy.js';
import { clearAir, screenStep, smoked } from './screens.js';
import { lessonStep } from './lesson.js';
import { dieGiant } from './bosses.js';
import { weather, weatherStep } from './weather.js';
import { stormStep } from './storm.js';
import { wildStep } from './wild.js';
import { plainStep } from './plain.js';
import { pitStep } from './pit.js';
import { opalStep } from './opal.js';
import { jungleStep } from './jungle.js';
import { roof } from './geography.js';
import { MAP } from './maps.js';

Object.assign(world, { near, terrain, treesNear, weather });
const camP = V(0, 0, 0),
  F = V(0, 0, 0),
  AP = V(0, 0, 0);
const hd = V(0, 0, 0);
const aimDir = () => {
  // shots stray, more on the move. Zoomed in, it is mostly the view that wanders. Not for those who ask for less
  // motion: their shots go on straying
  const m = game.me,
    z = mdev || S.mode !== 'play' ? 0 : clamp(cam.zoom - 1, 0, 1),
    // more still with somebody jamming, or in the gusts of a cyclone
    off = (stray(m, Math.abs(m.v) / m.K.spd, m.air, S.tgt) * weather.sway) / (1 - (m.lost || 0)),
    a = z * AIM.sway * off,
    t = game.time,
    y = aim.y + a * (Math.sin(t * 2.3) * 0.6 + Math.sin(t * 5.1 + 1) * 0.4),
    p = aim.p + a * (Math.sin(t * 2.9 + 2) * 0.55 + Math.sin(t * 6.3) * 0.35);
  game.stray = off * lerp(1, AIM.zoomed, z);
  F.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
};
// only while fighting: the bay, the menu and the end screen always use the plain view
const zoomStep = dt => {
  if (S.mode !== 'play' || S.dead) game.zoom = 1;
  else if (game.zoom > 1) game.zoom = Math.min(game.zoom, maxZoom());
  if (cam.zoom === game.zoom) return;
  cam.zoom = S.mode === 'play' && !mdev ? lerp(cam.zoom, game.zoom, 1 - Math.exp(-dt * 14)) : game.zoom;
  if (Math.abs(cam.zoom - game.zoom) < 0.01) cam.zoom = game.zoom;
  cam.updateProjectionMatrix();
};
function step(dt) {
  game.time += dt;
  zoomStep(dt);
  weatherStep(dt);
  stormStep(S.mode === 'play' ? dt : 0);
  showStep(dt);
  if (S.mode === 'bay') {
    U.uT.value = game.time;
    bayStep(dt);
    ambienceTick();
    return;
  }
  const playing = S.mode === 'play';
  let filming = false;
  if (playing && !S.dead) {
    S.time += dt;
    if (game.me.air) S.aloft += dt;
    let th = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0),
      tu = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (game.stick) {
      th = th || -game.stick.dy;
      tu = tu || game.stick.dx;
    }
    th = th || -pad.y;
    tu = tu || pad.x;
    if (cur.on && !document.pointerLockElement) {
      const e = v => (Math.abs(v) > 0.72 ? (Math.sign(v) * (Math.abs(v) - 0.72)) / 0.28 : 0);
      aim.y -= e(cur.x) * 1.7 * dt;
      aim.p = clamp(aim.p - e(cur.y) * 0.8 * dt, -0.75, steepest());
    }
    aim.y += (((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * 1.4 * dt) / cam.zoom;
    aim.p = clamp(
      aim.p + (((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * 0.8 * dt) / cam.zoom,
      -0.75,
      steepest(),
    );
    const off = game.me.off > 0,
      most = game.me.K.twist ?? USUAL.twist,
      up = keys.Space || btn.jump,
      // the Black Rock has to stand to fire, and its hull turns after your view
      D = game.me.spine && drive(game.me, { th, tu, key: keys.KeyQ || btn.missile, hold: up });
    if (D?.stays) th = 0;
    const r = move(game.me, off ? 0 : th, off ? 0 : (D?.turn ?? tu), !off && up, dt);
    if (D?.turn == null) aim.y += r.dy;
    const tw = wrap(aim.y - game.me.yaw);
    if (Math.abs(tw) > most) aim.y = game.me.yaw + Math.sign(tw) * most;
    const swing = (game.me.K.tors || USUAL.tors) * (game.me.act?.turn ?? 1) * trait(game.me, 'twist') * dt;
    game.me.ty += clamp(wrap(aim.y - game.me.ty), -swing, swing);
    game.me.pitch = aim.p;
  } else if ((filming = filmStep(dt))) {
    // the film moves your mech
  } else if (!playing) {
    game.me.v = S.mode === 'menu' ? lerp(game.me.v, 0, 0.05) : 0;
  }
  for (const m of mechs) {
    for (const k in m.cd) m.cd[k] -= dt;
    for (const k in m.jam) m.jam[k] -= dt;
    if (m !== game.me && m.alive) {
      if (playing && !m.ship && !m.still) think(m, dt);
    }
    if (m.ship) continue;
    lithoStep(m, dt);
    if (m.spine) spineStep(m, dt);
    heavyStep(m, dt);
    pulseStep(m, dt);
    if (m.hook && !m.alive) cut(m);
    if (m.boss && !m.alive && m.die < 3) dieGiant(m, dt);
    else if (!m.alive && m.die != null && m.die < 3) {
      m.die += dt;
      const k = Math.min(1, m.die / 1.3);
      if (m.K.fixed) m.torso.rotation.x = -0.35 * k;
      else if (m.fall) m.fall(m, dt);
      else {
        m.root.rotation.x = m === game.me ? 0 : -1.35 * k * k;
        m.hip.rotation.x = m === game.me ? 0 : 0.25 * k;
        m.root.position.y = m.p.y = lerp(m.p.y, terrain(m.p.x, m.p.z) + 1.2 * k, 0.1);
        if (m === game.me) m.land = 1;
      }
      // one that only lost its legs lies there, and nothing burns
      if (!m.felled && dice() < dt * 9)
        boom(tmp.set(m.p.x + R1() * 4, m.p.y + 5 + R1() * 4, m.p.z + R1() * 4), 1.3);
    } else if (!m.alive && !m.felled && m !== game.me && dice() < dt * reek(m, dt))
      emit(soot, m.p.x + R1() * 2, m.p.y + 3, m.p.z + R1() * 2, 1, 6, 1.2, 2.6, 1.5);
    if (m.alive) {
      if (m.blow) blowStep(m, dt);
      pose(m, dt);
      if (m.hook) hookStep(m, dt);
      wear(m, dt);
    }
  }
  for (const h of hulks)
    if (!h.cold && dice() < dt * WRECK.least)
      emit(soot, h.x + R1() * 2, h.y + 3, h.z + R1() * 2, 1, 6, 1.2, 2.6, 1.5);
  fallStep(dt);
  hazardStep(dt);
  game.physics?.step(dt);
  ambienceTick();
  radioTick(dt);
  // camera, then aim point, then triggers
  aimDir();
  const eye = game.me.torso.localToWorld(hd.set(0, 3.4, -1.9)),
    inC = S.cock && playing && !S.dead;
  if (playing) {
    if (inC) {
      camP.copy(eye);
      if (!game.cameraReady) game.cameraReady = true;
    } else {
      const rx = Math.cos(aim.y),
        rz = -Math.sin(aim.y);
      tmp.copy(eye).addScaledVector(F, -25 * game.me.K.sc);
      tmp.x += rx * 6 * game.me.K.sc;
      tmp.z += rz * 6 * game.me.K.sc;
      tmp.y += 5.5;
      const o = tB.copy(eye).add(V(0, 3, 0)),
        dir = tC2.copy(tmp).sub(o),
        l = dir.length();
      dir.normalize();
      const h = cast(o, dir, l + 2);
      if (h.hit) tmp.copy(o).addScaledVector(dir, Math.max(4, h.t - 2));
      camP.lerp(tmp, game.cameraReady ? 1 - Math.exp(-dt * 14) : 1);
      // never inside a hillside behind you
      camP.y = Math.max(camP.y, terrain(camP.x, camP.z) + CAMERA.over);
      game.cameraReady = true;
    }
    cam.position.copy(camP);
    cam.up.set(0, 1, 0);
    cam.lookAt(tmp.copy(camP).addScaledVector(F, 50));
  } else if (filming) {
    filmCam();
    camP.copy(cam.position);
    game.cameraReady = false;
  } else {
    const a = S.mode === 'menu' ? (mdev ? 0.72 : 0.72 + Math.sin(game.time * 0.12) * 0.3) : game.time * 0.09,
      e = game.me.p,
      z = 0.35 + 0.65 * game.me.K.sc,
      wd = innerWidth > 800,
      ds = (cam.aspect < 1 ? 36 : 27) * z;
    cam.position.set(e.x + Math.sin(a) * ds, Math.max(3, e.y + 5.5), e.z + Math.cos(a) * ds);
    cam.lookAt(
      e.x + (wd ? -Math.cos(a) * 8.5 * z : 0),
      // on a phone it stands in the lower half of the first page, and above the words of the last
      e.y + (cam.aspect < 1 ? (game.front === 'home' && S.mode === 'menu' ? 13 * z : 0) : 8 * z),
      e.z + (wd ? Math.sin(a) * 8.5 * z : 0),
    );
    if (MAP.under) cam.position.y = Math.min(cam.position.y, roof(cam.position.x, cam.position.z) - 3);
    camP.copy(cam.position);
    game.cameraReady = false;
  }
  game.quake *= Math.exp(-dt * SHELL.quake.last);
  game.shake = Math.max(game.shake * Math.exp(-dt * 5), game.quake);
  if (game.shake > 0.01 && !mdev) {
    cam.position.x += R1() * game.shake * 0.5;
    cam.position.y += R1() * game.shake * 0.6;
    cam.rotateZ(R1() * game.shake * 0.012);
    cam.rotateX(R1() * game.shake * 0.012);
  }
  cock.visible = inC;
  game.me.torso.children.forEach(
    o => (o.visible = !inC || o === game.me.arms.LA.g || o === game.me.arms.RA.g),
  );
  game.me.hip.children.forEach(o => {
    if (o !== game.me.torso) o.visible = !inC;
  });
  game.me.disc.visible = game.me.disc.visible && !inC;
  if (inC && game.me.claw) inView(game.me);
  if (inC) cockStep(dt);
  if (playing && !S.dead) {
    ewarStep(dt);
    contactStep(dt);
    causeStep(dt);
    assistStep(dt);
    orderStep(dt);
    tacticStep(dt);
    teamStep(dt);
    const h = cast(cam.position, F, 900),
      q = struck(cam.position, F, h, game.me);
    AP.copy(cam.position).addScaledVector(F, Math.max(inC ? 14 : 34, q ? q.t : h.t));
    barredStep(dt, AP);
    let b = null,
      ba = 0.2;
    for (const m of mechs) {
      if (ours(m) || !known(m)) continue;
      tmp.copy(m.hs[0].w).sub(cam.position);
      const l = tmp.length(),
        a = tmp.divideScalar(l).angleTo(F);
      if (a < ba && l < 750) {
        ba = a;
        b = m;
      }
    }
    if (b !== S.tgt) {
      S.tgt = b;
      S.lock = 0;
    }
    if (b && ba < 0.13) {
      const o = S.lock;
      if ((S.losT = (S.losT || 0) - dt) < 0) {
        S.losT = 0.2;
        tmp.copy(b.hs[0].w).sub(cam.position);
        const l = tmp.length();
        S.los =
          cast(cam.position, tmp.normalize(), l - 3, true).t >= l - 3.1 &&
          veil(cam.position, b.hs[0].w, leafy(game.me)) < leafy(game.me) &&
          !smoked(game.me, cam.position, b.hs[0].w);
      }
      S.lock = clamp(S.lock + (S.los ? (dt * (1 - (game.me.lost || 0))) / lockTime(game.me) : -dt), 0, 1);
      if (o < 1 && S.lock >= 1) snd.lock();
    } else S.lock = Math.max(0, S.lock - dt * LOCK.fade);
    const trig = { RA: btn.cannon || keys.KeyF, LA: btn.laser || keys.KeyE, LT: btn.missile || keys.KeyQ };
    // nothing fires at somebody who has given up, unless you mean it
    if (!trigger(dt, !!(trig.RA || trig.LA || trig.LT), q?.m)) trig.RA = trig.LA = trig.LT = 0;
    trig.RT = trig.LT;
    if (game.me.spine) {
      trig.CT = pull(game.me, trig.RA);
      if (game.me.spine.took) trig.RA = false;
    }
    // what has to charge or spin up does so wherever the torso points
    for (const sl of mounts(game.me.K)) {
      const w = game.me.sl[sl];
      if (WP[w].charge && sl !== 'CT') trig[sl] = press(game.me, w, sl, trig[sl]);
      if (WP[w].spin) trig[sl] = spin(game.me, w, sl, trig[sl]);
    }
    if (Math.abs(wrap(aim.y - game.me.ty)) < 0.4) {
      let wait = false,
        shot = false;
      for (const sl of mounts(game.me.K)) {
        const w = game.me.sl[sl],
          D = WP[w];
        // a swarm has a key of its own
        if (w === 'none' || D.uses || D.tail || !trig[sl] || !can(game.me, w, sl)) continue;
        if (D.ty === 'missile' && S.lock < 1) {
          wait = true;
          continue;
        }
        fireW(game.me, w, AP, S.tgt, 1, D.ty === 'missile' ? 0 : (D.sp || 0) + game.stray, sl);
        shot = true;
      }
      if (wait && !shot && game.noteTime <= 0) note('Hold the ring on a target to lock');
    }
    rivalStep(dt);
    lessonStep(dt);
    mission().step(dt);
    propStep(dt);
    supportStep(dt);
    mercyStep(dt);
    clubStep(dt);
    clubHint(dt);
    tideStep();
    onceStep(dt);
    if (evacStep(dt)) {
      S.quit = true;
      return finish(false);
    }
    // nobody goes home while somebody waits for an answer
    if (S.fin && !waiting() && (S.fin -= dt) <= 0) {
      S.fin = 0;
      finish(!S.failed);
    }
  }
  if (S.dead && playing && (S.dead -= dt) <= 0.05) {
    S.dead = 0;
    finish(false);
  }
  screenStep(dt);
  counterStep(dt);
  shotStep(dt);
  flameStep(dt);
  run(smoke, dt);
  run(trail, dt);
  run(blots, dt);
  run(sparks, dt);
  run(clods, dt);
  craterStep(dt);
  siltStep(dt);
  airshipStep(dt);
  U.uBlast.value.w *= Math.exp(-dt * 7);
  run(spray, dt);
  run(soot, dt);
  clearAir();
  run(oil, dt);
  stainStep(dt);
  run(fire, dt);
  run(blaze, dt);
  run(wood, dt);
  fireStep(dt, weather.rain);
  wildStep(game.time);
  plainStep(dt);
  pitStep(dt);
  opalStep(dt);
  jungleStep(dt);
  lifeStep(dt);
  streetStep(dt);
  if (wheel.w) wheel.w.rotation.z = game.time * 0.12;
  sea.position.set(cam.position.x, G.sea, cam.position.z);
  sky.position.copy(cam.position);
  U.uT.value = game.time;
  U.uGull.value.set(game.pos.x, 0, game.pos.z);
  if (game.noteTime > 0 && (game.noteTime -= dt) <= 0) $('note').style.opacity = 0;
  if (game.titleTime > 0 && (game.titleTime -= dt) <= 0) $('place').style.opacity = 0;
  S.hurt *= Math.exp(-dt * 2.2);
  S.hit -= dt;
  if (hum)
    hum.gain.value =
      game.me.off > 0
        ? 0.01
        : AMBIENCE.engine[0] + Math.abs(game.me.v) * AMBIENCE.engine[1] * (filming ? FILM.engine : 1);
  if (playing) hud(dt);
}
// puffs a second from a wreck: thick at first, then a thread
const reek = (m, dt) => {
  m.cold = (m.cold ?? 0) + dt;
  return Math.max(WRECK.least, WRECK.smoke * 3 ** (-m.cold / WRECK.calm));
};
const finish = w => {
  S.mode = 'end';
  // nobody walks on the spot
  for (const m of mechs) m.v = m.turning = 0;
  const M = mission(),
    [how, words] = w ? M.won() : S.failed ? M.lost() : [S.quit ? 'You got out' : 'Mech down'],
    waves = job() === 'waves';
  if (words) say('ctl', words, 3, w ? 'win' : 'lost', 1);
  game.noteTime = 0;
  $('note').style.opacity = 0;
  drop();
  letGo();
  $('hud').hidden = true;
  $('end').hidden = false;
  $('more').hidden = !w || !waves;
  $('et').textContent = how;
  let bw = 0;
  try {
    bw = +localStorage.getItem('sumi-mech-best') || 0;
    if (G1.kills > bw) localStorage.setItem('sumi-mech-best', G1.kills);
  } catch {}
  const { crushed, felled, heads, kills, squad } = G1,
    clock = `${Math.floor(S.time / 60)}:${String(Math.floor(S.time % 60)).padStart(2, '0')}`,
    some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  $('res').textContent =
    `${some(kills + squad, 'enemy', 'enemies')} destroyed in ${clock}${!waves ? '' : `, reaching wave ${S.wave}`}.${M.tale ? ` ${M.tale()}` : ''}${mercyTale() && ` ${mercyTale()}`}` +
    // with a squad, the table says it
    (heads && !mates.length ? ` ${heads} by headshot.` : '');
  squadTally();
  lastAims();
  $('cost').textContent =
    `${MAP.city ? 'The city' : 'The locals'} lost ${some(felled, 'tower', 'towers')} and ${some(crushed, 'house', 'houses')}. ` +
    (kills > bw
      ? `${some(kills, 'kill', 'kills')}: your best yet.`
      : `Your own best is ${some(bw, 'kill', 'kills')}.`);
  $('again').focus({ preventScroll: true });
  if (game.plan) report(w);
  else showReport();
};

export { finish, step };
