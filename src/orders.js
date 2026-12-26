// What you tell your squad to do: keys 1 to 5, or the buttons under their names.
import { $ } from './core.js';
import { CREW, ORDER } from './balance.js';
import { S, game, mechs, note } from './state.js';
import { known } from './contacts.js';
import { say } from './radio.js';
import { snd } from './sound.js';

const NAMES = Object.keys(ORDER);
const team = () => mechs.filter(m => m.ally && m.alive);
// what one of them is doing about it: some take a moment to come round to an order
const order = m => ORDER[(m?.ai?.slow > game.time && m.ai.old) || S.order.what];
const paint = () => {
  const some = mechs.some(m => m.ally);
  $('orders').hidden = !some;
  $('ordn').textContent = `Orders: ${order().n.toLowerCase()}`;
  for (const b of $('ordl').children) b.setAttribute('aria-pressed', b.dataset.o === S.order.what);
};
const set = what => {
  const was = S.order.what;
  S.order = { what, tgt: null };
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
  note(`Squad: ${ORDER[what].say}${S.order.tgt ? ` ${t.K.name}` : ''}`);
  say('cpu', `Squad: ${ORDER[what].say}${S.order.tgt ? ` ${t.K.name}` : ''}.`, 1, 'order', 2, 2);
  return true;
};
// an attack ends with its target, and they come back to you
const orderStep = dt => {
  const t = S.order.tgt,
    { lost } = order();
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

export { give, order, orderStep, paint as paintOrders, set as setOrder };
