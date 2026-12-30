// Sunny's biscuit tin before a fight: what is in it, who gets what, and what Sunny would do. Drag a biscuit onto a
// pilot, or pick one and then the pilot. What the things do is STIM in balance.js.
import { $, cap, clamp } from './core.js';
import { ADVICE, CREW, JOB, KIND, STIM } from './balance.js';
import { STORY } from './paper.js';
import { C, byId } from './company.js';
import { SKILLS, dose, doses, due, full, inFight, ready } from './crew.js';
import { figures } from './compare.js';
import { sizeUp } from './squad.js';
import { face } from './faces.js';
import { icon } from './icons.js';

const ODDS = {
  sick: ['sick after', 'are shaking and out of sorts for days afterwards'],
  fog: ['no experience', 'remember nothing of it, and get no experience'],
};
const pct = n => `${Math.min(100, Math.round(n * 100))}%`;
// each skill a dose would raise for this pilot: from what, to what
const lift = (p, k) => {
  const { stim } = p,
    level = v => {
      if (v) p.stim = v;
      else delete p.stim;
      return inFight(p);
    },
    from = level(null),
    to = level(k);
  level(stim);
  return SKILLS.filter(s => to[s] !== from[s]).map(s => ({ s, from: from[s], to: to[s] }));
};
const inWords = l =>
  l
    .map(({ s, from, to }) => {
      const K = CREW.skills[s];
      return `${K.n} ${from} to ${to}: ${K.does.replace('#', pct(to * K.k))}${from ? `, not ${pct(from * K.k)}` : ''}`;
    })
    .join('. ');
const inShort = l =>
  l.length === SKILLS.length
    ? 'Every skill +1'
    : l.map(({ s, from, to }) => `${CREW.skills[s].n} ${from} to ${to}`).join(', ');
const danger = k => {
  const D = STIM[k];
  return D.risk ? `${Math.round(D.risk * 100)} in 100 ${ODDS[D.bad][1]}.` : 'No side effects.';
};

/* ---------- what Sunny would do ---------- */
// what a point of each skill is worth to this pilot, in this mech and with this job
const wants = p => {
  const m = byId(p.mech),
    { job, role } = sizeUp({ ...m, f: 'std', j: p.job }),
    likes = ADVICE.likes[job] ?? ADVICE.likes[role],
    F = figures(`own:${m.id}`),
    // 0 for guns the mech can cool, 1 for those that make twice as much heat
    hot = clamp(F.hot / Math.max(0.1, F.run) - 1, 0, 1);
  return s => (likes[s] ?? 0) * (s === 'cool' ? hot : 1);
};
// the skill they should learn next, and why. Nothing for somebody without a mech
const next = p => {
  if (full(p) && !due(p)) return null;
  if (!byId(p.mech)) return null;
  const want = wants(p),
    s = SKILLS.filter(s => p.skills[s] < CREW.top).sort((a, b) => want(b) - want(a))[0];
  return s && want(s) > 0 ? { s, why: reason({ p, for: s }) } : null;
};
// how much a dose is worth to them, after the price and the risk. Also the skill that counts most
const value = (p, k) => {
  const want = wants(p),
    D = STIM[k],
    // nobody loses experience who has nothing left to learn
    dread = D.bad === 'fog' && full(p) ? 0 : (ADVICE.dread[D.bad] ?? 0) * (D.risk ?? 0),
    gains = lift(p, k).map(({ s, from, to }) => {
      const top = 1 / CREW.skills[s].k,
        more = Math.min(top, to) - Math.min(top, from);
      return [s, more * want(s)];
    });
  return {
    p,
    k,
    for: gains.reduce((a, q) => (q[1] > a[1] ? q : a), ['', 0])[0],
    worth: gains.reduce((a, q) => a + q[1], 0) - dread - D.cost * ADVICE.cost,
  };
};
// who should have what: the best use first, one each, as far as the tin goes
const advice = going => {
  const all = going
      .flatMap(p => Object.keys(C.d.stims).map(k => value(p, k)))
      .filter(q => q.worth >= ADVICE.least)
      .sort((a, b) => b.worth - a.worth),
    left = { ...C.d.stims },
    plan = new Map();
  for (const q of all)
    if (left[q.k] > 0 && !plan.has(q.p)) {
      left[q.k]--;
      plan.set(q.p, q);
    }
  return plan;
};
const reason = ({ p, for: s }) => {
  const m = KIND[byId(p.mech).k].name;
  return {
    aim: 'to hit more',
    dodge: 'to get hit less',
    cool: `the ${m} runs hot`,
    orders: 'to do as you say',
    guns: 'to keep the guns going',
    load: 'to shoot more often',
    eyes: 'to see them first',
    ew: 'to jam them harder',
    hide: 'to stay unseen',
    decoy: 'to throw off missiles',
  }[s];
};

/* ---------- the page ---------- */
// the one picked up, waiting for a pilot
let picked = null;
const going = () => C.d.pilots.filter(p => p.in && ready(p) && byId(p.mech));
const biscuit = k => `<span class="bis${STIM[k].risk ? ' risky' : ''}">${icon(`s:${k}`)}</span>`;
const seat = (p, tip) => {
  const k = p.stim,
    D = STIM[k],
    m = byId(p.mech),
    hint = !k && tip && doses(tip.k, p) > 0 ? tip : null,
    l = k ? lift(p, k) : hint ? lift(p, hint.k) : [],
    label = k
      ? `${p.name} has ${D.n.toLowerCase()}. Take it back`
      : picked
        ? `Give ${STIM[picked].n.toLowerCase()} to ${p.name}`
        : hint
          ? `Give ${p.name} ${STIM[hint.k].n.toLowerCase()}, as Sunny would`
          : `Nothing for ${p.name}`;
  return `<div class="seat${k ? ' has' : hint ? ' hint' : ''}" data-seat="${p.id}">
    ${face({ look: p.look, n: p.name })}<div><b>${p.name}</b><small>${KIND[m.k].name}${p.job && JOB[p.job] && p.job !== 'own' ? `, ${JOB[p.job].n.toLowerCase()}` : ''}</small></div>
    <button class="slot" data-slot="${p.id}" aria-label="${label}">${k ? biscuit(k) : hint ? biscuit(hint.k) : '<span class="bis none"></span>'}</button>
    <p>${
      k
        ? `${inShort(l)}${D.risk ? `. <i>${Math.round(D.risk * 100)}% ${ODDS[D.bad][0]}</i>` : ''}`
        : hint
          ? `<em>${STIM[hint.k].n}</em>, ${reason(hint)}`
          : tip
            ? 'Nothing left for them'
            : 'Fine as they are'
    }</p></div>`;
};
const REST =
  'Drag a biscuit onto a pilot, or press one and then the pilot. It lasts for this fight and is used up.';
const about = k => `<b>${STIM[k].n}</b>: ${STIM[k].d}`;
const tin = () => {
  const l = going(),
    all = Object.keys(C.d.stims);
  if (!all.length || !l.length) return '';
  if (picked && !(doses(picked) > 0)) picked = null;
  const plan = advice(l),
    same = l.every(p => (p.stim ?? null) === (plan.get(p)?.k ?? null)),
    given = l.some(p => p.stim);
  return `<h3>Out of Sunny’s biscuit tin</h3>
  <section class="tin" aria-label="Sunny’s biscuit tin">
    <div class="lid" data-lid>${all
      .map(k => {
        const n = doses(k);
        return `<button data-dose="${k}" aria-pressed="${picked === k}"${n < 1 ? ' disabled' : ''} aria-label="${STIM[k].n}, ${n} left">${biscuit(k)}<span>${STIM[k].n}<b>${n ? `${n} left` : 'none left'}</b></span></button>`;
      })
      .join('')}</div>
    <div class="seats">${l.map(p => seat(p, plan.get(p))).join('')}</div>
    <div class="tell"><p id="tell" role="status">${picked ? `${about(picked)} Now press a pilot.` : REST}</p>${
      plan.size && !same ? '<button class="ln" data-tin="advice">Do as Sunny would</button>' : ''
    }${given ? '<button class="ln" data-tin="none">All back in the tin</button>' : ''}</div>
    ${plan.size ? '' : '<p class="meta">Sunny would keep the lid on: nothing in there is worth it for these pilots.</p>'}
  </section>`;
};

/* ---------- giving and taking ---------- */
const who = id => C.d.pilots.find(p => p.id === +id);
// `from`: the pilot it was taken off, who gets what this one had
const give = (p, k, from) => {
  if (from === p) return;
  const had = p.stim;
  if (from) dose(from, null);
  dose(p, k);
  if (from && had) dose(from, had);
};
const say = html => {
  const e = $('tell');
  if (e) e.innerHTML = html;
};
// what a pilot would get out of it, in full
const spell = (p, k) =>
  `<b>${STIM[k].n}</b> for ${p.name}. ${cap(inWords(lift(p, k)))}. <span class="${STIM[k].risk ? 'warn' : ''}">${danger(k)}</span>`;
// `repaint` draws the page again after a change
const openTin = (root, repaint) => {
  let drag = null,
    // a drag ends with a click, which isn't one
    dragged = 0;
  const again = q => {
    repaint();
    root.querySelector(q)?.focus({ preventScroll: true });
  };
  const over = e => {
    const t = document.elementFromPoint(e.clientX, e.clientY);
    return t?.closest?.('[data-seat], [data-lid]') ?? null;
  };
  const stop = () => {
    drag?.ghost?.remove();
    for (const e of root.querySelectorAll('.over')) e.classList.remove('over');
    root.querySelector('.tin')?.classList.remove('dragging');
    drag = null;
  };
  root.addEventListener('pointerdown', e => {
    // a new press, however soon after a drag
    dragged = 0;
    const b = e.target.closest('[data-dose]:not(:disabled), .has [data-slot]');
    if (!b || e.button) return;
    const from = b.dataset.slot ? who(b.dataset.slot) : null;
    stop();
    drag = { k: from ? from.stim : b.dataset.dose, from, x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'ghost';
      drag.ghost.innerHTML = biscuit(drag.k);
      document.body.append(drag.ghost);
      root.querySelector('.tin').classList.add('dragging');
    }
    drag.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
    const at = over(e);
    if (at === drag.at) return;
    drag.at?.classList.remove('over');
    drag.at = at;
    at?.classList.add('over');
    say(
      at?.dataset.seat
        ? spell(who(at.dataset.seat), drag.k)
        : at && drag.from
          ? 'Back in the tin.'
          : about(drag.k),
    );
  });
  addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { ghost, k, from } = drag,
      at = ghost && over(e);
    stop();
    if (!ghost) return;
    dragged = performance.now();
    picked = null;
    if (at?.dataset.seat) give(who(at.dataset.seat), k, from);
    // off the pilot, wherever it lands
    else if (from) dose(from, null);
    repaint();
  });
  addEventListener('pointercancel', stop);
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-dose], [data-seat], [data-tin]');
    if (!b || (dragged && performance.now() - dragged < 80)) return;
    const { dose: k, seat: id, tin: all } = b.dataset;
    if (k) {
      picked = picked === k ? null : k;
      return again(`[data-dose="${k}"]`);
    }
    if (all) {
      const l = going(),
        plan = all === 'advice' ? advice(l) : new Map();
      picked = null;
      for (const p of l) dose(p, null);
      for (const [p, q] of plan) dose(p, q.k);
      return again('[data-slot]');
    }
    const p = who(id),
      tip = advice(going()).get(p);
    if (picked) give(p, picked);
    else if (p.stim) dose(p, null);
    else if (tip && doses(tip.k, p) > 0) dose(p, tip.k);
    else return;
    picked = null;
    again(`[data-slot="${id}"]`);
  });
  // more about whatever is pointed at, or has the keyboard
  const tell = e => {
    const b = e.target.closest?.('[data-dose], [data-seat]');
    if (!b || drag?.ghost) return;
    if (b.dataset.dose) return say(about(b.dataset.dose));
    const p = who(b.dataset.seat),
      k = picked ?? p.stim ?? advice(going()).get(p)?.k;
    if (k) say(spell(p, k));
  };
  root.addEventListener('pointerover', tell);
  root.addEventListener('focusin', tell);
  root.addEventListener('pointerout', e => {
    if (e.target.closest?.('.tin') && !e.relatedTarget?.closest?.('.tin') && !drag?.ghost)
      say(picked ? `${about(picked)} Now press a pilot.` : REST);
  });
  addEventListener('keydown', e => {
    if (e.code !== 'Escape' || !(drag || picked)) return;
    stop();
    picked = null;
    repaint();
  });
};

export { advice, next, openTin, tin };
