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
  <g class="shore" filter="url(#${name}-wet)"><path d="${LAND}"/><path d="${ISLE}"/></g>
  <g clip-path="url(#${name}-land)"><rect width="${W}" height="${H}" class="earth"/>
    <g filter="url(#${name}-cut)">${held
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
        `<circle cx="${r(x)}" cy="${r(y)}" r="4.5" class="town"/>${land ? `<circle cx="${r(x)}" cy="${r(y)}" r="26" class="near" data-place="${p}"/>` : ''}`,
    )
    .join('')}
  <g transform="translate(${r(sx)} ${r(sy)})" class="ship">${SHIP}</g>
  ${days ? `<text class="far" x="${r(sx)}" y="${r(sy - 13)}">${days}</text>` : ''}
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
};
const holder = place => ATLAS.holds[place],
  key = () =>
    `<ul class="key">${Object.entries(STORY.factions)
      .map(([f, q]) => `<li><i class="of-${f}"></i>${q.s}</li>`)
      .join('')}</ul>`;

export { ground, holder, key, spot, untangle, where };
