// The company's own screens: who offers work, who mends the mechs, and what everybody has to say. What the buttons do
// to the company is in company.js.
import {
  abroad,
  alright,
  backIn,
  fee as secondFee,
  gone as sent,
  haulage,
  mechsFor,
  noSecond,
  odds,
  out,
  pilotsFor,
  readHome,
  secondLoad,
  send,
  stuck,
  weigh,
} from './second.js';
import { showIntro } from './intro.js';
import { film } from './film.js';
import { $, cap, clamp } from './core.js';
import {
  AIRSHIP,
  ATLAS,
  BOSS,
  COMPANY,
  CLASSES,
  CREW,
  DEAL,
  FACTION,
  FIELD,
  FRAME,
  SEC,
  HOME,
  JOB,
  KIND,
  LAB,
  LEVEL,
  SPELL,
  SPY,
  PLACE,
  PRACTICE,
  STIM,
  TRADE,
  TUNE,
  WEATHER,
  WP,
  YOU,
  OWN_QUIRK,
  LAND,
  LEAVE,
  SCARS,
  SECOND,
} from './balance.js';
import { S, game } from './state.js';
import { forecast, phaseOn, shine, skyName } from './weather.js';
import { STORY } from './paper.js';
import { alone } from './pictures.js';
import { SIZE as CARD, parade } from './parade.js';
import { dawn } from './slip.js';
import { FRONT, PAGE, STRIP, TILT, isle } from './isle.js';
import { goTo, here as standing } from './maps.js';
import { MISSIONS } from './missions.js';
import {
  C,
  act,
  scene,
  heard as passed,
  person,
  older,
  room,
  begin,
  asked,
  assemble,
  left,
  bill,
  kits,
  count,
  parts,
  buyMech,
  buyNew,
  byId,
  called as nameOf,
  marks,
  rename,
  chores,
  costs,
  crew,
  debrief,
  drop,
  ending,
  enter,
  epilogue,
  grounded,
  inShop,
  has,
  health,
  forget,
  launch,
  lift,
  tonnes,
  leave,
  load,
  mend,
  mending,
  myMech,
  offers,
  owned,
  part,
  pay,
  price,
  rare,
  refit,
  restore,
  single,
  rewind,
  keepWhole,
  salvage,
  save,
  sellMech,
  sellPart,
  sells,
  stand,
  tag,
  take,
  worth,
  watched,
} from './company.js';
import { classOf } from './kit.js';
import { openPaper, paperCard } from './gazette.js';
import { guns, tune, work } from './tuning.js';
import {
  aboard,
  carve,
  flight,
  flyHome,
  host,
  loadPlate,
  lockers,
  mendable,
  moored,
  pack,
  platePrice,
  plates,
  rack,
  rush,
  scraps,
  shopAt,
  stowed,
  unpack,
  waitDay,
} from './field.js';
import {
  PATHS,
  advance,
  become,
  done as learned,
  earned as gained,
  grade,
  retreat,
  wants,
  you,
} from './career.js';
import { IDS as FACTIONS, buyGear, gear, level, mechPrice, notYet, score, sorry, swing } from './factions.js';
import {
  at,
  does as brings,
  mates,
  outfit,
  plan,
  protoCost,
  protoDays,
  raise,
  state as building,
  step,
  trip,
  worth as built,
} from './home.js';
import {
  backPrice,
  cross,
  debt,
  due as owing,
  held,
  lost as gone,
  next as payday,
  payment,
  putBack,
  quarrels,
  settle,
  state as claim,
  table,
  value,
} from './claims.js';
import { ghost, ground, key, spot, untangle } from './atlas.js';
import { dropOff } from './airship.js';
import {
  SKILLS,
  daysLeft,
  knows,
  due,
  full as topped,
  points,
  trade,
  fee,
  hire,
  learn,
  unlearn,
  lesson,
  letGo,
  long,
  need,
  noClass,
  operate,
  rank,
  ready,
  recruits,
  rest,
  train,
  wellness,
  tells,
} from './crew.js';
import {
  ask,
  build,
  buyPart,
  cheap,
  clauses,
  favours,
  fitProto,
  here,
  lab,
  nine,
  projects,
  sign,
  rivalsMet,
} from './deals.js';
import { picture, strip } from './comic.js';
import { face } from './faces.js';
import { HG, setMech, toHangar } from './hangar.js';
import { copy, paste } from './layouts.js';
import { fitted, jobList, muster, might, sizeUp } from './squad.js';
import { compare } from './compare.js';
import { hello, play, setPause, showKeys } from './controls.js';
import { openBay } from './bay.js';
import { BIN, about, bars, gives, size, stamp, versus, versusLine } from './fitting.js';
import { icon as drawing } from './icons.js';
import { explain, untip } from './picker.js';
import { hurt } from './damage.js';
import { frame, shape } from './shapes.js';
import { AREAS, hang, squadReport } from './report.js';
import { sketch, verdicts } from './cause.js';
import {
  PIECES,
  buy,
  dues,
  ground as free,
  land,
  notice,
  owned as ours,
  seen,
  under,
  whole as allOurs,
} from './land.js';
import { best, practices, spares } from './holsworthy.js';
import { asking, bribe, keep, leaves, letThem, pouts, read, refuse, relent, sulking } from './leave.js';
import { next, openTin, tin } from './tin.js';
import { theirs, unstakeable } from './dare.js';
import { jot, once, settleUp, walkedOut } from './once.js';
import { fix, fixing, marksOf, quirksOf, temper, unwilling } from './quirks.js';
import { wasTaught } from './lesson.js';
import { ac, sound } from './sound.js';
import { VO } from './radio.js';
import { talking, voice } from './voices.js';

const esc = s =>
    String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  cash = n => `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-AU')}k`,
  days = n => `${n} ${n === 1 ? 'day' : 'days'}`,
  many = (n, one, more) => `${n} ${n === 1 ? one : more}`,
  low = t => t[0].toLowerCase() + t.slice(1),
  btn = (act, text, more = '') => `<button data-act="${act}" ${more}>${text}</button>`,
  bar = (k, c = '') => `<span class="bar ${c}"><i style="transform:scaleX(${k})"></i></span>`,
  icon = k => `<svg class="mi" aria-hidden="true"><use href="#i-${k}"/></svg>`;
let page = 'work',
  // the building you are in, on the island
  inside = null,
  // what was said about the last thing built, while you are in one
  builtSay = '',
  // what a button had to say for itself
  word = '',
  sure = '';
/* ---------- what is said aloud ---------- */
// the lines on the page now, and those that have been spoken already
let lineup = [];
const heard = new Set();
let tries = 0;
const recite = () => {
  if (!VO.on || game.muted || $('base').hidden) return;
  // the browser takes a moment to let us make a sound, and won't at all before the first click
  if (ac?.state !== 'running') return void (++tries < 6 && setTimeout(recite, 200));
  tries = 0;
  if (talking()) return;
  const next = lineup.find(([who, text]) => !heard.has(`${who}|${text}`));
  if (!next) return;
  heard.add(next.join('|'));
  // straight on to the next if there is no recording of this one
  if (!voice(...next, { then: () => setTimeout(recite, 250) })) recite();
};

/* ---------- people ---------- */
// the answers there are to a question: [what you say, what it sets, the reply, what else it does]. A claim and a payment
// make their own, out of what there is
const answers = q => {
  if (q.claim) {
    const { says } = STORY.claims[q.claim],
      n = cash(value(q.claim));
    return [
      [`Collect it. ${n}, today.`, {}, says.cashed, () => settle(q.claim, 'cashed')],
      [`Let Voss have it. ${n} off what we owe.`, {}, says.sold, () => settle(q.claim, 'sold')],
      ['Put it in the tin.', {}, says.kept, () => settle(q.claim, 'kept')],
    ];
  }
  if (q.due) return payment(q.due);
  return q.ask
    .filter(a => has(a[3]?.if))
    .map(a => {
      const { pays, sets } = a[3] ?? {};
      return pays
        ? [
            a[0],
            { [sets]: 1 },
            a[2],
            { cost: owing(pays), why: 'Southern Cross Surety: what was left', does: () => cross(pays) },
          ]
        : a;
    });
};
// what they say, down to the first question that has no answer yet. The answers are kept with the campaign
const talk = (l, key) => {
  const page = [],
    said = (C.d.said ??= {});
  let open = null;
  const says = ([who, text, o]) => {
    if (o && !has(o.if)) return;
    lineup.push([who, text]);
    // somebody who goes on talking stays in the same panel, as long as there is room
    const last = page.at(-1),
      line = [esc(text), o?.mood];
    if (last?.who === who) last.lines.push(line);
    else page.push({ who, p: person(who), lines: [line] });
  };
  l.some((q, i) => {
    if (Array.isArray(q)) {
      says(q);
      return false;
    }
    if (q.if && !has(q.if)) return false;
    if (q.chairs) {
      page.push({ html: `<div class="room">${chairs()}</div>` });
      return false;
    }
    const a = said[`${key}.${i}`];
    if (a == null) {
      open = i;
      page.push({
        html: `<div class="ask">${answers(q)
          .map(([t, , , o], n) =>
            btn(
              `say:${key}:${i}:${n}`,
              `“${esc(t)}”${o?.cost ? `, ${cash(o.cost)}` : ''}`,
              `class="go alt"${o?.cost > C.d.money ? ' disabled' : ''}`,
            ),
          )
          .join('')}</div>`,
      });
      return true;
    }
    // what was said, word for word, since what could be said may be gone by now
    const [mine, back] = a;
    page.push({ html: `<div class="say me"><p>${esc(mine)}</p></div>` });
    if (back) says(back);
    return false;
  });
  return { out: strip(key, page, who => face(person(who))), open };
};
const lines = key => {
  const [id, part] = key.split('/');
  if (part === 'scene') return STORY.scenes.find(q => q.id === id)?.talk || [];
  return STORY.missions.find(m => m.id === id)?.[part] || [];
};

/* ---------- pages ---------- */
const hour = m => {
  const t = MISSIONS[m.kind].time ?? m.time ?? 'day';
  // there is no sunset under a roof
  return t === 'dusk' && PLACE[m.place].under ? 'day' : t;
};
const night = m => {
  const t = hour(m);
  return t === 'day'
    ? ''
    : t === 'dusk'
      ? ', at sunset'
      : t === 'night' && shine(phaseOn(C.d.day))
        ? ', by moonlight'
        : ', on a night with no moon';
};
const enemy = m => {
  // counted for whoever is ready to go
  const was = [game.plan, game.team];
  game.plan = { kind: m.kind, with: m.with };
  const k = might(
      crew().map(q => q.m.k),
      KIND[myMech().k].t,
    ),
    count = line => {
      let n = 0;
      for (let i = 0; i < 12; i++) n += muster(line, k).f.length;
      return Math.round(n / 12);
    },
    { foes } = { ...MISSIONS[m.kind], ...m.with },
    text = typeof foes === 'string' ? foes : (foes?.(count) ?? '');
  [game.plan, game.team] = was;
  return cap(text);
};
const sort = m => (BOSS[m.kind] ? 'j:giant' : `j:${m.kind}`);
// a job that was taken already counts the way there
const away = m => (m === C.d.going || m.practice ? m.days : trip(m));
const facts = m =>
  `<ul class="facts">${[
    ['place', PLACE[m.place].n],
    [
      'days',
      m.practice && !m.days
        ? 'No days at all'
        : `${days(away(m))}${away(m) < m.days ? `, not ${m.days}` : ''}`,
    ],
    [
      { day: m.weather || 'clear', dusk: 'dusk' }[hour(m)] ?? 'night',
      `${skyName(m.weather || 'clear', m.place) + (m.spell ? `, ${SPELL[m.spell].n.toLowerCase()}` : '') + night(m)}, ${forecast(m.place, m.weather || 'clear', hour(m), m.spell)}`,
    ],
    ['foe', enemy(m)],
  ]
    .map(([k, t]) => `<li>${drawing(`q:${k}`)}${t}</li>`)
    .join(
      '',
    )}${m.practice || m.place === 'sydney' ? '' : `<li>${drawing('r:shop')}${host(m.place) ? `${cap(called(host(m.place)))} have a workshop there` : 'No workshop there that would have us'}</li>`}${loadOf(m) && `<li>${loadOf(m)}</li>`}</ul>`;
const signed = n => `${n < 0 ? '−' : '+'}${Math.abs(n)}`,
  faction = f => STORY.factions[f],
  // in the middle of a sentence
  called = f => faction(f).n.replace(/^The /, 'the '),
  crest = f => `<i class="crest of-${f}">${drawing(`f:${f}`)}</i>`;
// who asks for a job, what winning it does to them and to whoever can't stand them, and who may turn up because of it
const client = m =>
  !m.by
    ? ''
    : `<p class="client">${crest(m.by)}<span>For ${called(m.by)}. Win, and ${swing(m)
        .map(([f, n]) => `${faction(f).s} <b class="${n < 0 ? 'less' : ''}">${signed(n)}</b>`)
        .join(', ')}</span></p>${
        m.grudge
          ? `<p class="warn">${faction(m.grudge).n} can’t stand you: ${Math.round(FACTION.ambush * 100)} in 100 that ${faction(m.grudge).ace.n} turns up.</p>`
          : ''
      }`;
// once it is taken, the weight is beside everybody who goes
const loadOf = m =>
  m.tons && m !== C.d.going && m.tons[0] < lift()
    ? `${drawing('r:lift')}Up to ${m.tons[0]} tonnes, all told. ${m.tons[1]}`
    : '';
// a job in full. What sort of mission it is comes first, and then whatever the client has to say about it
// what it is for
const wage = m => (m.dare ? 'A mech' : m.practice ? 'Practice' : cash(m.pay));
// what can be won and lost in a duel
const stakes = m => {
  const q = theirs(m.dare),
    K = KIND[q.k],
    until = C.d.dare?.until - C.d.day;
  return `<p class="good">Win, and their ${K.name}, ${K.t} t, is yours${q.n ? `. It’s your own ${esc(q.n)}` : ''}.</p><p class="warn">Lose, or leave, and they keep the mech you came in, and all that’s on it.</p>${m === C.d.going || !(until > 0) ? '' : `<p class="meta">The offer is good for another ${days(until)}.</p>`}`;
};
const poster = (m, acts) => {
  const M = { ...MISSIONS[m.kind], ...m.with };
  return `<section class="bench job" aria-label="${esc(m.n)}">
  <p class="rank${m.job ? '' : ' main'}"><em>${sortOfWork(m)}</em></p>
  <p class="sort">${drawing(sort(m))}<b>${M.type}</b><span>${wage(m)}</span></p>
  <h4>${esc(m.n)}</h4>
  <p class="brief">${esc(m.brief)}</p>
  <p class="task"><b>To do:</b> ${typeof M.task === 'string' ? M.task : M.task(M)}</p>
  ${facts(m)}${client(m)}${m.dare ? stakes(m) : ''}${m.tip ? `<p class="good">${m.tip} heard about this one. It pays ${Math.round((LEAVE.tip - 1) * 100)}% more.</p>` : ''}${m.side ? '<p class="meta">This one can be left alone, but it won’t wait for ever.</p>' : ''}${acts}
</section>`;
};
// the job shown in full, out of all those on the map
let looked = null;
const kindOf = m => ({ ...MISSIONS[m.kind], ...m.with }).type;
// the story, or work for money
const sortOfWork = m => (m.practice ? 'Practice' : m.job ? 'Odd job' : 'Story');
const pin = (m, on) =>
  `<button class="pin${m.practice ? ' practice' : m.job ? '' : ' main'}" data-act="job:${m.id}" aria-pressed="${m === on || (!!m.practice && !!on?.practice)}" title="${sortOfWork(m)}. ${kindOf(m)}: ${esc(m.n)}" aria-label="${sortOfWork(m)}, ${kindOf(m)}, ${esc(m.n)}, ${PLACE[m.place].n}, ${wage(m)}">${m.job ? '' : '<em>Story</em>'}${drawing(sort(m))}<span>${wage(m)}</span></button>`;
const jobTile = (m, on) =>
  `<button class="bot work${m.job ? '' : ' main'}" data-act="job:${m.id}" aria-pressed="${m === on}">${m.job ? '' : '<em>Story</em>'}${drawing(sort(m))}<b>${kindOf(m)}</b><small>${esc(m.n)}</small><span>${wage(m)}</span><small>${PLACE[m.place].n}, ${days(trip(m))}</small></button>`;
const chart = (all, on) =>
  `<div class="map">${ground({ at: at(), to: on?.place, days: on && !(on.practice && !on.days) && days(trip(on)) })}${Object.keys(
    ATLAS.at,
  )
    .map(p => {
      const { left, top, way, up } = spot(p),
        here = all.filter(m => m.place === p);
      return `<div class="spot${way < 0 ? ' west' : ''}${up ? ' up' : ''}" style="left:${left}%;top:${top}%"><small>${PLACE[p].n}${p === 'sydney' || (host(p) && !COMPANY.never.includes(p)) ? `<i class="fixes" title="${p === 'sydney' ? 'Our own workshop' : `A friendly workshop: ${called(host(p))}`}">${drawing('r:shop')}</i>` : ''}</small>${here.length ? `<div class="pins">${here.map(m => pin(m, on)).join('')}</div>` : ''}</div>`;
    })
    .join('')}${key()}</div>`;
// what happens between two missions, before there is any more work
const scenePage = q => {
  const t = talk(q.talk, `${q.id}/scene`);
  return `<h3>${esc(q.n)}</h3>${t.out}${t.open == null ? `<div class="foot">${btn(`passed:${q.id}`, 'Go on', 'class="go"')}</div>` : ''}`;
};
// something rare under Sunny's counter, or nothing
const special = () => (here('sunny') ? C.d.counter?.find(rare) : null),
  // and a card that says so, which leads there
  tipOff = () => {
    const p = special();
    return p
      ? `<button class="rarity" data-act="special">${drawing(p)}<span><i class="badge">Rare</i> <b>${part(p).n}</b><small>Sunny has one under the counter, for ${cash(cheap(p))}. There’s only the one.</small></span><u>Have a look</u></button>`
      : '';
  };
// somebody wants some days off, or has come back from them
const asks = () => {
    const q = asking();
    return q
      ? `<section class="asks"><div class="say">${face({ look: q.p.look, n: q.p.name })}<p><b>${q.p.name}</b> would like ${days(q.days)} off<br>${cap(q.why)}.</p></div><div class="acts">${btn('let', `Let ${q.p.name} go`, 'class="go" title="Shots stray 10% less for the first two fights back"')}${btn('keep', `Pay ${cash(bribe(q.p))} to stay`, bribe(q.p) > C.d.money ? 'disabled' : '')}${btn('refuse', 'Say no', `title="Stays, and sulks for ${days(pouts())}"`)}</div><p class="meta">Without an answer it’s a yes. Say no, and ${q.p.name} sulks for ${days(pouts())}: shots stray 10% more, orders take a second longer, and fights teach half as much.</p></section>`
      : '';
  },
  lately = () => {
    const l = leaves().news;
    return l.length
      ? `<section class="asks">${l.map(q => `<div class="say">${face({ look: q.look, n: q.n })}<p${q.bad ? ' class="warn"' : ''}><b>${q.n}</b><br>${esc(q.text)}</p></div>`).join('')}<div class="acts">${btn('read', 'Good to know')}</div></section>`
      : '';
  },
  // and a word about it on the Work page
  request = () => {
    const q = asking(),
      l = leaves().news;
    return q || l.length
      ? `<button class="rarity" data-act="talk">${face(q ? { look: q.p.look, n: q.p.name, still: true } : { look: l[0].look, n: l[0].n, still: true })}<span><b>${q ? q.p.name : [...new Set(l.map(o => o.n))].join(' and ')}</b><small>${q ? `Would like ${days(q.days)} off.` : esc(l[0].text)}</small></span><u>${q ? 'Give an answer' : 'Go and see'}</u></button>`
      : '';
  };
// the bank rings when we owe more than we have, and then comes for the land
const ring = () => {
  const n = notice(),
    { lost } = land(),
    last = land().mine.at(-1);
  return `${lost ? `<section class="asks">${speak('fergus', `The bank has taken ${low(STORY.lands[lost].n)}. What’s on it still works, and we can go on using it. But it’s theirs, and we pay rent for it. We can buy it back.`)}<div class="acts">${btn('rung', 'Right', 'class="go"')}</div></section>` : ''}${n == null ? '' : `<p class="warn">We owe the bank ${cash(-C.d.money)}. In ${days(n)} it takes ${low(STORY.lands[last].n)}, unless there is money in the till by then.</p>`}`;
};
/* ---------- the second crew ---------- */
// the job somebody is being picked for, and who: the id of each pilot
let sending = null,
  picked = new Set();
const inHundred = n => `${Math.round(n * 100)} in 100`,
  namesOf = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]),
  teamFor = J =>
    pilotsFor(J)
      .filter(p => picked.has(p.id) && mechsFor().some(m => m.id === p.mech))
      .map(p => ({ p, m: byId(p.mech) }));
// where they are, for as long as they are gone
const abroadNow = () => {
  const o = out(),
    l = o?.team.map(q => C.d.pilots.find(p => p.id === q.p)).filter(Boolean);
  return l?.length
    ? `<section class="asks second"><div class="say">${l.map(p => face({ look: p.look, n: p.name, still: true })).join('')}<p><b>The second crew</b><br>${esc(o.J.n)}, ${PLACE[o.J.place].n}. ${namesOf(l.map(p => p.name))} will be back in ${days(backIn())}.</p></div></section>`
    : '';
};
// how it went without you
const homecoming = more => {
  const R = C.d.home2;
  if (!R) return '';
  const sum = R.lines.reduce((a, [, n]) => a + n, 0);
  return `<section class="asks second"><h4>The second crew is home. ${esc(R.n)}: ${R.won ? 'done' : 'lost'}</h4>
    ${R.says ? `<div class="say">${face({ look: R.says.look, n: R.says.n })}<p><b>${R.says.n}</b><br>${esc(R.says.text)}</p></div>` : ''}
    <p class="${R.won ? 'good' : 'warn'}">${cash(sum)} in the till.</p>
    <div class="home">${R.crew
      .map((q, i) => {
        const m = R.mechs[i];
        return `<p class="hurt">${icon(m.k)}<span class="${q.what === 'dead' || q.what === 'grave' ? 'warn' : ''}">${news(q)}${q.bad ? ` ${STIM[q.stim].n}: ${AFTER[q.bad]}.` : ''} <small>The ${KIND[m.k].name}: ${m.wreck ? 'dragged home, a wreck' : `${Math.round(m.after * 100)}% armour left`}.${q.xp?.all ? ` ${q.xp.all} experience${q.xp.up ? `, and ${many(q.xp.up, 'point', 'points')} to use` : ''}.` : ''}</small></span></p>`;
      })
      .join('')}
    ${R.standing.map(([f, n, l]) => `<p class="client">${crest(f)}<span>${faction(f).n} <b class="${n < 0 ? 'less' : ''}">${signed(n)}</b>. ${STANDS[l]}.</span></p>`).join('')}
    ${R.quirks.map(([who, n]) => `<p class="hurt"><span><b>${esc(who)}:</b> ${n.toLowerCase()}</span></p>`).join('')}
    </div>${more}</section>`;
};
// who goes without you, in what, and how it is likely to end
const sendPage = J => {
  const team = teamFor(J),
    O = odds(team, J),
    no = stuck(team, J),
    w = weigh(team),
    most = secondLoad(J),
    skill = CREW.skills[SECOND.kinds[J.kind]];
  const chances = team.length
    ? `<p class="load">${drawing('j:waves')}<b>${inHundred(O.win)}</b> ${bar(O.win, O.win < 0.5 ? 'low' : 'good')}<small>That they get it done.</small></p>
    <p class="meta">For each of them, ${inHundred(O.down)} that their mech is shot down. Not coming home: ${team.map(({ p }, i) => `${p.name}, ${inHundred(O.dead[i])}`).join('; ')}.</p>
    <p class="meta">Done, it pays ${cash(secondFee(J))}, a fifth less than if you came yourself. Lost, ${cash(Math.round(secondFee(J) * COMPANY.half))}. They bring back scrap, but no parts.</p>`
    : '<p class="meta">Pick somebody, and you’ll see the odds.</p>';
  return `<div class="slip ready"><div class="terms">${poster(J, '')}
    <section class="bench odds"><h4>How it may go</h4>${chances}</section>
    <div class="off">${team.length && no ? `<p class="warn">${no}.</p>` : ''}
    <div class="foot">${btn(`send:${J.id}`, 'Send them', `class="go"${no ? ' disabled' : ''}`)}${btn('unsend', 'Not this one', 'class="ln"')}</div></div></div>
    <div class="stock"><div class="say">${face(STORY.people.fergus)}<p><b>Fergus Baird</b><br>They’ll do it without you, so pick them well. They’re gone for ${days(J.days)}, and so are their machines. You can take another job meanwhile.</p></div>
    <h3>The second crew <small>Up to ${SECOND.most} pilots. Your own mech and the one on loan stay with you.</small></h3>
    <p class="load${w > most ? ' warn' : ''}">${drawing('r:lift')}<b>${w} of ${most} tonnes</b> ${bar(Math.min(1, w / most), w > most ? 'low' : 'good')}<small>They go by road. The trucks cost ${cash(haulage(team))}.</small></p>
    <div class="hands">${pilotsFor(J)
      .map(p => {
        const m = mechsFor().find(q => q.id === p.mech),
          goes = !!m && picked.has(p.id);
        return `<div class="hand${goes ? ' in' : ''}">${face({ look: p.look, n: p.name })}<b>${p.name}</b><label class="tick"><input type="checkbox" data-goes="${p.id}"${goes ? ' checked' : ''}${m && (goes || team.length < SECOND.most) ? '' : ' disabled'}> Goes</label>
        ${m ? icon(m.k) : '<span class="mi"></span>'}<select data-rides="${p.id}" aria-label="${p.name}’s mech">${options(
          [
            ['', 'Nothing to drive'],
            ...mechsFor().map(q => {
              const o = team.filter(t => t.p !== p && t.m === q).map(t => t.p.name);
              return [q.id, label(q) + (o.length ? `, with ${o.join(' and ')}` : '')];
            }),
          ],
          m?.id ?? '',
        )}</select><small>${m ? `${Math.round(health(m) * 100)}% armour. ${arms(m)}` : ''}${wellness(p) === 'light' ? ` ${how(p)} Going out like this makes it worse.` : ''}</small></div>`;
      })
      .join('')}</div>
    <p class="meta">Weight, armour and guns count, and so does who drives. ${skill ? `${skill.n} helps most on a job like this.` : ''}</p></div></div>`;
};
// what there is to do at Holsworthy, the best time so far, and who is there to fight
const drills = (on, all) => {
  const { par } = PRACTICE[on.kind],
    b = best(on.kind),
    l = spares();
  return `${par ? `<p class="meta">${b ? `Your best is ${b.t.toFixed(1)} seconds, in a ${KIND[b.k].name}.` : 'You haven’t a time yet.'} ${b?.beat ? 'Nan’s is beaten.' : `The first time under ${par} is worth ${PRACTICE[on.kind].xp} experience.`}</p>` : ''}${
    on.kind === 'mock'
      ? `<p class="${l.length ? 'meta' : 'warn'}">${l.length ? `On the other side: ${l.map(nameOf).join(', ')}.` : 'There is no spare mech to fight. Buy another, or leave somebody at home.'}</p>`
      : ''
  }<div class="foot">${btn(`practise:${on.kind}`, 'Take a mech down there', 'class="go"')}</div><div class="stalls" role="group" aria-label="Practice">${all.map(m => btn(`job:${m.id}`, kindOf(m) === 'Drill' ? m.n : kindOf(m), `aria-pressed="${m === on}"`)).join('')}</div>`;
};
const workPage = () => {
  if (C.d.over) return endPage();
  if (scene()) return scenePage(scene());
  if (C.d.going) return readyPage();
  const l = offers(),
    side = chores(at()),
    all = [...l, ...side],
    train = practices(),
    on = [...all, ...train].find(m => m.id === looked) ?? all[0],
    away = side.find(m => m.id === sending && alright(m)),
    urgent = l.some(m => m.now),
    none = on && alright(on) && noSecond(on);
  if (away && !noSecond(away)) return sendPage(away);
  sending = null;
  return `${ring()}${tipOff()}${request()}${abroadNow()}${homecoming(`<div class="acts">${btn('home2', 'Good to know')}</div>`)}<div class="slip board"><div class="say">${face(STORY.people.fergus)}<p><b>Fergus Baird</b> <small>Commander</small><br>${
    urgent
      ? 'No time. Go!'
      : C.d.money < 0
        ? 'We owe more than we own. Take the first odd job and we’ll climb out of it.'
        : l.length > 1
          ? 'There’s more than one thing wants doing. Your choice which comes first.'
          : 'This is what’s on the board.'
  }</p></div>
  <div class="stock">${chart([...all, train[0]], on)}
  <div class="bots">${all.map(m => jobTile(m, on)).join('')}</div></div>${on?.practice ? poster(on, drills(on, train)) : on ? poster(on, `<div class="foot">${btn(`${on.job ? 'chore' : 'take'}:${on.id}`, 'Take it', 'class="go"')}${alright(on) ? btn(`second:${on.id}`, 'Send a second crew', none ? `class="ln" disabled title="${none}"` : 'class="ln"') : ''}</div>${none ? `<p class="meta">${none}.</p>` : ''}`) : ''}
  <p class="meta">${side.length ? `The ones marked Story carry the campaign on. The others are odd jobs, with new ones tomorrow. The easy one is always where the Shearwater is, and the Fairy Wren on loan is mended free. ` : ''}A day costs ${cash(costs())}.</p>${urgent ? '' : `<div class="foot">${waits()}${moored() ? '' : goHome()}</div>`}</div>`;
};
// somebody of the company, and what they say
const speak = (who, text) => {
  lineup.push([who, text]);
  const p = STORY.people[who];
  return `<div class="say">${face(p)}<p><b>${p.n}</b> <small>${p.job}</small><br>${text}</p></div>`;
};
/* ---------- before a job: the contract, and what Wren can do ---------- */
const contract = J => {
  const l = clauses(J),
    H = STORY.helpers.sunny;
  if (!l.length) return '';
  const now = J.deal?.kind,
    first = !C.d.flags.signed,
    one = (k, n, d, pay) =>
      `<label class="deal"><input type="radio" name="deal" data-deal="${k}"${(now ?? '') === k ? ' checked' : ''}> <b>${n}</b> ${cash(pay)}<br><small>${d}</small></label>`;
  return `<section class="deals"><h3>The contract</h3>${speak('sunny', now ? (nine(J) ? H.nine : 'Signed. I kept a copy. I keep a copy of everything.') : first ? H.hello : H.plain)}
    <div class="three">${one('', 'As it is', 'Paid if you win, and a little if you lose.', J.pay)}
    ${l.map(k => one(k, H.clauses[k].n, H.clauses[k].say, Math.round(J.pay * DEAL.kinds[k].pay))).join('')}</div></section>`;
};
// what one of Wren's favours does to this job
const does = (J, k) =>
  STORY.helpers.wren.asks[k].d(
    Math.round(Math.abs(1 - (SPY[k].armour ?? 1)) * 100),
    rivalsMet(J)
      .map(q => STORY.people[q.id].n)
      .join(' and '),
  );
const spying = J => {
  const l = favours(J),
    H = STORY.helpers.wren;
  if (!l.length && !J.wren) return '';
  const { what, seen, who } = J.wren ?? {};
  const price = ({ cost }) => (cost < 0 ? `you get ${cash(-cost)}` : cash(cost));
  return `<section class="wren"><h3>A word with Wren${what ? '' : ' <small>One favour for each job. It only changes this fight.</small>'}</h3>${speak('wren', what ? H.asks[what].say : H.hello)}
    ${
      seen
        ? `<ol class="store">${seen.map((q, i) => `<li>${i + 1}. ${q}</li>`).join('')}</ol><p class="meta">${who.length ? `And somebody you’ll want to know about: ${who.join(' and ')}. ` : ''}More of the same come if you bring friends.</p>`
        : ''
    }
    ${
      what
        ? `<p class="meta">${seen ? '' : `<b>${H.asks[what].n}.</b> ${does(J, what)} `}${H.after}</p>`
        : `<ul class="counter favours">${l.map(k => `<li><span>${btn(`wren:${k}`, `${H.asks[k].n}, ${price(SPY[k])}`, SPY[k].cost > C.d.money ? 'disabled' : '')}<small>${does(J, k)}</small></span></li>`).join('')}</ul>`
    }</section>`;
};
/* ---------- the tin ---------- */
const STANDING = {
  held: ['Not settled', 'You have the paper. You haven’t been there with it yet.'],
  kept: ['In the tin', ''],
  cashed: ['Collected', 'You turned the wheel yourself.'],
  sold: ['Voss has it', 'She turned the wheel. They know who sold it.'],
};
const PAYS = { first: 'After the bridge', second: 'At the end of act 2', rest: 'What is left' };
// who would sit down today, and who can’t sit down together
const chairs = () => {
  const here2 = table(),
    all = Object.entries(STORY.chairs),
    q = quarrels();
  return `<div class="chairs"><p><b>${here2.length} of ${all.length}</b> would sit down today. It takes four to make a table.</p><ul>${all
    .map(
      ([k, { n, who }]) =>
        `<li class="${here2.includes(k) ? 'on' : ''}">${drawing('c:chair')}<b>${n}</b><small>${who}</small></li>`,
    )
    .join('')}</ul>${STORY.quarrels
    .map(o => {
      const done = has(o.settled);
      return `<p class="quarrel${done ? ' done' : q.includes(o) ? ' now' : ''}"><b>${o.pair
        .map(w => STORY.chairs[w].n)
        .join(' and ')
        .replace(
          ' and The ',
          ' and the ',
        )}.</b> ${done ? o.after : o.about}${q.includes(o) ? ` <em>Both would come, and ${STORY.chairs[o.pair[1]].n.replace(/^The /, 'the ')} would walk out.</em>` : ''}</p>`;
    })
    .join('')}</div>`;
};
const tinPage = () => {
  const l = held(),
    on = l.includes(open.tin) ? open.tin : l.at(-1),
    K = STORY.claims[on],
    how = claim(on),
    pay2 = payday(),
    D = debt(),
    nine2 = !!C.d.flags.pageNine,
    back = gone();
  return `${speak('sunny', esc(nine2 ? STORY.tin.after : STORY.tin.before))}
  <div class="slip things"><div class="stock"><div class="bots">${l
    .map(k =>
      thing(
        'tin',
        k,
        k === on,
        drawing(`c:${claim(k) === 'kept' ? 'tin' : claim(k) === 'held' ? 'paper' : 'wheel'}`),
        STORY.claims[k].s,
        STANDING[claim(k)][0],
        `<span>${cash(value(k))}</span>`,
        claim(k) === 'kept' ? 'made' : '',
      ),
    )
    .join('')}</div>
  ${nine2 ? `<h3>The table</h3>${chairs()}` : ''}</div>
  <section class="bench" aria-label="${K.n}"><div class="who-is">${drawing(how === 'kept' ? 'c:tin' : 'c:paper')}<div><h4>${cap(K.n)}</h4><p class="trade">${STANDING[how][0]}, ${cash(value(on))}</p></div></div>
    <p>${K.d}</p><p class="meta">${how === 'kept' ? K.drinks : STANDING[how][1]}</p>
    ${
      nine2 && back.includes(on) && act() < STORY.acts
        ? `<div class="foot">${btn(`putback:${on}`, `Put it back, ${cash(backPrice(on))}`, `class="go"${backPrice(on) > C.d.money ? ' disabled' : ''}`)}</div><p class="meta">You can do that for one claim, before act ${STORY.acts}. They will come, but they won’t pretend to like it.</p>`
        : ''
    }
    <h4>What we owe Voss</h4>
    <ul class="facts"><li>${drawing('q:days')}${pay2 ? `${PAYS[pay2]}: ${cash(owing(pay2))}` : 'Nothing more. We have done paying her.'}</li>${D.credit ? `<li>${drawing('c:paper')}She has had ${cash(D.credit)} in claims towards it</li>` : ''}${D.over ? `<li>${drawing('q:foe')}${cash(D.over)} of that stood over from last time</li>` : ''}</ul></section></div>`;
};
// what is shown in full on the pages below, by page
const open = { tin: null, lab: null, home: null, factions: null, books: 'sums' };
// a tile with a drawing, for anything that isn't a mech, a pilot or a job
const thing = (at, k, on, art, name, small, more = '', cls = '') =>
  `<button class="bot thing ${cls}" data-act="pick:${at}:${k}" aria-pressed="${on}">${art}<b>${name}</b>${more}<small>${small}</small></button>`;
const along = (from, until) =>
  bar(Math.min(1, Math.max(0.04, (C.d.day - from) / Math.max(1, until - from))), 'good');
const labPage = () => {
  const H = STORY.helpers.priya,
    L = lab(),
    left = projects(),
    fits = C.d.mechs.filter(m => !m.loan),
    wears = k => C.d.mechs.find(m => m.proto === k),
    all = [...L.made, ...(L.at ? [L.at] : []), ...left],
    on = all.includes(open.lab) ? open.lab : (L.at ?? left[0] ?? all[0]),
    made = L.made.includes(on),
    // an older save doesn't say when it was begun
    from = L.from ?? L.until - LAB[L.at ?? on].days,
    state = k =>
      k === L.at
        ? `Ready in ${days(Math.max(1, L.until - C.d.day))}`
        : !L.made.includes(k)
          ? `${cash(protoCost(k))}, ${days(protoDays(k))}`
          : LAB[k].flag
            ? 'In use'
            : wears(k)
              ? `On the ${KIND[wears(k).k].name}`
              : 'On the shelf';
  return `${speak('priya', word || (L.at ? H.busy : left.length ? H.idle : H.done))}
  <div class="slip things"><div class="stock"><div class="bots">${all
    .map(k =>
      thing(
        'lab',
        k,
        k === on,
        drawing(`l:${k}`),
        H.things[k].n,
        state(k),
        k === L.at ? along(from, L.until) : '',
        L.made.includes(k) ? 'made' : '',
      ),
    )
    .join(
      '',
    )}</div><p class="meta">She builds one at a time. There is only one of each, and a mech has room for one.</p></div>
  <section class="bench lab" aria-label="${H.things[on].n}"><div class="who-is">${drawing(`l:${on}`)}<div><h4>${H.things[on].n}</h4><p class="trade">${state(on)}</p></div></div>
    <p>${H.things[on].d}</p>${on === L.at ? along(from, L.until) : ''}
    ${
      made && !LAB[on].flag
        ? `<label class="goes">Goes on <select data-proto="${on}" aria-label="${H.things[on].n} goes on">${options([['', 'Nothing: on the shelf'], ...fits.map(m => [m.id, `The ${label(m)}`])], wears(on)?.id ?? '')}</select></label>`
        : ''
    }${
      !made && on !== L.at
        ? `<div class="foot">${btn(`build:${on}`, `Build it, ${cash(protoCost(on))}, ${days(protoDays(on))}`, `class="go"${L.at || protoCost(on) > C.d.money ? ' disabled' : ''}`)}</div>${L.at ? '<p class="meta">Priya has her hands full.</p>' : ''}`
        : ''
    }</section></div>`;
};
const options = (list, now) =>
  list
    .map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`)
    .join('');
const label = m =>
  `${KIND[m.k].name}${m.n ? ` “${esc(m.n)}”` : ''}, ${KIND[m.k].t} t${m.loan ? ', on loan' : ''}`;
// what Sunny sold you for pilots
const inTin = () =>
  Object.entries(C.d.stims)
    .map(([k, n]) => `${n} × ${STIM[k].n.toLowerCase()}`)
    .join(', ');
// somebody who has thought it through says who is likely to come first
const foretold = J => {
  const p = C.d.pilots.find(p => ready(p) && temper(p).scout),
    [first] = J.with?.groups ?? J.with?.waves ?? [],
    l = (first ?? []).flatMap(q => q.f ?? q).filter(k => KIND[k]);
  if (!p || !l.length) return '';
  const names = [...new Set(l)].map(k => {
    const n = l.filter(q => q === k).length;
    return n > 1 ? `${n} × ${KIND[k].name}` : `a ${KIND[k].name}`;
  });
  return `<div class="say">${face({ look: p.look, n: p.name })}<p><b>${p.name}</b><br>They’ll open with ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}, or something very like it.</p></div>`;
};
const readyPage = () => {
  const m = C.d.going,
    far = !standing(m.place, m.dry),
    t = m.talk && !C.d.told ? talk(m.talk, `${m.id}/talk`) : null;
  if (walkedOut())
    return `<h3>${esc(m.n)}</h3>${speak('fergus', 'You left in the middle of it. They didn’t, so that’s the job lost. Let’s see who’s still standing.')}<div class="foot">${
      far
        ? btn('travel', `Back to ${PLACE[m.place].n}`, 'class="go"')
        : btn('launch', 'See what’s left', 'class="go"')
    }</div>`;
  if (t)
    return `<h3>${esc(m.n)}</h3>${t.out}${t.open == null ? `<div class="foot">${btn('told', 'Get ready', 'class="go"')}</div>` : ''}`;
  const mine = myMech(),
    stop =
      grounded(mine) ||
      (m.dare ? unstakeable(mine) : '') ||
      (m.kind === 'mock' && !spares().length ? 'nobody is left to fight. Leave a spare mech at home' : ''),
    going = m.alone ? [] : C.d.pilots.filter(p => p.in && ready(p) && !unwilling(p)),
    full = going.length >= room(),
    heavy = tonnes(),
    most = lift(m),
    used = [mine.id, ...going.map(p => p.mech)],
    twice = going.filter(p => p.mech != null && used.filter(i => i === p.mech).length > 1),
    bad = going
      .filter(p => !twice.includes(p) && byId(p.mech) && grounded(byId(p.mech)))
      .map(p => `${p.name}: ${grounded(byId(p.mech)).toLowerCase()}`);
  // whoever is in bed or in class is not on offer, only named
  const absent = C.d.pilots.filter(p => !ready(p) || unwilling(p));
  // how well they know it, once they do
  const trust = (who, m2) => {
    const n = knows(who, m2.k);
    return n ? ` ${['', 'Getting to know it.', 'Knows it well.', 'Knows every bolt of it.'][n]}` : '';
  };
  const duty = (p, m2) => {
    const { job, jammer } = sizeUp({ ...m2, f: 'std', j: p.job });
    return [
      `<select data-job="${p.id}" aria-label="${p.name}’s job">${jobList(job, jammer)}</select>`,
      job === 'own' ? '' : ` ${cap(JOB[job].does)}.`,
    ];
  };
  const row = (name, id, sel, m2, more, stay, who) => {
    const you = who === C.d;
    const [pick, does] = m2 && !you ? duty(who, m2) : ['', ''];
    return `<div class="hand${m2 ? ' in' : ''}">
      ${you ? '' : face({ look: who.look, n: name })}<b>${name}</b>${more}
      ${m2 ? icon(m2.k) : '<span class="mi"></span>'}<select data-sel="${id}" aria-label="${name}’s mech">${sel}</select>${pick}
      <small>${stay ? stay : m2 ? `${Math.round(health(m2) * 100)}% armour. ${arms(m2)}${trust(who, m2)}` : ''}${does}</small></div>`;
  };
  return `<div class="slip ready"><div class="terms">${poster(m, '')}
    <div class="off">${[
      stop && `Your ${KIND[mine.k].name}: ${stop.toLowerCase()}`,
      ...bad,
      heavy > most &&
        `That is ${heavy} tonnes, and ${m.tons && m.tons[0] === most ? `no more than ${most} can go` : `the Shearwater lifts ${most}`}. Take something lighter, or leave somebody here`,
      ...twice.map(p => `${p.name} has no mech of their own: somebody else is driving it`),
    ]
      .filter(Boolean)
      .map(q => `<p class="warn">${q}.</p>`)
      .join('')}
    <div class="foot">${
      far
        ? btn('travel', `Travel to ${PLACE[m.place].n}`, 'class="go"')
        : btn(
            'launch',
            'Power up',
            `class="go"${stop || bad.length || twice.length || heavy > most ? ' disabled' : ''}`,
          )
    }${m.dare || m.now ? '' : waits()}${m.now ? '' : btn('drop', 'Not this one', 'class="ln"')}</div></div></div>
    <div class="stock">${foretold(m)}${watched(m) ? speak('wren', STORY.helpers.wren.habits[watched(m)]) : ''}${m.dare || m.practice ? '' : spying(m)}
    <h3>Who goes <small>${m.practice ? (m.kind === 'mock' ? `Against ${spares().map(nameOf).join(', ') || 'nobody yet'}.` : 'Nothing that breaks here stays broken.') : 'The more you bring, the more the enemy sends.'}</small></h3>
    <p class="load${heavy > most ? ' warn' : ''}">${drawing('r:lift')}<b>${heavy} of ${most} tonnes</b> ${bar(Math.min(1, heavy / most), heavy > most ? 'low' : 'good')}<small>${m.tons && m.tons[0] === most ? m.tons[1] : 'What the Shearwater can carry. Gas cells lift more.'}</small></p>
    ${m.alone ? `<p class="meta">${esc(m.alone)}</p>` : ''}
    <div class="hands">${row(
      'You',
      'mine',
      options(
        C.d.mechs.map(q => [q.id, label(q) + taken(q, 'mine')]),
        mine.id,
      ),
      mine,
      '',
      '',
      C.d,
    )}
    ${(m.alone ? [] : C.d.pilots)
      .filter(p => ready(p) && !unwilling(p))
      .map(p =>
        row(
          p.name,
          `p${p.id}`,
          options(
            [['', 'Nothing to drive'], ...C.d.mechs.map(q => [q.id, label(q) + taken(q, `p${p.id}`)])],
            p.mech ?? '',
          ),
          p.in ? byId(p.mech) : null,
          `<label class="tick"><input type="checkbox" data-in="${p.id}"${p.in ? ' checked' : ''}${byId(p.mech) && (p.in || !full) ? '' : ' disabled'}> Goes</label>`,
          wellness(p) === 'light' ? (p.in ? `${how(p)} Going out like this makes it worse.` : how(p)) : '',
          p,
        ),
      )
      .join('')}</div>
    ${absent.length && !m.alone ? `<p class="meta absent">Can’t go: ${absent.map(p => `<b>${p.name}</b>. ${unwilling(p) ? `${unwilling(p)}.` : how(p)}`).join(' ')}</p>` : ''}
    ${tin()}
    ${m.teach ? `<label class="tick teach"><input type="checkbox" data-teach="1"${(C.d.teach ?? !wasTaught()) ? ' checked' : ''}> Nan teaches me the ropes on the radio. She can be skipped at any time.</label>` : ''}
    ${m.dare || m.practice ? '' : contract(m)}
    </div></div>`;
};
const arms = m => {
  const l = fitted(m, k => KIND[k].slots.map(s => [s, HG.lo[k][s]])),
    on = l.filter(([, w]) => w !== 'none'),
    lost = on.filter(([s]) => m.hp[s] <= 0).length;
  return (
    cap(on.map(([, w]) => WP[w].n.toLowerCase()).join(', ') || 'no weapons') +
    (lost ? `. ${many(lost, 'is wrecked', 'are wrecked')}` : '') +
    '.'
  );
};
// who takes a mech out this time: `mine` is you, and a pilot goes by the name of their list
const drivers = m => [
  ...(myMech().id === m.id ? [['mine', 'you']] : []),
  ...C.d.pilots.filter(p => p.in && ready(p) && p.mech === m.id).map(p => [`p${p.id}`, p.name]),
];
const others = (m, sel) =>
  drivers(m)
    .filter(([id]) => id !== sel)
    .map(([, n]) => n);
const taken = (m, sel) => {
  const l = others(m, sel);
  return l.length ? `, with ${l.join(' and ')}` : '';
};
const STYLE = {
  brawl: ['Brawler', 'gets close and hits hard'],
  skirmish: ['Skirmisher', 'circles at middle distance'],
  standoff: ['Long range', 'keeps away and shoots from far off'],
};
const style = m =>
  KIND[m.k].camo ? ['Ambusher', 'hides, and strikes from close by'] : STYLE[sizeUp({ ...m, f: 'std' }).role];
// what is in each section, guns first, as [part, how many]
const layout = m =>
  fitted(m, k => {
    const l = {},
      put = (s, p, n = 1) => (l[s] ??= []).push([p, n]);
    for (const s of KIND[k].slots) if (HG.lo[k][s] !== 'none') put(s, 'w:' + HG.lo[k][s]);
    if (HG.eng[k] !== 'none') put('CT', 'e:' + HG.eng[k]);
    if (HG.lo[k].CM !== 'none') for (const p of single('c:' + HG.lo[k].CM)) put('CT', p);
    for (const [s, q] of Object.entries(HG.mod[k])) for (const x in q) if (q[x]) put(s, 'm:' + x, q[x]);
    return l;
  });
// a mech at a glance: how it fights, what is where, and what state it is in
// what it has been through, in a line
const past = m => {
  const l = (m.scars ?? [])
    .slice(-2)
    .map(q => `${AREAS[q.s]}, ${PLACE[q.at]?.n ?? 'somewhere'}, on day ${q.day}`);
  return m.fights || l.length
    ? `<p class="meta">${many(m.fights ?? 0, 'fight', 'fights')}, ${many(m.kills ?? 0, 'kill', 'kills')}.${l.length ? ` Patched: ${l.join('; ')}${m.scars.length > 2 ? `; and ${m.scars.length - 2} older` : ''}.` : ''}</p>`
    : '';
};
const glance = (m, who) => {
  const l = layout(m),
    f = shape(m.k),
    k = health(m),
    [n, does] = style(m),
    stop = grounded(m),
    group = p => BIN.find(([, , its]) => its.includes(p))?.[0] ?? 'w',
    state = s => (m.hp[s] <= 0 ? 'gone' : m.hp[s] < 0.5 ? 'low' : 'ok');
  return `<b>${icon(m.k)}${label(m)}${who ? `<span class="who">${who}</span>` : ''}</b><p><em>${n}</em>: ${does}. ${sizeUp({ ...m, f: 'std' }).speed} km/h, ${Math.round(k * 100)}% armour.</p>${past(m)}
    <div class="plan"><svg viewBox="${frame(m.k, 2.5)}" aria-hidden="true">${f.sec
      .map(s => `<path class="${state(s)}" d="${f.d[s]}"/>`)
      .join('')}${Object.entries(l)
      .filter(([s, [[p]]]) => p[0] === 'w' && f.mid[s])
      .map(([s, [[p]]]) => {
        const [x, y] = f.mid[s],
          // as big on a small mech as on a large one
          r = Math.min(Math.max(f.box[2] / 124, f.box[3] / 140) * 12, f.box[2] * 0.115);
        return `<circle cx="${x}" cy="${y}" r="${r}"/>${drawing(p).replace('<svg', `<svg x="${x - r * 0.68}" y="${y - r * 0.68}" width="${r * 1.36}" height="${r * 1.36}"`)}`;
      })
      .join('')}</svg><ul>${['RA', 'LA', 'RT', 'LT', 'HD', 'CT', 'HP', 'RL', 'LL']
      .filter(s => l[s])
      .map(
        s =>
          `<li><small>${cap(AREAS[s] ?? 'hips')}${m.hp[s] <= 0 ? ', gone' : ''}</small>${l[s]
            .map(
              ([p, c]) =>
                `<span class="g-${group(p)}">${drawing(p)}${part(p).n}${c > 1 ? ` ×\u00a0${c}` : ''}</span>`,
            )
            .join('')}</li>`,
      )
      .join('')}</ul></div>
    ${quirks(marksOf(m), q => (OWN_QUIRK.all[q.k]?.fix && C.d.mechs.includes(m) && who !== null ? btn(`cure:${m.id}:${q.k}`, sure === `cure:${m.id}:${q.k}` ? `Really? ${cash(fixing(m, q.k))}` : `Fix it, ${cash(fixing(m, q.k))}, ${days(OWN_QUIRK.days)}`, fixing(m, q.k) > C.d.money ? 'disabled' : '') : ''))}
    ${stop ? `<p class="warn">Can’t go: ${stop[0].toLowerCase()}${stop.slice(1)}.</p>` : ''}`;
};
// the same while choosing who drives it
const mechCard = (m, sel) => {
  const who = others(m, sel);
  return `${glance(m, null)}
    <p class="${who.length ? 'warn' : 'free'}">${who.length ? `Taken: ${who.join(' and ')} ${who[0] === 'you' || who.length > 1 ? 'have' : 'has'} it this time.` : 'Free to use.'}</p>`;
};
explain('#base [data-sel]', {
  row: (v, l) => {
    const m = v && byId(+v);
    if (!m) return '<span>Nothing to drive</span>';
    const { sel } = l.dataset,
      who = others(m, sel),
      own = drivers(m).some(([id]) => id === sel),
      stop = grounded(m);
    return `${icon(m.k)}<span>${label(m)}<small>${style(m)[0]}, ${Math.round(health(m) * 100)}% armour. ${arms(m)}</small></span><i class="${who.length || stop ? 'no' : 'yes'}">${who.length ? `With ${who.join(' and ')}` : stop ? 'Can’t go' : own ? 'Picked' : 'Free'}</i>`;
  },
  card: (v, l) => {
    const m = v && byId(+v);
    return m ? mechCard(m, l.dataset.sel) : '';
  },
});
const driver = m => (C.d.mine === m.id ? 'You' : C.d.pilots.find(p => p.mech === m.id)?.name);
/* ---------- pilots ---------- */
const HOW = {
  fit: () => 'Fit and ready.',
  light: p => `Bruised. Right again in ${days(daysLeft(p))}, and not at their best until then.`,
  grave: () => 'Badly hurt. Dr Pham is waiting for your decision.',
  rest: p => `Resting. Back in ${days(daysLeft(p))}.`,
  surgery: p => `Getting over an operation. Back in ${days(daysLeft(p))}.`,
  training: p => `At the academy. Back in ${days(daysLeft(p))}.`,
  out: () => `Out with the second crew. Back in ${days(backIn())}.`,
  leave: p => `On leave. Back in ${days(daysLeft(p))}.`,
  off: p => `Having a lie-down after the last one. Back in ${days(daysLeft(p))}.`,
};
const how = p => HOW[wellness(p)](p);
// what is good and bad about somebody, or about a mech. Each: { n, good, bad, left }. more: what comes after one of them
const quirks = (l, more = () => '') =>
  l
    .filter(q => q.good || q.bad)
    .map(
      q =>
        `<p class="quirk">${q.n ? `<b>${q.n}.</b> ` : ''}${q.good ? `<em class="good">${q.good}.</em> ` : ''}${q.bad ? `<em class="bad">${q.bad}.</em>` : ''}${q.left ? ` <small>${many(q.left, 'more fight', 'more fights')}</small>` : ''}${more(q)}</p>`,
    )
    .join('');
const dots = n =>
  `<span class="dots" role="img" aria-label="${n} of ${CREW.top}">${'●'.repeat(n)}${'○'.repeat(CREW.top - n)}</span>`;
// what they are called: how far they have come, and what they are good at
const title = p => {
  const t = trade(p);
  const r = rank(p);
  return t === TRADE.none ? `${r}, no trade yet` : `${r === 'Legend' ? 'Legendary' : r} ${t.toLowerCase()}`;
};
const why = p => {
  const l = SKILLS.filter(s => p.skills?.[s]).sort((a, b) => p.skills[b] - p.skills[a]);
  return `${points(p)} of ${CREW.cap} points. ${l.length ? `Knows ${l.map(s => `${CREW.skills[s].n.toLowerCase()} ${p.skills[s]}`).join(', ')}` : 'Knows nothing yet'}`;
};
const skills = (p, tail = () => '') =>
  `<ul class="skills">${SKILLS.map(s => `<li title="${CREW.skills[s].d}">${CREW.skills[s].n} ${dots(p.skills?.[s] ?? 0)}${tail(s)}</li>`).join('')}</ul>`;
// the mechs they have got to know
const mastery = p => {
  const l = Object.keys(p.flown ?? {})
    .filter(k => knows(p, k))
    .sort((a, b) => p.flown[b] - p.flown[a]);
  return l.length
    ? `<small title="Steadier aim, quicker on its feet, and a stronger jammer if it has one">Knows the ${l.map(k => `${KIND[k].name} ${'●'.repeat(knows(p, k))}`).join(', ')}</small>`
    : '';
};
// how far they have come
const record = p =>
  `<div class="xp"><b>${points(p)} of ${CREW.cap} points</b><small>${topped(p) ? 'As good as anybody gets' : `${p.xp} of ${need(p)} experience for the next`}. ${many(p.fights, 'fight', 'fights')}, ${many(p.kills, 'kill', 'kills')}${p.assists ? `, ${many(p.assists, 'assist', 'assists')}` : ''}</small>${bar(topped(p) ? 1 : p.xp / need(p), 'good')}${mastery(p)}</div>`;
// a point of skill they have earned, and what to use it on
// points used since this page was opened, by pilot and skill. Until you leave it they can be taken back
let used = {};
const undone = p => Object.values(used[p.id] ?? {}).some(n => n > 0);
const steps = (p, s) => {
  const what = CREW.skills[s].n,
    name = p.name;
  return `<span class="steps">${
    used[p.id]?.[s]
      ? btn(`unlearn:${p.id}:${s}`, '−', `aria-label="Take a point back from ${what}, ${name}"`)
      : ''
  }${
    due(p) && p.skills[s] < CREW.top
      ? btn(`learn:${p.id}:${s}`, '+', `aria-label="Add a point to ${what}, ${name}"`)
      : ''
  }</span>`;
};
const choice = p => {
  const n = due(p),
    { name } = p;
  return `<p class="earned">${
    n
      ? `${name} has earned ${n > 1 ? `${n} points` : 'a point'} of skill. Choose with +.`
      : 'All used. You can take them back with − until you leave this page.'
  }</p>${skills(p, s => steps(p, s))}`;
};
// the pilot shown in full, by number, or by name for somebody who is looking for work
let mate = null;
const inTalks = () => {
  const all = C.d.pilots,
    p =
      all.find(p => String(p.id) === mate) ??
      recruits().find(p => p.n === mate) ??
      all.find(p => due(p)) ??
      all[0] ??
      recruits()[0];
  // it stays with them when their last point is used
  mate = p ? String(p.id ?? p.n) : null;
  return p;
};
const BRIEF = {
  fit: () => 'Ready',
  light: p => `Bruised, ${days(daysLeft(p))}`,
  grave: () => 'Badly hurt',
  rest: p => `Resting, ${days(daysLeft(p))}`,
  surgery: p => `In bed, ${days(daysLeft(p))}`,
  training: p => `Academy, ${days(daysLeft(p))}`,
  out: () => `Out, ${days(backIn())}`,
  leave: p => `On leave, ${days(daysLeft(p))}`,
  off: p => `Day off, ${days(daysLeft(p))}`,
};
const pilotTile = (p, on) => {
  const ours = p.id != null,
    n = ours ? due(p) : 0,
    state = ours && wellness(p);
  return `<button class="bot pilot${n ? ' ready' : ''}" data-act="mate:${p.id ?? p.n}" aria-pressed="${p === on}">${face({ look: p.look, n: p.name ?? p.n, still: true })}<span class="tag"><b>${p.name ?? p.n}</b><small>${title(p)}</small><small class="state${state === 'grave' ? ' warn' : ''}">${ours ? (state === 'fit' ? '' : BRIEF[state](p)) : cash(fee(p))}</small></span>${n ? `<i class="badge">${many(n, 'point', 'points')}</i>` : ''}</button>`;
};
// what a skill does for them now, or would with the first point
const effect = (s, n) => {
  const does = tells(s, n || 1);
  return n ? cap(does) : `With one: ${does}`;
};
// everything about one of them, and what can be done
const file = p => {
  const ours = p.id != null,
    tip = ours ? next(p) : null,
    m = ours && byId(p.mech),
    school = ours && wellness(p) === 'fit' && !topped(p),
    full = C.d.pilots.length >= mates();
  return `<section class="bench file" aria-label="${p.name ?? p.n}">
    <div class="who-is">${face({ look: p.look, n: p.name ?? p.n, job: title(p) })}<div><h4>${p.name ?? p.n}</h4><p class="trade" title="${esc(why(p))}">${title(p)}</p><p class="meta">${esc(p.about ?? '')}</p></div></div>
    ${ours ? `<p class="${wellness(p) === 'grave' ? 'warn' : 'meta'}">${wellness(p) === 'fit' && m ? '' : how(p)}${m ? ` Drives the ${KIND[m.k].name}.` : ''}</p>${record(p)}` : ''}
    ${quirks(quirksOf(p))}
    ${
      ours && (due(p) || undone(p))
        ? `<p class="earned">${due(p) ? `${many(due(p), 'point', 'points')} to use. Choose with +.` : 'All used. You can take them back with − until you leave this page.'}</p>`
        : ''
    }
    ${tip ? `<p class="tip"><em>Nan’s pick:</em> ${CREW.skills[tip.s].n.toLowerCase()}, ${tip.why}.</p>` : ''}
    <ul class="learned${school ? ' school' : ''}">${SKILLS.map(s => {
      const n = p.skills?.[s] ?? 0,
        no = school && noClass(p, s);
      return `<li class="${tip?.s === s ? 'pick' : ''}" title="${CREW.skills[s].d}"><b>${CREW.skills[s].n}</b>${dots(n)}<small>${effect(s, n)}</small>${ours ? steps(p, s) : ''}${
        school && n < CREW.top
          ? btn(
              `train:${p.id}:${s}`,
              `Teach <small>${cash(lesson(p, s))}, ${days(long(p, s))}</small>`,
              no ? `disabled title="${no}"` : '',
            )
          : ''
      }</li>`;
    }).join('')}</ul>
    <div class="acts">${
      ours
        ? (sulking(p) ? btn(`relent:${p.id}`, 'Give them their days off after all') : '') +
          (sent(p)
            ? ''
            : btn(`letgo:${p.id}`, sure === `letgo:${p.id}` ? `Really send ${p.name} home?` : 'Let go'))
        : btn(`hire:${p.n}`, `Sign up, ${cash(fee(p))}`, full || fee(p) > C.d.money ? 'disabled' : '')
    }</div></section>`;
};
/* ---------- you ---------- */
// a bar with what you have towards the next point
const towards = () => bar(learned() ? 1 : you().xp / wants(), 'good');
const yourTile = on => {
  const n = you().due,
    pick = !you().quirk;
  return `<button class="bot pilot${n ? ' ready' : ''}" data-act="mate:you" aria-pressed="${on}">${face({ n: 'You', still: true })}<span class="tag"><b>You</b><small>${grade().n}</small><small class="state">${pick ? 'Pick a quirk' : YOU.quirks[you().quirk].n}</small></span>${n ? `<i class="badge">${many(n, 'point', 'points')}</i>` : ''}</button>`;
};
// three paths with a step for each point, what your rank opens, and the one quirk you pick for good
const yourFile = () => {
  const y = you(),
    next = YOU.ranks.find(q => q.at > gained()),
    had = used.you ?? {},
    back = PATHS.some(p => had[p] > 0);
  return `<section class="bench file yours" aria-label="You">
    <div class="who-is">${face({ n: 'You' })}<div><h4>You</h4><p class="trade">${grade().n}</p><p class="meta">What you learn by fighting. How well you aim is up to you.</p></div></div>
    <div class="xp"><b>${gained()} of ${YOU.cap} points</b><small>${learned() ? 'As good as anybody gets' : `${y.xp} of ${wants()} experience for the next`}. ${many(y.fights, 'fight', 'fights')}, ${many(y.kills, 'kill', 'kills')}</small>${towards()}${mastery(C.d)}</div>
    ${next ? `<p class="tip"><em>${next.n} at ${next.at} points:</em> ${next.d[0].toLowerCase()}${next.d.slice(1)}.</p>` : ''}
    ${y.due || back ? `<p class="earned">${y.due ? `${many(y.due, 'point', 'points')} to use. Choose with +.` : 'All used. You can take them back with − until you leave this page.'}</p>` : ''}
    <div class="paths">${PATHS.map(p => {
      const { n, d, steps } = YOU.paths[p],
        at = y.path[p];
      return `<section><h4>${n} <small>${d}</small><span class="steps">${had[p] > 0 ? btn(`back:${p}`, '−', `aria-label="Take a point back from ${n}"`) : ''}${y.due && at < steps.length ? btn(`path:${p}`, '+', `aria-label="Add a point to ${n}"`) : ''}</span></h4><ol>${steps
        .map((q, i) => `<li class="${i < at ? 'has' : ''}">${q.d}</li>`)
        .join('')}</ol></section>`;
    }).join('')}</div>
    ${
      y.quirk
        ? `<p class="quirk"><b>${YOU.quirks[y.quirk].n}.</b> <em class="good">${YOU.quirks[y.quirk].good}.</em> <em class="bad">${YOU.quirks[y.quirk].bad}.</em></p>`
        : `<h4>Pick one quirk <small>It stays for the whole campaign</small></h4><ul class="quirks">${Object.entries(
            YOU.quirks,
          )
            .map(
              ([k, q]) =>
                `<li><span><b>${q.n}</b><small><em class="good">${q.good}.</em> <em class="bad">${q.bad}.</em></small></span>${btn(`become:${k}`, sure === `become:${k}` ? 'Really?' : 'Pick', `aria-label="${sure === `become:${k}` ? 'Really pick' : 'Pick'} ${q.n}"`)}</li>`,
            )
            .join('')}</ul>`
    }</section>`;
};
const crewPage = () => {
  const full = C.d.pilots.length >= mates(),
    green = C.d.pilots.find(p => Object.values(p.skills).every(n => !n)),
    gone = C.d.fallen.at(-1),
    self = mate === 'you' || (!C.d.pilots.length && mate === null),
    on = self ? null : inTalks();
  return `<div class="say">${face(STORY.people.nan)}<p><b>Nan Kelleher</b> <small>Runs the academy</small><br>${
    word ||
    (!C.d.pilots.length
      ? 'An empty table. Find somebody, and this time bring them back.'
      : gone && C.d.day - gone.day < 5
        ? `I’ve taken ${gone.n}’s mug off the hook. Don’t say anything.`
        : green
          ? `${green.name} can walk a machine in a straight line. Give me a few days and I’ll teach the rest.`
          : 'Send me one who’s fit and I’ll send you back a better one. Not a quicker one. A better one.')
  }</p></div>
  ${asks()}${lately()}<div class="slip crew"><div class="stock"><div class="bots">${yourTile(self)}${C.d.pilots.map(p => pilotTile(p, on)).join('')}</div>
  <h3>Looking for work</h3>
  <p class="meta">${full ? 'There is no bunk left. Somebody would have to go first.' : `Every pilot costs ${cash(COMPANY.wage)} a day. Somebody else will ask in ${days(Math.max(1, (C.d.asked ?? C.d.day) + CREW.hire.days - C.d.day))}.`}</p>
  ${
    recruits().length
      ? `<div class="bots">${recruits()
          .map(p => pilotTile(p, on))
          .join('')}</div>`
      : '<p class="meta">Nobody just now.</p>'
  }</div>${self ? yourFile() : on ? file(on) : ''}</div>`;
};
const sickPage = () => {
  // only those who can't fight: a pilot is on offer for a job or in a bed here, never both
  const ill = C.d.pilots.filter(p => p.ill && p.ill !== 'off' && !ready(p)),
    grave = ill.filter(p => p.ill === 'grave'),
    { surgery } = CREW,
    rests = built('ward'),
    risk = Math.round(surgery.risk * (C.d.flags.ward ? surgery.ward : 1) * 100),
    on = ill.find(p => String(p.id) === mate) ?? grave[0] ?? ill[0],
    m = on && byId(on.mech),
    long = on?.ill === 'surgery' ? surgery.days : rests,
    way = (act, art, name, facts, more = '') =>
      `<button class="choice" data-act="${act}" ${more}>${drawing(art)}<span><b>${name}</b>${facts.map(([t, bad]) => `<small${bad ? ' class="warn"' : ''}>${t}</small>`).join('')}</span></button>`;
  return `<div class="say">${face(STORY.people.pham)}<p><b>Dr Anh Pham</b> <small>Doctor</small><br>${
    word ||
    (grave.length
      ? 'I can operate, or they can lie still, and it takes as long as it takes. I won’t be hurried, and I won’t choose for you.'
      : ill.length
        ? 'Nothing that won’t mend. Let it.'
        : 'Empty beds. My favourite kind.')
  }</p></div>
  <div class="slip things"><div class="stock"><div class="bots">${ill.map(p => pilotTile(p, on)).join('')}${'<span class="bot bed"><b>A free bed</b></span>'.repeat(Math.max(0, 4 - ill.length))}</div>
  ${
    C.d.fallen.length
      ? `<h3>Not coming back</h3><div class="bots">${C.d.fallen.map(p => `<span class="bot pilot gone">${face({ look: p.look, n: p.n })}<b>${p.n}</b><small>Day ${p.day}</small><small>${cap(p.how)}</small></span>`).join('')}</div>`
      : ''
  }</div>${
    on
      ? `<section class="bench ill" aria-label="${on.name}"><div class="who-is">${face({ look: on.look, n: on.name })}<div><h4>${on.name}</h4><p class="trade">${title(on)}</p></div></div>
    <p class="${on.ill === 'grave' ? 'warn' : 'meta'}">${how(on)}${m ? ` The ${KIND[m.k].name} waits.` : ''}</p>
    ${
      on.ill === 'grave'
        ? way(
            `operate:${on.id}`,
            'r:berth',
            'Operate',
            [[`${cash(surgery.cost)}, back in ${days(surgery.days)}`], [`${risk} in 100 don’t wake up`, 1]],
            surgery.cost > C.d.money ? 'disabled' : '',
          ) +
          way(`rest:${on.id}`, 'r:bunks', 'Rest', [
            [`Free, back in ${days(rests)}`],
            ['Safe, but it costs a point of their best skill'],
          ])
        : `${along(on.until - long, on.until)}<p class="meta">Back in ${days(daysLeft(on))}.</p>`
    }</section>`
      : ''
  }</div>`;
};
const HURT = {
  dead: n => `${n} didn’t come home.`,
  grave: n => `${n} is badly hurt. Dr Pham wants a word.`,
  light: n => `${n} is bruised, and out of sorts for a few days.`,
  out: n => `${n} climbed out of the wreck without a scratch.`,
};
// `CREW.skills`: results saved before there was experience
const news = q =>
  HURT[q.what]?.(q.n) ??
  (q.what ? `${q.n} has learned something: ${CREW.skills[q.what].n.toLowerCase()}.` : `${q.n} came home.`);
const AFTER = {
  sick: 'shaking, seeing double, and out of sorts for a few days',
  fog: 'they remember getting in and getting out, and nothing between',
};
// where it came from
const earned = ({ fought, won, kills, n, giants, alone, found, finds, jammed, jams, astray, unseen }) =>
  [
    fought && `${fought} for the fight`,
    won && `${won} for winning`,
    kills && `${kills} for ${many(n, 'kill', 'kills')}`,
    giants && `${giants} for the giant`,
    alone && 'twice over, for going alone',
    found && `${found} for ${finds} found`,
    jammed && `${jammed} for ${jams} jammed`,
    astray && `${astray} for missiles thrown off`,
    unseen && `${unseen} for not being caught`,
  ].filter(Boolean);
// what the fight taught them, and the point it may have made
const lessons = q => {
  const p = q.xp && C.d.pilots.find(o => o.id === q.id),
    took = q.stim && STIM[q.stim]?.n;
  if (!p) return '';
  const { all, up } = q.xp;
  return `${took ? `<p class="${q.bad ? 'warn' : 'meta'}">${took}: ${AFTER[q.bad] ?? 'no harm done'}.</p>` : ''}<p class="meta">${all ? `${all} experience: ${earned(q.xp).join(', ')}.` : q.xp.top ? 'Nothing left to learn.' : 'No experience from this one.'}</p>${record(p)}${up && (due(p) || undone(p)) ? choice(p) : ''}`;
};
// parts in the same groups and colours as the bay, the lightest first. l: [part, how many], `act` the button for one,
// and `at` a name for the shelf when there are two on the page. told: `say` tells how many there are, so the name needn't
const shelf = (l, act, say = note, at = '', told = false) =>
  `<div class="shelf ${at}">${[...BIN, ['f', 'Pieces of mechs', l.map(q => q[0]).filter(p => p[0] === 'f')]]
    .map(([g, n, its]) => {
      const here = l
        .filter(([p]) => its.includes(p))
        .sort((a, b) => part(a[0]).t - part(b[0]).t || part(a[0]).n.localeCompare(part(b[0]).n));
      return here.length
        ? `<section class="g-${g}"><h4>${n} <small>${here.reduce((a, [, c]) => a + c, 0)}</small></h4><ul>${here
            .map(
              ([p, c]) =>
                `<li class="${shown === at + p ? 'on' : ''}${rare(p) ? ' rare' : ''}"><button class="it" data-act="spec:${at}${p}" aria-expanded="${shown === at + p}">${p[0] === 'f' ? icon(p.split(':')[1]) : drawing(p)}<span>${part(p).n}${c > 1 && !told ? `\u00a0<b>×\u00a0${c}</b>` : ''}<small>${stamp(p)}${say(p, c)}</small></span></button>${act(p, c)}</li>`,
            )
            .join('')}</ul></section>`
        : '';
    })
    .join('')}</div>${l.map(([p]) => (shown === at + p ? spec(p) : '')).join('')}`;
// the same a group at a time, when there is too much of it for one look. which: where it is, l and the rest as in shelf().
// Pieces go by mech, a line for each, with a button for every kind of piece
const FEW = 12;
let group = {};
const groups = (which, l, act, ...more) => {
  const all = [...BIN, ['f', 'Pieces of mechs', l.map(q => q[0]).filter(p => p[0] === 'f')]]
    .map(([g, n, its]) => [g, n, l.filter(([p]) => its.includes(p))])
    .filter(([, , its]) => its.length);
  if (l.length <= FEW)
    return `<div class="one all">${slide(which, shelf(l, act, ...more), ['The first ones', 'The rest'])}</div>`;
  const [g, , its] = all.find(([g]) => g === group[which]) ?? all[0];
  return `<div class="groups" role="group" aria-label="Kinds of parts">${all
    .map(([k, n, its]) =>
      btn(
        `group:${which}:${k}`,
        `${k === 'f' ? 'Pieces' : n} <small>${its.reduce((a, [, c]) => a + c, 0)}</small>`,
        `class="g-${k}" aria-pressed="${k === g}"`,
      ),
    )
    .join(
      '',
    )}</div><div class="one">${slide(`${which}:${g}`, g === 'f' ? frames(its) : shelf(its, act, ...more), ['The lighter ones', 'The heavier ones'])}</div>`;
};
// the pieces of one mech, always in this order
const SET = ['core', 'torsos', 'arms', 'legs'];
// whether selling this one would break up a full set
const breaks = p => p[0] === 'f' && C.d.store[p] === 1 && pieces(p.split(':')[1]).every(q => q.n);
const frames = l =>
  `<ul class="frames-of">${Object.keys(KIND)
    .filter(k => l.some(([p]) => p.split(':')[1] === k))
    .sort((a, b) => KIND[a].t - KIND[b].t)
    .map(k => {
      const got = pieces(k).filter(q => q.n).length;
      return `<li class="${got === 4 ? 'whole' : ''}">${outline(k)}<span><b>${KIND[k].name}</b><small>${got === 4 ? 'Full set' : `${got} of 4`}</small></span><div>${SET.map(
        q => {
          const p = `f:${k}:${q}`,
            c = C.d.store[p],
            to = cash(Math.round(price(p) * built('store')));
          if (!c) return '<i></i>';
          const asked = sure === `part:${p}`;
          return btn(
            `part:${p}`,
            `${asked ? 'Really sell?' : `${cap(q)}${c > 1 ? ` ×\u00a0${c}` : ''}`}<small>${to}</small>`,
            `class="sell${breaks(p) ? ' last' : ''}${asked ? ' asked' : ''}" aria-label="${asked ? 'Really sell' : 'Sell'} ${c > 1 ? 'one ' : ''}${part(p).n}, ${to}"${breaks(p) ? ' title="Sell this and you can’t build the mech"' : ''}`,
          );
        },
      ).join('')}</div></li>`;
    })
    .join('')}</ul>`;
// everything about one part, beside its row: what it does, what it's worth, and how many there are already
let shown = null;
// what there is of each piece of a mech: got, a gap, or new if `at` is the one that would fill it
const pieces = (k, at) =>
  Object.entries(FRAME.parts).map(([q, F]) => {
    const n = C.d.store[`f:${k}:${q}`] || 0;
    return { F, n, is: n ? 'got' : q === at ? 'new' : 'gap' };
  });
// a mech's outline: dark where you have the piece, white where you don't, and green for the one you are looking at if it
// would fill a gap
const outline = (k, at, more = 'aria-hidden="true"') => {
  const l = pieces(k, at),
    f = shape(k);
  return `<svg viewBox="-1 -1 50 58" ${more}>${f.sec
    .map(s => {
      const { is } = l.find(({ F }) => F.in.includes(s === 'HD' ? 'CT' : s));
      return `<path class="${is}" d="${f.d[s]}"/>`;
    })
    .join('')}</svg>`;
};
// the outline, and the same in words beside it
const profile = (k, at) => {
  const l = pieces(k, at);
  return `<div class="profile">${outline(k, at)}<ul>${l.map(({ F, n, is }) => `<li class="${is}">${cap(F.n)}<b>${n > 1 ? `have ${n}` : { got: 'have it', new: 'this one', gap: 'missing' }[is]}</b></li>`).join('')}</ul></div>`;
};
const spec = p => {
  const frame = p[0] === 'f',
    [, k, q] = p.split(':'),
    { all, spare, on } = owned(p),
    group = frame ? 'f' : BIN.find(([, , its]) => its.includes(p))[0],
    facts = [
      ['Weight', `${part(p).t} t`],
      ...(frame ? [] : [['Slots', size(p)]]),
      ...('cm'.includes(p[0]) ? [['Gives', gives(p).join(', ')]] : []),
      ['Worth', cash(price(p))],
      ['Sells for', cash(Math.round(price(p) * built('store')))],
      ['You have', all],
      ...(spare && on.length ? [['Spare', spare]] : []),
      ...on.map(([m, n]) => [`On the ${KIND[m.k].name}`, n]),
    ];
  return `<aside class="spec g-${group}" aria-label="${part(p).n}"><h4>${frame ? icon(k) : drawing(p)}${part(p).n}${stamp(p)}</h4>
    <p>${frame ? `One of the four pieces of a ${KIND[k].name}, ${KIND[k].t} t.` : about(p)}</p>${frame ? profile(k, q) : ''}
    <ul>${facts.map(([n, v]) => `<li>${n}<b>${v}</b></li>`).join('')}</ul>${frame ? '' : bars(p) + versus(p)}</aside>`;
};
// under the row it belongs to. It lies over what is below, so that nothing on the page moves
const place = () => {
  const box = document.querySelector('.spec'),
    row = document.querySelector('.shelf .on');
  if (!box || !row) return;
  const [r, b] = [row, box.offsetParent ?? $('bbody')].map(e => e.getBoundingClientRect());
  box.style.width = `${Math.min(300, b.width)}px`;
  box.style.left = `${Math.max(0, Math.min(r.left - b.left, b.width - box.offsetWidth))}px`;
  box.style.top = `${r.bottom - b.top + 2}px`;
};
// what is worth knowing about it in a few words: among your spare parts, or while you choose what to take
const note = p => {
  if (p[0] !== 'f') return `${part(p).t} t`;
  const q = kits().find(o => o.k === p.split(':')[1]);
  return `${q ? q.all.length - q.need.length : 0} of 4 pieces here`;
};
const worthIt = p =>
  `<b class="cost">${cash(price(p))}</b>, ${note(p)}${p[0] === 'f' ? (C.d.store[p] ? ', this one too' : '') : `, you have ${owned(p).all}`}`;
// what a button of the shop looks like: buying is dark, selling is only an outline
const BUY = 'class="buy"',
  SELL = 'class="sell"';
const store = l => {
  const all = l.reduce((a, [, n]) => a + n, 0),
    half = p => cash(Math.round(price(p) * built('store'))),
    sum = l.reduce((a, [p, n]) => a + n * Math.round(price(p) * built('store')), 0);
  return `<p class="meta"><b>None of these is on a mech.</b> Press a price to sell one. The port pays ${Math.round(built('store') * 100)}% of its worth: ${cash(sum)} for ${all > 1 ? `all ${all}` : 'it'}.</p>
  ${groups(
    'store',
    l,
    (p, c) =>
      btn(
        `part:${p}`,
        `<span class="verb">Sell, </span>${half(p)}`,
        `${SELL} aria-label="Sell ${c > 1 ? 'one ' : ''}${part(p).n}, ${half(p)}"`,
      ),
    (p, c) => `${note(p)}, ${c} spare`,
    '',
    true,
  )}`;
};
/* ---------- the slip: every mech as a small tile, one of them in full, and one shelf of stock at a time ---------- */
// the one that is getting another name
let naming = null;
// the mech shown in full, by its number, and the shelf that is open
let chosen = null,
  stall = 'port';
const inFull = () => [...C.d.mechs, ...C.d.yard].find(m => m.id === chosen) ?? myMech();
// what Dot would mend with the money or the plate there is: yours first, then those with a pilot, then the rest, and the
// worst hit first among them. Who can't be paid for is passed over, but the last of the plate goes on somebody even if it
// isn't enough. Each: the mech, and what it takes of either
const repairs = () => {
  const turn = m => (C.d.mine === m.id ? 0 : driver(m) ? 1 : 2),
    // a wreck is worse off than anything that still walks
    state = m => (m.hp.CT > 0 ? health(m) : -1),
    field = shopAt() === 'field',
    l = [];
  let left = field ? plates() : C.d.money;
  for (const m of C.d.mechs
    .filter(m => !abroad(m))
    .sort((a, b) => turn(a) - turn(b) || state(a) - state(b))) {
    const q = mendable(m, field ? left : undefined),
      n = q ? (field ? q.plate : q.cost) : 0;
    if (!(n > 0) || n > left) continue;
    left = Math.round((left - n) * 10) / 10;
    l.push([m, n]);
  }
  return l;
};
// mechs under the name of their weight, lightest first. Of two that weigh the same, the one you got first
const byWeight = l =>
  `<div class="weights">${CLASSES.map(c => [
    c,
    l.filter(m => classOf(m.k) === c).sort((a, b) => KIND[a.k].t - KIND[b.k].t),
  ])
    .filter(([, its]) => its.length)
    .map(
      ([c, its]) =>
        `<section aria-label="${c.n}"><h4>${c.n} <small>${c.d}</small></h4><div class="bots">${its.map(tile).join('')}</div></section>`,
    )
    .join('')}</div>`;
const tile = m => {
  const k = health(m),
    q = m.price ? null : mendable(m),
    n = mending(m),
    who = driver(m),
    down = m.hp.CT <= 0,
    busy = !m.price && inShop(m);
  return `<button class="bot${down ? ' down' : ''}" data-act="mech:${m.id}" aria-pressed="${inFull() === m}" style="--t:${KIND[m.k].t}"><span class="pose" data-pose="${m.id}">${icon(m.k)}</span><span class="tag"><b>${KIND[m.k].name.replace('saurus', '\u00adsaurus')}</b><small>${m.n ? `${esc(m.n)}, ` : ''}${KIND[m.k].t} t</small>${k < 1 ? bar(k, k < 0.35 ? 'low' : 'good') : ''}<small class="state${down ? ' warn' : ''}">${
    m.price
      ? cash(asked(m))
      : down
        ? 'Knocked out'
        : !m.price && abroad(m)
          ? `Out, ${days(backIn())}`
          : q
            ? q.ws === 'field'
              ? `Patch, ${q.plate} t`
              : `Repair ${cash(q.cost)}`
            : busy
              ? `Ready in ${days(busy)}`
              : n && !m.loan
                ? 'Patched up'
                : m.loan
                  ? 'On loan'
                  : ''
  }</small></span>${who ? `<i>${who}</i>` : ''}</button>`;
};
// what can be done here about the state it is in, and what can't
const mendIt = m => {
  const q = mendable(m),
    gone = SEC.filter(s => m.hp[s] <= 0).length;
  if (!q && !mending(m)) return '';
  const rest =
    m.hp.CT <= 0
      ? 'A wreck. Only the workshop at Headquarters can do anything with it.'
      : q?.whole
        ? ''
        : shopAt() === 'field'
          ? q && !q.plate
            ? 'No plate left. Cut up a wreck, or go where there is a workshop.'
            : `${q?.short ? 'That is all the plate there is. ' : ''}${gone ? 'What is gone needs a workshop.' : 'The rest needs a workshop.'}`
          : 'The rest needs Headquarters.';
  return `${
    q
      ? btn(
          `mend:${m.id}`,
          q.ws === 'field'
            ? `Patch, ${q.plate} t of plate`
            : `Repair${q.whole ? '' : ` to ${Math.round(fixTo() * 100)}%`}, ${cash(q.cost)}${q.days ? `, ${days(q.days)}` : ''}`,
          q.cost > C.d.money || (q.ws === 'field' && !q.plate) ? 'disabled' : '',
        )
      : ''
  }${rest ? `<span class="meta">${rest}</span>` : ''}`;
};
// the one in full, and everything that can be done with it
const bench = () => {
  const m = inFull(),
    who = driver(m),
    price = Math.max(5, worth(m));
  return `<section class="bench" aria-label="${KIND[m.k].name}"><div class="print" data-print="${m.id}"></div>${glance(m, who)}<div class="acts">${
    C.d.yard.includes(m)
      ? btn(`buy:${m.id}`, `Buy, ${cash(asked(m))}`, `${BUY}${asked(m) > C.d.money ? ' disabled' : ''}`) +
        btn(`compare:${m.id}`, 'Compare')
      : abroad(m)
        ? '<span class="meta">Out with the second crew. Nothing can be done to it until it is home.</span>'
        : (m.proto ? `<span class="who">${STORY.helpers.priya.things[m.proto].n}</span>` : '') +
          mendIt(m) +
          (m.loan
            ? '<span class="meta">Belongs to the port. Mended for nothing, and not ours to change or sell.</span>'
            : btn(`fit:${m.id}`, 'Refit') +
              (naming === m.id
                ? `<input id="nick" maxlength="${SCARS.letters}" value="${esc(m.n ?? '')}" aria-label="Its name">${btn(`name:${m.id}`, 'Paint it on', 'class="go"')}`
                : btn(`name:${m.id}`, 'Rename')) +
              btn(`compare:${m.id}`, 'Compare') +
              btn(
                `sell:${m.id}`,
                sure === `sell:${m.id}`
                  ? `Really sell ${esc(nameOf(m))} for ${cash(price)}?`
                  : `Sell, ${cash(price)}`,
              ))
  }</div></section>`;
};
// mechs that could be put together: the outline says what is here, and the button says the rest when you point at it
// those that can be built come first, and then those that miss the least
// the button on a piece that is on board
const sawn = (p, scrap) => {
  const q = scrap.find(o => o.p === p);
  return q
    ? btn(
        `carve:${p}`,
        `Cut up, +${q.t} t`,
        `class="saw" aria-label="Cut up: ${part(p).n}, ${q.t} t of plate"${plates() >= rack() ? ' disabled title="No room for more plate"' : ''}`,
      )
    : '';
};
// the question before it, in place of the pieces: what you gain and what you lose
const sawing = (k, have, scrap) => {
  const q = scrap.find(o => sure === `carve:${o.p}` && o.p.split(':')[1] === k);
  if (!q) return '';
  const fits = Math.min(q.t, Math.round((rack() - plates()) * 10) / 10),
    lost = Math.round((q.t - fits) * 10) / 10;
  return `<div class="cutting"><p class="warn" role="status">Cut up the ${q.p.split(':')[2]}? ${
    lost > 0 ? `Only ${fits} t fits on the rack, and ${lost} t is lost.` : `It makes ${q.t} t of plate.`
  } ${
    C.d.store[q.p] > 1
      ? 'You keep another one.'
      : breaks(q.p)
        ? 'This breaks up a mech you could build.'
        : have > 1
          ? `You keep ${have - 1} of ${SET.length} pieces.`
          : 'It’s the only piece of this one.'
  }</p>${btn(`carve:${q.p}`, 'Really cut it', 'class="saw sure"')}${btn('uncut', 'Keep it', 'class="saw"')}</div>`;
};
const kitList = (scrap = scraps()) =>
  `<ul class="frames-of${scrap.length ? ' cuts' : ''}">${kits()
    .sort((a, b) => a.need.length - b.need.length || KIND[a.k].t - KIND[b.k].t)
    .map(q => {
      const n = KIND[q.k].name,
        full = !q.need.length;
      return `<li class="${full ? 'whole' : ''}">${outline(q.k)}<span><b>${n}</b>${
        full
          ? btn(
              `assemble:${q.k}`,
              'Build it',
              `class="make whole" aria-label="Build it: ${n}, free"${shopAt() === 'home' ? '' : ' disabled title="Only at Headquarters"'}`,
            )
          : `<small>${q.all.length - q.need.length} of ${q.all.length}</small>`
      }</span>${
        sawing(q.k, q.all.length - q.need.length, scrap) ||
        `<div>${SET.map(
          p =>
            `<i class="${q.need.includes(`f:${q.k}:${p}`) ? 'gap' : 'got'}">${cap(p)}<small>${q.need.includes(`f:${q.k}:${p}`) ? 'none' : 'here'}</small>${sawn(`f:${q.k}:${p}`, scrap)}</i>`,
        ).join('')}</div>`
      }</li>`;
    })
    .join('')}</ul>`;
explain('#base .make', {
  card: (v, b) => {
    const q = kits().find(o => `assemble:${o.k}` === b.dataset.act);
    return q
      ? '<b>Build it</b><p>All four pieces are here. It comes with no engine and no guns.</p><p class="free">Free</p>'
      : '';
  },
});
// what you do at each shelf, in this order: buy what isn't yours, or sell what is
const COUNTERS = [
  ['Buy', ['port', 'yard', 'counter']],
  ['Sell', ['store']],
  ['Workshop', ['locker', 'tune']],
];
// everything that isn't a whole mech of ours. Each: its name, how many, and what is on it
const stalls = () => {
  const own = Object.entries(C.d.store),
    under = here('sunny') ? (C.d.counter ?? []) : [];
  return {
    port: [
      'Parts',
      C.d.shop.items.length,
      () => `<p class="meta"><b>The port sells these.</b> What you buy goes to your spare parts. The better a thing is, the fewer there are. All different in ${days(Math.max(1, C.d.shop.until - C.d.day))}.</p>
      ${groups(
        'shop',
        C.d.shop.items.map(p => [p, left(p)]),
        p =>
          btn(
            `order:${p}`,
            `Buy, ${cash(tag(p))}`,
            `${BUY} aria-label="Buy ${part(p).n}, ${cash(tag(p))}"${tag(p) > C.d.money ? ' disabled' : ''}`,
          ),
        (p, c) => `${part(p).t} t, <b class="lot">${c} left</b>, you have ${owned(p).all}`,
        'shop',
        true,
      )}`,
    ],
    yard: [
      'Mechs',
      C.d.yard.length,
      () =>
        `<p class="meta"><b>The port sells these.</b> Press one to see it in full and buy it. New ones in ${days(Math.max(1, C.d.fresh - C.d.day))}.</p>${C.d.yard.length ? slide('yard', byWeight(C.d.yard), ['Lighter mechs', 'Heavier mechs']) : '<p class="meta">All sold.</p>'}`,
    ],
    ...(under.length && {
      counter: [
        'Under the counter',
        under.length,
        () =>
          `${speak('sunny', STORY.helpers.sunny.counter)}<ul class="counter wares">${under.map(p => `<li${rare(p) ? ' class="rare g-w"' : ''}>${drawing(p)}<span>${part(p).n}${stamp(p)}<small>${part(p).d}${p[0] === 's' ? '' : ` ${gives(p).join(', ')}.`}</small>${versusLine(p)}</span>${btn(`counter:${p}`, `Buy, ${cash(cheap(p))}`, `${BUY}${cheap(p) > C.d.money ? ' disabled' : ''}`)}</li>`).join('')}</ul>${Object.keys(C.d.stims).length ? `<p class="meta">In the biscuit tin already: ${inTin()}.</p>` : ''}`,
      ],
    }),
    store: [
      'Your spare parts',
      own.reduce((a, [, n]) => a + n, 0),
      () => (own.length ? store(own) : '<p class="meta">Nothing to sell. Even the spiders have gone.</p>'),
    ],
    locker: ['On board', `${stowed(aboard())} of ${lockers()}`, lockerPage],
    ...(guns().length && shopAt() === 'home' && { tune: ['Gun tuning', guns().length, tuner] }),
  };
};
// what goes along on the Shearwater: packed at Headquarters, and all there is to refit with where there is no workshop
const lockerPage = () => {
  const on = aboard(),
    full = stowed(on) >= lockers(),
    l = [...new Set([...Object.keys(on), ...(moored() ? Object.keys(C.d.store) : [])])]
      .filter(p => p[0] !== 'f')
      .sort((a, b) => (on[b] ?? 0) - (on[a] ?? 0) || part(a).n.localeCompare(part(b).n));
  return `<p class="meta"><b>The Shearwater has room for ${lockers()} parts.</b> ${moored() ? 'Away from here, they are all you can refit with. What you take out of the wrecks goes in as well, while there is room.' : 'They are all you can refit with until you are home. What you send home makes room.'}</p>
  ${
    l.length
      ? `<ul class="counter wares">${l
          .map(p => {
            const n = on[p] ?? 0,
              spare = (C.d.store[p] ?? 0) - n;
            return `<li>${drawing(p)}<span>${part(p).n}<small>${part(p).t} t. ${n ? `${n} on board` : 'Not on board'}${moored() && spare ? `, ${spare} more in the store` : ''}.</small></span>${n ? btn(`unpack:${p}`, moored() ? 'Take out' : 'Send home', `${SELL} aria-label="${moored() ? 'Take out' : 'Send home'}: ${part(p).n}"`) : ''}${moored() && spare > 0 ? btn(`pack:${p}`, 'Pack', `${BUY} aria-label="Pack: ${part(p).n}"${full ? ' disabled' : ''}`) : ''}</li>`;
          })
          .join('')}</ul>`
      : `<p class="meta">${moored() ? 'There are no spare parts to pack.' : 'The locker is empty.'}</p>`
  }`;
};
// every gun Dot can work on, and what she can do to it
const tuner = () => {
  const l = guns().sort((a, b) => WP[a.w].t - WP[b.w].t || WP[a.w].n.localeCompare(WP[b.w].n));
  return `<p class="meta"><b>One change for each gun, and always a trade.</b> Dot does it while you wait. Undoing it costs the same. She won’t touch the rare ones.</p>
  <p class="meta">Cooler: a quarter less heat, for less reach or damage. Faster: ready 15% sooner, but it runs hotter or jams more. Harder: hits 15% harder, 18% longer between shots.</p>
  <ul class="tuner">${l
    .map(g => {
      const D = WP[g.w],
        cost = work(g.w),
        poor = cost > C.d.money;
      return `<li class="g-w">${drawing('w:' + g.w)}<span><b>${WP[D.of ?? g.w].n}${g.n > 1 ? ` ×\u00a0${g.n}` : ''}</b><small>${g.m ? `${esc(nameOf(g.m))}, ${KIND[g.m.k].name}` : 'Spare'}. ${D.tune ? `${cap(D.n.split(', ')[1])}: ${low(TUNE.sorts[D.tune].d(WP[D.of]))}` : 'As it was made.'}</small></span><div role="group" aria-label="${D.n}">${Object.entries(
        TUNE.sorts,
      )
        .map(([q, T]) =>
          btn(
            `tune:${g.w}:${g.at}:${q}`,
            `${T.do}<small>${cash(cost)}</small>`,
            `title="${T.d(WP[D.of ?? g.w])}" aria-pressed="${D.tune === q}"${poor || D.tune === q ? ' disabled' : ''}`,
          ),
        )
        .join(
          '',
        )}${D.tune ? btn(`tune:${g.w}:${g.at}:plain`, `Put it back<small>${cash(cost)}</small>`, poor ? 'disabled' : '') : ''}</div></li>`;
    })
    .join('')}</ul>`;
};
// one day at a time, as often as you like
const waits = () => btn('wait', `Wait a day, ${cash(costs())}`, 'class="ln"');
// the flight back to the workshop
const goHome = () =>
  btn(
    'fly',
    `Fly home, ${days(flight())}, ${cash(Math.round(costs() * flight()))}`,
    `class="ln"${C.d.going || C.d.result || C.d.over ? ' disabled title="Finish what you have begun first"' : ''}`,
  );
// where the airship is, what can be mended there, and what there is on board to do it with
const aloft = () => {
  const ws = shopAt(),
    f = host(),
    [have, most] = [plates(), rack()],
    more = Math.round((most - have) * 10) / 10,
    l = scraps(),
    on = Object.entries(aboard()).filter(([p]) => p[0] !== 'f'),
    where = {
      home: moored()
        ? ['At Headquarters', 'The workshop can mend everything here.']
        : ['No time to lose', 'This one goes by way of Headquarters, so everything can be mended.'],
      friend: [
        `${PLACE[at()].n}: a friendly workshop`,
        `${cap(called(f ?? 'port'))} put back what was shot off and mend to ${Math.round((fixTo() ?? 0) * 100)}%. Wrecks have to go home.`,
      ],
      field: [
        `${PLACE[at()].n}: no workshop`,
        `Dot’s people patch armour to ${Math.round(FIELD.patch[step('bay')] * 100)}%, while there is plate. What is gone needs a workshop.`,
      ],
    }[ws];
  return `<section class="asks aloft"><div><h4>${where[0]}</h4><p>${where[1]}</p>${moored() || rush() ? '' : `<div class="acts">${goHome()}</div>`}</div>
  <div><h4>Plate on board <small>${have} of ${most} t</small></h4>${bar(have / most, have < most * 0.25 ? 'low' : 'good')}<div class="acts">${
    ws === 'field'
      ? ''
      : more > 0
        ? [...(more > FIELD.some ? [FIELD.some] : []), more]
            .map(t =>
              btn(
                `plate:${t}`,
                `${t === more ? 'Fill up' : `${t} t`}, ${cash(platePrice(t))}`,
                `class="ln"${platePrice(t) > C.d.money ? ' disabled' : ''}`,
              ),
            )
            .join('')
        : '<span class="meta">Full.</span>'
  }${l.length && more > 0 ? btn('pieces', 'Cut up pieces of wrecks', 'class="ln"') : ''}${ws === 'field' && !l.length ? '<span class="meta">Pieces of wrecks can be cut up for more.</span>' : ''}</div></div>
  <div><h4>Locker <small>${stowed(aboard())} of ${lockers()}</small></h4><p>${on.length ? on.map(([p, n]) => `${part(p).n}${n > 1 ? ` ×\u00a0${n}` : ''}`).join(', ') : 'Empty.'}</p><div class="acts">${btn('locker', moored() ? 'Pack it' : 'See what is there', 'class="ln"')}</div></div></section>`;
};
const fixTo = () => Math.max(FIELD.friend.to, FIELD.patch[step('bay')]);
// how much plate is missing for these, and the piece to cut up for it: one that isn't needed for a mech, and no bigger
// than it has to be
const cutter = l => {
  const lack = Math.round((l.reduce((a, m) => a + mendable(m, Infinity).plate, 0) - plates()) * 10) / 10,
    [q] = scraps().sort(
      (a, b) =>
        breaks(a.p) - breaks(b.p) || (b.t >= lack) - (a.t >= lack) || (a.t >= lack ? a.t - b.t : b.t - a.t),
    );
  return q && lack > 0
    ? ` We’re ${lack} t short. The ${part(q.p).n} would ${q.t >= lack ? 'cover it' : 'help'}.`
    : '';
};
// does the plate run out on the last of these?
const short = l => {
  let left = plates();
  return l.some(([m, n]) => {
    const q = mendable(m, left);
    left = Math.round((left - n) * 10) / 10;
    return q.short;
  });
};
const mechPage = () => {
  const field = shopAt() === 'field',
    broken = C.d.mechs.filter(m => mending(m) > 0 && !abroad(m)),
    able = broken.map(m => [m, mendable(m)]).filter(([, q]) => q),
    all = able.reduce((a, [, q]) => a + q.cost, 0),
    can = repairs(),
    some = can.reduce((a, [, n]) => a + n, 0),
    names = can.map(([m]) => `the ${KIND[m.k].name}`).reduceRight((a, n) => (a ? `${n}, then ${a}` : n), ''),
    // is there enough of what it takes for everything that can be done here?
    full = field ? can.length === able.length && !short(can) : some === all,
    saw = field && !full ? cutter(able.map(([m]) => m)) : '';
  // what is for sale is shown at the store
  if (C.d.yard.includes(inFull())) chosen = null;
  return `${aloft()}<div class="dot"><div class="say">${face(STORY.people.dot)}<p><b>Dot Mazur</b> <small>Chief engineer</small><br>${
    word ||
    (!broken.length
      ? 'All in one piece. It won’t last, but isn’t it nice?'
      : field
        ? can.length
          ? full
            ? 'I can patch them. I can’t make them pretty, and I can’t grow an arm.'
            : `There isn’t plate for all of it. I’d do ${names}, until it’s gone.${saw}`
          : able.length
            ? saw
              ? `I’m out of plate.${saw}`
              : 'I’m out of plate. Bring me a wreck and a saw, or take us home.'
            : 'That’s as good as they get out here. The rest wants a workshop.'
        : !able.length
          ? 'They’ve done what they can for us. The rest wants our own workshop.'
          : able.length < broken.length || able.some(([, q]) => !q.whole)
            ? `${cash(all)} for what they can do here. The rest wants our own workshop.`
            : some === all
              ? `${broken.length > 1 ? 'They’ve' : `The ${KIND[broken[0].k].name} has`} had a day of it. ${cash(all)} mends the lot.`
              : can.length
                ? `${cash(all)} for the lot, and we haven’t got it. I’d start with ${names}.`
                : `${cash(all)} for the lot, and we can’t afford one of them.`)
  }</p></div>${able.length ? btn('mendall', `${full || !can.length ? 'Fix all' : 'Fix what we can'}${field ? (can.length ? `, ${Math.round(some * 10) / 10} t of plate` : '') : `, ${cash(can.length ? some : all)}`}`, `class="go alt"${can.length ? '' : ' disabled'}`) : ''}</div>
  <div class="slip port">${slide('mechs', byWeight(C.d.mechs), ['Lighter mechs', 'Heavier mechs'])}${bench()}
  <div class="stock"><h3>Mechs from pieces <small>Four of a kind make a mech.</small></h3>${
    kits().length
      ? `<div class="one">${slide('kits', kitList(), ['Nearer to done', 'Further from done'])}</div>`
      : '<p class="meta">No pieces yet. Shoot one and bring home what is left.</p>'
  }</div></div>`;
};
const storePage = () => {
  const S = stalls(),
    open = S[stall] ? stall : 'port',
    yard = open === 'yard' && C.d.yard.length > 0;
  // the card shows one of those for sale, and beside parts there is none
  if (yard && !C.d.yard.includes(inFull())) chosen = C.d.yard[0].id;
  return `<div class="dot"><div class="say">${face(STORY.people.dot)}<p><b>Dot Mazur</b> <small>Chief engineer</small><br>${
    word || 'Buy what we need and sell what we don’t. I’ll find a use for the rest.'
  }</p></div></div>
  <div class="slip port depot${yard ? ' yard-open' : ''}">${yard ? bench() : ''}
  <div class="stock"><div class="stalls trade">${COUNTERS.map(([does, l]) => [does, l.filter(k => S[k])])
    .filter(([, l]) => l.length)
    .map(
      ([does, l]) =>
        `<div role="group" aria-label="${does}"><h3>${does}</h3>${l
          .map(k =>
            btn(
              `stall:${k}`,
              `${S[k][0]} <small>${S[k][1]}</small>${k === 'counter' && special() ? ' <i class="badge">Rare</i>' : ''}`,
              `aria-pressed="${k === open}"`,
            ),
          )
          .join('')}</div>`,
    )
    .join('')}</div>
  ${S[open][2]()}</div></div>`;
};
// the money after each line of the books, oldest first
const balance = () => {
  let n = C.d.money;
  const l = [n];
  for (const [, , q] of [...C.d.log].reverse()) l.unshift((n -= q));
  return l;
};
const graph = l => {
  const top = Math.max(1, ...l),
    low = Math.min(0, ...l),
    y = n => (76 - ((n - low) / (top - low)) * 70).toFixed(1),
    x = i => ((i / Math.max(1, l.length - 1)) * 320).toFixed(1);
  return `<svg class="graph" viewBox="0 0 320 80" preserveAspectRatio="none" role="img" aria-label="Money, from ${cash(l[0])} to ${cash(l.at(-1))}"><path class="nil" d="M0 ${y(0)}H320"/><path class="sum" d="M${l.map((n, i) => `${x(i)} ${y(n)}`).join('L')}"/></svg>`;
};
const PAPERS = {
  sums: [
    'Money in and out',
    () =>
      `<table class="books">${[...C.d.log]
        .reverse()
        .slice(0, 16)
        .map(
          ([d, t, n]) =>
            `<tr><td>Day ${d}</td><td>${esc(t)}</td><td class="${n < 0 ? 'out' : ''}">${cash(n)}</td></tr>`,
        )
        .join('')}</table>`,
  ],
  been: [
    'Where we have been',
    () =>
      `<ul class="trips">${
        STORY.missions
          .filter(m => C.d.done[m.id])
          .map(
            m =>
              `<li class="${C.d.done[m.id]}">${drawing(sort(m))}<span><b>${esc(m.n)}</b><small>${PLACE[m.place].n}</small></span><em>${cap(C.d.done[m.id])}</em></li>`,
          )
          .join('') || '<li class="meta">Nowhere yet.</li>'
      }</ul>`,
  ],
  others: [
    'The other side',
    () =>
      `<div class="kits">${
        Object.entries(C.d.rivals ?? {})
          .map(
            ([id, r]) =>
              `<div class="say foe">${face(STORY.people[id])}<p><b>${STORY.people[id].n}</b> <small>${STORY.people[id].job}</small><br>Met ${r.met === 1 ? 'once' : `${r.met} times`}. ${FATE[r.last]}</p></div>`,
          )
          .join('') || '<p class="meta">Nobody with a name yet.</p>'
      }</div>`,
  ],
  safe: [
    'Difficulty and saving',
    () => `<p class="meta">Mending costs less on easy and more on hard, and so it goes for pilots getting hurt. Change it whenever you like.</p>
  <select data-level="1" aria-label="Difficulty">${options(
    Object.entries(LEVEL).map(([k, l]) => [k, l.n]),
    C.d.level ?? 'normal',
  )}</select>
  <p class="meta">${
    once()
      ? 'You are playing this one with one life. It saves itself in this browser, as it happens, and what’s done is done.'
      : 'The campaign saves itself in this browser. A file keeps it if the browser forgets, or takes it to another computer.'
  }</p>
  <div class="foot">${once() ? '' : btn('file', 'Save to a file', 'class="go alt"') + btn('open', 'Load a file', 'class="go alt"')}${btn('again', 'Start a new campaign', 'class="ln"')}${btn('intro', 'See the intro again', 'class="ln"')}</div>`,
  ],
};
const bookPage = () => {
  const day = costs(),
    done = Object.values(C.d.done);
  return `<p class="warn" role="status">${word}</p><div class="slip things ledger"><div class="stock"><div class="stalls" role="group" aria-label="Papers">${Object.entries(
    PAPERS,
  )
    .map(([k, [n]]) => btn(`pick:books:${k}`, n, `aria-pressed="${k === open.books}"`))
    .join('')}</div><div class="sheet">${PAPERS[open.books][1]()}</div></div>
  <section class="bench sums" aria-label="The company"><p class="big${C.d.money < 0 ? ' warn' : ''}">${cash(C.d.money)}</p>${graph(balance())}
    <ul class="facts"><li>${drawing('q:days')}A day costs ${cash(day)}</li><li>${drawing('r:hold')}${C.d.money > 0 ? `Enough for ${days(Math.floor(C.d.money / day))} without work` : 'We owe more than we own'}</li><li>${drawing('j:waves')}${done.filter(q => q === 'won').length} of ${done.length} missions of the story won</li></ul></section></div>`;
};

/* ---------- headquarters and the airship ---------- */
// the page behind the door of each building
const INSIDE = {
  shop: () => mechPage(),
  store: () => storePage(),
  hall: () => crewPage(),
  bunks: () => crewPage(),
  ward: () => sickPage(),
  lab: () => labPage(),
  radio: () => factionPage(),
};
// Sunny, Wren and Priya aren't here until you have found them
const met = who => !STORY.helpers[who] || here(who);
// how far the airship's bag is mended
const bag = () => {
  const n = 1 + AIRSHIP.mend.slice(outfit().mended).flat().length;
  return n > 1
    ? `<b>Patches on the bag:</b> ${n}. Dot mends a few with every second step.`
    : 'The bag is as good as new, but for one green patch. Dot won’t let anybody touch that one.';
};
const homePage = () => {
  const H = building(),
    here2 = k => !HOME.rooms[k]?.from || here(HOME.rooms[k].from),
    rooms = Object.keys(HOME.rooms).filter(here2),
    ship = Object.keys(HOME.ship),
    within = rooms.includes(inside) ? inside : null,
    own = [...rooms, ...ship],
    // the places for days off are built too, but have no card of their own
    on = within ?? [open.home, H.job].find(k => own.includes(k)) ?? rooms[0],
    R = STORY.rooms[on],
    n = step(on),
    q = plan(on),
    who = STORY.people[R.who],
    left = Math.max(1, H.until - C.d.day),
    pips = k => `<span class="dots">${'●'.repeat(step(k))}${'○'.repeat(2 - step(k))}</span>`;
  // where the airship's rooms are is all one place
  const tag = ship.includes(on) ? 'ship' : on;
  const mark = k =>
      `<button class="pin${step(k) ? ' made' : ''}${k === H.job ? ' busy' : ''}" data-act="${rooms.includes(k) ? 'enter' : 'pick:home'}:${k}" aria-pressed="${k === on && (within || k === open.home)}" title="${STORY.rooms[k].n}" aria-label="${STORY.rooms[k].n}">${drawing(`r:${k}`)}${plan(k) || k === H.job ? pips(k) : ''}<span>${k === H.job ? days(left) : !plan(k) ? 'Done' : free(k) ? cash(plan(k).cost) : 'Rented'}</span></button>`,
    fleet = `<div class="fleet"><small>${STORY.ship.n}</small><div class="pins">${ship.map(mark).join('')}</div></div>`,
    said = `<div class="say">${face(STORY.people.fergus)}<p><b>Fergus Baird</b> <small>Commander</small><br>${
      word ||
      (H.job
        ? `The builders are at it. ${STORY.rooms[H.job].n} in ${days(left)}.`
        : allOurs()
          ? 'All of it’s ours, down to the last gull. Pick a building and go on in.'
          : 'The ship leaks, but it’s ours. The island isn’t, yet. Pick a building and go on in.')
    }</p></div>`,
    isleOf = `<figure class="isle" data-yard="${tag}" data-from="page">${rooms
      .map(
        k =>
          `<div class="berth up" data-spot="${k}" hidden><small>${STORY.rooms[k].n}</small>${mark(k)}</div>`,
      )
      .join(
        '',
      )}${[...rooms, 'back', 'ship'].map(k => `<button class="hit" data-hit="${k}" data-act="${k === 'ship' ? `pick:home:${ship.includes(on) ? on : ship[0]}` : `enter:${k === 'back' ? 'bunks' : k}`}" tabindex="-1" aria-hidden="true" title="${k === 'ship' ? STORY.ship.n : STORY.rooms[k === 'back' ? 'bunks' : k].n}"></button>`).join('')}${fleet}</figure>`,
    card = `<section class="bench room" aria-label="${R.n}"><div class="who-is">${drawing(`r:${on}`)}<div><h4>${R.n}</h4>${met(R.who) ? `<p class="trade">${who.n}’s</p>` : ''}</div></div>
    <p>${R.d}</p>
    <ul class="ladder">${[1, 2].map(i => `<li class="${i <= n ? 'on' : ''}"><b>${i <= n ? 'Built' : i === n + 1 ? 'Next' : 'Then'}</b><span>${brings(on, i)}</span></li>`).join('')}</ul>
    ${
      on === H.job
        ? `${along(H.from, H.until)}<p class="meta">Ready in ${days(left)}.</p>`
        : q
          ? `<div class="foot">${btn(`raise:${on}`, `Build it, ${cash(q.cost)}, ${days(q.days)}`, `class="go"${H.job || q.cost > C.d.money ? ' disabled' : ''}`)}</div>${H.job ? '<p class="meta">The builders are busy.</p>' : ''}`
          : '<p class="meta">There is nothing more to do here.</p>'
    }${ship.includes(on) ? `<p class="meta">${bag()}</p>` : ''}</section>`;
  if (within) {
    const name = k =>
        `<div class="berth up" data-spot="${k}" hidden><button class="name" data-act="enter:${k}" aria-pressed="${k === on}">${STORY.rooms[k].n.replace(/ (hall|wing|room)$/, '')}${k === H.job ? ` <small>${days(left)}</small>` : ''}</button></div>`,
      next =
        on === H.job
          ? `${along(H.from, H.until)}<p class="meta">The builders are in. Ready in ${days(left)}.</p>`
          : q && !free(on)
            ? `<p><b>Next:</b> ${brings(on, n + 1)}</p>${lot(under(on))}`
            : q
              ? `<p><b>Next:</b> ${brings(on, n + 1)}</p><div class="foot">${btn(`raise:${on}`, `Build it, ${cash(q.cost)}, ${days(q.days)}`, `class="go"${H.job || q.cost > C.d.money ? ' disabled' : ''}`)}</div>${H.job ? `<p class="meta">The builders are busy at ${STORY.rooms[H.job].n.toLowerCase()} for ${days(left)}.</p>` : ''}`
              : '<p class="meta">Built as far as it goes.</p>';
    return `<div class="hq strip"><figure class="isle" data-yard="${tag}" data-from="strip" data-act="enter:">${rooms.map(name).join('')}${[...rooms, 'back'].map(k => `<button class="hit" data-hit="${k}" data-act="enter:${k === 'back' ? 'bunks' : k}" tabindex="-1" aria-hidden="true" title="${STORY.rooms[k === 'back' ? 'bunks' : k].n}"></button>`).join('')}</figure>${btn('enter:', 'Back to the island', 'class="ln"')}
      <section class="raise" aria-label="${R.n}"><h4>${R.n} ${pips(on)}</h4>${builtSay ? `<p>${builtSay}</p>` : ''}${next}${on === 'bunks' && allOurs() ? `<p class="meta"><b>Gym:</b> ${step('gym') ? brings('gym', 1) : 'not yet. It goes in the cellar.'}</p>` : ''}</section></div>
      <div class="within at-${on}">${INSIDE[on]()}</div>`;
  }
  return `<div class="hq wide-isle">${said}${isleOf}${ship.includes(open.home) ? card : ''}${lands()}</div>`;
};
// what a piece of the island costs, and the button that buys it
const lot = k => {
    const { cost, rent, keep } = LAND.pieces[k];
    return `<p class="meta">We rent ${low(STORY.lands[k].n)}, and can’t build on it. Ours, it costs ${cash(keep)} a day instead of ${cash(rent)}.</p><div class="foot">${btn(`land:${k}`, `Buy the ground, ${cash(cost)}`, `class="go"${cost > C.d.money ? ' disabled' : ''}`)}</div>`;
  },
  // all five pieces, and once they are ours, what pilots can do with a day off
  lands = () => {
    const H = building(),
      left = PIECES.filter(k => !ours(k)).length,
      fun = k => {
        const R = STORY.rooms[k],
          q = plan(k);
        return `<li class="${q ? '' : 'on'}"><b>${R.n}</b><small>${R.d}</small><small>${brings(k, 1)}.</small>${k === H.job ? `<em>Ready in ${days(Math.max(1, H.until - C.d.day))}</em>` : q ? btn(`raise:${k}`, `Build it, ${cash(q.cost)}, ${days(q.days)}`, H.job || q.cost > C.d.money ? 'disabled' : '') : '<em>Built</em>'}</li>`;
      };
    return `<section class="lands" aria-label="The island"><h3>${left ? 'The island' : 'For a day off'}</h3><p class="meta">${
      left
        ? `We rent what isn’t ours, and can’t build on it. ${cap(cash(dues()))} a day for the island and the ship as it is. Once all of it is ours, there will be room for more than work.`
        : 'The whole island is ours. What you build here is for pilots who are on leave or in bed.'
    }</p><ul>${(left ? PIECES : LAND.fun)
      .map(k =>
        left
          ? `<li class="${ours(k) ? 'on' : ''}"><b>${STORY.lands[k].n}</b><small>${STORY.lands[k].has}</small>${ours(k) ? '<em>Ours</em>' : btn(`land:${k}`, `Buy it, ${cash(LAND.pieces[k].cost)}`, LAND.pieces[k].cost > C.d.money ? 'disabled' : '')}</li>`
          : fun(k),
      )
      .join('')}</ul></section>`;
  };

/* ---------- the factions ---------- */
const STANDS = ['Despises you', 'Dislikes you', 'Barely knows you', 'Likes you', 'Trusts you'],
  // red from the middle to the left, green to the right
  scale = f => {
    const n = score(f) / FACTION.most;
    return `<span class="scale" role="img" aria-label="${signed(score(f))} of ${FACTION.most}"><i class="${n < 0 ? 'less' : ''}" style="left:${n < 0 ? 50 + n * 50 : 50}%;width:${Math.abs(n) * 50}%"></i></span>`;
  };
const WHY = {
  trust: 'When they trust you',
  top: `When they think the world of you: +${FACTION.mech.from}`,
  have: 'You have one',
  later: 'Another when the port has new things',
  dear: 'Too dear',
};
const factionPage = () => {
  const on = open.factions ?? FACTIONS.find(f => level(f) === 0) ?? FACTIONS[0],
    F = faction(on),
    now = level(on),
    share = (n, more, less) =>
      n === 1 ? 'The usual' : `${Math.round(Math.abs(n - 1) * 100)}% ${n > 1 ? more : less}`,
    g = gear(on),
    sell = (what, art, name, text, price) => {
      const no = notYet(on, what);
      return `<li>${art}<span><b>${name}</b><small>${text}</small></span>${no && no !== 'dear' ? `<em>${WHY[no]}</em>` : btn(`deal:${on}:${what}`, `Buy it, ${cash(price)}`, no ? 'disabled' : '')}</li>`;
    };
  return `<div class="slip things factions"><div class="stock"><div class="bots">${FACTIONS.map(f =>
    thing(
      'factions',
      f,
      f === on,
      crest(f),
      faction(f).s,
      `${STANDS[level(f)]}, ${signed(score(f)).replace('+0', '0')}`,
      scale(f),
    ),
  ).join('')}</div>
  <p class="meta">Every odd job is for one of them. Win it and they like you better, and whoever can’t stand them likes you less. The story’s own missions change nothing.</p>
  <ul class="ladder">${STANDS.map((t, i) => `<li class="${i === now ? 'on' : ''}"><b>${t.replace(' you', '')}</b><span>${i ? `Odd jobs pay ${share(FACTION.pay[i], 'more', 'less').toLowerCase()}` : `No work, and ${F.ace.n} comes after you`}. Prices: ${share(FACTION.cut[i], 'more', 'less').toLowerCase()}.${i === 4 ? ' Sells you what nobody else can.' : ''}</span></li>`).join('')}</ul></div>
  <section class="bench" aria-label="${F.n}"><div class="who-is">${face(F.p)}<div><h4>${F.n}</h4><p class="trade">${F.p.n}, ${F.p.job.toLowerCase()}</p></div></div>
    <p class="quote">“${F.says[now]}”</p>
    <p class="meta">${F.d}</p>
    <p><b class="tag">Sells:</b> ${F.sells[0].toLowerCase()}${F.sells.slice(1)}. <b class="tag">Can’t stand:</b> ${called(F.rival)}.</p>
    <ul class="gear">${sell('gun', drawing(g.gun), part(g.gun).n, part(g.gun).d, price(g.gun))}${sell('stim', drawing(g.stim), part(g.stim).n, part(g.stim).d, price(g.stim))}${g.mech ? sell('mech', icon(g.mech), `${KIND[g.mech].name}, ${KIND[g.mech].t} t`, KIND[g.mech].desc, mechPrice(g.mech)) : ''}</ul>
    ${now ? '' : `<div class="foot">${btn(`sorry:${on}`, `Make peace, ${cash(FACTION.sorry.cost)}`, `class="go"${FACTION.sorry.cost > C.d.money ? ' disabled' : ''}`)}</div><p class="meta">Or look for their peace job on the map.</p>`}
  </section></div>`;
};
const FATE = {
  down: 'Out of the fight for good.',
  spared: 'You let them go. They will remember it.',
  chased: 'Got away with your shots in their back. They will remember it.',
  again: 'Still out there.',
};
// first the squad, side by side, and then the money and the talking
const squadPage = () => {
  const R = C.d.result;
  return `<h3>${headline(R)}</h3>${squadReport(
    R.squad,
    q => {
      const c = R.crew[q.crew],
        p = c && C.d.pilots.find(o => o.id === c.id);
      if (!c)
        return q.name === 'You'
          ? { title: grade().n, xp: R.you ? got(R.you, towards()) : '' }
          : { title: 'A friend' };
      const X = c.xp;
      return {
        look: c.look,
        title: p ? title(p) : '',
        news: c.what
          ? `<p class="news${c.what === 'dead' || c.what === 'grave' ? ' warn' : ''}">${SHORT[c.what]}</p>`
          : '',
        xp: !X ? '' : got(X, p ? bar(topped(p) ? 1 : p.xp / need(p), 'good') : ''),
      };
    },
    btn('looked', 'What it earned', 'class="go"'),
  )}${verdicts(R.squad)}`;
};
// experience from a fight, with the bar it went into
const got = (X, line) =>
  `<div class="got"><b>${X.all ? `+${X.all} experience` : X.top ? 'Nothing left to learn' : 'No experience'}</b>${line}<small>${X.all ? `${cap(earned(X).join(', '))}.` : ''}${X.up ? ` <em>${many(X.up, 'new point', 'new points')}${X.giants == null ? ' of skill' : ' to use on the Crew page'}.</em>` : ''}${X.rank ? ` <em>Now ${X.rank === 'Elite' ? 'one of the elite' : `${/^[AE]/.test(X.rank) ? 'an' : 'a'} ${X.rank.toLowerCase()}`}.</em>` : ''}</small></div>`;
const SHORT = {
  dead: 'Didn’t come home',
  grave: 'Badly hurt',
  light: 'Bruised',
  out: 'Out without a scratch',
};
// what goes round about you after somebody gave up
const WORD = {
  shot: 'You shot somebody who had given up. Fewer will give up to you now, and no pilot with a name will break off.',
  freed: 'You let somebody walk home. It gets round: they’ll give up sooner.',
};
const headline = R => `${esc(R.n)}: ${R.won ? 'done' : R.how === 'left' ? 'you walked away' : 'lost'}`;
// after practice: Nan has a word, and there is nothing to mend
const drilled = R => {
  const par = PRACTICE[R.practice].par,
    says = STORY.practice.nan,
    shot = (R.marks ?? []).filter(q => q[1] != null),
    line =
      R.practice === 'shoot'
        ? says[shot.length ? 'shoot' : 'looked']
        : R.how === 'left'
          ? says.left
          : R.practice === 'mock'
            ? says[R.won ? 'won' : 'lost']
            : says[!R.won ? 'slow' : R.beat ? 'beat' : 'done'];
  return `<h3>${esc(R.n)}</h3>${speak('nan', line)}
    ${par && R.won ? `<p class="big">${R.t.toFixed(1)} seconds</p><p class="meta">Nan’s time is ${par}.${R.old ? ` Your best was ${R.old.toFixed(1)}${R.t < R.old ? ', and isn’t any more' : ''}.` : ''}</p>` : ''}
    ${shot.length ? `<table class="books">${shot.map(([d, t]) => `<tr><td>A target at ${d} metres</td><td>${t.toFixed(1)} seconds after the first hit</td></tr>`).join('')}</table>` : ''}
    ${R.xp ? `<p class="good">${R.practice === 'mock' ? `${R.xp} experience for everybody who was there` : `${R.xp} experience for you`}.${R.up ? ' You have a new point to use on the Crew page.' : ''}</p>` : ''}
    <div class="foot">${btn('on', 'Back to the slip', 'class="go"')}${btn(`practise:${R.practice}`, 'Once more', 'class="go alt"')}</div>`;
};
const resultPage = () => {
  if (C.d.result.practice) return drilled(C.d.result);
  const R = C.d.result,
    key = `${R.id}/${R.won ? 'won' : 'lost'}`,
    t = R.story ? talk(lines(key), key) : { out: '', open: null },
    sum = R.lines.reduce((a, [, n]) => a + n, 0);
  return `<h3>${headline(R)}</h3>
    <table class="books">${R.lines.map(([w, n]) => `<tr><td>${esc(w)}</td><td class="${n < 0 ? 'out' : ''}">${cash(n)}</td></tr>`).join('')}<tr class="sum"><td>In the end</td><td class="${sum < 0 ? 'out' : ''}">${cash(sum)}</td></tr></table>
    ${homecoming('')}
    ${paperCard(R.paper)}
    ${R.squad ? '' : R.mechs.map(q => (byId(q.id) ? `<p class="hurt">${icon(byId(q.id).k)}<span>${q.name === 'You' ? 'Your' : `${q.name}’s`} ${KIND[byId(q.id).k].name}: ${q.wreck ? 'dragged home, a wreck' : `${Math.round(q.after * 100)}% armour left`}</span></p>` : '')).join('')}${R.squad ? btn('look', 'The squad again', 'class="ln"') : ''}
    ${(R.standing ?? []).map(([f, n, l]) => `<p class="client">${crest(f)}<span>${faction(f).n} <b class="${n < 0 ? 'less' : ''}">${signed(n)}</b>. ${STANDS[l]}.</span></p>`).join('')}
    ${R.abed ? `<p class="meta">Dr Pham kept you in bed for ${days(R.abed)}.</p>` : ''}
    ${(R.crew ?? []).map(q => `<div class="say">${face({ look: q.look, n: q.n })}<div><p class="${q.what === 'dead' || q.what === 'grave' ? 'warn' : ''}">${news(q)}</p>${lessons(q)}</div></div>`).join('')}
    ${(R.quirks ?? []).map(([who, n]) => `<p class="hurt"><span><b>${esc(who)}:</b> ${n.toLowerCase()}</span></p>`).join('')}
    ${
      R.dare
        ? `<div class="say foe">${face(STORY.people[R.dare.id])}<p><b>${STORY.people[R.dare.id].n}</b><br>${STORY.dares[R.dare.id][R.dare.won ? 'yields' : 'lost']}</p></div>
           <div class="rarity">${icon(R.dare.k)}<span><b>${esc(R.dare.n)}</b><small>${KIND[R.dare.k].name}, ${KIND[R.dare.k].t} t. ${R.dare.won ? 'Yours now, as the fight left it.' : 'Theirs now. They may let you try for it.'}</small></span></div>`
        : ''
    }
    ${(R.rivals ?? []).map(q => `<div class="say foe">${face(STORY.people[q.id])}<p><b>${STORY.people[q.id].n}</b><br>${FATE[q.how]}</p></div>`).join('')}
    ${R.found ? `${speak('sunny', STORY.helpers.sunny.found)}<div class="rarity">${drawing(R.found)}<span><i class="badge">Rare</i> <b>${part(R.found).n}</b><small>${part(R.found).d} ${cash(cheap(R.found))}, under the counter in the Store.</small></span></div>` : ''}
    ${R.word ? `<p class="${R.word === 'shot' ? 'warn' : 'good'}">${WORD[R.word]}</p>` : ''}
    ${(R.took ?? [])
      .map(
        (q, i) =>
          `<h3>The one that gave up</h3><div class="rarity">${icon(q.k)}<span><b>${KIND[q.k].name}</b><small>${KIND[q.k].t} t, with ${Math.round(health(q) * 100)}% of its armour left. The whole mech takes all the room on the truck, so nothing else comes home.</small></span>${btn(`whole:${i}`, 'Take the mech')}</div>`,
      )
      .join('')}
    ${R.kept ? `<p class="good">The ${KIND[R.kept].name} is on the truck. It’s yours, and Dot wants a word about the state of it.</p>` : ''}
    ${
      R.salvage?.length
        ? `<h3>Out of the wrecks</h3><p class="meta">${R.picks ? `Room on the truck for ${R.picks} more.` : 'The truck is full.'} Four pieces of the same mech make a whole one, the raiders’ too. Finish one with a shot to the head, and its core stays whole.</p>
           ${shelf(Object.entries(count(R.salvage)), p => (R.picks ? btn(`save:${p}`, 'Take it', `aria-label="Take the ${part(p).n}, worth ${cash(price(p))}"`) : ''), worthIt)}`
        : ''
    }
    ${t.out}
    ${t.open == null ? `<div class="foot">${btn('on', C.d.over ? 'How it ends' : 'Back to the slip', 'class="go"')}</div>` : ''}`;
};
const endPage = () => {
  const e = ending();
  return `<h3>${esc(e.n)}</h3><div class="comic">${picture(e.pic)}</div>${[...e.text, ...epilogue().map(q => q.text)].map(q => `<p>${esc(q)}</p>`).join('')}
    ${C.d.fallen.length ? `<p>Not here to see it: ${C.d.fallen.map(p => p.n).join(', ')}.</p>` : ''}
    <p class="meta">${STORY.n}${once() ? ', in one life' : ''}. ${days(C.d.day)}, ${Object.values(C.d.done).filter(q => q === 'won').length} of ${Object.keys(C.d.done).length} missions won, ${cash(C.d.money)} in the bank.</p>
    <div class="foot">${once() ? '' : btn('rewind', e.again ? 'Go back and try' : 'Fight the last one again', 'class="go"')}${btn('again', 'Start a new campaign', `class="go${once() ? '' : ' alt'}"`)}</div>`;
};
const newPage = () => `<p>${esc(STORY.about)}</p>
  <p class="meta">It saves itself as you go. The single missions stay as they are.</p>
  <h3>How hard?</h3>
  <div role="radiogroup" aria-label="Difficulty">${Object.entries(LEVEL)
    .map(
      ([k, l]) =>
        `<label class="deal"><input type="radio" name="level" value="${k}"${k === 'normal' ? ' checked' : ''}> <b>${l.n}</b><br><small>${l.d}</small></label>`,
    )
    .join('')}</div>
  <p class="meta">You can change your mind later, under Books.</p>
  <label class="deal"><input type="checkbox" name="once"> <b>One life</b><br><small>No saving to a file, and no second try at the last mission. Close the game in the middle of a fight and you’ve lost it. This stays as it is to the end.</small></label>
  ${older() ? `<p class="meta">You have begun a campaign of an older story, The Long Tide, which can’t go on here. Nothing has happened to it. ${btn('oldfile', 'Save it to a file', 'class="ln"')}</p>` : ''}
  <p class="warn" role="status">${word}</p>
  <div class="foot">${btn('new', 'Begin', 'class="go"')}${btn('open', 'Load a file', 'class="go alt"')}</div>`;

/* ---------- drawing it ---------- */
const TABS = {
  work: ['fergus', 'Work'],
  home: ['fergus', 'Headquarters'],
  mechs: ['dot', 'Mechs'],
  store: ['dot', 'Store'],
  crew: ['nan', 'Crew'],
  sick: ['pham', 'Sick bay'],
  lab: ['priya', 'Laboratory'],
  factions: [null, 'Factions'],
  tin: ['sunny', 'The tin'],
  books: [null, 'Books'],
};
/* ---------- the pictures on them ---------- */
// drawn a few at a time once the page is up, so that nobody has to wait for it. Until then there is an icon, or
// nothing. A page painted meanwhile starts again, and what is drawn already is kept
let turn = 0;
const copyOf = c => {
  const o = document.createElement('canvas');
  o.width = c.width;
  o.height = c.height;
  o.getContext('2d').drawImage(c, 0, 0);
  o.setAttribute('aria-hidden', 'true');
  return o;
};
const asIs = m => ({ k: m.k, fit: m.fit, hp: m.hp, alive: m.hp.CT > 0, marks: marks(m) });
const either = id => byId(id) ?? C.d.yard.find(m => m.id === id);
let sky = null;
const portrait = e => {
  const m = either(+(e.dataset.pose ?? e.dataset.print));
  if (!m) return;
  // on the quay, with nothing behind it
  if (e.dataset.pose) return e.replaceChildren(copyOf(alone(asIs(m), 300, 300)));
  parade(e, asIs(m), (sky ??= dawn(...CARD)));
};
// the island of Headquarters: how it is turned, and the hand that turns it
const look = { ...FRONT };
let sharp = null,
  still = 0;
const yardPrint = e => {
  const H = building(),
    // yours if you have one, and never one that is on loan and gone tomorrow
    m = C.d.mechs.find(m => !m.loan && m.hp.CT > 0) ?? C.d.mechs[0],
    what = {
      rooms: Object.fromEntries(
        Object.keys(HOME.rooms)
          .filter(k => !HOME.rooms[k].from || here(HOME.rooms[k].from))
          .map(k => [k, step(k)]),
      ),
      job: H.job,
      own: PIECES.filter(ours),
      fun: LAND.fun.filter(step),
      fleet: outfit(),
      first: m && asIs(m),
    };
  const on = e.dataset.from === 'strip' ? STRIP : PAGE,
    view = on === STRIP ? { yaw: FRONT.yaw, tilt: STRIP.tilt } : look,
    [W, Hi] = on.size,
    pc = (n, all) => `${((n / all) * 100).toFixed(2)}%`,
    c = document.createElement('canvas'),
    berths = [...e.querySelectorAll('.berth')],
    hits = [...e.querySelectorAll('.hit')],
    sizes = berths.map(() => null);
  e.prepend(c);
  const place = spots => {
    for (const b of hits) {
      const [l, t, r, d, z] = spots[b.dataset.hit];
      Object.assign(b.style, { left: pc(l, W), top: pc(t, Hi), width: pc(r - l, W), height: pc(d - t, Hi) });
      // the airship is behind all of it, and never covers a tag
      b.style.zIndex = b.dataset.hit === 'ship' ? 0 : Math.round((1 - z) * 1e4);
    }
    const k = W / (e.clientWidth || W),
      pins = berths.map((b, i) => {
        b.hidden = false;
        sizes[i] ??= [b.offsetWidth, b.offsetHeight];
        const [l, t, r, d, z, { over = t, out = 0, beside } = {}] = spots[b.dataset.spot],
          [w, h] = sizes[i].map(n => n * k);
        if (beside) return { b, x: beside[0] + w / 2 - 8, y: beside[1] + h + 3, w, h, z, t: 0 };
        return { b, x: (l + r) / 2 + out, y: over, w, h, z, t };
      });
    // the nearer one keeps its place, and the one behind it goes up until both can be read
    pins.sort((a, b) => a.z - b.z);
    pins.forEach((p, i) => {
      for (let n = 0; n < 8; n++) {
        const q = pins
          .slice(0, i)
          .find(q => Math.abs(q.x - p.x) < (q.w + p.w) / 2 && p.y > q.y - q.h && p.y - p.h < q.y);
        if (!q) break;
        p.y = q.y - q.h - 3;
      }
    });
    for (const { b, x, y, t } of pins) {
      Object.assign(b.style, { left: pc(x, W), top: pc(y, Hi) });
      b.style.setProperty('--stem', `${Math.max(0, (t - y) / k)}px`);
    }
  };
  const draw = fine => {
    const key = JSON.stringify([what, view, on.size]);
    if (fine && sharp?.key === key) {
      [c.width, c.height] = [sharp.c.width, sharp.c.height];
      c.getContext('2d').drawImage(sharp.c, 0, 0);
      return place(sharp.spots);
    }
    const spots = isle(c, what, view, fine, on);
    place(spots);
    if (fine) sharp = { key, c: copyOf(c), spots };
  };
  // in the strip it is only to be clicked
  if (on === STRIP) return void draw(true);
  let due = false;
  const turn = () => {
    if (due) return;
    due = true;
    requestAnimationFrame(() => {
      due = false;
      if (e.isConnected) draw(false);
    });
    clearTimeout(still);
    still = setTimeout(() => e.isConnected && draw(true), 180);
  };
  let hand = null,
    dragged = false;
  e.onpointerdown = q => {
    dragged = false;
    if (q.button || q.target.closest('.fleet')) return;
    hand = { x: q.clientX, y: q.clientY, yaw: look.yaw, tilt: look.tilt };
  };
  e.onpointermove = q => {
    if (!hand) return;
    const [x, y] = [q.clientX - hand.x, q.clientY - hand.y];
    // a click is never quite still
    if (!dragged && Math.hypot(x, y) < 5) return;
    if (!dragged) {
      dragged = true;
      e.setPointerCapture(q.pointerId);
      e.classList.add('held');
    }
    look.yaw = hand.yaw - x * 0.006;
    look.tilt = Math.min(TILT[1], Math.max(TILT[0], hand.tilt + y * 0.004));
    turn();
  };
  e.onpointerup = e.onpointercancel = () => {
    hand = null;
    e.classList.remove('held');
  };
  e.addEventListener(
    'click',
    q => {
      if (!dragged) return;
      dragged = false;
      q.stopPropagation();
      q.preventDefault();
    },
    true,
  );
  draw(true);
};
const drawAll = () => {
  const mine = ++turn,
    l = [...document.querySelectorAll('#bbody [data-yard], #bbody [data-print], #bbody [data-pose]')],
    one = () => {
      if (mine !== turn || $('base').hidden) return;
      // those drawn before take no time, so a click doesn't make them flicker
      const from = performance.now();
      while (l.length && performance.now() - from < 8) {
        const e = l.shift();
        try {
          (e.dataset.yard ? yardPrint : portrait)(e);
        } catch (err) {
          // the page works without them
          console.warn('No picture on the page', err);
          return;
        }
      }
      if (l.length) requestAnimationFrame(one);
    };
  one();
};
// what is too long for its place slides sideways, with an arrow at each end: the row of mechs, and a long group of parts.
// Where each was is kept, by its name
const slid = {};
const slide = (key, html, [less, more]) =>
  `<div class="row" data-row="${key}"><button class="slide" data-slide="-1" aria-label="${less}" hidden>‹</button>${html}<button class="slide" data-slide="1" aria-label="${more}" hidden>›</button></div>`;
// held with the mouse, anywhere on it, and pulled along. A press that never moves is still a click
const pull = row => {
  let from = null,
    far = false;
  row.onpointerdown = e => {
    far = false;
    if (!e.button && e.pointerType === 'mouse' && row.matches('.less, .more'))
      from = { x: e.clientX, left: row.scrollLeft };
  };
  row.onpointermove = e => {
    if (!from) return;
    const x = e.clientX - from.x;
    if (!far && Math.abs(x) < 6) return;
    if (!far) {
      far = true;
      row.setPointerCapture(e.pointerId);
      row.classList.add('held');
    }
    row.scrollLeft = from.left - x;
  };
  row.onpointerup = row.onpointercancel = () => {
    const went = from ? row.scrollLeft - from.left : 0;
    from = null;
    row.classList.remove('held');
    // parts come to rest with a whole column at the edge, the next one the way they were pulled
    const wide = far && !row.matches('.weights') && row.querySelector('li')?.offsetWidth + 20;
    if (wide)
      row.scrollTo({
        left: Math.round(row.scrollLeft / wide + Math.sign(went) * 0.35) * wide,
        behavior: 'smooth',
      });
  };
  row.addEventListener(
    'click',
    e => {
      if (!far) return;
      far = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
};
const tracks = anew => {
  for (const box of document.querySelectorAll('#bbody .row')) {
    const [less, more] = box.querySelectorAll('.slide'),
      row = less.nextElementSibling,
      key = box.dataset.row,
      on = key === 'mechs' && row.querySelector('[aria-pressed="true"]');
    if (on && (anew || slid[key] == null))
      slid[key] = on.offsetLeft + on.closest('section').offsetLeft - row.clientWidth / 2;
    // one chosen at the edge, half out of sight, comes in
    if (on && slid.on !== on.dataset.act) {
      const at = on.offsetLeft + on.closest('section').offsetLeft;
      slid[key] = clamp(slid[key], at + on.offsetWidth + 50 - row.clientWidth, at - 50);
      slid.on = on.dataset.act;
    }
    row.scrollLeft = slid[key] ?? 0;
    row.onscroll = () => {
      slid[key] = row.scrollLeft;
      less.hidden = row.scrollLeft < 4;
      more.hidden = row.scrollLeft > row.scrollWidth - row.clientWidth - 4;
      row.classList.toggle('less', !less.hidden);
      row.classList.toggle('more', !more.hidden);
    };
    row.onscroll();
    pull(row);
  }
};
const paint = top => {
  const { d } = C,
    at = $('base').scrollTop,
    waiting = d?.pilots.filter(p => p.ill === 'grave').length,
    better =
      d &&
      d.pilots.filter(p => due(p)).length + (you().due ? 1 : 0) + (asking() || leaves().news.length ? 1 : 0);
  $('bname').textContent = d ? STORY.company : STORY.n;
  $('bday').textContent = d ? `Day ${d.day}, act ${act()} of ${STORY.acts}` : 'A campaign';
  if (!$('haze')) $('base').append(ghost());
  $('bcash').textContent = d ? cash(d.money) : '';
  $('bcash').classList.toggle('low', !!d && d.money < 0);
  $('btabs').hidden = !d || !!d.result;
  $('btabs').innerHTML = Object.entries(TABS)
    .filter(([k]) => (k !== 'lab' || here('priya')) && (k !== 'tin' || (here('sunny') && held().length)))
    .map(([k, [, n]]) =>
      btn(
        `page:${k}`,
        n +
          (k === 'sick' && waiting ? ` (${waiting})` : k === 'crew' && better ? ` (${better})` : '') +
          (k === 'store' && special() ? ' <i class="badge">Rare</i>' : ''),
        `aria-pressed="${page === k}"${k === 'crew' && better ? ' class="better"' : ''}`,
      ),
    )
    .join('');
  lineup = [];
  const squad = d?.result?.squad && !d.result.looked;
  $('base').classList.toggle('wide', !!squad);
  // side by side where there is room for it
  $('base').classList.toggle(
    'boards',
    !!d &&
      !d.result &&
      !d.over &&
      (page !== 'work' || !(scene() || walkedOut() || (d.going?.talk && !d.told))),
  );
  $('bbody').innerHTML = !d
    ? newPage()
    : d.result
      ? squad
        ? squadPage()
        : resultPage()
      : {
          work: workPage,
          tin: tinPage,
          mechs: mechPage,
          store: storePage,
          crew: crewPage,
          sick: sickPage,
          lab: labPage,
          home: homePage,
          factions: factionPage,
          books: bookPage,
        }[page]();
  if (squad) {
    hang(d.result.squad, $('bbody'));
    sketch(d.result.squad, $('bbody'));
  }
  untangle(document.querySelector('#bbody .map'));
  drawAll();
  tracks(top);
  $('base').scrollTop = top ? 0 : at;
  place();
  // a new page stops whoever was speaking on the last one
  if (top) voice(null);
  recite();
};
// onto the screen, from anywhere
const openBase = () => {
  used = {};
  enter();
  stand();
  $('base').hidden = false;
  for (const i of ['start', 'squad', 'end', 'hud', 'cred']) $(i).hidden = true;
  // the fight's last words would still be fading
  $('place').style.opacity = $('note').style.opacity = 0;
  showKeys(false);
  document.body.classList.add('camp');
  sound();
  paint(true);
};
const closeBase = () => {
  $('base').hidden = true;
  voice(null);
  document.body.classList.remove('camp');
  leave();
  game.front = 'home';
  toHangar();
};

/* ---------- buttons ---------- */
let fitting = null;
const saveFile = (text, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
const saveIt = () => saveFile(JSON.stringify(C.d), `sumi-mech-day-${C.d.day}.json`);
// a mech that comes back from the dead isn't always the same. Dot says so. l: [mech, what mending it said]
const marked = l => {
  const told = l.filter(([, n]) => typeof n === 'string');
  if (told.length)
    word = `${told.map(([m, n]) => `${esc(nameOf(m))} walks again, but isn’t the same: ${n.toLowerCase()}`).join('. ')}.`;
};
// a new campaign takes the place of the old one, so it says what would be lost, and waits for a yes
const askWipe = () => {
  $('wipep').textContent =
    `This deletes the campaign you have: day ${C.d.day}, act ${act()} of ${STORY.acts}, ${cash(C.d.money)} in the bank and ${C.d.mechs.length} mechs. You can’t get it back, unless you save it to a file first.`;
  $('wiped').textContent = '';
  $('wipe').showModal();
};
$('wipeno').onclick = () => $('wipe').close();
$('wipesave').onclick = () => {
  saveIt();
  $('wiped').textContent = 'Saved to your downloads.';
};
$('wipeyes').onclick = () => {
  $('wipe').close();
  forget();
  page = 'work';
  // on to how hard it should be
  openBase();
};
$('anew').onclick = askWipe;
const go = {
  page: k => {
    // the tab shows the island from the front again
    Object.assign(look, FRONT);
    page = k;
    mate = null;
    inside = open.home = null;
    return true;
  },
  // into a building on the island, or with nothing out of it again
  enter: k => {
    inside = k || null;
    open.home = mate = null;
    if (k === 'store') stall = 'port';
    return true;
  },
  new: () => {
    begin(
      document.querySelector('#bbody [name=level]:checked')?.value,
      document.querySelector('#bbody [name=once]')?.checked,
    );
    page = 'work';
    showIntro(STORY.intro);
    return true;
  },
  intro: () => {
    showIntro(STORY.intro);
    return null;
  },
  again: () => {
    askWipe();
    return null;
  },
  take: id => {
    take(offers().find(m => m.id === id));
    return true;
  },
  chore: id => {
    take(chores(at()).find(m => m.id === id));
    return true;
  },
  second: id => {
    sending = id;
    // those who would have come with you, as far as they can go
    const J = chores(at()).find(m => m.id === id);
    picked = new Set();
    for (const p of pilotsFor(J).filter(p => p.in && mechsFor().some(m => m.id === p.mech)))
      if (!stuck(teamFor(J).concat({ p, m: byId(p.mech) }), J)) picked.add(p.id);
    return true;
  },
  unsend: () => {
    sending = null;
    return true;
  },
  send: id => {
    const J = chores(at()).find(m => m.id === id);
    if (send(J, teamFor(J))) sending = null;
    return true;
  },
  home2: () => void readHome(),
  passed: id => {
    passed(id);
    return true;
  },
  putback: id => void putBack(id),
  paper: () => {
    openPaper(C.d.result?.paper);
    return null;
  },
  oldfile: () => {
    saveFile(older(), 'sumi-mech-the-long-tide.json');
    word = 'Saved to your downloads. It opens in the version of the game it came from.';
  },
  told: () => {
    C.d.told = true;
    save();
    return true;
  },
  drop: () => {
    drop();
    return true;
  },
  say: (id, i, n) => {
    const [mine, sets, back, more] = answers(lines(id)[i])[n];
    (C.d.said ??= {})[`${id}.${i}`] = [mine, back];
    Object.assign(C.d.flags, sets);
    if (more?.cost) pay(-more.cost, more.why);
    if (typeof more === 'function') more();
    more?.does?.();
    save();
  },
  travel: () => {
    save();
    try {
      // the world is made while the page loads, so this comes back here by itself
      sessionStorage.setItem('sumi-mech-base', '1');
    } catch {}
    $('bbody').innerHTML = '<h3>Grinding the ink…</h3>';
    setTimeout(() => goTo(C.d.going.place, C.d.going.dry), 30);
    return null;
  },
  launch: () => {
    voice(null);
    const out = walkedOut();
    launch();
    $('base').hidden = true;
    if (out) {
      play();
      settleUp(out);
      return null;
    }
    dropOff();
    play();
    if (once()) jot();
    hello();
    return null;
  },
  mend: id => {
    marked([[byId(+id), mend(byId(+id))]]);
  },
  fly: () => {
    if (flyHome()) word = 'Home. Kettle first, then the hoist.';
  },
  plate: t => void loadPlate(+t),
  uncut: () => {},
  wait: () => void waitDay(),
  pieces: () => {
    requestAnimationFrame(() => document.querySelector('.frames-of')?.scrollIntoView({ block: 'center' }));
  },
  carve: p => {
    if (sure !== `carve:${p}`) return void (sure = `carve:${p}`);
    sure = '';
    if (carve(p)) word = 'Mind the sparks. That’s somebody’s afternoon saved.';
  },
  pack: p => void pack(p),
  unpack: p => void unpack(p),
  locker: () => {
    page = 'store';
    stall = 'locker';
  },
  cure: (id, k) => {
    if (sure !== `cure:${id}:${k}`) return void (sure = `cure:${id}:${k}`);
    sure = '';
    if (fix(byId(+id), k)) word = 'Leave it with me. I know where it hurts.';
  },
  compare: id => {
    compare(id && `own:${id}`);
    return null;
  },
  mendall: () => marked(repairs().map(([m]) => [m, mend(m)])),
  name: id => {
    if (naming !== +id) return void (naming = +id);
    rename(byId(+id), $('nick').value);
    naming = null;
  },
  mech: id => {
    chosen = +id;
    naming = null;
  },
  practise: k => {
    C.d.result = null;
    take(practices().find(m => m.kind === k));
  },
  job: id => {
    looked = id;
  },
  pick: (at, k) => {
    open[at] = k;
  },
  land: k => {
    const said = buy(k, low(STORY.lands[k].n)) ? STORY.lands[k].say : '';
    if (inside) builtSay = said;
    else word = said;
  },
  rung: () => seen(),
  raise: k => {
    const said = raise(k) && met(STORY.rooms[k].who) ? STORY.rooms[k].say : '';
    if (inside) builtSay = said;
    else word = said;
  },
  deal: (f, what) => void buyGear(f, what),
  sorry: f => void sorry(f),
  mate: id => {
    mate = id;
  },
  group: (which, k) => {
    group[which] = k;
  },
  stall: k => {
    stall = k;
  },
  special: () => {
    page = 'store';
    stall = 'counter';
    // once the page is there
    setTimeout(() => document.querySelector('#bbody .counter .rare')?.scrollIntoView({ block: 'center' }));
  },
  sell: id => {
    if (sure !== `sell:${id}`) return void (sure = `sell:${id}`);
    sellMech(byId(+id));
    sure = '';
  },
  part: p => {
    // one more press before a full set is broken up
    if (breaks(p) && sure !== `part:${p}`) return void (sure = `part:${p}`);
    sellPart(p);
    sure = '';
  },
  order: p => void buyNew(p),
  tune: (w, at, q) => {
    const to = tune(w, at, q);
    if (to)
      word =
        q === 'plain'
          ? 'Back the way the maker wanted it. Shame.'
          : `There. ${WP[to].d.split('. ').slice(1).join('. ')} Don’t ring the maker.`;
  },
  assemble: k => {
    if (assemble(k))
      word = `One ${KIND[k].name}, standing up by itself. It’s empty as a drum. Give it an engine before you give it a pilot.`;
  },
  counter: p => void buyPart(p),
  wren: what => void ask(what),
  build: k => {
    if (build(k)) word = STORY.helpers.priya.things[(open.lab = k)].say;
  },
  train: (id, s) => {
    const p = C.d.pilots.find(q => q.id === +id);
    // what the academy builds on stays
    if (train(p, s)) delete used[id];
    else return;
    word = `Right. ${p.name}, with me. Bring a coat.`;
  },
  path: p => {
    if (advance(p)) (used.you ??= {})[p] = (used.you[p] ?? 0) + 1;
  },
  back: p => {
    if (used.you?.[p] > 0 && retreat(p)) used.you[p]--;
  },
  become: k => {
    if (sure !== `become:${k}`) return void (sure = `become:${k}`);
    become(k);
    sure = '';
  },
  learn: (id, s) => {
    const p = C.d.pilots.find(q => q.id === +id);
    if (learn(p, s)) (used[id] ??= {})[s] = (used[id][s] ?? 0) + 1;
  },
  unlearn: (id, s) => {
    if (
      used[id]?.[s] &&
      unlearn(
        C.d.pilots.find(q => q.id === +id),
        s,
      )
    )
      used[id][s]--;
  },
  spec: p => void (shown = shown === p ? null : p),
  hire: n => {
    if (!hire(STORY.recruits.find(p => p.n === n))) return;
    mate = String(C.d.pilots.at(-1).id);
    word = `${n}. Take the bunk by the window. It leaks.`;
  },
  talk: () => {
    page = 'crew';
    mate = null;
    return true;
  },
  let: () => {
    letThem();
    word = 'They’ll be back. They always come back hungry.';
  },
  keep: () => void keep(),
  refuse: () => {
    refuse();
    word = 'That went down well. You could hear it from the kitchen.';
  },
  relent: id => relent(C.d.pilots.find(q => q.id === +id)),
  read: () => void read(),
  letgo: id => {
    if (sure !== `letgo:${id}`) return void (sure = `letgo:${id}`);
    letGo(C.d.pilots.find(q => q.id === +id));
    sure = '';
  },
  operate: id => {
    const p = C.d.pilots.find(q => q.id === +id),
      well = operate(p);
    if (well != null)
      word = well
        ? `${p.name} is awake, and complaining about the food. A good sign.`
        : `I’m sorry. ${p.name} didn’t wake up. I’ll write the letter, unless you want to.`;
  },
  rest: id => {
    const p = C.d.pilots.find(q => q.id === +id);
    rest(p);
    word = `Good. Nobody goes near ${p.name} with a checklist.`;
  },
  buy: id => void buyMech(C.d.yard.find(m => m.id === +id)),
  fit: id => {
    const m = byId(+id);
    fitting = m;
    HG.kind = m.k;
    paste(m.k, m.fit);
    setMech();
    $('base').hidden = true;
    openBay();
    return null;
  },
  save: p => void salvage(p),
  whole: i => void keepWhole(+i),
  looked: () => {
    C.d.result.looked = true;
    save();
    return true;
  },
  look: () => {
    C.d.result.looked = false;
    return true;
  },
  on: () => {
    C.d.result = null;
    page = 'work';
    save();
    return true;
  },
  rewind: () => {
    rewind();
    page = 'work';
    return true;
  },
  file: () => {
    saveIt();
    word = 'Saved to your downloads.';
  },
  open: () => $('bfile').click(),
};
$('base').addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  // anywhere else puts the note about a part away
  if (!b) return void (shown && ((shown = null), paint()));
  if (b.getAttribute('aria-disabled') === 'true') return;
  untip();
  const [act, ...rest] = b.dataset.act.split(':');
  word = builtSay = '';
  if (act !== 'spec') shown = null;
  if (!['learn', 'unlearn', 'train', 'hire', 'letgo', 'spec', 'mate', 'path', 'back', 'become'].includes(act))
    used = {};
  if (!['sell', 'letgo', 'become', 'part', 'cure', 'carve'].includes(act)) sure = '';
  // parts have a colon in their names
  const top = go[act](
    ...(['part', 'order', 'save', 'counter', 'spec', 'carve', 'pack', 'unpack'].includes(act)
      ? [rest.join(':')]
      : rest),
  );
  if (top === null) return;
  paint(top);
  // on a phone the mech in full can be off the screen
  if (['mech', 'mate', 'job', 'pick'].includes(act))
    document.querySelector('.bench')?.scrollIntoView({
      block: document.querySelector('.bench').offsetHeight > innerHeight ? 'start' : 'nearest',
    });
  // the button was drawn again, and the keyboard should still be on it
  const again = a =>
    [...document.querySelectorAll(`#base [data-act="${a}"]`)].find(e => e.offsetParent !== null);
  if (['spec', 'mech', 'mate', 'job', 'pick', 'stall', 'group', 'carve', 'wait'].includes(act))
    again(b.dataset.act)?.focus({ preventScroll: true });
  if (act === 'name') $('nick')?.select();
  // the last point went, or came back: then on its other half
  if (/learn/.test(act))
    (again(b.dataset.act) ?? again(`${act === 'learn' ? 'un' : ''}learn:${rest.join(':')}`))?.focus({
      preventScroll: true,
    });
});
openTin($('base'), () => paint());
$('base').addEventListener('click', e => {
  const b = e.target.closest('[data-slide]'),
    row = b?.parentElement.children[1];
  // the parts go a whole page at a time, with the gap between two columns
  row?.scrollBy({
    left: b.dataset.slide * (row.matches('.weights') ? row.clientWidth * 0.7 : row.clientWidth + 20),
    behavior: 'smooth',
  });
});
addEventListener('resize', () => {
  for (const e of document.querySelectorAll('#bbody .row > :nth-child(2)')) e.onscroll?.();
  place();
  untangle(document.querySelector('#bbody .map'));
});
$('base').addEventListener('keydown', e => {
  if (e.target.id !== 'nick') return;
  e.stopPropagation();
  if (e.code === 'Enter') e.target.nextElementSibling.click();
});
addEventListener('keydown', e => {
  if (e.code !== 'Escape' || !shown || $('base').hidden) return;
  shown = null;
  paint();
});
$('base').addEventListener('change', e => {
  const { sel, job, in: id, deal, proto, teach, level, goes, rides } = e.target.dataset,
    v = e.target.value ? +e.target.value : null;
  if (e.target.name === 'level') return;
  // for the second crew
  if (goes) {
    if (e.target.checked) picked.add(+goes);
    else picked.delete(+goes);
    return paint();
  }
  if (rides) {
    C.d.pilots.find(q => q.id === +rides).mech = v;
    if (v == null) picked.delete(+rides);
    else if (picked.size < SECOND.most) picked.add(+rides);
    save();
    return paint();
  }
  if (teach || level) {
    if (level) C.d.level = e.target.value;
    else C.d.teach = e.target.checked;
    return void save();
  }
  if (deal != null) {
    sign(deal);
    if (deal) C.d.flags.signed = 1;
    return paint();
  }
  if (proto) {
    fitProto(proto, v);
    return paint();
  }
  if (job) {
    C.d.pilots.find(q => q.id === +job).job = e.target.value;
    save();
    paint();
    return void document.querySelector(`#base [data-job="${job}"]`)?.focus({ preventScroll: true });
  }
  if (sel === 'mine') C.d.mine = v;
  else if (sel) {
    const p = C.d.pilots.find(q => `p${q.id}` === sel);
    p.mech = v;
    p.in =
      v != null &&
      ready(p) &&
      C.d.pilots.filter(q => q !== p && q.in && ready(q) && !unwilling(q)).length < room();
  } else if (id) C.d.pilots.find(q => q.id === +id).in = e.target.checked;
  else return;
  save();
  paint();
});
$('bfile').onchange = async () => {
  const f = $('bfile').files[0];
  if (!f) return;
  word = restore(await f.text());
  $('bfile').value = '';
  if (!word) page = 'work';
  paint(true);
};
$('bleave').onclick = closeBase;
// radio.js turns the voices on, and then there is something to say
$('bvoice').addEventListener('click', () => {
  sound();
  recite();
});
$('camp').onclick = () => {
  load();
  openBase();
};
// what the changes in the bay come to, or nothing outside the campaign. `had` is the fit it came in with
const fitDeal = () => {
  if (!C.on || !fitting) return null;
  const now = { ...fitting, fit: copy(fitting.k) },
    on = count(parts(now)),
    d = bill(fitting, now),
    buying = count(d.buy);
  return {
    ...d,
    buying,
    had: fitting.fit,
    changed: now.fit !== fitting.fit,
    left: C.d.money - d.cost,
    // how a part stands with you: a class, and a few words
    owned: p => {
      if (!'wecm'.includes(p[0])) return ['own', 'Costs nothing'];
      const n = d.pool[p] || 0,
        field = shopAt() === 'field';
      if (n) return ['own', shopAt() === 'home' ? `You own ${n} spare` : `${n} in the locker`];
      if (field) return on[p] > (buying[p] || 0) ? ['', 'On this mech'] : ['none', 'Not on board'];
      if (rare(p)) return ['', 'On this mech. There isn’t another'];
      const to = sells(p) - (buying[p] || 0),
        more = to > 0 ? `Another: ${cash(tag(p))}, ${to} left` : 'No more for sale now';
      if (on[p] > (buying[p] || 0)) return ['', `On this mech. ${more}`];
      if (buying[p] && to < 0)
        return ['none', `On this mech, but ${sells(p) ? `only ${sells(p)} for sale` : 'not for sale now'}`];
      if (buying[p]) return ['', `On this mech, to buy: ${cash(tag(p))}`];
      const other = C.d.mechs.find(m => m !== fitting && !m.loan && parts(m).includes(p));
      if (other) return ['', `On your ${KIND[other.k].name}. ${more}`];
      return to > 0 ? ['', `Not yours. Costs ${cash(tag(p))}, ${to} left`] : ['none', 'Not for sale now'];
    },
  };
};
const listed = o =>
  Object.entries(o)
    .map(([p, n]) => `${n > 1 ? `${n} × ` : ''}${part(p).n} ${cash(tag(p) * n)}`)
    .join(', ');
// a long list is on the mech itself, with a price on each
// the bill, and the two ways out of the bay
const paintBill = () => {
  const d = fitDeal();
  $('wbill').hidden = $('bok').hidden = $('bno').hidden = !d;
  if (!d) return;
  const { none } = d,
    field = shopAt() === 'field';
  $('wbill').classList.toggle('short', none.length > 0 || d.full || (d.left < 0 && d.cost > 0));
  $('wbill').textContent = !d.changed
    ? 'No changes yet.'
    : field && none.length
      ? `Not on board: ${none.map(p => part(p).n).join(', ')}. Out here there is only what’s in the locker.`
      : d.full
        ? `The locker holds ${lockers()} parts, and what came off doesn’t fit. Send something home first.`
        : !d.cost
          ? `Nothing to buy. ${shopAt() === 'home' ? 'You own all of it' : 'It’s all on board'}.`
          : none.length
            ? `Not for sale now, or not enough: ${none.length > 2 ? `${none.length} parts, crossed on the mech` : none.map(p => part(p).n).join(', ')}. Take ${none.length > 1 ? 'them' : 'it'} off, or come back in ${days(Math.max(1, C.d.shop.until - C.d.day))}.`
            : `To buy: ${Object.keys(d.buying).length > 2 ? `${d.buy.length} parts, priced on the mech` : listed(d.buying)}. ${
                d.left < 0
                  ? `You have ${cash(C.d.money)}, which is ${cash(-d.left)} short.`
                  : `You have ${cash(C.d.money)}, and would keep ${cash(d.left)}.`
              }`;
  $('bok').textContent = d.cost && !none.length ? `Buy and fit, ${cash(d.cost)}` : 'Fit it';
  $('bok').disabled = none.length > 0 || d.full || (d.cost > 0 && d.left < 0);
};
// back from the bay, with whatever was changed or as it went in
const fromBay = keep => {
  if (!fitting) return;
  word = keep
    ? refit(fitting, copy(fitting.k)) || 'All bolted on. Try not to bring it back in a bucket.'
    : '';
  chosen = fitting.id;
  fitting = null;
  // to the workshop on the island, if that is where you came from
  if (page !== 'home' || !inside) page = 'mechs';
};
// the end of a fight in the campaign
const report = w => {
  const how = !w ? (S.quit ? 'left' : 'lost') : S.fort?.state === 'cleared' ? 'cleared' : (S.how ?? 'won');
  S.quit = false;
  const { won, story, id } = debrief(how);
  $('again').hidden = $('chg').hidden = $('more').hidden = $('squadrep').hidden = true;
  $('tobase').hidden = false;
  $('tobase').focus({ preventScroll: true });
  if (won && story) film(id);
};
$('tobase').onclick = () => {
  $('tobase').hidden = true;
  $('again').hidden = $('chg').hidden = $('squadrep').hidden = false;
  toHangar();
};
// out of the cockpit, and the mech goes up. Getting out in one piece is in evac.js
const eject = () => {
  setPause(false);
  hurt(game.me, 'CT', 1e9, null, false, 'eject');
};
// after a journey, straight back to where you were
const resume = () => {
  let back = false;
  try {
    back = sessionStorage.getItem('sumi-mech-base') === '1';
    sessionStorage.removeItem('sumi-mech-base');
  } catch {}
  load();
  if (back && C.d) openBase();
};

export { closeBase, fitDeal, fromBay, openBase, paintBill, report, resume, eject };
