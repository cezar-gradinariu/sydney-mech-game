// Enemies that work together. Of those who fight the same one of you, one stays in front and shoots while a quicker one
// goes round the side. A light one walks ahead of whoever leads them, and one that is badly hurt falls back behind the
// others for a while. When their leader falls they lose the thread for a few seconds. Who does what is decided here, a
// few times a second, and written on each as `ai.part`; enemies.js asks where that takes them. The numbers are TEAM in
// balance.js.
import { clamp, wrap } from './core.js';
import { TEAM } from './balance.js';
import { S, aim, foes, game, mechs, note } from './state.js';
import { hives } from './menders.js';
import { say } from './radio.js';

const T = { t: 0, lead: null, told: {} };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
// what is left of one, from 0 to 1: the core, or everything if that is less
const left = m => Math.min(m.hp.CT / m.max.CT, sum(m.hp) / sum(m.max));
// guards, thieves, duellists and those sent to break something have work of their own. So have claws
const free = m =>
  m.ai &&
  !m.boss &&
  !m.still &&
  !m.leave &&
  !m.K.fixed &&
  !m.K.built?.LA &&
  !m.ai.flee &&
  !m.ai.home &&
  !m.ai.prey &&
  !m.ai.plan &&
  !(m.ai.calm > 0);
const shaken = m => m.ai.shaken > game.time;
const on = (m, what) => m.ai.part?.what === what;
// only what you could have seen for yourself, and not over and over
const tell = (m, what, text, voice) => {
  if (!(m.track > 0) || T.told[what] > game.time) return;
  T.told[what] = game.time + TEAM.tell;
  note(text);
  say('ctl', voice, 1, `team:${what}`, TEAM.tell, 6);
};
const give = (m, what, time, more) => {
  m.ai.part = { what, until: game.time + time, ...more };
  // a fresh look at where to go
  m.ai.t = Math.min(m.ai.t, 0.1);
};
const bearing = (m, o) => Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z);

const teamStep = dt => {
  if ((T.t -= dt) > 0) return;
  T.t = TEAM.every;
  const l = foes().filter(free);
  if (T.lead && !l.includes(T.lead)) {
    // they only lose heart if they saw it fall
    if (!T.lead.alive && mechs.includes(T.lead) && l.length) {
      for (const m of l) {
        m.ai.shaken = game.time + TEAM.shaken;
        m.ai.part = null;
      }
      note('Their leader is down');
      say('ctl', "That was the one giving the orders. They've lost the thread, lad.", 2, 'lead', 20, 6);
    }
    T.lead = null;
  }
  if (!T.lead && l.length >= TEAM.lead.of) {
    const m = l.reduce((a, o) => (o.K.t > a.K.t ? o : a));
    if (m.K.t >= TEAM.lead.t) T.lead = m;
  }
  for (const m of l) {
    const { part, foe } = m.ai;
    if (part && (part.until < game.time || !foe?.alive || (part.with && !part.with.alive))) m.ai.part = null;
  }
  const ready = l.filter(m => !shaken(m) && m.ai.mem > 0 && m.ai.foe?.alive);
  // one at a time falls back, once each, and never the last one standing or the leader
  if (!l.some(m => on(m, 'back')))
    for (const m of ready) {
      if (m === T.lead || m.ai.rested || left(m) > TEAM.back.at) continue;
      const behind = ready.filter(o => o !== m && left(o) > TEAM.back.at);
      if (!behind.length) continue;
      // whoever can mend it, or the nearest
      const near =
        behind.find(o => o.K.mends && hives(o).length) ??
        behind.reduce((a, o) => (o.p.distanceTo(m.p) < a.p.distanceTo(m.p) ? o : a));
      m.ai.rested = true;
      give(m, 'back', TEAM.back.time, { with: near });
      tell(m, 'back', `${m.K.name} is falling back`, "That one's hurt, and it's hiding behind its pals.");
      break;
    }
  // somebody light walks ahead of the leader
  if (T.lead?.ai.mem > 0 && !l.some(m => on(m, 'guard'))) {
    const m = ready
      .filter(o => !o.ai.part && o.K.t <= T.lead.K.t * TEAM.guard.t && o.fit.role !== 'standoff')
      .sort((a, b) => a.p.distanceTo(T.lead.p) - b.p.distanceTo(T.lead.p))[0];
    if (m) give(m, 'guard', TEAM.guard.time, { with: T.lead });
  }
  for (const foe of new Set(ready.map(m => m.ai.foe))) {
    const those = ready.filter(m => m.ai.foe === foe && !on(m, 'back') && !on(m, 'guard'));
    if (those.length < 2) continue;
    let pin = those.find(m => on(m, 'pin'));
    if (!pin) {
      // whoever reaches furthest
      pin = those.reduce((a, m) => (m.fit.range > a.fit.range ? m : a));
      give(pin, 'pin', TEAM.flank.time);
    }
    const round = those.filter(m => on(m, 'flank')),
      most = those.length >= TEAM.flank.two ? 2 : 1;
    if (round.length >= most) continue;
    const next = those
      .filter(m => !m.ai.part && m.fit.role !== 'standoff' && m.K.t <= TEAM.flank.t)
      .sort((a, b) => b.K.spd - a.K.spd)[0];
    if (!next) continue;
    // the side it is on already, or the one nobody has taken
    const side = round.length
      ? -round[0].ai.part.side
      : wrap(bearing(next, foe) - bearing(pin, foe)) < 0
        ? -1
        : 1;
    give(next, 'flank', TEAM.flank.time, { with: pin, side });
    if (foe === game.me) {
      const to = wrap(bearing(pin, foe) + side * TEAM.flank.wide + Math.PI - aim.y);
      tell(
        next,
        'flank',
        `${next.K.name} is coming round your ${to > 0 ? 'left' : 'right'}`,
        "One's keeping ye busy while another comes round the side.",
      );
    }
  }
};

// the way it wants to come at you, or a little further round if somebody else is there already
const room = (m, a) => {
  let next = Infinity;
  for (const o of foes()) {
    if (o === m || !free(o) || o.ai.foe !== m.ai.foe || !(o.ai.mem > 0)) continue;
    const d = wrap(a - bearing(o, m.ai.foe));
    if (Math.abs(d) < Math.abs(next)) next = d;
  }
  return Math.abs(next) < TEAM.apart ? a + (next < 0 ? -1 : 1) * (TEAM.apart - Math.abs(next)) : a;
};

// where its part takes it, or null if it may do as it likes
const teamGoal = m => {
  const { part, foe, mem } = m.ai;
  if (!part || !foe || !(mem > 0) || !free(m)) return null;
  const { p } = foe,
    from = (x, z, a, r) => [x + Math.sin(a) * r, z + Math.cos(a) * r],
    a = bearing(m, foe),
    d = Math.hypot(m.p.x - p.x, m.p.z - p.z);
  switch (part.what) {
    case 'pin':
      // in front, at the distance its guns like, with small sidesteps
      if (!m.ai.see) return null;
      return from(p.x, p.z, a + m.ai.side * TEAM.pin.step, clamp(d, m.fit.range * 0.75, m.fit.range));
    case 'flank': {
      const to = wrap(bearing(part.with, foe) + part.side * TEAM.flank.wide - a);
      // round in a wide bow first, and then in
      return Math.abs(to) < TEAM.flank.in
        ? from(p.x, p.z, a + to, m.fit.range * 0.8)
        : from(p.x, p.z, a + clamp(to, -TEAM.flank.turn, TEAM.flank.turn), clamp(d, ...TEAM.flank.bow));
    }
    case 'guard': {
      const { p: q } = part.with,
        gap = Math.hypot(q.x - p.x, q.z - p.z);
      // once you are there it fights like anybody else
      return gap < TEAM.guard.near
        ? null
        : from(q.x, q.z, Math.atan2(p.x - q.x, p.z - q.z), TEAM.guard.ahead);
    }
    case 'back': {
      const { p: q } = part.with;
      return from(q.x, q.z, Math.atan2(q.x - p.x, q.z - p.z), TEAM.back.behind);
    }
  }
  return null;
};
// how much worse they aim while they have lost the thread
const teamAim = m => (shaken(m) ? TEAM.miss : 1);
const teamLead = () => (T.lead?.alive && mechs.includes(T.lead) && S.mode ? T.lead : null);

export { room, teamAim, teamGoal, teamLead, teamStep };
