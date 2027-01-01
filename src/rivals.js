// Enemy pilots with a name. They come instead of somebody in a wave, talk to you, break off when they have had enough,
// and may be let go. Who they are is in paper.js, what they remember in company.js; here they are only `game.plan.foes`:
//
//   id, n, p    their name twice, and what they look like
//   at          when they come: the number of a wave or a group, or `flag` when you have the fort's
//   k, fit      their mech and what is on it. armour, skill: share of the usual, and of the usual error
//   breaks      share of armour left when they break off. 0: never
//   pair        who they won't fight on without
//   leaves      seconds until they go of their own accord, without a shot. wait: seconds until they come at all
//   also        they come beside everybody else, and take nobody's place
//   lines       what they say, by moment: in, jab, hot, low, breaks, hold, alone, down
// How it went is written on the same entry, as `how`: down, spared or chased.
import { $, tmp } from './core.js';
import { KIND, RIVAL } from './balance.js';
import { S, game, mechs, note } from './state.js';
import { cam } from './ink.js';
import { VO, say } from './radio.js';
import { voice } from './voices.js';
import { face } from './faces.js';
import { free, mats } from './mechs.js';
import { known } from './contacts.js';
import { approach, send } from './waves.js';

const all = () => game.plan?.foes ?? [];
/* ---------- what they say ---------- */
const queue = [];
let talking = 0,
  speaker = null;
const hail = (r, what) => {
  const text = r.lines[what];
  if (text && !r.said?.has(what)) {
    (r.said ??= new Set()).add(what);
    // whatever they were saying is old news
    if (speaker === r) talking = Math.min(talking, 0);
    const i = queue.findIndex(([q]) => q === r);
    if (i >= 0) queue.splice(i, 1);
    queue.push([r, text]);
  }
};
// something has happened in the fight, and somebody in the story has a word to say about it: `says` in paper.js. Each is
// said once. Gives back whether there was anything to say
const moment = name => {
  const l = game.plan?.with?.says?.[name];
  if (!l || game.plan.told?.has(name)) return false;
  (game.plan.told ??= new Set()).add(name);
  for (const { who, text, p } of l) queue.push([{ id: who, n: p.n, p }, text, game.time]);
  return l.length > 0;
};
const hailStep = dt => {
  // what was worth saying half a minute ago no longer is
  while (queue[0]?.[2] < game.time - RIVAL.stale) queue.shift();
  // not on top of a title, or of Nan's lesson
  if (
    !$('lesson').hidden ||
    (talking -= dt) > 0 ||
    game.titleTime > 0 ||
    (VO.on && VO.cur && queue.length && talking > -RIVAL.wait) ||
    (!queue.length && talking <= -0.5)
  )
    return;
  const next = queue.shift();
  $('hail').hidden = !next;
  if (!next) return;
  const [r, text] = next;
  speaker = r;
  $('hail').innerHTML = `${face({ ...r.p, still: true })}<p><b></b><br><span></span></p>`;
  $('hail').classList.toggle('friend', !r.p.foe);
  $('hail').querySelector('b').textContent = r.n;
  $('hail').querySelector('span').textContent = text;
  // as long as it takes to read, or to say
  talking = Math.max(RIVAL.talk[0] + text.length * RIVAL.talk[1], voice(r.id, text, { radio: true }) + 0.6);
};

/* ---------- coming ---------- */
const coming = at => all().filter(r => r.at === at && !r.m);
// they take the place of whoever weighs about as much, so a named pilot makes a wave better, not longer
const instead = (f, l) => {
  const left = [...f];
  for (const r of l.filter(q => !q.also)) {
    const near = left.reduce(
      (a, k, i) =>
        a < 0 || Math.abs(KIND[k].t - KIND[r.k].t) < Math.abs(KIND[left[a]].t - KIND[r.k].t) ? i : a,
      -1,
    );
    if (near >= 0) left.splice(near, 1);
  }
  return left;
};
// the enemy's colours, on a mech that was built in ours
const theirs = { mine: 'foe', mineD: 'foe', mineL: 'foeL', mineG: 'foeL' };
// back: into ours, for somebody who has changed sides
const repaint = (m, back) =>
  m.root.traverse(o => {
    const k = Object.keys(theirs).find(q => mats[back ? theirs[q] : q] === o.material);
    if (k) o.material = mats[back ? k : theirs[k]];
  });
const bring = (r, x, z) => {
  const m = send(r.k, x, z, r.armour, r.fit);
  if (m.K.mine) repaint(m);
  Object.assign(m, { rival: r, pilot: r.n });
  Object.assign(r, { m, t: 0, calm: 0 });
  m.ai.skill = r.skill;
  if (r.leaves) m.ai.calm = 1e9;
  hail(r, 'in');
  moment(`rival:${r.id}`);
  if (!r.leaves) say('ctl', "That's no ordinary raider. Watch that one.", 2, 'rival', 60, 10);
  return m;
};

/* ---------- going ---------- */
const strengthOf = m => {
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  return Math.min(sum(m.hp) / sum(m.max), m.hp.CT / m.max.CT);
};
const breakOff = (r, why) => {
  const { m } = r;
  if (m.ai.flee) return;
  Object.assign(m.ai, { flee: true, calm: 0, prey: null, home: null });
  m.bonus = RIVAL.run;
  r.t = 0;
  hail(r, why);
  note(`${r.n} is breaking off`);
  if (!r.leaves) say('ctl', "They're breaking off. Let them go.", 2, 'breaks', 20, 6);
};
const gone = r => {
  r.how = r.chased ? 'chased' : 'spared';
  note(r.chased ? `${r.n} got away` : `You let ${r.n} go`);
  free(r.m);
  mechs.splice(mechs.indexOf(r.m), 1);
  if (S.tgt === r.m) S.tgt = null;
};
// only those you have met in this fight, and who came to fight
const rivalAims = () =>
  all()
    .filter(r => r.m && !r.leaves && r.at !== 'duel')
    .map(r => [
      r.how === 'spared'
        ? `Beat ${r.n}: you let them go`
        : r.how === 'chased'
          ? `Beat ${r.n}: they got away`
          : `Beat ${r.n}`,
      !r.how ? 'now' : r.how === 'chased' ? 'lost' : 'done',
      'also',
    ]);
const rivalStep = dt => {
  hailStep(dt);
  if (!all().length) return;
  if (S.fort?.state === 'carried')
    for (const r of coming('flag')) {
      const { x, z } = approach(1);
      bring(r, x, z);
    }
  const me = game.me,
    core = me.hp.CT / me.max.CT,
    limbs = Object.values(me.hp).filter(h => h <= 0).length;
  for (const r of all()) {
    const { m } = r;
    if (!m || r.how) continue;
    const pair = all().find(q => q.id === r.pair);
    if (!m.alive) {
      r.how = 'down';
      hail(r, 'down');
      continue;
    }
    r.t += dt;
    if (m.ai.flee) {
      // shots already in the air don't count, and neither do falling trees or an eager squad
      if (m.ai.shot && r.t > RIVAL.grace) r.chased = true;
      m.ai.shot = false;
      const d = Math.hypot(m.p.x - me.p.x, m.p.z - me.p.z);
      if (r.t > RIVAL.grace && (d > RIVAL.gone || (r.t > RIVAL.time && !known(m)) || r.t > RIVAL.time * 2))
        gone(r);
      continue;
    }
    if (r.leaves) {
      // shot at while standing there: then it is a fight after all
      if (strengthOf(m) < 0.97) {
        r.leaves = m.ai.calm = 0;
        hail(r, 'betrayed');
      } else if (r.t > r.leaves) breakOff(r);
      continue;
    }
    if (strengthOf(m) < RIVAL.low) hail(r, 'low');
    if (me.heat > RIVAL.hot) hail(r, 'hot');
    if (r.breaks && strengthOf(m) < r.breaks) {
      breakOff(r, 'breaks');
      continue;
    }
    // one of a pair won't stay alone, unless there is a score to settle
    if (r.breaks && pair?.m && (pair.how || pair.m.ai.flee)) {
      breakOff(r, pair.how === 'down' ? 'alone' : 'after');
      continue;
    }
    if (r.hold && core < RIVAL.mercy && core > 0) {
      r.hold = false;
      r.held = true;
      m.ai.calm = RIVAL.hold;
      hail(r, 'hold');
      note(`${r.n} is holding fire`);
    }
    if (m.ai.calm > 0) m.ai.calm -= dt;
    if (r.limbs != null && limbs > r.limbs && m.ai.see) hail(r, 'jab');
    r.limbs = limbs;
  }
  tags();
};

/* ---------- their names over their heads ---------- */
const tags = () => {
  const box = $('names'),
    l = all().filter(r => r.m?.alive && !r.how);
  while (box.children.length < l.length) box.append(document.createElement('span'));
  [...box.children].forEach((e, i) => {
    const m = l[i]?.m;
    if (m) {
      tmp.copy(m.p);
      tmp.y += 17 * m.K.sc;
      tmp.project(cam);
    }
    const on = m && known(m) && tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 1;
    e.hidden = !on;
    if (!on) return;
    e.textContent = l[i].n;
    e.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
  });
};
const clearRivals = () => {
  queue.length = 0;
  talking = 0;
  speaker = null;
  $('hail').hidden = true;
  voice(null);
  $('names').innerHTML = '';
};

export { hail, moment, repaint, rivalAims, bring, clearRivals, coming, instead, rivalStep };
