// Plays whole campaigns with the clumsy autopilot: it takes jobs, mends, hires, shops, builds, buys ground, gives days off
// and fights every fight, all through the buttons on the pages. It looks at every page on the way, for bugs, and says at
// the end where the money came from and where it went. Everything follows from the seed, so a campaign that goes wrong can
// be played again exactly.
// Run with: npm run campaigns
//
//   --runs 4            how many campaigns
//   --seed 1            the first one's seed, the next has 2 and so on. Any number, if left out
//   --level normal      or easy or hard
//   --fights 120        no more than so many in each, for a short look
//   --help 240          seconds until a fight gets help: from then on the nearest enemy falls every ten seconds. A person
//                       plays better than the autopilot, and a low number stands in for that
//   --hand 0.4          how unsteady the autopilot's aim is
//   --thrift 120        thousands it keeps in the bank when it shops
//   --story 0.6         how often it takes the story on, when it could do an odd job. The more odd jobs, the more money
//   --say yes           tells every job as it goes
//   --set 'a=>b'        try a change: replaces text in src/balance.js, for this run only. Can be given more than once
import fs from 'node:fs';
import os from 'node:os';
import { CM, ENGINE, KIND, MOD, STIM, WP } from '../src/balance.js';
import { tables } from './tables.mjs';

const opt = {
  runs: '4',
  seed: String((Math.random() * 1e6) | 0),
  level: 'normal',
  fights: '120',
  help: '240',
  hand: '0.4',
  thrift: '120',
  story: '0.6',
  say: '',
  set: [],
};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!(k in opt) || !process.argv[i + 1]) throw new Error(`Don't know ${process.argv[i]}`);
  if (k === 'set') opt.set.push(process.argv[i + 1].split('=>'));
  else opt[k] = process.argv[i + 1];
}
let numbers = fs.readFileSync(new URL('../src/balance.js', import.meta.url), 'utf8');
for (const [a, b] of opt.set) {
  if (!numbers.includes(a)) throw new Error(`Nothing in balance.js says "${a}"`);
  numbers = numbers.replace(a, b);
}

/* ---------- in the page: from one fight to the next ---------- */
// goes on until a fight is over, a journey begins or the campaign ends, and tells what happened
const turn = ({ level, hand, help, thrift, story, fresh }) => {
  const g = __g,
    c = g.company,
    dice = g.dicer(window.__seed * 31 + 7),
    any = l => l[(dice() * l.length) | 0],
    bad = [],
    spent = [],
    did = [];
  let known = new Set();
  const wrong = s => bad.push(c.C.d ? `day ${c.C.d.day}: ${s}` : s),
    all = a =>
      [...document.querySelectorAll(`#base [data-act^="${a}"]`)].filter(
        b => b.offsetParent && !b.disabled && b.getAttribute('aria-disabled') !== 'true',
      ),
    cost = b => +(b.textContent.match(/\$([\d,]+)k/)?.[1].replace(/,/g, '') ?? 0);
  // what may never be, whatever you press
  const look = after => {
    const d = c.C.d,
      text = document.getElementById('bbody').innerText,
      odd = text.match(/.{0,40}\b(undefined|NaN|null|Infinity)\b.{0,20}|.{0,40}\[object.{0,20}/);
    if (odd) wrong(`after ${after} the page says "${odd[0]}"`);
    if (!text.trim()) wrong(`after ${after} the page is empty`);
    if (!Number.isInteger(d.money)) wrong(`after ${after} there is ${d.money} in the bank`);
    for (const m of d.mechs)
      for (const s in m.hp)
        if (!(m.hp[s] >= 0 && m.hp[s] <= 1)) wrong(`after ${after} the ${m.k}’s ${s} is at ${m.hp[s]}`);
    if (new Set(d.mechs.map(m => m.id)).size < d.mechs.length) wrong(`after ${after} two mechs are one`);
    for (const k in d.store) if (!(d.store[k] >= 0)) wrong(`after ${after} there are ${d.store[k]} of ${k}`);
    if (!d.mechs.length) wrong(`after ${after} there is no mech left`);
    for (const q of d.log) if (!known.has(q)) spent.push(q);
    known = new Set(d.log);
  };
  const last = [];
  const press = b => {
    const a = b.dataset.act;
    last.push(a);
    b.click();
    if (c.C.d && !document.getElementById('base').hidden) look(a);
    return a;
  };
  const first = a => {
    const b = all(a)[0];
    return b && press(b);
  };
  const choose = (sel, v) => {
    const e = document.querySelector(`#base [data-sel="${sel}"]`);
    if (!e || e.value === String(v)) return;
    e.value = v;
    e.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const tell = how => {
    const d = c.C.d;
    return {
      how,
      bad,
      spent,
      did,
      day: d.day,
      act: c.act(),
      money: d.money,
      mechs: d.mechs.filter(m => !m.loan).length,
      pilots: d.pilots.length,
      fallen: d.fallen.length,
      land: d.land?.mine.length ?? 0,
      rooms: Object.values(d.home?.lv ?? {}).reduce((a, n) => a + n, 0),
      level: d.level,
    };
  };

  if (fresh) {
    document.getElementById('camp').click();
    const l = document.querySelector(`#bbody [name=level][value=${level}]`);
    if (l) l.checked = true;
    document.querySelector('[data-act=new]').click();
    document.getElementById('iskip')?.click();
    // no lessons
    c.C.d.teach = false;
  }
  known = new Set(fresh ? [] : c.C.d.log);

  // what needs doing, before anything is bought
  const upkeep = () => {
    for (const k of ['work', 'home', 'mechs', 'store', 'crew', 'sick', 'factions', 'books', 'tin', 'lab']) {
      first(`page:${k}`);
      // one of the things on it, whichever
      const l = [...all('pick:'), ...all('mate:'), ...all('mech:'), ...all('job:'), ...all('stall:')];
      if (l.length) press(any(l));
    }
    first('page:crew');
    // a day off when asked, but not always
    if (all('let').length) first(any(['let', 'let', 'keep', 'refuse']));
    first('read');
    first('page:work');
    first('home2');
    first('page:crew');
    first('rung');
    for (const p of c.C.d.pilots.map(q => q.id)) {
      first('page:crew');
      first(`mate:${p}`);
      for (let i = 0; i < 4; i++) {
        const l = [...all('learn:')].filter(b => b.dataset.act.startsWith(`learn:${p}:`));
        if (!l.length) break;
        press(any(l));
      }
    }
    if (first('mate:you'))
      for (let i = 0; i < 4; i++) {
        const l = all('path:');
        if (!l.length) break;
        press(any(l));
      }
    for (let i = 0; i < 6; i++) {
      first('page:sick');
      const l = [...all('operate:'), ...all('rest:')];
      if (!l.length) break;
      press(any(l));
    }
    // the cheap ones first, and nobody is left lying about while there is money
    for (let i = 0; i < 12; i++) {
      first('page:mechs');
      const m = c.C.d.mechs
        .filter(q => !c.C.d.second?.team.some(t => t.m === q.id))
        .map(q => [q, g.field.mendable(q)])
        .filter(([, f]) => f && (f.ws === 'field' ? f.plate > 0 : f.cost <= c.C.d.money - 20))
        .sort((a, b) => a[1].cost - b[1].cost || a[1].plate - b[1].plate)[0]?.[0];
      if (!m) break;
      first(`mech:${m.id}`);
      const b = all(`mend:${m.id}`)[0];
      if (!b) break;
      press(b);
    }
  };
  // plate and parts for the way, wrecks cut up when there is no more, and home when too little is left to fight with
  const aloft = () => {
    const d = c.C.d,
      F = g.field;
    first('page:mechs');
    if (F.shopAt() !== 'home' && F.plates() < F.rack() / 2 && first('carve:') && first('carve:'))
      did.push('carve');
    if (d.money > thrift + 60 && first('plate:')) did.push('plate');
    if (F.moored() && dice() < 0.5 && first('locker')) {
      if (first('pack:')) did.push('pack');
    }
    const able = d.mechs.filter(m => !m.loan && !c.grounded(m) && c.health(m) > 0.6).length;
    first('page:mechs');
    if (!F.moored() && able < Math.min(2, d.mechs.length - 1) && first('fly')) {
      did.push('fly');
      return true;
    }
    return false;
  };
  // whatever it likes the look of, and can pay for
  const shop = () => {
    const d = c.C.d,
      room = () => d.money - thrift,
      able = l => l.filter(b => cost(b) <= room());
    // enough mechs to go out with, and somebody in each
    for (const [page, act, want] of [
      ['store', 'buy:', () => d.mechs.length < 5],
      ['crew', 'hire:', () => d.pilots.length < 4],
    ])
      if (want()) {
        first(`page:${page}`);
        const stalls = all('stall:').length;
        for (let i = 0; i < Math.max(1, stalls); i++) {
          if (stalls) press(all('stall:')[i]);
          const tiles = act === 'hire:' ? all('mate:').map(b => b.dataset.act) : [null];
          for (const t of tiles) {
            if (t) first(t);
            const l = able(all(act));
            if (l.length && want()) did.push(press(l[0]));
          }
        }
      }
    for (let i = 0; i < 10 && room() > 40; i++) {
      first(`page:${any(['home', 'home', 'mechs', 'store', 'store', 'crew', 'lab'])}`);
      const tiles = [...all('pick:'), ...all('mate:'), ...all('stall:'), ...all('group:'), ...all('enter:')];
      if (tiles.length && dice() < 0.8) press(any(tiles));
      const l = able(
        ['land:', 'raise:', 'build:', 'train:', 'buy:', 'assemble:', 'counter:', 'cure:', 'deal:'].flatMap(
          all,
        ),
      );
      if (l.length) did.push(press(any(l)));
      if (all('enter').some(b => b.dataset.act === 'enter')) first('enter');
    }
    // short of money: what is lying about goes
    for (let i = 0; i < 5 && d.money < 40; i++) {
      first('page:store');
      if (all('stall:').length) press(any(all('stall:')));
      const l = all('part:');
      if (l.length) did.push(press(any(l)));
    }
  };
  // who goes, and in what
  const muster = J => {
    const d = c.C.d,
      fit = d.mechs
        .filter(m => !c.grounded(m))
        .sort((a, b) => c.health(b) * g.KIND[b.k].t - c.health(a) * g.KIND[a.k].t),
      most = c.lift(J),
      mine = fit.find(m => c.health(m) > 0.6 && g.KIND[m.k].t <= most * 0.6) ?? fit[0];
    if (!mine) return false;
    for (const e of document.querySelectorAll('#base [data-in]:checked')) {
      const q = document.querySelector(`#base [data-in="${e.dataset.in}"]`);
      q.checked = false;
      q.dispatchEvent(new Event('change', { bubbles: true }));
    }
    choose('mine', mine.id);
    let t = g.KIND[mine.k].t;
    const left = fit.filter(m => m !== mine && c.health(m) > 0.5),
      // the hurt stay at home, unless there is nobody else
      who = [...document.querySelectorAll('#base [data-sel^="p"]')].map(e => e.dataset.sel);
    for (const sel of who) {
      const m = left.find(q => t + g.KIND[q.k].t <= most);
      if (!m || (c.C.d.pilots.find(p => `p${p.id}` === sel)?.hurt && dice() < 0.8)) {
        choose(sel, '');
        continue;
      }
      left.splice(left.indexOf(m), 1);
      choose(sel, m.id);
      t += g.KIND[m.k].t;
    }
    return true;
  };

  let kept = false;
  for (let i = 0; i < 80 && !bad.length; i++) {
    const d = c.C.d;
    first('page:work');
    // the page is drawn again at every press, so the buttons are looked for afterwards
    const say = all('say:');
    if (d.over && !d.result) return tell('over');
    if (say.length) press(any(say));
    else if (first('passed:') || first('told')) continue;
    else if (d.result) {
      const l = all('save:');
      if (l.length) press(any(l));
      else if (!first('looked') && !first('on')) {
        wrong(`no way on from the result: ${document.getElementById('bbody').innerText.slice(0, 120)}`);
      }
    } else if (d.going) {
      const J = d.going;
      if (all('travel').length) {
        all('travel')[0].click();
        return tell('travel');
      }
      const able = muster(J),
        b = all('launch')[0];
      if (!able || !b) {
        const why = [...document.querySelectorAll('#base .off .warn')].map(e => e.textContent).join(' ');
        // something lighter, or another day
        if (first('drop')) {
          did.push(`dropped ${J.id}: ${why}`);
          kept = J.id;
          continue;
        }
        wrong(`${J.id} can’t be begun, and can’t be left: ${why}`);
        break;
      }
      const squad = c.crew().length,
        mine = c.myMech().k;
      b.click();
      const r = playOn({
        hand,
        // the autopilot gets lost in fog and is a poor shot
        watch: i => {
          const s = i / 30;
          if (s > help && i % 300 === 0) {
            const m = g.mechs
              .filter(m => m !== g.me && m.alive && !m.ally && !m.ship && !m.dig && !m.leave)
              .sort((a, b) => a.p.distanceTo(g.me.p) - b.p.distanceTo(g.me.p))[0];
            if (m) g.hurt(m, 'CT', 1e6, g.me, true);
          }
          const to = s > help + 120 && i % 600 === 0 && g.mission().goal?.();
          if (to) g.place(g.me, ...to.slice(0, 2), -1);
          return false;
        },
      });
      if (r.late) {
        wrong(
          `${J.id} never ends: ${document.getElementById('hud').innerText.split('\n').slice(0, 6).join(' / ')}`,
        );
        break;
      }
      document.getElementById('tobase').click();
      look(J.id);
      const R = c.C.d.result;
      return {
        ...tell('fought'),
        fight: {
          id: J.id,
          job: !!J.job,
          practice: J.practice,
          won: R.won,
          time: Math.round(r.time),
          squad,
          mine,
          at: J.place,
          down: R.crew.filter(q => q.what).length,
          // what it came to, once everything is mended
          money: R.practice ? 0 : R.lines.reduce((a, [, n]) => a + n, 0),
          mending: c.C.d.mechs.reduce((a, m) => a + c.mending(m), 0),
        },
      };
    } else {
      upkeep();
      if (aloft()) upkeep();
      shop();
      first('page:work');
      // a day at Holsworthy now and then, when there is somebody to fight
      if (dice() < 0.04) {
        const t = all('job:').find(b => /drill|shoot|village|mock/.test(b.dataset.act));
        if (t) press(t);
        if (first('practise:')) continue;
      }
      const off = c.offers().filter(m => m.id !== kept),
        odd = c.chores(d.at ?? 'sydney').filter(m => m.id !== kept),
        // broke or broken: something easy first. Away from a workshop nothing is patched up to more than 70%
        poor = d.money < 60 || d.mechs.filter(m => !c.grounded(m) && c.health(m) > 0.6).length < 2,
        J =
          off.some(m => m.now) || (off.length && ((!poor && dice() < story) || !odd.length))
            ? any(off)
            : poor
              ? odd[0]
              : any(odd);
      if (!J) {
        wrong('there is nothing to do');
        break;
      }
      // somebody else does one of the others, when the company is large enough to spare them
      if (d.pilots.length > 2 && dice() < 0.5) {
        for (const q of odd.filter(q => q.id !== J.id)) {
          first(`job:${q.id}`);
          if (!first(`second:${q.id}`)) continue;
          for (let n = 0; n < 2; n++) {
            const e = [...document.querySelectorAll('#base [data-goes]:not(:checked):not(:disabled)')][0];
            if (!e) break;
            e.click();
          }
          const sent = first(`send:${q.id}`);
          did.push(sent ? `sent ${q.id}` : `nobody for ${q.id}`);
          if (!sent) first('unsend');
          break;
        }
      }
      first(`job:${J.id}`);
      if (!first(`${J.job ? 'chore' : 'take'}:${J.id}`)) wrong(`${J.id} can’t be taken`);
    }
  }
  if (!bad.length)
    wrong(
      `it goes round in circles: ${last.slice(-6).join(', ')}. The page says ${document.getElementById('bbody').innerText.replace(/\s+/g, ' ').slice(0, 200)}`,
    );
  return tell('stuck');
};

/* ---------- all of them ---------- */
const { sit, stop } = await tables({ numbers }),
  seeds = Array.from({ length: +opt.runs }, (_, i) => +opt.seed + i),
  more = Object.entries(opt)
    .filter(([k, v]) => !['runs', 'seed', 'say', 'set'].includes(k) && process.argv.includes(`--${k}`) && v)
    .map(([k, v]) => ` --${k} ${v}`)
    .join(''),
  done = [];
let failed = 0;
const one = async seed => {
  const errors = [],
    { page, ready, close } = await sit(seed, { errors, apart: true }),
    got = { seed, fights: [], spent: [], did: [], acts: {}, low: Infinity, red: 0, bad: [] },
    arg = { level: opt.level, hand: +opt.hand, help: +opt.help, thrift: +opt.thrift, story: +opt.story };
  let fresh = true,
    last = null;
  try {
    while (got.fights.length < +opt.fights) {
      const r = await page.evaluate(turn, { ...arg, fresh });
      fresh = false;
      got.spent.push(...r.spent);
      got.did.push(...r.did);
      got.low = Math.min(got.low, r.money);
      got.bad.push(...errors, ...r.bad);
      last = r;
      got.acts[r.act] ??= { day: r.day, money: r.money, fights: got.fights.length };
      if (r.fight) {
        got.fights.push(r.fight);
        if (r.money < 0) got.red++;
        if (opt.say) {
          const f = r.fight;
          console.log(
            `      ${seed}  day ${String(r.day).padStart(3)}  act ${r.act}  ${f.won ? 'won ' : 'lost'} ${f.id.padEnd(12)} ${f.at.padEnd(10)} ${f.mine} +${f.squad}, ${f.time} s, ${f.down} hurt, paid ${f.money}, to mend ${f.mending}, bank ${r.money}`,
          );
        }
      }
      if (got.bad.length || r.how === 'over') break;
      if (r.how === 'travel') {
        // the page goes away and comes back at the other end
        await page.waitForFunction('!window.__left', null, { timeout: 180000 }).catch(() => {});
        await page.waitForFunction(
          () =>
            window.__ready &&
            !document.getElementById('base').hidden &&
            !sessionStorage.getItem('sumi-mech-base'),
          null,
          { timeout: 180000 },
        );
        await ready();
      }
    }
  } catch (e) {
    got.bad.push(...errors, e.message.split('\n').slice(0, 3).join(' '));
  }
  await close();
  got.last = last;
  done.push(got);
  const n = got.fights.length,
    won = got.fights.filter(f => f.won).length;
  console.log(
    `${got.bad.length ? 'FAIL' : 'ok  '}  ${seed}  ${last?.how === 'over' ? 'to the end' : `act ${last?.act}`}, day ${last?.day}: won ${won} of ${n}, ${last?.money} in the bank, ${got.low} at the lowest, ${last?.mechs} mechs, ${last?.pilots} pilots, ${last?.fallen} dead, ${last?.land} of 5 pieces of the island, ${last?.rooms} rooms`,
  );
  if (!got.bad.length) return;
  failed++;
  console.log(`      ${got.bad[0]}\n      again: npm run campaigns -- --seed ${seed} --runs 1${more}`);
};
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(6, +opt.runs, os.cpus().length >> 1)) }, async () => {
    while (seeds.length) await one(seeds.shift());
  }),
);

/* ---------- the books ---------- */
const sums = {},
  kinds = Object.values(KIND).map(K => K.name),
  parts = [WP, CM, MOD, ENGINE, STIM].flatMap(l => Object.values(l).map(q => q.n?.toLowerCase())),
  // what a line in the books is about: who gets the money, or what it is for
  sort = why => {
    const [who, what = ''] = why.split(/: | for the /);
    if (/^Wages and the island/.test(why)) return 'Wages and rent';
    if (who === 'Bought' && !kinds.includes(what) && !parts.includes(what.toLowerCase()))
      return 'The island, bought';
    if (kinds.includes(what) && who !== 'Repairs') return who === 'Parts' ? 'Parts' : 'Mechs';
    if (parts.includes(what.toLowerCase()) || who === 'Under the counter') return 'Parts';
    if (
      [
        'Repairs',
        'Plate',
        'Academy',
        'Laboratory',
        'Building',
        'Operation',
        'Signed up',
        'To stay',
        'The bank took',
      ].includes(who)
    )
      return who;
    if (/^Scrap|^Bounty|^Ferries|^Wren|^A peace|^Southern|^Collected|^Put back|^Breakages/.test(who))
      return who;
    return what ? 'Jobs' : who;
  };
for (const g of done)
  for (const [, why, n] of g.spent) {
    const k = sort(why);
    sums[k] ??= [0, 0];
    sums[k][n < 0 ? 1 : 0] += n;
  }
console.log(`\n${'thousands, a campaign'.padEnd(40)}${'in'.padStart(8)}${'out'.padStart(8)}`);
for (const [k, [a, b]] of Object.entries(sums).sort((a, b) => b[1][0] - b[1][1] - a[1][0] + a[1][1]))
  console.log(
    k.slice(0, 39).padEnd(40) + [a, b].map(n => String(Math.round(n / done.length)).padStart(8)).join(''),
  );
console.log(
  `\n${'act begins'.padEnd(12)}${['day', 'fights', 'money', 'of'].map(s => s.padStart(8)).join('')}`,
);
for (const a of [1, 2, 3, 4]) {
  const l = done.map(g => g.acts[a]).filter(Boolean),
    mean = k => Math.round(l.reduce((n, q) => n + q[k], 0) / l.length);
  if (l.length)
    console.log(
      String(a).padEnd(12) +
        [mean('day'), mean('fights'), mean('money'), l.length].map(s => String(s).padStart(8)).join(''),
    );
}
console.log(failed ? `\n${failed} went wrong` : '\nNothing went wrong');
await stop(failed && 'Play them again with the lines above');
