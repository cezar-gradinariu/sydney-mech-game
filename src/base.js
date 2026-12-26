// The company's own screens: who offers work, who mends the mechs, and what everybody has to say. What the buttons do
// to the company is in company.js.
import { $, cap } from './core.js';
import { COMPANY, KIND, PLACE, SEC, WEATHER, WP } from './balance.js';
import { S, game } from './state.js';
import { STORY } from './tide.js';
import { MAP, goTo } from './maps.js';
import { MISSIONS } from './missions.js';
import {
  C,
  act,
  begin,
  bill,
  buyMech,
  byId,
  chores,
  costs,
  crew,
  debrief,
  drop,
  ending,
  enter,
  epilogue,
  grounded,
  has,
  health,
  launch,
  leave,
  load,
  mend,
  mending,
  myMech,
  offers,
  part,
  price,
  refit,
  restore,
  rewind,
  salvage,
  save,
  sellMech,
  sellPart,
  stand,
  take,
  worth,
} from './company.js';
import { face } from './faces.js';
import { HG, setMech, toHangar } from './hangar.js';
import { copy, paste } from './layouts.js';
import { fitted, muster, strength } from './squad.js';
import { hello, play, setPause, showKeys } from './controls.js';
import { openBay } from './bay.js';
import { finish } from './loop.js';

const esc = s =>
    String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  cash = n => `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-AU')}k`,
  days = n => `${n} ${n === 1 ? 'day' : 'days'}`,
  many = (n, one, more) => `${n} ${n === 1 ? one : more}`,
  btn = (act, text, more = '') => `<button data-act="${act}" ${more}>${text}</button>`,
  bar = (k, c = '') => `<span class="bar ${c}"><i style="transform:scaleX(${k})"></i></span>`,
  icon = k => `<svg class="mi" aria-hidden="true"><use href="#i-${k}"/></svg>`;
let page = 'work',
  // what a button had to say for itself
  word = '',
  sure = '';

/* ---------- people ---------- */
// what they say, down to the first question that has no answer yet. The answers are kept with the campaign
const talk = (l, key) => {
  let out = '',
    open = null,
    last = null;
  const said = (C.d.said ??= {});
  l.some((q, i) => {
    if (!Array.isArray(q) && q.if && !has(q.if)) return false;
    if (Array.isArray(q)) {
      const [who, text, o] = q;
      if (o && !has(o.if)) return false;
      const p = STORY.people[who];
      // somebody who goes on talking needs no second introduction
      if (last === who) {
        out = out.replace(/<\/p><\/div>$/, `<br>${esc(text)}</p></div>`);
        return false;
      }
      last = who;
      out += `<div class="say${p.foe ? ' foe' : ''}">${face(p)}<p><b>${p.n}</b> <small>${p.job}</small><br>${esc(text)}</p></div>`;
      return false;
    }
    last = null;
    const a = said[`${key}.${i}`];
    if (a == null) {
      open = i;
      out += `<div class="ask">${q.ask.map(([t], n) => btn(`say:${key}:${i}:${n}`, `“${esc(t)}”`, 'class="go alt"')).join('')}</div>`;
      return true;
    }
    const [mine, , back] = q.ask[a];
    out += `<div class="say me"><p>${esc(mine)}</p></div>`;
    if (back) out += talk([back], key).out;
    return false;
  });
  return { out, open };
};
const lines = key => {
  const [id, part] = key.split('/');
  return STORY.missions.find(m => m.id === id)?.[part] || [];
};

/* ---------- pages ---------- */
const where = m =>
  `${PLACE[m.place].n}. ${WEATHER[m.weather || 'clear'].n}${m.time === 'night' ? ', at night' : ''}.`;
const enemy = m => {
  // counted for whoever is ready to go
  const was = [game.plan, game.team];
  game.plan = { kind: m.kind, with: m.with };
  const k = strength(crew().map(q => q.m.k)),
    count = line => {
      let n = 0;
      for (let i = 0; i < 12; i++) n += muster(line, k).f.length;
      return Math.round(n / 12);
    },
    text = { ...MISSIONS[m.kind], ...m.with }.foes?.(count) ?? '';
  [game.plan, game.team] = was;
  return cap(text);
};
const card = (m, action) => `<article class="job${m.job ? ' chore' : ''}">
  <h4>${esc(m.n)}</h4>
  <p class="meta"><b>${cash(m.pay)}</b>, ${days(m.days)}. ${where(m)}</p>
  <p>${esc(m.brief)}</p>
  <p class="meta">${enemy(m)}.</p>${action}
</article>`;
const workPage = () => {
  if (C.d.over) return endPage();
  if (C.d.going) return readyPage();
  const l = offers(),
    side = chores(MAP.id),
    urgent = l.some(m => m.now);
  return (
    `<div class="say">${face(STORY.people.fergus)}<p><b>Fergus Baird</b> <small>Commander</small><br>${
      urgent
        ? 'No time. Go!'
        : C.d.money < 0
          ? 'We owe more than we own. Take the watchman’s job and we’ll climb out of it.'
          : l.length > 1
            ? 'There’s more than one thing wants doing. Your choice which comes first.'
            : 'This is what’s on the board.'
    }</p></div>` +
    l.map(m => card(m, btn(`take:${m.id}`, 'Take it', 'class="go"'))).join('') +
    (side.length
      ? `<h3>Odd jobs</h3><p class="meta">There is always one of these, and the Quokka on loan costs nothing to mend. Every day costs ${cash(costs())}.</p>` +
        side.map(m => card(m, btn(`chore:${m.id}`, 'Take it', 'class="go alt"'))).join('')
      : '')
  );
};
const options = (list, now) =>
  list
    .map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`)
    .join('');
const label = m => `${KIND[m.k].name}, ${KIND[m.k].t} t${m.loan ? ', on loan' : ''}`;
const readyPage = () => {
  const m = C.d.going,
    far = m.place !== MAP.id,
    t = m.talk && !C.d.told ? talk(m.talk, `${m.id}/talk`) : null;
  if (t)
    return `<h3>${esc(m.n)}</h3>${t.out}${t.open == null ? `<div class="foot">${btn('told', 'Get ready', 'class="go"')}</div>` : ''}`;
  const mine = myMech(),
    stop = grounded(mine),
    used = [mine.id, ...C.d.pilots.filter(p => p.in).map(p => p.mech)],
    twice = C.d.pilots.filter(p => p.in && p.mech != null && used.filter(i => i === p.mech).length > 1),
    bad = C.d.pilots
      .filter(p => p.in && !twice.includes(p) && byId(p.mech) && grounded(byId(p.mech)))
      .map(p => `${p.name}: ${grounded(byId(p.mech)).toLowerCase()}`);
  const row = (name, id, sel, m2, more) => `<div class="hand">
      <b>${name}</b>${more}
      <select data-sel="${id}" aria-label="${name}’s mech">${sel}</select>
      <small>${m2 ? `${Math.round(health(m2) * 100)}% armour. ${arms(m2)}` : 'Stays home'}</small></div>`;
  return `${card(m, '')}
    <h3>Who goes</h3>
    ${row(
      'You',
      'mine',
      options(
        C.d.mechs.map(q => [q.id, label(q)]),
        mine.id,
      ),
      mine,
      '<span></span>',
    )}
    ${C.d.pilots
      .map(p =>
        row(
          p.name,
          `p${p.id}`,
          options([['', 'Nothing to drive'], ...C.d.mechs.map(q => [q.id, label(q)])], p.mech ?? ''),
          p.in ? byId(p.mech) : null,
          `<label class="tick"><input type="checkbox" data-in="${p.id}"${p.in ? ' checked' : ''}${byId(p.mech) ? '' : ' disabled'}> Comes along</label>`,
        ),
      )
      .join('')}
    <p class="meta">The more you bring, the more the enemy sends.</p>
    ${[
      stop && `Your ${KIND[mine.k].name}: ${stop.toLowerCase()}`,
      ...bad,
      ...twice.map(p => `${p.name} has no mech of their own: somebody else is driving it`),
    ]
      .filter(Boolean)
      .map(q => `<p class="warn">${q}.</p>`)
      .join('')}
    <div class="foot">${
      far
        ? btn('travel', `Travel to ${PLACE[m.place].n}`, 'class="go"')
        : btn('launch', 'Power up', `class="go"${stop || bad.length || twice.length ? ' disabled' : ''}`)
    }${m.now ? '' : btn('drop', 'Not this one', 'class="ln"')}</div>`;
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
const AREAS = {
  HD: 'head',
  CT: 'core',
  LT: 'left torso',
  RT: 'right torso',
  LA: 'left arm',
  RA: 'right arm',
  LL: 'left leg',
  RL: 'right leg',
};
const machine = (m, tail) => {
  const k = health(m),
    gone = SEC.filter(s => m.hp[s] <= 0).map(s => AREAS[s]);
  return `<article class="mech">${icon(m.k)}<div><h4>${label(m)}</h4>
    ${bar(k, k < 0.35 ? 'low' : '')}
    <p class="meta">${m.hp.CT <= 0 ? 'Knocked out' : `${Math.round(k * 100)}% armour`}${gone.length ? `. Gone: ${gone.join(', ')}` : ''}. ${arms(m)}</p>
    <div class="acts">${tail}</div></div></article>`;
};
const driver = m => (C.d.mine === m.id ? 'You' : C.d.pilots.find(p => p.mech === m.id)?.name);
const mechPage = () => {
  const store = Object.entries(C.d.store),
    broken = C.d.mechs.filter(m => mending(m) > 0),
    all = broken.reduce((a, m) => a + mending(m), 0);
  return `<div class="say">${face(STORY.people.dot)}<p><b>Dot Mazur</b> <small>Chief engineer</small><br>${
    word ||
    (broken.length
      ? `${broken.length > 1 ? 'They’ve' : `The ${KIND[broken[0].k].name} has`} had a day of it. ${cash(all)} and I’ll have everybody whole.`
      : 'All in one piece. It won’t last, but isn’t it nice?')
  }</p></div>
  ${broken.length > 1 ? `<div class="foot">${btn('mendall', `Repair everything, ${cash(all)}`, `class="go alt"${all > C.d.money ? ' disabled' : ''}`)}</div>` : ''}
  ${C.d.mechs
    .map(m => {
      const n = mending(m),
        who = driver(m);
      return machine(
        m,
        (who ? `<span class="who">${who}</span>` : '') +
          (n ? btn(`mend:${m.id}`, `Repair, ${cash(n)}`, n > C.d.money ? 'disabled' : '') : '') +
          (m.loan
            ? '<span class="meta">Belongs to the port. Mended for nothing, and not ours to change or sell.</span>'
            : btn(`fit:${m.id}`, 'Change its fit') +
              btn(
                `sell:${m.id}`,
                sure === `sell:${m.id}`
                  ? `Really sell it for ${cash(Math.max(5, worth(m)))}?`
                  : `Sell, ${cash(Math.max(5, worth(m)))}`,
              )),
      );
    })
    .join('')}
  <h3>Parts in the store</h3>
  <p class="meta">What comes off a mech goes in here, and is used before anything is bought.</p>
  ${
    store.length
      ? `<ul class="store">${store.map(([p, n]) => `<li>${n} × ${part(p).n} ${btn(`part:${p}`, `Sell one, ${cash(Math.round(price(p) * COMPANY.sell))}`)}</li>`).join('')}</ul>`
      : '<p class="meta">Empty. Even the spiders have gone.</p>'
  }
  <h3>For sale in the yard</h3>
  <p class="meta">New ones in ${days(Math.max(1, C.d.fresh - C.d.day))}.</p>
  ${C.d.yard.map(m => machine(m, btn(`buy:${m.id}`, `Buy, ${cash(m.price)}`, m.price > C.d.money ? 'disabled' : ''))).join('') || '<p class="meta">All sold.</p>'}`;
};
const bookPage = () => `<h3>Where we have been</h3>
  <ul class="store">${
    STORY.missions
      .filter(m => C.d.done[m.id])
      .map(m => `<li>${esc(m.n)}, ${PLACE[m.place].n}: ${C.d.done[m.id]}</li>`)
      .join('') || '<li>Nowhere yet.</li>'
  }</ul>
  ${
    Object.keys(C.d.rivals ?? {}).length
      ? `<h3>The other side</h3>${Object.entries(C.d.rivals)
          .map(
            ([id, r]) =>
              `<div class="say foe">${face(STORY.people[id])}<p><b>${STORY.people[id].n}</b> <small>${STORY.people[id].job}</small><br>Met ${r.met === 1 ? 'once' : `${r.met} times`}. ${FATE[r.last]}</p></div>`,
          )
          .join('')}`
      : ''
  }
  <h3>The books</h3>
  <table class="books">${[...C.d.log]
    .reverse()
    .slice(0, 24)
    .map(
      ([d, t, n]) =>
        `<tr><td>Day ${d}</td><td>${esc(t)}</td><td class="${n < 0 ? 'out' : ''}">${cash(n)}</td></tr>`,
    )
    .join('')}</table>
  <h3>Keep it safe</h3>
  <p class="meta">The campaign saves itself in this browser. A file keeps it if the browser forgets, or takes it to another computer.</p>
  <p class="warn" role="status">${word}</p>
  <div class="foot">${btn('file', 'Save to a file', 'class="go alt"')}${btn('open', 'Load a file', 'class="go alt"')}${btn('again', sure === 'again' ? 'Really? This one will be gone' : 'Start again from day one', 'class="ln"')}</div>`;
const FATE = {
  down: 'Out of the fight for good.',
  spared: 'You let them go. They will remember it.',
  chased: 'Got away with your shots in their back. They will remember it.',
  again: 'Still out there.',
};
const resultPage = () => {
  const R = C.d.result,
    key = `${R.id}/${R.won ? 'won' : 'lost'}`,
    t = R.story ? talk(lines(key), key) : { out: '', open: null },
    sum = R.lines.reduce((a, [, n]) => a + n, 0);
  return `<h3>${esc(R.n)}: ${R.won ? 'done' : R.how === 'left' ? 'you walked away' : 'lost'}</h3>
    <table class="books">${R.lines.map(([w, n]) => `<tr><td>${esc(w)}</td><td class="${n < 0 ? 'out' : ''}">${cash(n)}</td></tr>`).join('')}<tr class="sum"><td>In the end</td><td class="${sum < 0 ? 'out' : ''}">${cash(sum)}</td></tr></table>
    ${R.mechs.map(q => (byId(q.id) ? `<p class="hurt">${icon(byId(q.id).k)}<span>${q.name === 'You' ? 'Your' : `${q.name}’s`} ${KIND[byId(q.id).k].name}: ${q.wreck ? 'dragged home, a wreck' : `${Math.round(q.after * 100)}% armour left`}</span></p>` : '')).join('')}
    ${(R.rivals ?? []).map(q => `<div class="say foe">${face(STORY.people[q.id])}<p><b>${STORY.people[q.id].n}</b><br>${FATE[q.how]}</p></div>`).join('')}
    ${
      R.salvage?.length
        ? `<h3>Out of the wrecks</h3><p class="meta">${R.picks ? `Room on the truck for ${R.picks} more.` : 'The truck is full.'}</p>
           <ul class="store">${R.salvage.map(p => `<li>${part(p).n}, worth ${cash(price(p))} ${R.picks ? btn(`save:${p}`, 'Take it') : ''}</li>`).join('')}</ul>`
        : ''
    }
    ${t.out ? `<hr>${t.out}` : ''}
    ${t.open == null ? `<div class="foot">${btn('on', C.d.over ? 'How it ends' : 'Back to the slip', 'class="go"')}</div>` : ''}`;
};
const endPage = () => {
  const e = ending();
  return `<h3>${esc(e.n)}</h3>${[...e.text, ...epilogue().map(q => q.text)].map(q => `<p>${esc(q)}</p>`).join('')}
    <p class="meta">${STORY.n}. ${days(C.d.day)}, ${Object.values(C.d.done).filter(q => q === 'won').length} of ${Object.keys(C.d.done).length} missions won, ${cash(C.d.money)} in the bank.</p>
    <div class="foot">${btn('rewind', e.again ? 'Go back and try' : 'Fight the last one again', 'class="go"')}${btn('again', sure === 'again' ? 'Really? This one will be gone' : 'A new campaign', 'class="go alt"')}</div>`;
};
const newPage = () => `<p>${esc(STORY.about)}</p>
  <p class="meta">It saves itself as you go. The single missions stay as they are.</p>
  <p class="warn" role="status">${word}</p>
  <div class="foot">${btn('new', 'Begin', 'class="go"')}${btn('open', 'Load a file', 'class="go alt"')}</div>`;

/* ---------- drawing it ---------- */
const TABS = { work: ['fergus', 'Work'], mechs: ['dot', 'Mechs'], books: [null, 'Books'] };
const paint = top => {
  const { d } = C,
    at = $('base').scrollTop;
  $('bname').textContent = d ? STORY.company : STORY.n;
  $('bday').textContent = d ? `Day ${d.day}, act ${act()} of 3` : 'A campaign';
  $('bcash').textContent = d ? cash(d.money) : '';
  $('bcash').classList.toggle('low', !!d && d.money < 0);
  $('btabs').hidden = !d || !!d.result;
  $('btabs').innerHTML = Object.entries(TABS)
    .map(([k, [, n]]) => btn(`page:${k}`, n, `aria-pressed="${page === k}"`))
    .join('');
  $('bbody').innerHTML = !d
    ? newPage()
    : d.result
      ? resultPage()
      : { work: workPage, mechs: mechPage, books: bookPage }[page]();
  $('base').scrollTop = top ? 0 : at;
};
// onto the screen, from anywhere
const openBase = () => {
  enter();
  stand();
  $('base').hidden = false;
  for (const i of ['start', 'squad', 'end', 'hud', 'kana', 'cred']) $(i).hidden = true;
  // the fight's last words would still be fading
  $('place').style.opacity = $('note').style.opacity = 0;
  showKeys(false);
  document.body.classList.add('camp');
  paint(true);
};
const closeBase = () => {
  $('base').hidden = true;
  document.body.classList.remove('camp');
  leave();
  toHangar();
};

/* ---------- buttons ---------- */
let fitting = null;
const go = {
  page: k => {
    page = k;
    return true;
  },
  new: () => {
    begin();
    page = 'work';
    return true;
  },
  again: () => {
    if (sure !== 'again') return void (sure = 'again');
    begin();
    page = 'work';
    return true;
  },
  take: id => {
    take(offers().find(m => m.id === id));
    return true;
  },
  chore: id => {
    take(chores(MAP.id).find(m => m.id === id));
    return true;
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
    const q = lines(id)[i].ask[n];
    (C.d.said ??= {})[`${id}.${i}`] = +n;
    Object.assign(C.d.flags, q[1]);
    save();
  },
  travel: () => {
    save();
    try {
      // the world is made while the page loads, so this comes back here by itself
      sessionStorage.setItem('sumi-mech-base', '1');
    } catch {}
    $('bbody').innerHTML = '<h3>Grinding the ink…</h3>';
    setTimeout(() => goTo(C.d.going.place), 30);
    return null;
  },
  launch: () => {
    launch();
    $('base').hidden = true;
    play();
    hello();
    return null;
  },
  mend: id => void mend(byId(+id)),
  mendall: () => C.d.mechs.forEach(mend),
  sell: id => {
    if (sure !== `sell:${id}`) return void (sure = `sell:${id}`);
    sellMech(byId(+id));
    sure = '';
  },
  part: p => void sellPart(p),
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
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(C.d)], { type: 'application/json' }));
    a.download = `sumi-mech-day-${C.d.day}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    word = 'Saved to your downloads.';
  },
  open: () => $('bfile').click(),
};
$('base').addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const [act, ...rest] = b.dataset.act.split(':');
  word = '';
  if (act !== 'sell' && act !== 'again') sure = '';
  // parts have a colon in their names
  const top = go[act](...(act === 'part' || act === 'save' ? [rest.join(':')] : rest));
  if (top === null) return;
  paint(top);
});
$('base').addEventListener('change', e => {
  const { sel, in: id } = e.target.dataset,
    v = e.target.value ? +e.target.value : null;
  if (sel === 'mine') C.d.mine = v;
  else if (sel) {
    const p = C.d.pilots.find(q => `p${q.id}` === sel);
    p.mech = v;
    p.in = v != null;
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
$('camp').onclick = () => {
  load();
  openBase();
};
// what the changes in the bay will cost, in the bay's own words
const fitBill = () => {
  if (!C.on || !fitting) return '';
  const { cost, buy } = bill(fitting, { ...fitting, fit: copy(fitting.k) });
  return cost
    ? `. ${many(buy.length, 'part', 'parts')} to buy: ${cash(cost)} of ${cash(C.d.money)}`
    : '. Nothing to buy';
};
const poor = () =>
  !!fitting && C.on && bill(fitting, { ...fitting, fit: copy(fitting.k) }).cost > Math.max(0, C.d.money);
// back from the bay, with whatever was changed
const fromBay = () => {
  if (!fitting) return;
  word = refit(fitting, copy(fitting.k));
  fitting = null;
  page = 'mechs';
};
// the end of a fight in the campaign
const report = w => {
  const how = !w ? (S.quit ? 'left' : 'lost') : S.fort?.state === 'cleared' ? 'cleared' : 'won';
  S.quit = false;
  debrief(how);
  $('again').hidden = $('chg').hidden = $('more').hidden = true;
  $('tobase').hidden = false;
  $('tobase').focus({ preventScroll: true });
};
$('tobase').onclick = () => {
  $('tobase').hidden = true;
  $('again').hidden = $('chg').hidden = false;
  toHangar();
};
const retreat = () => {
  setPause(false);
  S.quit = true;
  finish(false);
};
// after a journey, straight back to where you were
const resume = () => {
  let back = false;
  try {
    back = sessionStorage.getItem('sumi-mech-base') === '1';
    sessionStorage.removeItem('sumi-mech-base');
  } catch {}
  if (load()) $('camp').textContent = `Campaign: day ${C.d.day}`;
  if (back && C.d) openBase();
};

export { closeBase, fitBill, fromBay, openBase, poor, report, resume, retreat };
