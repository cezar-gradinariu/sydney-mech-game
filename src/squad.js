// Your squad: choosing it before the drop, putting it on the field, and how much stronger the enemy gets for it.
import { dress } from './scars.js';
import { cause } from './cause.js';
import { $, cap, clamp, tmp, dice } from './core.js';
import { CREW, EWAR, JOB, KIND, MELEE, ROLE, SEC, SQUAD, WP } from './balance.js';
import { G1, S, game, mechs, note } from './state.js';
import { cam, scene } from './ink.js';
import { boxG } from './geometry.js';
import { free, mk, pose } from './mechs.js';
import { terrain } from './collision.js';
import { HG, inside, lively, quick, standard, unfit } from './hangar.js';
import { copy, fitRole, paste } from './layouts.js';
import { place, wakeUp } from './waves.js';
import { mission } from './missions.js';
import { say } from './radio.js';
import { explain } from './picker.js';
import { unseen } from './assists.js';
import { jams, paintOrders, scouting, setOrder } from './orders.js';
import { stored } from './saves.js';

// how many come along, and what each of the four pilots drives: mech, layout, and their job, `j`, a name in JOB. A layout is a number in ROLE, `std`
// for the standard fit, or `own` for the one you made in the bay
const SQ = { n: 0, list: SQUAD.ideas[0].mates.map(([k, f]) => ({ k, f })) };
try {
  const d = stored('sumi-mech-squad');
  if (d) {
    if (Number.isInteger(d.n)) SQ.n = clamp(d.n, 0, SQUAD.most);
    SQ.list.forEach((q, i) => {
      const { k, f, j } = d.list?.[i] || {};
      if (j in JOB) q.j = j;
      if (KIND[k]?.mine) q.k = k;
      if (ROLE[f] || f === 'std' || f === 'own') q.f = f;
    });
  }
} catch {}
const chosen = () => game.team ?? SQ.list.slice(0, SQ.n);

/* ---------- mechs with a layout ---------- */
// the bay's workings, borrowed for a moment. What you have fitted yourself is put back
const fitted = ({ k, f, fit }, use) => {
  const was = copy(k);
  // a campaign keeps a fit for each mech of its own
  if (fit) paste(k, fit);
  else if (ROLE[f]) fitRole(k, ROLE[f]);
  else if (f === 'std' || unfit(k)) standard(k);
  try {
    return use(k);
  } finally {
    paste(k, was);
  }
};
// the distance a pilot wants with these weapons, and how they will fight. The short-ranged ones weigh most
const manner = (sl, K) => {
  // one that hides gets as close as it can
  if (K?.camo) return { range: EWAR.ambush.near, role: 'brawl' };
  // and one with a claw has to be close to use it
  if (K?.built?.LA) return { range: MELEE.near, role: 'brawl' };
  let t = 0,
    u = 0;
  for (const s of ['RA', 'LA', 'LT', 'RT']) {
    const w = sl[s];
    if (!SQUAD.likes[w]) continue;
    t += WP[w].t;
    u += WP[w].t / SQUAD.likes[w];
  }
  const range = u ? t / u : 100;
  return {
    range,
    role: range < SQUAD.manner[0] ? 'brawl' : range > SQUAD.manner[1] ? 'standoff' : 'skirmish',
  };
};
// what they do with it: their job comes before what their weapons are good for
const jobbed = ({ range, role }, j) => ({ range: range * (JOB[j]?.range ?? 1), role: JOB[j]?.role ?? role });
// the job a pilot can do with what is fitted: nobody jams without a jammer
const jammer = k => Object.values(HG.mod[k]).some(q => q.jammer || q.hush);
const jobOf = (j, k) => (!(j in JOB) || (j === 'jam' && !jammer(k)) ? 'own' : j);
const speed = k => Math.round(KIND[k].spd * quick(k) * lively(k).spd * 3.6);
const about = q =>
  fitted(q, k => ({
    ...jobbed(manner(HG.lo[k], KIND[k]), jobOf(q.j, k)),
    job: jobOf(q.j, k),
    jammer: jammer(k),
    speed: speed(k),
    arms: [...KIND[k].slots.map(s => HG.lo[k][s]), ...Object.values(KIND[k].built ?? {})].filter(
      w => w !== 'none',
    ),
  }));

/* ---------- on the field ---------- */
// everybody who dropped with you, standing or not
const mates = [];
const dismiss = () => {
  for (const { m } of mates) {
    if (!m.gone) free(m);
    m.root.traverse(n => n.geometry && n.geometry !== boxG && n.geometry.dispose());
    for (const a of Object.values(m.arms)) if (a.off) scene.remove(a.g);
    const i = mechs.indexOf(m);
    if (i > 0) mechs.splice(i, 1);
  }
  mates.length = 0;
};
// what somebody gets out of knowing a kind of mech, in steps from 0 to 3
const getUsedTo = (m, n = 0) => {
  m.knows = n;
  const k = 1 + n * CREW.know.act;
  if (n) m.act = { ...m.act, acc: m.act.acc * k, turn: m.act.turn * k };
};
const build = (q, i) =>
  fitted(q, k => {
    const m = mk(k, { ...HG.lo[k] }, false, { ...HG.ar[k] }, structuredClone(inside(k)));
    Object.assign(m, {
      ally: i + 1,
      pilot: q.name ?? SQUAD.pilots[i],
      kills: 0,
      skills: q.skills,
      bonus: quick(k),
      act: lively(k),
      job: jobOf(q.j, k),
      fit: { n: '', ...jobbed(manner(m.sl, m.K), jobOf(q.j, k)) },
    });
    getUsedTo(m, q.knows);
    if (q.m) dress(m, q.m);
    mechs.push(m);
    mates.push({ m, name: m.pilot, guest: q.guest, fit: copy(k) });
    return m;
  });
// one of your own mechs against you, as it is fitted, in a mock fight: k, fit and name
const opponent = (q, x, z) =>
  fitted(q, k => {
    const m = mk(k, { ...HG.lo[k] }, false, { ...HG.ar[k] }, structuredClone(inside(k)));
    Object.assign(m, { pilot: q.name, bonus: quick(k), act: lively(k), kills: 0 });
    m.fit = { n: '', ...jobbed(manner(m.sl, m.K), jobOf('own', k)) };
    mechs.push(m);
    place(m, x, z);
    m.yaw = m.ty = Math.atan2(-(game.pos.x - m.p.x), -(game.pos.z - m.p.z));
    wakeUp(m);
    pose(m, 0);
    return m;
  });
// beside you, for a fight
const deploy = () => {
  dismiss();
  chosen().forEach((q, i) => {
    const m = build(q, i),
      a = game.me.yaw,
      [x, z] = SQUAD.spots[i];
    place(
      m,
      game.pos.x + x * Math.cos(a) + z * Math.sin(a),
      game.pos.z - x * Math.sin(a) + z * Math.cos(a),
      16,
    );
    m.yaw = m.ty = a;
    wakeUp(m);
    if (m.skills) m.ai.skill = (1 - m.skills.aim * CREW.skills.aim.k) * (1 - (m.knows ?? 0) * CREW.know.aim);
    pose(m, 0);
  });
  setOrder('with');
};
// behind you, for the picture on the start screen
const lineUp = () => {
  dismiss();
  chosen().forEach((q, i) => {
    const m = build(q, i),
      [x, z] = SQUAD.pose[i],
      X = game.pos.x + x,
      Z = game.pos.z + z;
    m.p.set(X, Math.max(terrain(X, Z), game.pos.y - 3), Z);
    m.g = m.p.y;
    m.yaw = m.ty = game.me.yaw + (i % 2 ? 0.2 : -0.2);
    pose(m, 0);
  });
};
// off after somebody, whatever the orders. o: who, or whoever is nearest
const rush = (m, o, secs) => {
  m.rash = game.time + secs;
  if (o) Object.assign(m.ai, { foe: o, mem: secs });
};
const squadLoss = m => {
  for (const o of mechs) if (o.mourn && o.alive && o !== m) o.mourns = game.time + o.mourn;
  const left = mates.some(q => q.m.alive);
  note(`${m.pilot} is down`);
  say(
    'ctl',
    left ? 'One of yours is doon.' : "That's the last of yer squad. You're on yer own, lad.",
    3,
    'mate',
    1,
  );
};

/* ---------- how strong the enemy is ---------- */
// you alone are 1. Only those still standing count, so losing one makes the next wave smaller
const strength = (kinds = mates.filter(q => q.m.alive && !q.guest).map(q => q.m.kind)) =>
  kinds.reduce((a, k) => a + SQUAD.worth * (KIND[k].t / 55) ** SQUAD.heavy, 1);
// and with your own weight, which is what a wave is made to match
const might = (kinds, t = game.me.K.t) => Math.max(1, strength(kinds) - 1 + (t / 55) ** SQUAD.own);
// a line of enemies made to match: one or two more, heavier ones in place of light ones, and thicker armour for what is
// left over
const muster = (line, k = might()) => {
  const tons = l => l.reduce((a, q) => a + KIND[q].t, 0),
    any = l => l[(dice() * l.length) | 0],
    f = [...line],
    // two of a kind are plenty, or a strong wave is five of the same
    fresh = l => {
      const q = l.filter(k => f.filter(o => o === k).length < (KIND[k].rare ? 1 : SQUAD.same));
      return any(q.length ? q : l);
    };
  let more = tons(line) * (k - 1);
  const add = most => {
    for (let i = 0; line.length && f.length < most; i++) {
      const pick = fresh(SQUAD.like.find(l => l.includes(line[i % line.length])));
      if (more < KIND[pick].t * 0.6) return;
      f.push(pick);
      more -= KIND[pick].t;
    }
  };
  add(Math.min(SQUAD.foes, line.length + Math.floor((k - 1) * SQUAD.more)));
  // one rung up for somebody, for as long as there is weight for it
  for (let i = 0; i < 40 && more > 8; i++) {
    const n = (dice() * f.length) | 0,
      up = SQUAD.rungs[SQUAD.rungs.findIndex(l => l.includes(f[n])) + 1],
      pick = SQUAD.rungs.some(l => l.includes(f[n])) && up && fresh(up),
      gain = pick ? KIND[pick].t - KIND[f[n]].t : 0;
    if (!gain || gain > more + 10) continue;
    f[n] = pick;
    more -= gain;
  }
  add(SQUAD.foes);
  return { f, armour: clamp(1 + Math.max(0, more) / tons(f), 1, SQUAD.armour) };
};

/* ---------- in the fight ---------- */
const bars = [];
const squadHud = slow => {
  if (bars.length !== mates.length || bars.some((b, i) => b.m !== mates[i].m)) {
    bars.length = 0;
    $('mates').innerHTML = $('tags').innerHTML = '';
    for (const { m, name } of mates) {
      const row = document.createElement('small'),
        tag = document.createElement('span');
      row.innerHTML = `<svg aria-hidden="true"><use href="#i-${m.kind}"/></svg><span class="who">${name}</span><span class="bar"><i></i></span><span class="got"></span>`;
      tag.textContent = name;
      $('mates').append(row);
      $('tags').append(tag);
      bars.push({ m, name, row, tag });
    }
    paintOrders();
  }
  for (const { m, name, row, tag } of bars) {
    tmp.copy(m.p);
    tmp.y += 17 * m.K.sc;
    tmp.project(cam);
    const on = m.alive && tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 1;
    tag.hidden = !on;
    if (on)
      tag.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
    if (!slow) continue;
    tag.textContent = name + (m.jamOn ? ', jamming' : m.job === 'scout' && scouting(m) ? ', scouting' : '');
    // what's left of the core, or of everything if that is less
    const all =
        Object.values(m.hp).reduce((a, b) => a + b, 0) / Object.values(m.max).reduce((a, b) => a + b, 0),
      k = m.alive ? Math.min(all, m.hp.CT / m.max.CT) : 0;
    row.classList.toggle('lost', !m.alive);
    row.classList.toggle('low', k < 0.35);
    row.querySelector('i').style.transform = `scaleX(${k})`;
    row.querySelector('.got').textContent =
      `${m.kills} ${m.kills === 1 ? 'kill' : 'kills'}` +
      (m.assists ? `, ${m.assists} ${m.assists === 1 ? 'assist' : 'assists'}` : '');
  }
};
const names = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
// everybody who dropped, for the report after a fight. `state` says what is left of a mech, as shares of each section
const share = m => Object.fromEntries(SEC.map(s => [s, clamp(m.hp[s] / m.max[s], 0, 1)]));
const left = (m, hp) => {
  const all = SEC.reduce((a, s) => a + m.max[s], 0);
  return SEC.reduce((a, s) => a + hp[s] * m.max[s], 0) / all;
};
const roster = (state = share) =>
  [{ m: game.me, name: 'You', fit: copy(game.me.kind) }, ...mates].map(({ m, name, fit, guest }, i) => ({
    name,
    guest,
    k: m.kind,
    fit,
    hp: state(m),
    // one that only lost its legs comes home whole but for them
    alive: m.alive || !!m.felled,
    left: left(m, state(m)),
    did: Math.round(m.did || 0),
    took: Math.round(m.took || 0),
    kills: i ? m.kills : G1.kills,
    assists: m.assists || 0,
    finds: m.finds || 0,
    astray: m.astray || 0,
    unseen: unseen(m),
    cause: cause(m),
  }));
// for the end screen: who destroyed how many, adding up to the total, and who is missing
const squadTally = () => {
  const row = (name, kills, more = '') =>
      `<tr><th scope="row">${name}</th><td>${kills}</td><td>${more}</td></tr>`,
    { heads, kills, squad } = G1;
  $('tally').hidden = !mates.length;
  $('tally').innerHTML =
    '<tr><th scope="col">Pilot</th><th scope="col">Kills</th><td></td></tr>' +
    row('You', kills, heads ? `${heads} by headshot` : '') +
    mates.map(({ m, name }) => row(name, m.kills, m.alive ? '' : 'lost')).join('') +
    row('Total', kills + squad);
};

/* ---------- the squad screen ---------- */
// the jobs to pick from
const jobList = (j, can) =>
  Object.entries(JOB)
    .map(
      ([k, J]) =>
        `<option value="${k}"${k === j ? ' selected' : ''}${k === 'jam' && !can ? ' disabled' : ''}>${J.n}${k === 'jam' && !can ? ' (no jammer)' : ''}</option>`,
    )
    .join('');
// each line of the list of jobs says all about it
explain('[data-job], [data-of=j]', {
  row: v => `<span>${JOB[v].n}</span>`,
  card: v => (JOB[v] ? `<b>${JOB[v].n}</b>${JOB[v].d}${v === 'jam' ? ' It takes a jammer.' : ''}` : ''),
});
const MINE = Object.keys(KIND)
    .filter(k => KIND[k].mine && (!KIND[k].by || KIND[k].rare))
    .sort((a, b) => KIND[a].t - KIND[b].t),
  DOES = { brawl: 'goes in close', skirmish: 'circles', standoff: 'keeps its distance' };
$('sqr').innerHTML = SQUAD.pilots
  .map(
    (p, i) => `<div class="mate" data-i="${i}">
      <svg aria-hidden="true"></svg><b>${p}</b>
      <select data-of="k" aria-label="${p}’s mech">${MINE.map(k => `<option value="${k}">${KIND[k].name}, ${KIND[k].t} t</option>`).join('')}</select>
      <select data-of="f" aria-label="${p}’s layout">${ROLE.map((r, n) => `<option value="${n}">${r.n}</option>`).join('')}<option value="std">Standard fit</option><option value="own">Your fit from the bay</option></select>
      <select data-of="j" aria-label="${p}’s job">${jobList('own', true)}</select>
      <small></small>
    </div>`,
  )
  .join('');
$('sqn').innerHTML = Array.from(
  { length: SQUAD.most + 1 },
  (_, i) => `<button data-n="${i}">${i ? `+${i}` : 'Just me'}</button>`,
).join('');
// weapons by name, and how many of each
const tally = l =>
  [...new Set(l)]
    .map(
      w =>
        WP[w].n.toLowerCase() +
        (l.filter(q => q === w).length > 1 ? ` ×${l.filter(q => q === w).length}` : ''),
    )
    .join(', ');
const advice = () => {
  const me = {
      ...manner(HG.lo[HG.kind], KIND[HG.kind]),
      speed: HG.eng[HG.kind] === 'none' ? 0 : speed(HG.kind),
    },
    team = chosen().map((q, i) => ({ ...about(q), ...q, name: SQUAD.pilots[i] })),
    has = r => [me, ...team].some(q => q.role === r && !JOB[q.job]?.keeps),
    slow = team.filter(q => q.speed < me.speed * 0.6).sort((a, b) => a.speed - b.speed)[0],
    say = [];
  if (!team.length) return 'Alone, you meet the usual waves.';
  if (!has('brawl')) say.push('Nobody goes in close, so nothing stops them reaching you.');
  if (!has('standoff')) say.push('Nobody reaches far, so their snipers get the first shots.');
  if (slow)
    say.push(
      `${slow.name}’s ${KIND[slow.k].name} does ${slow.speed} km/h to your ${me.speed}, and will fall behind.`,
    );
  return (
    say.slice(0, 2).join(' ') ||
    'A good spread: somebody in close, somebody far back, and nobody left behind.'
  );
};
const threat = () => {
  const k = might(
    chosen().map(q => q.k),
    KIND[HG.kind].t,
  );
  if (k === 1) return [k, ''];
  // picks vary a little, so this is an average
  const count = line => {
    let n = 0;
    for (let i = 0; i < 20; i++) n += muster(line, k).f.length;
    return Math.round(n / 20);
  };
  const { foes: text } = mission();
  return [k, typeof text === 'string' ? text : text(count)];
};
const paintSquad = () => {
  const team = chosen();
  $('sqd').innerHTML = team.length
    ? `${team.map(q => `<svg class="mi" aria-hidden="true"><use href="#i-${q.k}"/></svg>`).join('')}<span>Squad of ${team.length + 1}<small>${names(team.map((q, i) => SQUAD.pilots[i]))}</small></span>`
    : '<span>Pick a squad<small>You go alone</small></span>';
  if ($('squad').hidden) return;
  $('go2').disabled = !window.__ready;
  for (const b of $('sqn').children) b.setAttribute('aria-pressed', +b.dataset.n === SQ.n);
  for (const e of $('sqr').children) {
    const q = SQ.list[e.dataset.i];
    e.hidden = +e.dataset.i >= SQ.n;
    if (e.hidden) continue;
    const a = about(q);
    e.querySelector('svg').innerHTML = `<use href="#i-${q.k}"/>`;
    e.querySelector('[data-of=k]').value = q.k;
    e.querySelector('[data-of=f]').value = q.f;
    e.querySelector('[data-of=j]').innerHTML = jobList(a.job, a.jammer);
    e.querySelector('small').textContent =
      `${cap(tally(a.arms))}. ${a.speed} km/h, ${a.job === 'own' ? DOES[a.role] : JOB[a.job].does}.`;
  }
  $('sqa').textContent = advice();
  const [k, words] = threat();
  $('sqt').querySelector('i').style.transform = `scaleX(${clamp(k / 4, 0, 1)})`;
  $('sqt').querySelector('span').textContent =
    k > 1 ? `Enemy strength ×${k.toFixed(1)}: ${words}.` : 'Enemy strength ×1.';
};
const change = () => {
  try {
    localStorage.setItem('sumi-mech-squad', JSON.stringify(SQ));
  } catch {}
  $('sqi').textContent = '';
  lineUp();
  paintSquad();
};
for (const b of $('sqn').children)
  b.onclick = () => {
    SQ.n = +b.dataset.n;
    change();
  };
for (const e of $('sqr').querySelectorAll('select'))
  e.onchange = () => {
    const v = e.value,
      { of } = e.dataset;
    SQ.list[e.closest('.mate').dataset.i][of] = of === 'f' && ROLE[v] ? +v : v;
    change();
  };
// goes round the ideas. Those who do what you don't come first, so a small squad gets them
let turn = -1;
$('sqs').onclick = () => {
  turn = (turn + 1) % SQUAD.ideas.length;
  const I = SQUAD.ideas[turn],
    { role } = manner(HG.lo[HG.kind]),
    l = I.mates.map(([k, f]) => ({ k, f }));
  l.sort((a, b) => (about(a).role === role) - (about(b).role === role));
  SQ.list = l;
  SQ.n ||= SQUAD.most;
  change();
  $('sqi').textContent = `${I.n}: ${I.d}`;
};
const show = v => {
  $('squad').hidden = !v;
  $('start').hidden = v;
  $('cred').hidden = v;
  paintSquad();
  $(v ? 'sqs' : 'sqd').focus({ preventScroll: true });
};
$('sqd').onclick = () => show(true);
$('sqb').onclick = () => show(false);
$('go2').onclick = () => $('go').onclick();
addEventListener('keydown', e => {
  if (e.code === 'Escape' && !$('squad').hidden) show(false);
});

export {
  SQ,
  deploy,
  fitted,
  getUsedTo,
  jobList,
  lineUp,
  mates,
  might,
  muster,
  opponent,
  paintSquad,
  roster,
  rush,
  about as sizeUp,
  squadHud,
  squadLoss,
  squadTally,
  strength,
};
