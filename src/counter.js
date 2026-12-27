// Flares and anti-missile lasers, for you and for them.
import { R1, V } from './core.js';
import { MAP } from './maps.js';
import { S, game, mechs, note, ours } from './state.js';
import { AMS, CM, FLARE, HORNET, PILOT } from './balance.js';
import { terrain } from './collision.js';
import { emit, fire, smoke } from './effects.js';
import { snd } from './sound.js';
import { beamsL, heatUp, msl } from './weapons.js';
import { hitHornet, hornets } from './hornets.js';

const flares = [];
const from = V(0, 0, 0);
let salvo = 0;
// who each missile was fired at, whether or not a flare has fooled it since
const chased = (s, m) => s.w <= 0 && !s.shot && s.at === m && s.p.distanceTo(m.p) < FLARE.range;

const dropFlares = m => {
  const mine = m === game.me;
  if (!m.alive || m.off > 0) return false;
  if (!CM[m.cm].flares) {
    if (mine) note('No flares fitted');
    return false;
  }
  if (m.cd.fl > 0) {
    if (mine) note(`Flares reloading: ${Math.ceil(m.cd.fl)} s`);
    return false;
  }
  m.cd.fl = FLARE.cd * (mine ? 1 : PILOT.cm.reload);
  m.salvo = ++salvo;
  m.cmz.getWorldPosition(from);
  for (let i = 0; i < FLARE.cnt; i++) {
    // fan out behind and to both sides
    const a = m.ty + Math.PI + (i / (FLARE.cnt - 1) - 0.5) * 2.6;
    flares.push({
      p: from.clone(),
      v: V(-Math.sin(a) * FLARE.v + R1() * 4, 15 + Math.random() * 9, -Math.cos(a) * FLARE.v + R1() * 4),
      l: FLARE.life * (0.8 + Math.random() * 0.4),
      salvo,
      tr: 0,
    });
  }
  emit(smoke, from.x, from.y, from.z, 4, 3, 1.2, 1.2, 2);
  snd.flare(m);
  return true;
};
const lure = m => {
  const mine = flares.filter(f => f.salvo === m.salvo);
  if (!mine.length) return;
  for (const s of msl) {
    // one roll for each missile and salvo
    if (s.rolled === m.salvo || !chased(s, m)) continue;
    s.rolled = m.salvo;
    if (Math.random() < FLARE.fool) {
      s.lure = mine[(Math.random() * mine.length) | 0];
      s.tgt = null;
    }
  }
};
const shootDown = (m, dt) => {
  if (!CM[m.cm].ams || m.cd.ams > 0 || m.off > 0 || m.heat > AMS.hot) return;
  let best = null,
    near = AMS.range;
  for (const s of msl) {
    if (s.w > 0 || s.shot || ours(s.m) === ours(m)) continue;
    const d = s.p.distanceTo(m.p);
    if (d < near) {
      near = d;
      best = s;
    }
  }
  for (const h of hornets) {
    if (!h.alive || h.wait > 0 || ours(h) === ours(m)) continue;
    const d = h.p.distanceTo(m.p);
    if (d < near) {
      near = d;
      best = h;
    }
  }
  if (!best) return;
  m.cd.ams = AMS.cd * (m === game.me ? 1 : PILOT.cm.reload);
  heatUp(m, AMS.heat);
  m.cmz.getWorldPosition(from);
  const hit = Math.random() < AMS.hit;
  const end = best.p.clone();
  if (hit && best.hornet) hitHornet(best, HORNET.ams);
  else if (hit) best.shot = true;
  else end.add(V(R1() * 5, R1() * 5, R1() * 5));
  beamsL.push({ a: from.clone(), b: end, l: 0.16, m, w: 0.4 });
  snd.ams(m);
};
const counterStep = dt => {
  for (let i = flares.length - 1; i >= 0; i--) {
    const f = flares[i];
    f.l -= dt;
    f.v.multiplyScalar(Math.exp(-dt * 0.9));
    f.v.y -= 13 * MAP.grav * dt;
    f.p.addScaledVector(f.v, dt);
    if ((f.tr -= dt) < 0) {
      f.tr = 0.09;
      emit(smoke, f.p.x, f.p.y, f.p.z, 0.6, 1, 0.45, 1.3, 1.3);
    }
    if (f.l < 0 || f.p.y < Math.max(0, terrain(f.p.x, f.p.z))) flares.splice(i, 1);
  }
  if (S.mode !== 'play') return;
  for (const m of mechs) {
    if (!m.alive) continue;
    if (m !== game.me && CM[m.cm].flares && m.cd.fl <= 0) {
      // a pilot needs a moment to notice, and sometimes doesn't
      if (msl.some(s => chased(s, m))) {
        m.ai.notice = (m.ai.notice ?? PILOT.cm.notice * (0.5 + Math.random())) - dt;
        if (m.ai.notice < 0) {
          m.ai.notice = null;
          if (Math.random() < PILOT.cm.use) dropFlares(m);
          else m.cd.fl = PILOT.cm.missed;
        }
      } else m.ai.notice = null;
    }
    lure(m);
    shootDown(m, dt);
  }
};

export { counterStep, dropFlares, flares };
