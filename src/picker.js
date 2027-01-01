// A list that explains itself (and a button that is only a drawing, which gets the card alone): every line can have a picture and a card beside it, which the browser's own lists can't.
// The <select> stays where it is and keeps the value, so everything else goes on as if nothing had changed. A finger
// still gets the phone's own list.
import { $, clamp } from './core.js';

// which lists, as a selector, and what to say about a value. row: the line itself, card: beside it. Either may be left out
const kinds = [];
const explain = (which, say) => kinds.push([which, say]);
// every list opens here, also one with nothing to add to its lines
const about = l =>
  kinds.find(([which]) => l.matches?.(which))?.[1] ?? (l.matches?.('select') ? {} : undefined);

/* ---------- the card ---------- */
let on = null;
const untip = () => {
  on?.removeAttribute('aria-describedby');
  on = null;
  $('jtip').hidden = true;
};
// beside `by`, or over it, wherever there is room
const card = (l, v, by = l, beside = false) => {
  untip();
  const words = about(l)?.card?.(v, l),
    e = $('jtip');
  if (!words) return;
  on = l;
  e.innerHTML = words;
  e.hidden = false;
  l.setAttribute('aria-describedby', 'jtip');
  const r = by.getBoundingClientRect(),
    { offsetWidth: w, offsetHeight: h } = e,
    side = r.right + 10 + w < innerWidth ? r.right + 10 : r.left - 10 - w,
    over = r.top - h - 8;
  if (beside && side > 0) {
    e.style.left = `${side}px`;
    e.style.top = `${clamp(r.top - 6, 6, Math.max(6, innerHeight - h - 6))}px`;
  } else {
    const box = beside && open ? $('pick').getBoundingClientRect() : r,
      top = beside ? box.top - h - 8 : over;
    e.style.left = `${clamp(r.right - w, 6, Math.max(6, innerWidth - w - 6))}px`;
    e.style.top = `${top > 6 ? top : clamp(box.bottom + 8, 6, Math.max(6, innerHeight - h - 6))}px`;
  }
};

// a button's goes beside the tile it is on, so as not to hide it
const press = b => card(b, b.value, b.closest('.bot') ?? b, true);

/* ---------- the list ---------- */
let open = null,
  at = -1;
const lines = () => [...$('pick').querySelectorAll('[role=option]')];
const close = back => {
  if (!open) return;
  const l = open;
  open = null;
  $('pick').hidden = true;
  l.removeAttribute('aria-expanded');
  untip();
  if (back && l.isConnected) l.focus({ preventScroll: true });
};
const point = i => {
  const all = lines();
  if (!all[i]) return;
  at = i;
  all.forEach((e, n) => e.classList.toggle('at', n === i));
  $('pick').setAttribute('aria-activedescendant', all[i].id);
  all[i].scrollIntoView({ block: 'nearest' });
  card(open, open.options[i].value, all[i], true);
};
// the next line that can be picked
const step = (from, d) => {
  for (let i = from + d; i >= 0 && i < open.options.length; i += d)
    if (!open.options[i].disabled) return point(i);
};
const show = l => {
  close();
  untip();
  open = l;
  const P = $('pick'),
    say = about(l);
  // a dialog lies over everything that isn't in it
  (l.closest('dialog') ?? document.body).append(P, $('jtip'));
  P.innerHTML = [...l.options]
    .map((o, i) => {
      const { label } = o.parentElement,
        // the name of a group stands over the first of it
        head =
          label && !o.previousElementSibling ? `<li role="presentation" class="group">${label}</li>` : '';
      return `${head}<li role="option" id="pick${i}" data-i="${i}" aria-selected="${o.selected}"${o.disabled ? ' aria-disabled="true"' : ''}>${say.row?.(o.value, l) ?? `<span>${o.innerHTML}</span>`}</li>`;
    })
    .join('');
  P.setAttribute('aria-label', l.getAttribute('aria-label') ?? '');
  l.setAttribute('aria-expanded', 'true');
  P.hidden = false;
  P.style.maxHeight = '';
  const r = l.getBoundingClientRect(),
    under = innerHeight - r.bottom - 12,
    up = under < Math.min(P.offsetHeight, 260) && r.top > under;
  P.style.minWidth = `${r.width}px`;
  P.style.maxHeight = `${Math.max(120, (up ? r.top : innerHeight - r.bottom) - 12)}px`;
  P.style.left = `${clamp(r.left, 6, Math.max(6, innerWidth - P.offsetWidth - 6))}px`;
  P.style.top = `${up ? r.top - P.offsetHeight - 4 : r.bottom + 4}px`;
  P.focus({ preventScroll: true });
  point(l.selectedIndex);
};
const pick = i => {
  const l = open,
    o = l?.options[i];
  if (!o || o.disabled) return;
  const same = l.selectedIndex === i;
  close(true);
  if (same) return;
  l.selectedIndex = i;
  l.dispatchEvent(new Event('change', { bubbles: true }));
};

let finger = false;
// the button whose card was there already when a finger came down
let seen = null;
addEventListener(
  'pointerdown',
  e => {
    finger = e.pointerType === 'touch';
    seen = on;
    if (finger && on && !on.contains(e.target)) untip();
  },
  true,
);
// a finger can't rest on a button to read about it, so the first tap shows the card and the second one presses
document.addEventListener(
  'click',
  e => {
    const b = finger && e.target.closest?.('button');
    if (!b || !about(b) || seen === b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    press(b);
  },
  true,
);
document.addEventListener('mousedown', e => {
  if (open && !e.target.closest('#pick')) {
    const was = open;
    close();
    if (e.target === was) return e.preventDefault();
  }
  if (finger || e.button || !e.target.matches?.('select') || !about(e.target)) return;
  e.preventDefault();
  show(e.target);
});
document.addEventListener(
  'keydown',
  e => {
    if (e.code === 'Escape' && !open) return untip();
    if (open) {
      const key = {
        Escape: () => close(true),
        Tab: () => close(true),
        Enter: () => pick(at),
        Space: () => pick(at),
        ArrowDown: () => step(at, 1),
        ArrowUp: () => step(at, -1),
        Home: () => step(-1, 1),
        End: () => step(open.options.length, -1),
      }[e.code];
      if (key) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return key();
      }
      // a letter goes to the next line that starts with it
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        const l = [...open.options],
          n = l.length,
          i = l.findIndex((_, q) => {
            const o = l[(at + 1 + q) % n];
            return !o.disabled && o.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase());
          });
        if (i >= 0) point((at + 1 + i) % n);
      }
      return;
    }
    if (!e.target.matches?.('select') || !about(e.target)) return;
    if (['Enter', 'Space', 'ArrowDown', 'ArrowUp'].includes(e.code)) {
      e.preventDefault();
      show(e.target);
    }
  },
  true,
);
$('pick').addEventListener('pointermove', e => {
  const i = e.target.closest('li')?.dataset.i;
  if (i != null && +i !== at) point(+i);
});
$('pick').addEventListener('click', e => pick(+e.target.closest('li')?.dataset.i));
$('pick').addEventListener('focusout', () => close());
// a closed list says what the value it has means
for (const come of ['pointerover', 'focusin', 'change'])
  document.addEventListener(come, e => {
    // a page drawn again takes its lists with it
    if (on && !on.isConnected) untip();
    if (!open && e.pointerType !== 'touch' && e.target.isConnected && about(e.target))
      e.target.matches('button') ? press(e.target) : card(e.target, e.target.value);
  });
for (const go of ['pointerout', 'focusout'])
  document.addEventListener(go, e => !open && e.target === on && untip());
addEventListener(
  'scroll',
  e => {
    if (e.target === $('pick')) return;
    close();
    untip();
  },
  true,
);
addEventListener('resize', () => close());

export { explain, untip };
