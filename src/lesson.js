// Nan on the radio, teaching you the first things while you play. What she says is in the story (`lesson` in paper.js).
// Here is when each thing has been learnt. Nobody comes until the walking, aiming and cooling are done with.
import { $, wrap } from './core.js';
import { GAP, LESSON } from './balance.js';
import { S, aim, foes, game, mechs } from './state.js';
import { STORY } from './paper.js';
import { face } from './faces.js';
import { known } from './contacts.js';
import { keyName } from './keys.js';
import { voice } from './voices.js';

let L = null;
const mates = () => mechs.some(m => m.ally && m.alive),
  leg = () => mechs.some(m => m.ai && !m.ally && (m.hp.LL <= 0 || m.hp.RL <= 0));
// on: does it make sense just now? done: have they got it? early: before the enemy is let in
const STEPS = {
  walk: { early: 1, done: () => (L.gone += Math.abs(game.me.v) * L.dt) > LESSON.walk },
  aim: { early: 1, done: () => Math.abs(wrap(aim.y - game.me.yaw)) > LESSON.turn },
  heat: { early: 1, done: () => game.me.heat > LESSON.hot },
  cool: { early: 1, on: () => game.me.heat > LESSON.cold, done: () => game.me.heat < LESSON.cold },
  legs: { on: () => foes().some(known), done: () => leg() || L.t > LESSON.talk * 2 },
  orders: { on: () => mates() && foes().some(known), done: () => S.order.what !== 'with' },
  end: { done: () => L.t > LESSON.talk },
};
const show = () => {
  const q = STORY.lesson.steps[L.i],
    p = STORY.people[STORY.lesson.who],
    touch = matchMedia('(pointer:coarse)').matches;
  $('lface').innerHTML = face({ ...p, still: true });
  $('lwho').textContent = p.n;
  $('lnum').textContent = `${L.i + 1} of ${STORY.lesson.steps.length}`;
  $('lsay').textContent = q.say;
  $('lkey').textContent = (touch && q.touch) || q.key || '';
  $('lskip').textContent = touch ? 'Skip' : `Skip (${keyName('KeyT')})`;
  voice(STORY.lesson.who, q.say, { radio: true });
};
const stop = () => {
  if (!L) return;
  L = null;
  $('lesson').hidden = true;
};
const taught = () => {
  try {
    localStorage.setItem('sumi-mech-taught', 'yes');
  } catch {}
};
const skip = () => {
  if (!L) return;
  stop();
  voice(null);
  taught();
};
const wasTaught = () => {
  try {
    return localStorage.getItem('sumi-mech-taught') === 'yes';
  } catch {
    return false;
  }
};
const lessonStep = dt => {
  if (!game.plan?.teach || S.fin) return stop();
  if (!L) {
    if (game.plan.taught) return;
    game.plan.taught = true;
    L = { i: -1, t: 0, gone: 0, wait: 0 };
  }
  L.dt = dt;
  const { steps } = STORY.lesson,
    now = STEPS[steps[L.i]?.id];
  // the enemy waits for you to find your feet
  if (!S.wave && steps.slice(Math.max(0, L.over ? L.i + 1 : L.i)).some(q => STEPS[q.id].early))
    S.next = GAP.first;
  if (now && !L.over) {
    L.t += dt;
    // long enough to have been read, and never for ever
    if ((L.t > LESSON.least && now.done()) || L.t > LESSON.most) {
      L.over = true;
      L.wait = LESSON.pause;
      $('lesson').hidden = true;
    }
    return;
  }
  if ((L.wait -= dt) > 0) return;
  const next = steps[L.i + 1];
  if (!next) {
    taught();
    return stop();
  }
  const N = STEPS[next.id];
  if (N.on && !N.on()) {
    // what makes no sense for this fight is left out
    if (N.early || (next.id === 'orders' && !mates())) L.i++;
    return;
  }
  L.i++;
  L.t = 0;
  L.over = false;
  $('lesson').hidden = false;
  show();
};
$('lskip').onclick = () => {
  $('lskip').blur();
  skip();
};

export { lessonStep, skip as skipLesson, wasTaught };
