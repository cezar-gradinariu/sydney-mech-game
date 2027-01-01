// What you tell your squad to do: keys 1 to 6, or the buttons under their names.
import { $ } from './core.js';
import { CREW, JOB, KEEP, ORDER, QUIRKS, SCOUT } from './balance.js';
import { S, aim, foes, game, mechs, note } from './state.js';
import { MAP } from './maps.js';
import { clearTo, known } from './contacts.js';
import { sightOf } from './enemies.js';
import { mission } from './missions.js';
import { kit } from './kit.js';
import { faint, jamming } from './ewar.js';
import { say } from './radio.js';
import { snd } from './sound.js';
import { traits } from './traits.js';

const NAMES = Object.keys(ORDER);
const REST = { ...ORDER.with, leash: SCOUT.rest };
const team = () => mechs.filter(m => m.ally && m.alive);
// what one of them is doing about it: some take a moment to come round to an order
const GUARD = { ...ORDER.with, ...JOB.guard, near: true },
  PUSH = { ...ORDER.with, leash: JOB.push.leash },
  JAM = { ...REST, jam: true },
  RUSH = { ...ORDER.with, leash: QUIRKS.rash.leash };
const order = m => {
  // off on their own
  if (m?.rash > game.time) return RUSH;
  const what = (m?.ai?.slow > game.time && m.ai.old) || S.order.what,
    o = ORDER[what];
  // the job they were given before the fight
  if (m?.job && JOB[m.job].keeps && KEEP.includes(what)) {
    if (m.job === 'scout') return ORDER.scout;
    // without a jammer they are one more gun
    if (jamming(m) > 0) return JAM;
  }
  if (what === 'with' && m?.job === 'guard') return GUARD;
  if (what === 'with' && m?.job === 'push') return PUSH;
  // only one goes scouting
  return o.scout && m && m !== S.order.who ? REST : o;
};
const scouting = m => !!m.ally && !!order(m).scout;
const jams = m => !!m.ally && !!order(m).jam;
// both do more good unseen than shooting
const shy = m => m.job in JOB && !!JOB[m.job].keeps && (scouting(m) || jams(m));
// on a quiet mission they stay close, until you point at somebody
const hushed = m => !!m.ally && !order(m).target && !!mission().quiet?.();
// whoever is hardest to see, sees furthest and is quickest
const best = l =>
  l.reduce((a, m) => {
    const { eyes = 0, hide = 0 } = m.skills ?? {},
      k =
        (m.K.camo ? 4 : 0) +
        eyes +
        hide +
        (kit(m, 'optics') ? 1 : 0) +
        m.K.spd / 12 +
        (m.limp ?? 1) * 4 +
        m.hp.CT / m.max.CT;
    return !a || k > a[0] ? [k, m] : a;
  }, null)?.[1];
const within = (x, z) => Math.hypot(x + 50, z - 100) < MAP.edge - 40;
// where the scout should be: towards what the mission wants, or the way you were looking
const ahead = () => {
  const { x, z } = game.pos,
    to = mission().goal?.(),
    gap = to ? Math.hypot(to[0] - x, to[1] - z) : 0,
    a = to ? Math.atan2(to[0] - x, to[1] - z) : S.order.way;
  for (let d = to ? Math.min(gap, SCOUT.ahead) : SCOUT.ahead; ; d -= 40) {
    const X = x + Math.sin(a) * d,
      Z = z + Math.cos(a) * d;
    if (d < 60 || within(X, Z)) return [X, Z];
  }
};
// how far a scout's eyes reach
const eyes = m => sightOf(m) * SCOUT.eyes;
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
// the scouts who can see somebody, looking all round, or false
const scoutSees = m => {
  const l = team().filter(o => scouting(o) && clearTo(o, m, eyes(o) * faint(m))),
    [who] = l;
  if (!who) return false;
  if (!m.K.fixed && !(m.track > 0) && !(game.time < m.called)) {
    const { x, z } = game.pos,
      way = WINDS[Math.round(Math.atan2(m.p.x - x, z - m.p.z) / (Math.PI / 4) + 8) % 8];
    note(`${who.pilot}: ${m.K.name}, ${Math.round(m.p.distanceTo(game.pos) / 10) * 10} m ${way} of you`);
  }
  // naming somebody again is only news once they have been out of sight for a while
  m.called = game.time + JOB.scout.calls;
  return l;
};
// the enemy one of these pilots goes by: the nearest to you that you know of
const mark = () =>
  foes()
    .filter(o => o.track > 0 && !o.leave && !o.ai?.flee && !o.K.fixed)
    .reduce((a, o) => (!a || o.p.distanceTo(game.pos) < a.p.distanceTo(game.pos) ? o : a), null);
// how near one of these lets the enemy come
const berth = m =>
  shy(m)
    ? m.job === 'scout'
      ? Math.min(JOB.scout.shy, eyes(m) * 0.65)
      : JOB.jam.shy
    : scouting(m)
      ? SCOUT.keep
      : 0;
// where they want to be: a scout as far from the enemy as it can still see them, a jammer near enough to be heard and
// out of your line of fire. null if there is nowhere better than beside you
const station = m => {
  const scout = scouting(m),
    o = mark(),
    side = m.ally % 2 ? 1 : -1;
  if (o) {
    const r = scout ? Math.min(JOB.scout.shadow, eyes(m) * 0.88) : JOB.jam.station,
      // a scout keeps to the side it is on. A jammer stands on yours
      a = scout
        ? Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z)
        : Math.atan2(game.pos.x - o.p.x, game.pos.z - o.p.z) + side * 0.5,
      x = o.p.x + Math.sin(a) * r,
      z = o.p.z + Math.cos(a) * r;
    return within(x, z) ? [x, z] : null;
  }
  if (!scout) return null;
  // nobody yet: ahead of you, from side to side
  if (Math.abs(game.me.v) > 3) S.order.way = game.me.yaw + Math.PI;
  const [x, z] = ahead(),
    [wide, fast] = JOB.scout.sweep,
    // several scouts share the ground between them
    a = Math.sin(game.time * fast + m.ally * 1.6) * wide + Math.atan2(x - game.pos.x, z - game.pos.z),
    r = Math.hypot(x - game.pos.x, z - game.pos.z),
    X = game.pos.x + Math.sin(a) * r,
    Z = game.pos.z + Math.cos(a) * r;
  return within(X, Z) ? [X, Z] : [x, z];
};
const paint = () => {
  const some = mechs.some(m => m.ally);
  $('orders').hidden = !some;
  $('ordn').textContent = `Orders: ${order().n.toLowerCase()}`;
  for (const b of $('ordl').children) b.setAttribute('aria-pressed', b.dataset.o === S.order.what);
};
const set = what => {
  const was = S.order.what;
  S.order = { what, tgt: null, who: null, way: aim.y + Math.PI };
  if (ORDER[what].scout) S.order.who = team().find(m => m.job === 'scout') ?? best(team());
  for (const m of team())
    if (m.ai) {
      // where each of them stands now, for holding, and a fresh look at where to go
      m.ai.stand = [m.p.x, m.p.z];
      // an order in a campaign takes as long as they do. The rest of the time they are quick
      if (m.skills && was !== what) {
        m.ai.old = was;
        m.ai.slow = game.time + CREW.slow * Math.max(0, 1 - m.skills.orders * CREW.skills.orders.k - 0.01);
        m.ai.slow = Math.max(game.time, m.ai.slow + (game.me.craft?.slow ?? 0) + traits(m, 'slow'));
      }
      m.ai.pick = 0;
      m.ai.t = Math.min(m.ai.t, 0.1);
    }
  paint();
};
// yours to give. false if it makes no sense just now
const give = what => {
  if (S.mode !== 'play' || S.dead || game.paused || !mechs.some(m => m.ally)) return false;
  if (!team().length) {
    note('Nobody left to order');
    return false;
  }
  if (game.me.off > 0) {
    note('The radio is down');
    return false;
  }
  const t = S.tgt;
  if (ORDER[what].target && !(t && known(t))) {
    note('Aim at somebody first');
    return false;
  }
  set(what);
  if (ORDER[what].target) S.order.tgt = t;
  snd.order();
  note(
    S.order.who
      ? `${S.order.who.pilot} is scouting ahead`
      : `Squad: ${ORDER[what].say}${S.order.tgt ? ` ${t.K.name}` : ''}`,
  );
  say('cpu', `Squad: ${ORDER[what].say}${S.order.tgt ? ` ${t.K.name}` : ''}.`, 1, 'order', 2, 2);
  return true;
};
// an attack ends with its target, and they come back to you
const orderStep = dt => {
  const t = S.order.tgt,
    { lost } = order();
  if (S.order.who && !S.order.who.alive) {
    set('with');
    if (team().length) note('The scout is down. Squad is back with you');
    return;
  }
  if (!order().target) return;
  // out of sight behind a rock isn't lost yet
  S.order.gone = t?.track > 0 ? 0 : (S.order.gone || 0) + dt;
  if (t?.alive && S.order.gone < lost) return;
  set('with');
  if (team().length)
    note(t?.alive ? 'Target lost. Squad is back with you' : 'Target down. Squad is back with you');
};

$('ordl').innerHTML = NAMES.map(
  (k, i) => `<button data-o="${k}" title="${ORDER[k].d}"><b>${i + 1}</b> ${ORDER[k].n}</button>`,
).join('');
for (const b of $('ordl').children)
  b.onclick = () => {
    b.blur();
    if (give(b.dataset.o)) $('orders').classList.remove('open');
  };
$('ordn').onclick = () => {
  $('ordn').blur();
  $('orders').classList.toggle('open');
};
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = NAMES[/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] - 1];
  if (k) give(k);
});

export {
  ahead,
  berth,
  give,
  hushed,
  order,
  scoutSees,
  scouting,
  shy,
  station,
  jams,
  orderStep,
  paint as paintOrders,
  set as setOrder,
};
