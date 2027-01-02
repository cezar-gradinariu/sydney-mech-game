// The buttons on the shoulders in the mech bay: fit a ready-made layout, spread spare weight over the armour, and
// take everything out.
import { $ } from './core.js';
import { ENGINE, KIND, MOD, PLATE, ROLE, SEC, WP, sizeOf } from './balance.js';
import { HG, bare, cooling, fits2, load, paintHangar, saveH, setMech, used } from './hangar.js';
import { buildBay } from './bay.js';
import { DOES, hint, release } from './fitting.js';
import { icon } from './icons.js';
import { shop } from './sound.js';

const FIELDS = ['lo', 'ar', 'ac', 'leg', 'eng', 'pl', 'mod'];
const copy = k => JSON.stringify(FIELDS.map(f => HG[f][k])),
  paste = (k, was) => JSON.parse(was).forEach((v, i) => (HG[FIELDS[i]][k] = v));
const spare = k => KIND[k].t - load(k);
const show = () => {
  saveH();
  setMech();
  paintHangar();
  buildBay();
};

/* ---------- armour ---------- */
// one step at a time to the section with the least, the core first, for as long as there is weight. How many steps
const spread = k => {
  let n = 0;
  for (;;) {
    const s = SEC.filter(q => HG.ar[k][q] < PLATE.max)
      .sort((a, b) => HG.ar[k][a] - HG.ar[k][b])
      .find(q => {
        HG.ar[k][q]++;
        const ok = spare(k) >= 0;
        HG.ar[k][q]--;
        return ok;
      });
    if (!s) return n;
    HG.ar[k][s]++;
    n++;
  }
};

// one step at a time off the section with the most, the core last, until the mech is light enough. How many steps
const trim = k => {
  let n = 0;
  while (spare(k) < 0) {
    const s = [...SEC].reverse().sort((a, b) => HG.ar[k][b] - HG.ar[k][a])[0];
    if (HG.ar[k][s] <= -PLATE.max) break;
    HG.ar[k][s]--;
    n++;
  }
  return n;
};

/* ---------- layouts ---------- */
// adds an extra if its section has the room and the mech can carry it
const add = (k, s, x) => {
  const D = MOD[x],
    q = HG.mod[k][s];
  if ((q[x] || 0) >= D.max || used(k, s) + D.slots > KIND[k].room[s] || spare(k) < D.t) return false;
  q[x] = (q[x] || 0) + 1;
  return true;
};
const fitRole = (k, R) => {
  bare(k);
  const K = KIND[k],
    lo = HG.lo[k];
  const sizes = Object.keys(ENGINE).slice(1);
  // the Black Rock's rail leaves no weight for a bigger engine
  HG.eng[k] =
    sizes[Math.min(sizes.indexOf(K.eng) + (K.spine ? Math.min(R.eng, 0) : R.eng), sizes.length - 1)];
  HG.ac[k] = { spd: 0, acc: 0, turn: 0, ...R.ac };
  lo.CM = 'flare';
  // weight for weapons, once the extras and a couple of heat sinks are allowed for. Every mount gets its share, and
  // what one leaves over goes to the next
  // a mech that kicks as it lands is no use without them
  const sort = K.jv && (R.jets ?? (K.kick && 'hop')),
    jet = sort && sort + sizeOf(K.t).id,
    mod = [...(jet ? ['LL', 'RL'].map(s => [s, jet]) : []), ...(K.always ?? []), ...R.mod];
  let left = spare(k) - mod.reduce((a, [, x]) => a + MOD[x].t, 0) - 2 * MOD.sink.t;
  const pick = (s, most) => {
    lo[s] =
      R[s[1] === 'A' ? 'arm' : 'sh'].find(
        w => fits2(s, k).includes(w) && WP[w].t <= most && WP[w].slots <= K.room[s],
      ) || 'none';
    left -= WP[lo[s]].t;
  };
  // some layouts are built around what's on the shoulders
  const order = R.first ? [...K.slots].sort((a, b) => (b[1] === 'T') - (a[1] === 'T')) : K.slots;
  order.forEach((s, i) => {
    const n = order.length - i;
    pick(s, n === 1 ? left : !i && R.first ? left * 0.82 : Math.min(left, (left / n) * 1.35));
  });
  // an empty mount is worth more than a heat sink
  left += 2 * MOD.sink.t;
  for (const s of order) if (lo[s] === 'none') pick(s, left);
  for (const [s, x] of mod) add(k, s, x);
  // enough heat sinks to fight on the run
  const hot = K.slots.reduce((a, s) => a + (WP[lo[s]].heat || 0) / (WP[lo[s]].cd || 1), 0) * R.cool;
  for (const s of ['CT', 'LT', 'RT', 'LL', 'RL', 'LA', 'RA'])
    while (cooling(k, 1) < hot && add(k, s, 'sink'));
  spread(k);
};
// pressing again goes round the layouts, and then back to what you had
const turn = {};
$('auto').onclick = () => {
  const k = HG.kind;
  release();
  if (turn[k]?.last !== copy(k)) turn[k] = { own: copy(k), i: 0 };
  const t = turn[k],
    R = ROLE[t.i],
    next = ROLE[t.i + 1]?.n || 'your own fit';
  if (R) fitRole(k, R);
  else paste(k, t.own);
  t.i = R ? t.i + 1 : 0;
  t.last = copy(k);
  show();
  shop.fit();
  hint(R ? `${R.n}: ${R.d} Press again for ${next}.` : 'Your own fit is back.');
};
// spare weight goes into armour, and armour comes off a mech that's too heavy
$('fill').onclick = () => {
  const k = HG.kind;
  release();
  const heavy = spare(k) < 0,
    n = heavy ? trim(k) : spread(k),
    left = +spare(k).toFixed(1);
  if (n) {
    show();
    shop.plate(!heavy);
  }
  if (left < 0)
    return hint(
      `${n ? 'All the armour that comes off is off. Still' : 'No armour left to take off, and'} ${-left} t too heavy.`,
      true,
    );
  if (!n) return hint('No weight to spare for armour.', true);
  hint(
    `${heavy ? 'Armour taken off to get under the limit.' : 'Spare weight spread over the armour.'} ${load(k)} of ${KIND[k].t} t.`,
  );
};
// every section down to the least it can have
$('thin').onclick = () => {
  const k = HG.kind;
  release();
  if (SEC.every(s => HG.ar[k][s] === -PLATE.max)) return hint('All the armour that comes off is off.', true);
  for (const s of SEC) HG.ar[k][s] = -PLATE.max;
  show();
  shop.plate(false);
  hint(`Armour off. Only the bare chassis is left. ${load(k)} of ${KIND[k].t} t.`);
};

// everything out. Pressing again on an empty mech puts it all back
const gone = {};
$('strip').onclick = () => {
  const k = HG.kind,
    was = copy(k);
  release();
  bare(k);
  const empty = copy(k) === was;
  if (empty && !gone[k]) return hint('There is nothing left to remove.', true);
  if (empty) paste(k, gone[k]);
  gone[k] = empty ? null : was;
  show();
  shop[empty ? 'fit' : 'unfit']();
  hint(
    empty
      ? 'Everything is back.'
      : 'Everything is out. Start with an engine. Press again to put it all back.',
  );
};
for (const i of ['auto', 'fill', 'thin', 'strip']) $(i).innerHTML = icon('b:' + i);
DOES.auto = [
  'Fit a layout',
  () => {
    const t = turn[HG.kind],
      R = ROLE[t?.last === copy(HG.kind) ? t.i : 0];
    return R ? `Next is ${R.n}: ${R.d}` : 'Next is your own fit again.';
  },
];
DOES.fill = [
  'Fit armour to the weight',
  () => {
    const t = +spare(HG.kind).toFixed(1);
    if (t < 0) return `You are ${-t} t too heavy. Takes armour off until you aren’t, the thickest first.`;
    return t
      ? `Spreads the ${t} t to spare over the sections, the weakest first.`
      : 'Spreads spare weight over the sections, or takes armour off if you’re too heavy. You’re right on the limit.';
  },
];
DOES.thin = ['Remove all armour', () => 'Takes every section down to the bare chassis, to free the weight.'];
DOES.strip = [
  'Remove everything',
  () =>
    'Takes out every part and sets the armour back to standard, to build from scratch. Press again to undo.',
];

export { copy, fitRole, paste, show, spread, trim };
