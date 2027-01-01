// The map of the country: the coast, where the airship is, and the way to the place you are looking at. The campaign's
// Work page colours it by whose land it is, the instant fight by what the land is like. The numbers are ATLAS in balance.js.
import { ATLAS, PLACE } from './balance.js';
import { STORY } from './paper.js';
import { clamp } from './core.js';

const [W, H] = ATLAS.size,
  on = ([lon, lat]) => [(lon - ATLAS.west) * ATLAS.x, (lat - ATLAS.north) * ATLAS.y],
  r = n => Math.round(n * 10) / 10;
// round the corners of a coast, from the middle of each side to the middle of the next
const coast = pts => {
  const l = pts.map(on),
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    [x, y] = mid(l.at(-1), l[0]);
  return `M${r(x)} ${r(y)}${l
    .map((p, i) => {
      const m = mid(p, l[(i + 1) % l.length]);
      return `Q${r(p[0])} ${r(p[1])} ${r(m[0])} ${r(m[1])}`;
    })
    .join('')}Z`;
};
const LAND = coast(ATLAS.land),
  ISLE = coast(ATLAS.isle);
// a small airship
const SHIP =
  '<path d="M-17 0C-15-7 9-9 17-1 9 7-15 7-17 0z" class="bag"/><path d="M13-3l7-6v16l-7-6zM-7 6h9v4h-9z" class="cab"/>';
// where a place is, and where its name goes. Those the campaign never goes to are kept apart
const where = p => ATLAS.at[p] ?? ATLAS.apart[p]?.at,
  side = p => ATLAS.side[p] ?? ATLAS.apart[p]?.side ?? [1, 0];
const size = p => (p === 'outback' ? 118 : p === 'reef' ? 96 : p === 'mountains' ? 44 : 66);
// the same lands with no overlap: each stretch of a faction's land is one shape, the widest first, with a rim of its colour
const lands = (name, to) => {
  const parts = [];
  for (const [p, f] of Object.entries(ATLAS.holds)) {
    const c = [p, ...on(where(p))],
      near = parts.filter(
        q => q.f === f && q.l.some(([o, x, y]) => Math.hypot(x - c[1], y - c[2]) < size(o) + size(p)),
      );
    for (const q of near) parts.splice(parts.indexOf(q), 1);
    parts.push({ f, l: [c, ...near.flatMap(q => q.l)] });
  }
  const sum = q => q.l.reduce((n, [p]) => n + size(p) ** 2, 0),
    ring = (l, c, less) =>
      l.map(([p, x, y]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${size(p) - less}" class="${c}"/>`).join('');
  return `<g class="lands" filter="url(#${name}-cut)">${parts
    .sort((a, b) => sum(b) - sum(a))
    .map(
      ({ f, l }) =>
        `<g class="of-${f}${f === ATLAS.holds[to] ? ' lit' : ''}">${ring(l, 'gap', -3)}${ring(l, 'rim', 0)}${ring(l, 'in', 11)}</g>`,
    )
    .join('')}</g>`;
};
// the country as it looks from above. [lon, lat, half width, half height, colour, turn]
const SOIL = [
  [133, 15.5, 11, 3.6, '#b3a35c'],
  [131, 25, 12.5, 6.6, '#cf7e48'],
  [130, 25, 9, 4.8, '#c0613a'],
  [132, 24.6, 4.5, 2.2, '#a94a2e'],
  [119, 22.6, 4.6, 2.3, '#b9573a', -12],
  [139.5, 27, 3.6, 3.4, '#c8713f'],
  [127, 30.5, 6, 1.6, '#cfa163'],
  [132.8, 12.9, 4.6, 1.5, '#6c9450'],
  [126, 15.6, 2.6, 1.6, '#93974f', 30],
  [143, 13.6, 2.4, 4.8, '#5f8c4a'],
  [117.5, 31.8, 3.4, 2.6, '#c2b162', 20],
  [116.4, 33.6, 2.6, 1.9, '#64904c', 20],
  [138.6, 34.6, 2, 1.8, '#a3a457'],
  [145.5, 36.2, 6, 1.8, '#a5a556'],
  [145, 38, 5.5, 1.3, '#5d8c4a'],
  [146.6, 42, 3.4, 2.8, '#4a7d46'],
];
// down the east coast: [lon, lat]
const RANGE = [
  [145, 16],
  [146.4, 19.5],
  [149.5, 22.3],
  [152, 25.5],
  [152.6, 29],
  [151.2, 33],
  [149.4, 36.8],
  [146.5, 38.3],
];
// shallow seas, in the same way
const SHOALS = [
  [136, 11, 9, 3.4, '#58b4bd'],
  [139.3, 14.6, 4, 3.6, '#6cc4c4'],
  [125, 13.6, 5.5, 2.6, '#4fabb8', 30],
  [117.5, 19.4, 4.6, 1.8, '#4fabb8', -20],
  [130.5, 33.2, 6, 1.5, '#3f97b0'],
  [145.6, 39.9, 3.6, 1.3, '#4ba3b4'],
  [150, 20, 2.6, 6, '#5cbcc2', -38],
];
const REEF = [
  [143.9, 11.5],
  [145, 13.6],
  [146.4, 15.6],
  [147.2, 17.4],
  [149.2, 18.9],
  [151.4, 20.6],
  [153, 22.6],
];
const blobs = l =>
    l
      .map(([lon, lat, w, h, c, turn = 0]) => {
        const [x, y] = on([lon, lat]);
        return `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(w * ATLAS.x)}" ry="${r(h * ATLAS.y)}" fill="${c}" transform="rotate(${turn} ${r(x)} ${r(y)})"/>`;
      })
      .join(''),
  line = l => 'M' + l.map(p => on(p).map(r).join(' ')).join('L');
const view = (name, to) => {
  const parts = [];
  for (const [p, f] of Object.entries(ATLAS.holds)) {
    const c = [p, ...on(where(p))],
      near = parts.filter(
        q => q.f === f && q.l.some(([o, x, y]) => Math.hypot(x - c[1], y - c[2]) < size(o) + size(p)),
      );
    for (const q of near) parts.splice(parts.indexOf(q), 1);
    parts.push({ f, l: [c, ...near.flatMap(q => q.l)] });
  }
  const sum = q => q.l.reduce((n, [p]) => n + size(p) ** 2, 0),
    rings = l => l.map(([p, x, y]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${size(p)}"/>`).join(''),
    both = `<path d="${LAND}"/><path d="${ISLE}"/>`,
    big = 'x="-900" y="-400" width="2600" height="1700"',
    area = `filterUnits="userSpaceOnUse" ${big}`;
  parts.sort((a, b) => sum(b) - sum(a));
  return `<defs>
    <linearGradient id="${name}-deep" gradientUnits="userSpaceOnUse" x1="500" y1="-100" x2="200" y2="700"><stop offset="0" stop-color="#2583a3"/><stop offset=".5" stop-color="#1b668c"/><stop offset="1" stop-color="#15476b"/></linearGradient>
    <filter id="${name}-b1" ${area}><feGaussianBlur stdDeviation="26"/></filter>
    <filter id="${name}-b2" ${area}><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="${name}-b3" ${area}><feGaussianBlur stdDeviation="2.5"/></filter>
    <filter id="${name}-soil" ${area}><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="${name}-rough" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceGraphic" stdDeviation="8" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed="6" result="n"/><feDisplacementMap in="s" in2="n" scale="62" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="${name}-hills" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .024" numOctaves="4" seed="12"/><feDiffuseLighting surfaceScale="5" lighting-color="#fff"><feDistantLight azimuth="225" elevation="48"/></feDiffuseLighting></filter>
    <filter id="${name}-edge" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="erode" radius="1.5" result="e"/><feComposite in="SourceGraphic" in2="e" operator="out"/></filter>
    ${parts
      .map(
        (q, i) =>
          `<mask id="${name}-m${i}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="900" height="800"><rect x="-100" y="-100" width="900" height="800" fill="#fff"/><g fill="#000">${parts
            .slice(i + 1)
            .map(o => rings(o.l))
            .join('')}</g></mask>`,
      )
      .join('')}
  </defs>
  <g class="view">
    <rect x="-2500" y="-1200" width="6000" height="4000" fill="url(#${name}-deep)"/>
    <g class="shallow" fill="none" stroke-linejoin="round"><g filter="url(#${name}-b1)"><g stroke="#2c88a8" stroke-width="130">${both}</g>${blobs(SHOALS)}</g>
    <g filter="url(#${name}-b2)" stroke="#50aebb" stroke-width="32">${both}</g>
    <path d="${line(REEF)}" filter="url(#${name}-wet)" stroke="#a5e0d6" stroke-width="5" stroke-dasharray="7 9 3 8" stroke-linecap="round" opacity=".75"/>
    <g filter="url(#${name}-b3)" stroke="#93d0cb" stroke-width="8" opacity=".8">${both}</g></g>
    <g class="soils" clip-path="url(#${name}-land)"><rect width="${W}" height="${H}" fill="#d3ae6c"/>
      <g filter="url(#${name}-rough)">${blobs(SOIL.slice(0, 7))}<path d="${line(RANGE)}" fill="none" stroke="#b0a65a" stroke-width="104" stroke-linejoin="round"/><path d="${line(RANGE)}" fill="none" stroke="#5f8f4b" stroke-width="50" stroke-linejoin="round"/>${blobs(SOIL.slice(7))}</g>
      <rect width="${W}" height="${H}" filter="url(#${name}-hills)" class="hills"/>
      <g filter="url(#${name}-cut)">${parts.map(({ f, l }, i) => `<g mask="url(#${name}-m${i})"><g class="of-${f} border${f === ATLAS.holds[to] ? ' lit' : ''}" filter="url(#${name}-edge)">${rings(l)}</g></g>`).join('')}</g>
    </g>
  </g>`;
};
// `at`: where the airship is. to, days: the job you look at. land: a colour for every place, instead of whose it is.
// name: something of its own for each map on the page, because they borrow their drawings from each other otherwise
const ground = ({ at, to, days, land, name = 'work' }) => {
  const held = land ? Object.keys(land).map(p => [p]) : Object.entries(ATLAS.holds),
    [ax, ay] = on(where(at) ?? ATLAS.at.sydney),
    // beside the town, away from its pins
    [sx, sy] = [ax - side(at)[0] * 27, ay - 15],
    goal = to && to !== at && where(to) ? on(where(to)) : null,
    // bowed a little, as a flight is drawn
    bend = goal && [(ax + goal[0]) / 2 + (goal[1] - ay) * 0.18, (ay + goal[1]) / 2 - (goal[0] - ax) * 0.18];
  return `<svg class="atlas" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of Australia. The airship is at ${PLACE[at]?.n ?? 'home'}">
  <defs>
    <clipPath id="${name}-land"><path d="${LAND}"/><path d="${ISLE}"/></clipPath>
    <filter id="${name}-cut" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="46"/></filter>
    <filter id="${name}-wet" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
  </defs>
  ${view(name, land ? '' : (to ?? at))}
  <g class="waves" filter="url(#${name}-wet)">${[46, 43, 31, 28.4, 17, 14.8].map((w, i) => `<g class="${i % 2 ? 'off' : 'on'}" stroke-width="${w}"><path d="${LAND}"/><path d="${ISLE}"/></g>`).join('')}</g>
  <g class="shore" filter="url(#${name}-wet)"><path d="${LAND}"/><path d="${ISLE}"/></g>
  <g clip-path="url(#${name}-land)"><rect width="${W}" height="${H}" class="earth"/>
    ${land ? '' : lands(name, to ?? at)}<g class="wash" filter="url(#${name}-cut)">${held
      .map(([p, f]) => {
        const [x, y] = on(where(p));
        return `<circle cx="${r(x)}" cy="${r(y)}" r="${p === 'outback' ? 118 : p === 'reef' ? 96 : 66}" ${f ? `class="of-${f}"` : `class="soil" style="fill:${land[p]}"`}/>`;
      })
      .join('')}</g></g>
  <g class="coast" filter="url(#${name}-wet)"><path d="${LAND}"/><path d="${ISLE}"/></g>
  ${goal ? `<path class="way" d="M${r(ax)} ${r(ay)}Q${r(bend[0])} ${r(bend[1])} ${r(goal[0])} ${r(goal[1])}"/>` : ''}
  ${(land ? Object.keys(land) : Object.keys(ATLAS.at))
    .map(p => [p, ...on(where(p))])
    .map(
      ([p, x, y]) =>
        `<circle cx="${r(x)}" cy="${r(y)}" r="4.5" class="town${land ? '' : ` of-${ATLAS.holds[p]}`}"/>${land ? `<circle cx="${r(x)}" cy="${r(y)}" r="26" class="near" data-place="${p}"/>` : ''}`,
    )
    .join('')}
  <g transform="translate(${r(sx)} ${r(sy)})" class="ship">${SHIP}</g>
  ${days && goal ? `<text class="far" x="${r(sx)}" y="${r(sy - 13)}">${days}</text>` : ''}
</svg>`;
};
// where the jobs of a place go, in hundredths of the map, which way they spread, and whether they pile up from there
const spot = place => {
  const [x, y] = on(where(place)),
    [way, down, up] = side(place);
  return { left: r(((x + way * 13) / W) * 100), top: r(((y + down) / H) * 100), way, up };
};
// jobs in places next to each other would cover each other's pins, so they push each other aside until nobody does
const untangle = el => {
  const map = el?.getBoundingClientRect();
  if (!map?.width) return;
  const l = [...el.querySelectorAll('.spot')].map(e => {
    e.style.translate = '';
    const { left, top, width, height } = e.getBoundingClientRect();
    return {
      e,
      x: left,
      y: top,
      w: width,
      h: height,
      x0: left,
      y0: top,
      busy: !!e.querySelector('button')?.offsetWidth,
    };
  });
  for (let n = 0, hit = true; hit && n < 80; n++) {
    hit = false;
    l.forEach((a, i) => {
      for (const b of l.slice(i + 1)) {
        const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 3,
          y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + 3;
        // names alone may touch, unless they can be pressed
        if (x <= 0 || y <= 0 || !(a.busy || b.busy)) continue;
        hit = true;
        // the shorter way, half each
        const k = x < y ? 'x' : 'y',
          s = (k === 'x' ? a.x + a.w / 2 < b.x + b.w / 2 : a.y + a.h / 2 < b.y + b.h / 2) ? -1 : 1,
          d = (Math.min(x, y) / 2 + 0.5) * s;
        a[k] += d;
        b[k] -= d;
      }
      a.x = clamp(a.x, map.left, Math.max(map.left, map.right - a.w));
      a.y = clamp(a.y, map.top, Math.max(map.top, map.bottom - a.h));
    });
  }
  for (const { e, x, y, x0, y0 } of l)
    if (x !== x0 || y !== y0) e.style.translate = `${x - x0}px ${y - y0}px`;
  // the days it takes stand by the airship, or else along the way, wherever no pin covers them
  const far = el.querySelector('.far'),
    way = el.querySelector('.way');
  if (!far || !way) return;
  const at = (far.dataset.at ??= `${far.getAttribute('x')} ${far.getAttribute('y')}`).split(' '),
    put = ([x, y]) => (far.setAttribute('x', x), far.setAttribute('y', y)),
    along = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].map(t => {
      const { x, y } = way.getPointAtLength(way.getTotalLength() * t);
      return [x, y - 9];
    }),
    clear = () => {
      const q = far.getBoundingClientRect();
      return !l.some(b => b.x < q.right && b.x + b.w > q.left && b.y < q.bottom && b.y + b.h > q.top);
    };
  if (![at, ...along].some(q => (put(q), clear()))) put(at);
};
const holder = place => ATLAS.holds[place],
  key = () =>
    `<ul class="key">${Object.entries(STORY.factions)
      .map(([f, q]) => `<li><i class="of-${f}"></i>${q.s}</li>`)
      .join('')}</ul>`;

// the same sea behind the other pages, with only a ghost of the country in it
const ghost = () => {
  const o = document.createElement('div');
  o.id = 'haze';
  o.ariaHidden = true;
  o.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs><clipPath id="ghost-land"><path d="${LAND}"/><path d="${ISLE}"/></clipPath><filter id="ghost-wet"><feGaussianBlur stdDeviation="1"/></filter><filter id="ghost-cut"><feGaussianBlur stdDeviation="1"/></filter></defs>${view('ghost')}<g class="coast"><path d="${LAND}"/><path d="${ISLE}"/></g></svg>`;
  return o;
};
export { ghost, ground, holder, key, spot, untangle, where };
