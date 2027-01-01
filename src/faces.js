// Portraits of the people in the story: a few brush strokes each, put together from what paper.js says they look like.
// Everybody so far has a painted portrait instead, cut out of a sheet by tools/portraits/cut.py.
const bust = k => `assets/people/${k}.webp`;
const BUSTS = new Set(
  (
    'you bluey kez macca jaz tilly old-stan bronte davo lin marnie percy noor wes oskar ada ' +
    'dazza merle pip gwen tomasz shaz ravi col bea hamish trudy felix jo ines kev ivan ' +
    'fergus-baird len-kelleher joss-aldous sparrow tyson gus-petrakis a-guard ' +
    'dunmore tink boyd-marsh ash ' +
    'nan-kelleher kaye nora bess-tully minh-tran mai-tran ' +
    'dot-mazur dr-anh-pham wren sunny-marchetti dr-priya-raman adelaide-voss the-auditor halloran unit-nine number-eleven ' +
    'the-mayor-of-tallwood iris-blackwood celia-thorne kit-moran dr-maud-hallam'
  ).split(' '),
);
// by name, so that pilots in an old save have theirs as well
// still: it is part of something else to press, or there is no time to look
const painted = ({ n, foe, job, still }) => {
  const k = n.toLowerCase().replace(/[^a-z]+/g, '-');
  return (
    BUSTS.has(k) &&
    `<img class="face${foe ? ' foe' : ''}${still ? ' nolook' : ''}" src="${bust(k)}" alt="${n}"${job ? ` data-work="${job}"` : ''}${still ? '' : ' role="button" tabindex="0" title="See it larger"'}>`
  );
};
const INK = '#181818',
  WASH = '#c9c9c7',
  DARK = '#4a4a4a';
const line = (d, w = 2.2, more = '') =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`,
  blot = (d, c = INK, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
const HEAD = 'M20 27Q19 11 32 10Q46 11 44 28Q43 42 32 45Q22 42 20 27Z';
// drawn behind the head, and in front of it
const HAIR = {
  short: ['', blot('M19 27Q15 8 32 7Q49 8 45 26Q43 18 38 16Q28 19 22 17Q20 21 19 27Z')],
  bun: [blot('M27 6Q32-2 38 6Q36 11 28 10Z'), blot('M19 28Q15 9 32 8Q49 9 45 28Q44 17 32 14Q21 17 19 28Z')],
  bob: [
    blot('M16 38Q12 8 32 7Q52 8 48 38Q46 42 42 38L43 20L22 20L22 38Q18 42 16 38Z'),
    blot('M20 23Q22 11 33 11Q43 12 44 23Q36 15 20 23Z'),
  ],
  curls: [
    blot(
      'M17 30Q9 26 14 19Q11 11 20 10Q22 3 30 6Q37 1 42 8Q51 8 49 17Q55 24 47 30Q45 20 32 18Q20 20 17 30Z',
      WASH,
      `stroke="${INK}" stroke-width="2"`,
    ),
    line('M19 14Q23 17 20 21M29 8Q33 12 29 15M41 11Q38 15 43 18', 1.6),
  ],
  hood: [blot('M10 56Q8 10 32 5Q56 10 54 56Z', DARK), line('M20 40Q15 14 32 11Q49 14 44 40', 2.6)],
  slick: [
    '',
    blot('M19 25Q17 7 33 7Q48 8 45 25Q42 14 24 15Q21 18 19 25Z') +
      line('M26 9Q34 8 42 13', 1.1, 'stroke="#f5f5f4" style="stroke:#f5f5f4"'),
  ],
  long: [
    blot('M15 58Q10 8 32 6Q54 8 49 58L42 56L43 24L21 24L22 56Z'),
    blot('M20 26Q21 11 34 10Q30 18 20 26Z'),
  ],
  wave: [
    blot('M16 40Q10 9 33 6Q53 7 47 34Q44 40 42 34L44 20L22 22Q24 34 16 40Z'),
    blot('M20 24Q22 8 42 11Q47 15 45 23Q36 13 20 24Z'),
  ],
  spike: [
    '',
    blot('M19 25L15 14L22 14L22 5L29 10L34 3L38 10L46 6L44 14L50 16L45 25Q40 16 32 17Q24 16 19 25Z'),
  ],
  messy: [
    blot('M17 34L12 28L16 22L11 15L20 13L22 5L31 8L40 4L43 11L52 14L47 21L51 28L46 33Z'),
    blot('M20 24L24 14L28 20L33 13L37 20L41 14L45 24Q43 13 32 11Q22 13 20 24Z'),
  ],
  bald: ['', line('M21 24Q19 27 20 30M44 24Q45 27 44 30', 3)],
};
const EXTRA = {
  hat: {
    cap:
      blot('M17 19Q17 5 32 4Q47 5 47 19Z', DARK) +
      blot('M14 20Q32 14 50 20Q49 24 32 20Q17 24 14 20Z') +
      blot('M29 9h6v5h-6z', '#4c7657'),
  },
  beard: {
    full:
      blot('M20 29Q21 36 27 34Q32 32 37 34Q43 36 44 29Q46 46 32 50Q18 46 20 29Z', DARK) +
      line('M28 38Q32 40 36 38', 1.8, 'style="stroke:#f5f5f4"'),
    thin: line('M27 41Q32 45 37 41', 2.6),
    moustache: blot('M24 36Q28 32 32 35Q36 32 40 36Q36 38 32 37Q28 38 24 36Z'),
  },
  glasses: {
    round: line('M21 27a5 5 0 1 0 10 0a5 5 0 1 0-10 0M33 27a5 5 0 1 0 10 0a5 5 0 1 0-10 0M31 27h2', 1.7),
    square: line('M21 23h10v7H21zM33 23h10v7H33zM31 26h2', 1.7),
    dark: blot('M21 23h10l-1 7h-7zM33 23h10l-2 7h-7z') + line('M30 25h4', 1.8),
  },
  mark: {
    scar: line('M38 21L41 34', 1.5) + line('M37 25l4-1M38 29l4-1', 1.1),
    // lichen, that has settled in
    moss:
      blot('M20 20q6 1 5 6 4 3 0 7-4-1-5-5z', '#7d9468') + blot('M36 38q5-3 7-6 1 7-4 9-3 0-3-3z', '#7d9468'),
    smudge: blot('M36 34q5-2 6 1q-2 3-6 1z', WASH),
  },
};
const COLLAR = {
  plain: '',
  coat: line('M25 51L32 62L39 51', 2) + line('M18 55L26 70M46 55L38 70', 1.5),
  high: blot('M21 48L32 56L43 48L46 58L32 64L18 58Z'),
};
const face = p => {
  const own = painted(p);
  if (own) return own;
  const { look = {}, foe, n } = p;
  const [back, front] = HAIR[look.hair] || HAIR.short,
    heavy = look.brow === 'heavy',
    c = foe ? '#cf4d76' : '#4c7657';
  return `<svg class="face" viewBox="0 0 64 72" role="img" aria-label="${n}">
${blot('M4 72Q6 54 24 50L32 54L40 50Q58 54 60 72Z', c, 'opacity=".55"')}${blot('M25 42L24 50L32 54L40 50L39 42Z', '#f5f5f4')}${line('M4 72Q6 54 24 50M40 50Q58 54 60 72', 2.4)}
${back}${blot(HEAD, '#f5f5f4')}${blot('M38 12Q46 18 44 30Q42 41 33 45Q40 32 38 12Z', WASH, 'opacity=".6"')}${line(HEAD)}
${line('M25 27h3M36 27h3', 2.8)}${line(heavy ? 'M22 22L29 23M42 22L35 23' : 'M23 22Q26 20 29 22M35 22Q38 20 41 22', heavy ? 2.8 : 1.6)}
${line('M32 28L30.500 34L33 34.500', 1.5)}${look.beard === 'full' ? '' : line('M28 39Q32 40.500 36 39', 1.8)}
${front}${COLLAR[look.collar] || ''}${['beard', 'glasses', 'mark', 'hat'].map(k => EXTRA[k][look[k]] || '').join('')}</svg>`;
};

/* ---------- a closer look ---------- */
let near = null;
const closer = img => {
  if (!near) {
    near = document.createElement('dialog');
    near.id = 'likeness';
    near.innerHTML = '<img alt=""><h3></h3><p></p><button class="go">Close</button>';
    near.setAttribute('aria-label', 'Portrait');
    // a press anywhere puts it away, and Escape closes nothing but this
    near.onclick = () => near.close();
    near.onkeydown = e => e.stopPropagation();
    document.body.append(near);
  }
  const [big, name, work] = near.children;
  big.src = img.getAttribute('src');
  big.className = img.classList.contains('foe') ? 'foe' : '';
  name.textContent = img.alt;
  work.textContent = img.dataset.work ?? '';
  near.showModal();
};
// on a tile the first press picks the pilot, and one on the face of whoever is picked looks closer
const wanted = e => {
  const img = e.target.closest?.('img.face');
  return img && (!img.matches('.nolook') || img.closest('[aria-pressed="true"]')) ? img : null;
};
document.addEventListener(
  'click',
  e => {
    const img = wanted(e);
    if (!img) return;
    e.stopPropagation();
    closer(img);
  },
  true,
);
document.addEventListener(
  'keydown',
  e => {
    if (!['Enter', 'Space'].includes(e.code) || !e.target.matches?.('img.face')) return;
    e.preventDefault();
    e.stopPropagation();
    closer(e.target);
  },
  true,
);

export { face };
