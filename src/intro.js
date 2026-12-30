// The page of comic a new campaign opens with. A press brings the next panel, and Skip is always there. What it says
// is in the story, and docs/comic/intro takes the pictures.
import { $ } from './core.js';

const art = k => `assets/intro/${k}.webp`;
let left = [];

const next = () => {
  const p = left.shift();
  if (!p) return $('intro').close();
  p.hidden = false;
  p.scrollIntoView({ block: 'nearest' });
  $('inext').textContent = left.length ? 'Next' : 'Get to work';
};
const showIntro = panels => {
  $('ipage').innerHTML = panels
    .map(
      ({ pic, t, says }) =>
        `<figure hidden><img src="${art(pic)}" alt=""><figcaption>${t}</figcaption>${says ? `<p>${says}</p>` : ''}</figure>`,
    )
    .join('');
  left = [...$('ipage').children];
  $('intro').showModal();
  next();
  $('inext').focus();
};
$('inext').onclick = next;
$('ipage').onclick = next;
$('iskip').onclick = () => $('intro').close();
// the page underneath has keys of its own
$('intro').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.code === 'ArrowRight') next();
});

export { showIntro };
