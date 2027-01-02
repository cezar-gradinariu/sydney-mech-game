// Two jobs at once: while you are on one job, a second crew does another without you. Who goes and in what decides the
// odds, which are shown before anybody leaves, and what comes of it is rolled when they are home again. Nothing here
// draws anything (see base.js). The numbers are SECOND in balance.js, what they say is in harbour.js.
import { clamp, dice, ri } from './core.js';
import { BOSS, COMPANY, KIND, LEVEL, SCARS, SEC, SECOND, WP } from './balance.js';
import { STORY } from './paper.js';
import { C, act, byId, called, grounded, health, parts, pay, save } from './company.js';
import { comeDown, earned, flew, gain, inFight, mortal, ready, wounds } from './crew.js';
import { remembered } from './factions.js';
import { asking, fought, keen } from './leave.js';
import { risk, shareOf, unwilling, wentOut } from './quirks.js';

// C.d.second: { J, team: [{ p, m }], day, until }, with the numbers of pilots and mechs. C.d.home2: how the last one went,
// until somebody has read it
const out = () => C.d.second ?? null,
  abroad = m => !!out()?.team.some(q => q.m === m.id),
  gone = p => !!out()?.team.some(q => q.p === p.id),
  backIn = () => Math.max(0, out().until - C.d.day);

/* ---------- who could go ---------- */
// a job they can do by themselves: nothing with a giant, a name, or somebody who asked for you
const suits = J => !!J.job && !J.dare && !J.practice && !J.peace && !J.alone && !BOSS[J.kind];
// what somebody could take. You keep the mech you drive, and the one on loan stays with you, so there is always one to
// go out in
const mechsFor = () => C.d.mechs.filter(m => !m.loan && m.id !== C.d.mine && !grounded(m)),
  pilotsFor = J => C.d.pilots.filter(p => ready(p) && !unwilling(p, J) && asking()?.p !== p);
// why nobody can be sent, or nothing
const noSecond = J =>
  out()
    ? 'The second crew is out already'
    : !pilotsFor(J).length
      ? 'There is no pilot to send'
      : !mechsFor().length
        ? 'There is no mech to send beside your own'
        : '';
// the most they can weigh: what the trucks carry, or what the job allows
const load = J => Math.min(SECOND.lift, J.tons?.[0] ?? Infinity),
  weigh = team => team.reduce((a, { m }) => a + KIND[m.k].t, 0),
  haulage = team => Math.round(weigh(team) * SECOND.haul),
  fee = J => Math.round((J.pay * SECOND.pay) / 5) * 5;

/* ---------- the odds ---------- */
// what one of them is worth in tonnes of mech: how whole it is, whether it has guns enough for its size, and who drives
const might = ({ p, m }, J) => {
  const s = inFight(p),
    guns = parts(m).reduce((a, q) => a + (q[0] === 'w' ? WP[q.slice(2)].t : 0), 0),
    { t } = KIND[m.k];
  return (
    t *
    health(m) *
    Math.min(1, guns / (t * SECOND.guns)) ** 0.5 *
    (1 +
      SECOND.skill * Object.values(s).reduce((a, n) => a + n, 0) +
      SECOND.helps * (s[SECOND.kinds[J.kind]] ?? 0))
  );
};
// what the job takes, in the same tonnes: more in every act, and more for one that pays well
const needs = J =>
  SECOND.needs[Math.min(3, act()) - 1] *
  Math.sqrt((STORY.jobs.find(j => j.id === J.id)?.pay ?? SECOND.usual) / SECOND.usual) *
  (LEVEL[C.d.level] ?? LEVEL.normal).second;
// win: that they get it done. down: for each of them, that the mech is shot down, in the end and [if it goes well, if it
// doesn't]. dead: for each pilot in turn, that they don't come home
const odds = (team, J) => {
  const k = team.reduce((a, q) => a + might(q, J), 0) / needs(J),
    [least, most] = SECOND.odds,
    win = team.length ? clamp(SECOND.even + (k - 1) * SECOND.slope, least, most) : 0,
    ends = SECOND.down.map(n => clamp(n / Math.max(k, 0.3), 0, 0.9)),
    down = win * ends[0] + (1 - win) * ends[1],
    all = team.map(q => q.p);
  return { k, win, ends, down, dead: all.map(p => down * mortal(p, risk(p, all))) };
};
// why these can't go, or nothing
const stuck = (team, J) =>
  !team.length
    ? 'Nobody has been picked'
    : new Set(team.map(q => q.m.id)).size < team.length
      ? 'Two of them have the same mech'
      : team.length > SECOND.most
        ? `No more than ${SECOND.most} can go`
        : weigh(team) > load(J)
          ? `That is ${weigh(team)} tonnes, and no more than ${load(J)} can go`
          : haulage(team) > C.d.money
            ? 'There is no money for the trucks'
            : '';
const send = (J, team) => {
  if (!suits(J) || noSecond(J) || stuck(team, J)) return false;
  pay(-haulage(team), 'Trucks for the second crew');
  for (const { p } of team) p.in = false;
  C.d.second = {
    J: { id: J.id, n: J.n, by: J.by, kind: J.kind, place: J.place, days: J.days, pay: J.pay },
    team: team.map(({ p, m }) => ({ p: p.id, m: m.id })),
    day: C.d.day,
    until: C.d.day + J.days,
    odds: odds(team, J),
  };
  // it is off the board
  const b = C.d.board?.jobs.find(b => b.id === J.id);
  if (b) b.sent = 1;
  save();
  return true;
};

/* ---------- home again ---------- */
// what the fight did to a mech, as shares of each section. Arms and legs can be lost, its middle only if it went down.
// Dot's people are on the Shearwater, with you, so nothing is mended on the way
const batter = (m, hurt, down) => {
  const full = { ...m.hp };
  for (const s of SEC) {
    const n = full[s] * (1 - clamp(hurt * (0.4 + dice() * 1.2), 0, 1));
    m.hp[s] = +(n < SECOND.lost && s !== 'CT' && s !== 'HD' ? 0 : Math.max(n, full[s] * 0.1)).toFixed(3);
    if (m.hp[s] < SCARS.from) (m.torn ??= {})[s] = { day: C.d.day, at: C.d.second.J.place };
  }
  if (down) m.hp.CT = 0;
};
const settle = () => {
  const { J, team: ids, odds: O } = C.d.second,
    team = ids.map(q => ({ p: C.d.pilots.find(p => p.id === q.p), m: byId(q.m) })).filter(q => q.p && q.m),
    won = dice() < O.win,
    how = won ? 'won' : 'lost',
    R = { id: J.id, n: J.n, place: J.place, won, day: C.d.day, lines: [], crew: [], mechs: [], quirks: [] },
    all = team.map(q => q.p),
    // what was there, and how many of them fell
    foes = Math.max(1, Math.round((needs(J) / SECOND.foe) * (won ? 1 : SECOND.some))),
    kills = team.map(() => 0);
  for (let i = 0; i < foes && team.length; i++) kills[(dice() * team.length) | 0]++;
  team.forEach(({ p, m }, i) => {
    const down = dice() < O.ends[won ? 0 : 1],
      before = health(m);
    batter(m, down ? SECOND.hurt[1] * 1.3 : SECOND.hurt[won ? 0 : 1] / Math.max(O.k, 0.5), down);
    m.kills = (m.kills ?? 0) + kills[i];
    m.fights = (m.fights ?? 0) + 1;
    const mark = wentOut(m);
    if (mark) R.quirks.push([called(m), mark]);
    R.mechs.push({ id: m.id, k: m.k, name: p.name, before, after: health(m), wreck: down });
    flew(p, m.k);
    const what = wounds(p, down, health(m), risk(p, all)),
      stim = p.stim,
      bad = comeDown(p, what),
      xp =
        what === 'dead'
          ? null
          : gain(p, { kills: kills[i] }, how, bad === 'fog', shareOf('xp', { p, team: all }) * keen(p));
    fought(p, C.d.day);
    R.crew.push({ id: p.id, n: p.name, look: p.look, what, xp, stim, bad });
  });
  const earn = (n, why) => {
    if (!n) return;
    R.lines.push([why, n]);
    pay(n, why);
  };
  earn(
    Math.round(fee(J) * (won ? 1 : COMPANY.half)),
    `${J.n}: ${won ? 'the second crew' : 'the second crew, for trying'}`,
  );
  if (won) earn(Math.round(foes * SECOND.foe * COMPANY.salvage.scrap), 'Scrap from the second crew');
  R.standing = remembered(J, won);
  // whoever is best at it does the talking, if anybody can
  const well = R.crew.filter(q => q.what !== 'dead' && q.what !== 'grave'),
    best = q => earned(C.d.pilots.find(p => p.id === q.id)),
    lead = well.sort((a, b) => best(b) - best(a))[0];
  if (lead) R.says = { n: lead.n, look: lead.look, text: ri(STORY.second[how]) };
  C.d.second = null;
  C.d.home2 = R;
};
// some days have gone by. They are home already, so whatever you are still doing doesn't make anybody's bruises last
const secondStep = () => {
  if (!out() || C.d.day < out().until) return;
  const { going } = C.d;
  C.d.going = null;
  settle();
  C.d.going = going;
};
const readHome = () => {
  delete C.d.home2;
  save();
};

export {
  abroad,
  backIn,
  fee,
  gone,
  haulage,
  load as secondLoad,
  mechsFor,
  noSecond,
  odds,
  out,
  pilotsFor,
  readHome,
  secondStep,
  send,
  stuck,
  suits as alright,
  weigh,
};
