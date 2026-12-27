// What you tell your squad to do: keys 1 to 6, or the buttons under their names.
import { $ } from './core.js';
import { CREW, ORDER, SCOUT } from './balance.js';
import { S, aim, game, mechs, note } from './state.js';
import { MAP } from './maps.js';
import { clearTo, known } from './contacts.js';
import { sightOf } from './enemies.js';
import { mission } from './missions.js';
import { kit } from './kit.js';
import { say } from './radio.js';
import { snd } from './sound.js';

const NAMES = Object.keys(ORDER);
const REST = { ...ORDER.with, leash: SCOUT.rest };
const team = () => mechs.filter(m => m.ally && m.alive);
// what one of them is doing about it: some take a moment to come round to an order
const order = m => {
  const o = ORDER[(m?.ai?.slow > game.time && m.ai.old) || S.order.what];
  // only one goes scouting
  return o.scout && m && m !== S.order.who ? REST : o;
};
const scouting = m => !!m.ally && m === S.order.who && !!order(m).scout;
// on a quiet mission they stay close, until you point at somebody
const hushed = m => !!m.ally && !order(m).target && !!mission().quiet?.();
// whoever is hardest to see, sees furthest and is quickest
const best = l =>
  l.reduce((a, m) => {
    const { eyes = 0, hide = 0, ew = 0 } = m.skills ?? {},
      k =
        (m.K.camo ? 4 : 0) +
        eyes +
        hide +
        ew * 0.5 +
        (kit(m, 'optics') ? 1 : 0) +
        m.K.spd / 12 +
        (m.limp ?? 1) * 4 +
        m.hp.CT / m.max.CT;
    return !a || k > a[0] ? [k, m] : a;
  }, null)?.[1];
// where the scout should be: towards what the mission wants, or the way you were looking
const ahead = () => {
  const { x, z } = game.pos,
    to = mission().goal?.(),
    gap = to ? Math.hypot(to[0] - x, to[1] - z) : 0,
    a = to ? Math.atan2(to[0] - x, to[1] - z) : S.order.way;
  for (let d = to ? Math.min(gap, SCOUT.ahead) : SCOUT.ahead; ; d -= 40) {
    const X = x + Math.sin(a) * d,
      Z = z + Math.cos(a) * d;
    if (d < 60 || Math.hypot(X + 50, Z - 100) < MAP.edge - 40) return [X, Z];
  }
};
// what the scout can see, looking all round
const scoutSees = m => {
  const { who } = S.order;
  if (!who?.alive || !scouting(who) || !clearTo(who, m, sightOf(who) * SCOUT.eyes)) return false;
  if (!S.order.told.has(m)) {
    S.order.told.add(m);
    if (!m.K.fixed && !(m.track > 0))
      note(`${who.pilot}: ${m.K.name}, ${Math.round(m.p.distanceTo(game.pos) / 10) * 10} m from you`);
  }
  return true;
};
const paint = () => {
  const some = mechs.some(m => m.ally);
  $('orders').hidden = !some;
  $('ordn').textContent = `Orders: ${order().n.toLowerCase()}`;
  for (const b of $('ordl').children) b.setAttribute('aria-pressed', b.dataset.o === S.order.what);
};
const set = what => {
  const was = S.order.what;
  S.order = { what, tgt: null, who: null, way: aim.y + Math.PI, told: new Set() };
  if (ORDER[what].scout) S.order.who = best(team());
  for (const m of team())
    if (m.ai) {
      // where each of them stands now, for holding, and a fresh look at where to go
      m.ai.stand = [m.p.x, m.p.z];
      // an order in a campaign takes as long as they do. The rest of the time they are quick
      if (m.skills && was !== what) {
        m.ai.old = was;
        m.ai.slow = game.time + CREW.slow * Math.max(0, 1 - m.skills.orders * CREW.skills.orders.k - 0.01);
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

export { ahead, give, hushed, order, scoutSees, scouting, orderStep, paint as paintOrders, set as setOrder };
