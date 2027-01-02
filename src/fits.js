// Fits you have put away: three for each kind of mech, each with a name. The campaign keeps its own, as it has guns that
// nobody else has.
import { $ } from './core.js';
import { FITS, KIND } from './balance.js';
import { HG } from './hangar.js';
import { C, save as saveAll } from './company.js';
import { copy, paste, show } from './layouts.js';
import { hint, release } from './fitting.js';
import { shop } from './sound.js';

const KEY = 'sumi-mech-fits';
const own = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
const all = () => (C.on ? (C.d.fits ??= {}) : own()),
  of = k => all()[k] ?? [];
const put = (k, i, q) => {
  const d = all(),
    l = (d[k] ??= []);
  for (let n = 0; n < FITS.n; n++) l[n] ??= null;
  l[i] = q;
  if (C.on) return saveAll();
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
};
// saving: whether the next press puts a fit away. naming: the place that is getting a name
let saving = false,
  naming = null;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const paintFits = () => {
  const k = HG.kind,
    l = of(k),
    now = copy(k);
  if (naming != null && document.activeElement?.id === 'fitn') return;
  $('fits').innerHTML =
    `<span>${saving ? 'Save as' : 'My fits'}</span>` +
    Array.from({ length: FITS.n }, (_, i) =>
      naming === i
        ? `<input id="fitn" maxlength="${FITS.letters}" value="${esc(l[i]?.n ?? `Fit ${i + 1}`)}" aria-label="A name for this fit">`
        : `<button data-fit="${i}" aria-pressed="${l[i]?.fit === now}"${l[i] || saving ? '' : ' class="none"'} title="${l[i] ? (saving ? `Save over ${esc(l[i].n)}` : `Put on ${esc(l[i].n)}`) : 'Save this fit here'}">${l[i] ? esc(l[i].n) : 'Empty'}</button>`,
    ).join('') +
    `<button class="ln" id="fits2">${saving || naming != null ? 'Done' : 'Save'}</button>`;
};
const keep = i => {
  const k = HG.kind;
  put(k, i, { n: of(k)[i]?.n ?? `Fit ${i + 1}`, fit: copy(k) });
  saving = false;
  naming = i;
  paintFits();
  $('fitn').select();
  shop.fit();
  hint('Saved. Give it a name.');
};
const named = () => {
  if (naming == null) return;
  const k = HG.kind,
    i = naming,
    n = $('fitn')?.value.trim().slice(0, FITS.letters),
    q = of(k)[i];
  naming = null;
  if (n && q) put(k, i, { ...q, n });
  paintFits();
};
const wear = i => {
  const k = HG.kind,
    q = of(k)[i],
    was = copy(k);
  if (!q) return keep(i);
  release();
  try {
    paste(k, q.fit);
    show();
  } catch {
    paste(k, was);
    show();
    return hint('That fit is from an older game, and doesn’t go on any more.', true);
  }
  shop.fit();
  hint(`${q.n} is on the ${KIND[k].name}.`);
};
$('fits').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'fits2') {
    if (naming != null) return named();
    saving = !saving;
    paintFits();
    return hint(saving ? 'Choose where to put this fit.' : '');
  }
  (saving ? keep : wear)(+b.dataset.fit);
});
$('fits').addEventListener('keydown', e => {
  if (e.target.id !== 'fitn') return;
  e.stopPropagation();
  if (['Enter', 'Escape'].includes(e.code)) named();
});
$('fits').addEventListener('focusout', e => e.target.id === 'fitn' && setTimeout(named));

export { paintFits };
