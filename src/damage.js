// Armour by section, lost limbs, and shots against mechs.
import { cast } from './collision.js';
import * as T from 'three';
import { $, R1, V, clamp, dice } from './core.js';
import { G1, S, foes, game, mechs, note, ours } from './state.js';
import { CREW, HEAD, MOD, QUIRKS, SEC, WATER, WP, YOU } from './balance.js';
import { scene } from './ink.js';
import { G, overSea } from './geography.js';
import { STEEL, boom, fling, inWater } from './effects.js';
import { snd } from './sound.js';
import { NUM, hush, say } from './radio.js';
import { rush, squadLoss } from './squad.js';
import { hitGiant } from './bosses.js';
import { hitShip } from './convoy.js';
import { lines, mission } from './missions.js';
import { level } from './level.js';
import { ambush, drones, hitDrone } from './ewar.js';
import { hitMender, menders } from './menders.js';
import { thank } from './assists.js';
import { frame, shape } from './shapes.js';
import { shake, trait } from './traits.js';
import { mark } from './cause.js';

/* ---------- damage ---------- */
// the outlines with the state of the armour: yours, and whoever is in your sights
const dolls = { me: $('doll'), foe: $('td'), boss: $('bossi') };
// the colour of a section with this share of its armour left, or nothing for one that is gone
const shade = (k, mine) =>
  k <= 0
    ? null
    : k < 0.3
      ? '#cf4d76'
      : k < 0.6
        ? '#eba9bf'
        : k < 0.95
          ? '#cfd8d0'
          : mine
            ? '#7fa088'
            : '#a9a9a9';
const paintDoll = (d, m) => {
  // guns on walls and hills have a drawing of their own
  const kind = m.K.fixed && !m.still ? 'turret' : m.kind;
  if (d.dataset.k !== kind) {
    const f = shape(kind);
    d.dataset.k = kind;
    // seen from behind, unlike a mech on a card: your left arm is on your left
    d.innerHTML = f
      ? `<g transform="${f.above ? 'scale(1)' : `matrix(-1 0 0 1 ${2 * f.box[0] + f.box[2]} 0)`}">${f.sec.map(s => `<path data-s="${s}" d="${f.d[s]}"/>`).join('')}</g>`
      : '';
    if (f) d.setAttribute('viewBox', frame(kind));
  }
  d.querySelectorAll('path').forEach(e => {
    // only your side's heads have armour of their own
    const s = e.dataset.s === 'HD' && !ours(m) ? 'CT' : e.dataset.s,
      k = m.hp[s] / m.max[s];
    e.style.fill = shade(k, m === game.me) ?? '#181818';
    e.style.opacity = k <= 0 ? 0.3 : 1;
  });
};
const bits = [];
const shed = (m, k) => {
  // an arm, or the tail of a scorpion
  const a = m.arms[k] ?? (m.spine && m.pods[k]);
  if (!a || a.off) return;
  a.off = true;
  const g = a.g,
    w = V(0, 0, 0),
    q = new T.Quaternion();
  g.getWorldPosition(w);
  g.getWorldQuaternion(q);
  scene.add(g);
  g.position.copy(w);
  g.quaternion.copy(q);
  g.scale.setScalar(m.K.sc);
  g.visible = true;
  if (game.physics) {
    game.physics.limb(g, V(R1() * 10, 15, R1() * 10), m.K.sc);
    return;
  }
  bits.push({ g, v: V(R1() * 9, 14, R1() * 9), r: V(R1() * 3, R1() * 3, R1() * 3) });
};
// what a hit on the cockpit multiplies the damage by. You are told of yours, once for each burst
const inHead = (q, by) => {
  if (!q.h.head) return 1;
  if (by === game.me && q.m.alive && !q.m.spared && game.time > (q.m.headed || 0)) {
    q.m.headed = game.time + HEAD.gap;
    note(q.m.boss?.weak || 'Headshot');
    snd.skull();
  }
  return HEAD.dmg;
};
const SKULL =
  '<svg viewBox="0 0 24 26"><path d="M12 1.5C5.6 1.5 2 5.8 2 11c0 3.300 1.500 5.500 3.800 6.800L6.200 23h2.600v-2h1.700v2.500h3V21h1.700v2h2.600l.400-5.200C20.500 16.500 22 14.300 22 11c0-5.200-3.600-9.500-10-9.500z" fill="#181818" stroke="#f5f5f4" stroke-width="1.200"/><path d="M7.700 9.300a2.600 2.900 0 1 0 .010 0zM16.300 9.300a2.600 2.900 0 1 0 .010 0zM12 14.200l-1.300 2.700h2.600z" fill="#f5f5f4"/></svg>';
// one for each enemy you finished off with a shot to the head, so never more than your kills
const skulls = () => {
  const n = G1.heads,
    most = 8;
  $('skulls').innerHTML = SKULL.repeat(Math.min(n, most)) + (n > most ? `<b>×${n}</b>` : '');
  $('skulls').setAttribute('aria-label', `${n} killed by a headshot`);
};
const score = (by, m, head) => {
  // what is left of it, for whoever comes to pick it over. `head`: finished by a shot to the head
  S.wrecks.push({ kind: m.kind, sl: { ...m.sl }, hp: { ...m.hp }, cm: m.cm, mod: m.mod, head });
  thank(m, by);
  if (by?.ally) {
    G1.squad++;
    by.kills++;
  } else G1.kills++;
};
// the end of a giant
const slain = (m, by) => {
  score(by, m);
  note(`${m.K.name} destroyed${by?.ally ? ` by ${by.pilot}` : ''}`);
  say('ctl', "Would you look at that. The big yin's doon!", 3, 'slain', 5);
};
// a mech that dropped with damage from an earlier fight. What was gone stays gone, however long the fight
const cripple = (m, hp) => {
  m.out = new Set(SEC.filter(s => hp[s] <= 0));
  for (const s of SEC) m.hp[s] = Math.min(m.hp[s], m.max[s] * hp[s]);
  for (const s of m.out) {
    const a = m.arms[s];
    if (a) {
      a.off = true;
      a.g.visible = false;
      a.g.scale.setScalar(0.001);
    }
    if (m.pods[s]) m.pods[s].g.visible = false;
    if (m.spine && m.pods[s]) m.pods[s].off = true;
  }
};
// `by` is who did it, if anybody, `head` says the shot hit the cockpit, and `how` is the gun it came from
const hurt = (m, sec, d, by, head, how) => {
  const L = level(),
    was = armour(m);
  if (by) d *= trait(by, 'dmg', { o: m, sec, w: how });
  // how hard the game is: their shots do more or less, and so do yours
  const live = m.alive;
  wound(m, sec, ours(m) ? (by && !ours(by) ? d * L.dmg : d) : d / L.armour, by, head, how);
  // for the report: only what there was to lose
  const lost = was - armour(m);
  if (ours(m)) {
    m.took = (m.took || 0) + lost;
    if (live) mark(m, sec, lost, by, how);
  } else if (by && ours(by)) by.did = (by.did || 0) + lost;
};
const armour = m => Object.values(m.hp).reduce((a, n) => a + Math.max(0, n), 0);
// hit by somebody nobody had seen is a surprise, and some of them can't let a hit go
const stung = (m, by) => {
  if (!(by.track > 0) && !by.boss) m.startled = game.time + QUIRKS.startled;
  if (!m.chase || !m.ai || m.asked > game.time) return;
  m.asked = game.time + QUIRKS.rash.gap;
  if (dice() < m.chase) rush(m, by, QUIRKS.rash.chase);
};
const wound = (m, sec, d, by, head, how) => {
  // somebody who has given up is spared everything, until you mean it: see mercy.js. But not the bottom of a cliff
  if (!m.alive || (m.spared && how !== 'cliff')) return;
  // only your side's heads have armour of their own
  if (sec === 'HD' && !ours(m)) sec = 'CT';
  if (m.mender) return hitMender(m, d);
  if (m.drone) return hitDrone(m, d);
  if (m.boss) return hitGiant(m, sec, d, by, head);
  if (m.ship) return hitShip(m, d);
  if (m === game.me) {
    S.hurt = Math.min(1, S.hurt + d * 0.03);
    game.shake = Math.max(game.shake, 0.16 + d * 0.012);
  }
  // an engine in armour
  if (m.plate) d *= m.plate();
  if (m.hp[sec] <= 0) {
    sec = 'CT';
    d *= 0.7;
  }
  d *= (m.proto?.cut ?? 1) * ambush(m, by) * trait(m, 'take', { o: by, sec, w: how });
  if (by && ours(m) && !ours(by)) stung(m, by);
  if (m.skills) d *= 1 - m.skills.dodge * CREW.skills.dodge.k;
  // and what you have learned yourself
  if (m.craft) {
    if (sec[1] === 'L') d *= m.craft.legs ?? 1;
    if (Math.abs(m.v) > m.K.spd * YOU.running) d *= m.craft.run ?? 1;
  }
  // somebody running away remembers who shot at them
  if (m.ai?.flee && by && (by === game.me || (by.ally && S.order.tgt === m))) m.ai.shot = true;
  if (by === game.me) {
    S.reach[0] += d * Math.hypot(m.p.x - by.p.x, m.p.z - by.p.z);
    S.reach[1] += d;
  }
  if (m.mod?.[sec]?.pad) d *= 1 - MOD.pad.cut;
  if (sec === 'HD') d = Math.min(d * HEAD.thick, head ? m.max.HD * HEAD.most : Infinity);
  // a raider's head is part of its core, so a clean shot through it is the end of the core
  if (head && by === game.me && !ours(m) && d * HEAD.thick >= m.max.HD && dice() < HEAD.clean)
    d = Math.max(d, m.hp[sec]);
  // a lucky one gets away with it once
  if (m.lucky && ['CT', 'HD'].includes(sec) && d >= m.hp[sec]) {
    d /= 2;
    m.lucky = false;
    note(m === game.me ? 'Lucky. That should have been the end' : `${m.pilot} was lucky there`);
  }
  const was = m.hp[sec];
  m.hp[sec] = Math.max(0, was - d);
  if (sec === 'HD' && m === game.me && m.hp.HD > 0) {
    const low = m.max.HD * HEAD.low;
    if (was > low && m.hp.HD <= low) {
      note('Your head is badly hit. Turn away');
      say('cpu', 'Warning. Head armour failing.', 3, 'head', 10);
    }
  }
  if (m.hp[sec] > 0) return;
  // nobody goes on without a head, or with both legs gone. One without legs only falls over: nothing in it blows up
  const legless = sec[1] === 'L' && m.hp.LL <= 0 && m.hp.RL <= 0,
    fatal = sec === 'CT' || sec === 'HD' || legless;
  const lost =
    m === game.me
      ? ({ LA: ['LA'], RA: ['RA'], LT: ['LT', !m.spine && 'LA'], RT: ['RT', !m.spine && 'RA'] }[sec] || [])
          .filter(q => m.sl[q] && m.sl[q] !== 'none' && (q === sec || m.hp[q] > 0))
          .map(q => WP[m.sl[q]].n)
      : [];
  const w = m.hs.find(h => h.sec === sec).w;
  if (!legless) {
    boom(w, fatal ? 3 : 1.8);
    shake(w);
  }
  // scrap flies off, some of it burning, and stays where it lands
  fling(w, fatal && !legless ? 34 : 14, 17, 0.42 * m.K.sc, STEEL, legless ? 0 : 0.35);
  if (legless) snd.crunch(m.p);
  else snd.boom(m.p, 1);
  if (sec === 'LA' || sec === 'RA') shed(m, sec);
  // a scorpion's tail comes off by itself, and its arms don't hang on its sides
  if (m.spine) {
    if (sec === 'LT') shed(m, 'LT');
  } else if (sec === 'LT') {
    shed(m, 'LA');
    m.hp.LA = 0;
    if (m.pods.LT) m.pods.LT.g.visible = false;
  }
  if (sec === 'RT' && !m.spine) {
    shed(m, 'RA');
    m.hp.RA = 0;
    if (m.pods.RT) m.pods.RT.g.visible = false;
  }
  if (m === game.me && !fatal) {
    const what = {
      LA: 'Left arm gone',
      RA: 'Right arm gone',
      LT: m.spine ? 'Tail gone' : 'Left torso breached',
      RT: m.spine ? 'Rear hull breached' : 'Right torso breached',
      LL: 'Left leg crippled',
      RL: 'Right leg crippled',
    }[sec];
    note(what + (lost.length ? ': lost ' + lost.join(' and ').toLowerCase() : ''));
    say('cpu', what + '.' + (lost.length ? ' ' + lost.join(' and ') + ' offline.' : ''), 3, 'lost' + sec, 5);
  } else if (!ours(m) && !fatal)
    note(
      {
        LA: 'Arm off',
        RA: 'Arm off',
        LT: m.spine ? 'Tail off' : 'Torso breached',
        RT: m.spine ? 'Hull breached' : 'Torso breached',
        LL: 'Leg crippled',
        RL: 'Leg crippled',
      }[sec],
    );
  if (fatal) {
    m.alive = false;
    m.felled = legless;
    m.downBy = by;
    if (m !== game.me && game.physics && !legless) for (const a of ['LA', 'RA']) shed(m, a);
    m.die = 0;
    m.disc.visible = false;
    game.shake = Math.max(game.shake, m.ally ? 0.3 : 0.6);
    if (m.ally) squadLoss(m);
    else if (m.town) note(`${m.pilot ?? 'Somebody'} is out of the fight`);
    else if (m !== game.me) {
      score(by, m, head);
      const skull = head && by === game.me;
      if (skull) {
        G1.heads++;
        skulls();
      }
      note(
        (m.rival ? `${m.pilot}’s ${m.K.name}` : m.K.name) +
          (legless ? ' has lost its legs: out of the fight' : ' destroyed') +
          (legless ? '' : by?.ally ? ' by ' + by.pilot : skull ? ' by a headshot' : ''),
      );
      const n = foes().filter(o => !o.K.fixed).length;
      if (m.still) return;
      if (m.K.fixed) say('ctl', "That's a turret gone.", 1, 'turret', 6);
      else if (n < 6 && (n || !(S.fort || S.boss || mission().open)))
        say(
          'ctl',
          `${m.K.name}'s doon. ${n ? NUM[Math.min(5, n)] + ' left.' : S.wave === lines().length && !S.won ? "That's the last of them!" : "That's the lot. Patch yersel up."}`,
          2,
          'kill',
          0.5,
        );
    } else {
      S.dead = 3;
      hush();
      if (sec === 'HD') note('Your head is gone');
      else if (legless) note('Both legs are gone');
      say('ctl', `${game.me.K.name} is doon. I say again, ${game.me.K.name} is doon.`, 3, 'dead', 1);
    }
  }
};
// shot segment against machines
const vsMech = (o, d, len, owner) => {
  let t = len,
    b = null;
  const foe = owner === game.me;
  for (const m of drones.length || menders.length ? [...mechs, ...drones, ...menders] : mechs) {
    // shots pass through friends
    if (!m.alive || ours(m) === ours(owner)) continue;
    const bx = m.p.x - o.x,
      bz = m.p.z - o.z,
      q = clamp(bx * d.x + bz * d.z, 0, len);
    if (!m.drone && Math.hypot(bx - d.x * q, bz - d.z * q) > 12 * m.K.sc) continue;
    for (const h of m.hs) {
      if ((h.sec === 'LA' || h.sec === 'RA') && m.arms[h.sec].off) continue;
      // what has come off a giant is gone
      if (m.boss && m.hp[h.sec] <= 0) continue;
      const x = h.w.x - o.x,
        y = h.w.y - o.y,
        z = h.w.z - o.z,
        p = x * d.x + y * d.y + z * d.z;
      if (p < -h.r || p > t + h.r) continue;
      const c = x * x + y * y + z * z - p * p,
        r = h.r * (foe ? 1.12 : 1);
      if (c > r * r) continue;
      const e = Math.max(0, p - Math.sqrt(r * r - c));
      if (e < t) {
        t = e;
        b = { m, h };
      }
    }
  }
  return b && { t, ...b };
};

// what a shot meets, given what `cast` found. Water stops nothing at once: a shot carries on under it for
// a while, so a mech standing in the harbour can still be hit, only more softly
const struck = (o, d, h, owner) => {
  // a flat shot goes a long way under before it gets to a leg, so only the bed, land or a wall stops it
  const q = vsMech(o, d, h.hit?.water ? cast(o, d, h.t + WATER.reach, true).t : h.t, owner);
  if (q) q.wet = o.y + d.y * q.t < G.sea;
  return q;
};
// water carries a blast much better than air does. hit: who was struck by the shot itself. They feel the rest of it in the
// legs, or a single rail shot could take a whole core
const waterBlast = (p, dmg, owner, hit, how) => {
  if (!inWater(p)) return;
  snd.deep(p);
  for (const m of mechs) {
    if (!m.alive || ours(owner) === ours(m) || overSea(m.p) > WATER.depth) continue;
    const d = Math.hypot(m.p.x - p.x, m.p.z - p.z);
    if (d > WATER.blast) continue;
    hurt(
      m,
      ['LL', 'RL', 'LL', 'RL', 'CT'][(dice() * (m === hit ? 4 : 5)) | 0],
      dmg * (1 - d / WATER.blast),
      owner,
      false,
      how,
    );
    if (owner === game.me) S.hit = 0.2;
  }
};

export { bits, cripple, dolls, hurt, inHead, paintDoll, shade, skulls, slain, struck, vsMech, waterBlast };
