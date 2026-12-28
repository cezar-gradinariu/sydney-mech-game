// The map of the country on the Work page: the coast, whose land it is, where the airship is, and the way to the job you
// are looking at. The numbers are ATLAS in balance.js.
import { ATLAS, PLACE } from './balance.js';
import { STORY } from './tide.js';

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
// `at`: where the airship is. to, days: the job you look at. small: for a phone, with no pins on it
const ground = ({ at, to, days }) => {
  const held = Object.entries(ATLAS.holds),
    [ax, ay] = on(ATLAS.at[at] ?? ATLAS.at.sydney),
    // beside the town, away from its pins
    [sx, sy] = [ax - (ATLAS.side[at]?.[0] ?? 1) * 27, ay - 15],
    goal = to && to !== at && ATLAS.at[to] ? on(ATLAS.at[to]) : null,
    // bowed a little, as a flight is drawn
    bend = goal && [(ax + goal[0]) / 2 + (goal[1] - ay) * 0.18, (ay + goal[1]) / 2 - (goal[0] - ax) * 0.18];
  return `<svg class="atlas" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of Australia. The airship is at ${PLACE[at]?.n ?? 'home'}">
  <defs>
    <clipPath id="land"><path d="${LAND}"/><path d="${ISLE}"/></clipPath>
    <filter id="cut" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="46"/></filter>
    <filter id="wet" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
  </defs>
  <g class="shore" filter="url(#wet)"><path d="${LAND}"/><path d="${ISLE}"/></g>
  <g clip-path="url(#land)"><rect width="${W}" height="${H}" class="earth"/>
    <g filter="url(#cut)">${held
      .map(([p, f]) => {
        const [x, y] = on(ATLAS.at[p]);
        return `<circle cx="${r(x)}" cy="${r(y)}" r="${p === 'outback' ? 118 : p === 'reef' ? 96 : 66}" class="of-${f}"/>`;
      })
      .join('')}</g></g>
  <g class="coast" filter="url(#wet)"><path d="${LAND}"/><path d="${ISLE}"/></g>
  ${goal ? `<path class="way" d="M${r(ax)} ${r(ay)}Q${r(bend[0])} ${r(bend[1])} ${r(goal[0])} ${r(goal[1])}"/>` : ''}
  ${Object.values(ATLAS.at)
    .map(on)
    .map(([x, y]) => `<circle cx="${r(x)}" cy="${r(y)}" r="4.5" class="town"/>`)
    .join('')}
  <g transform="translate(${r(sx)} ${r(sy)})" class="ship">${SHIP}</g>
  ${days ? `<text class="far" x="${r(sx)}" y="${r(sy - 13)}">${days}</text>` : ''}
</svg>`;
};
// where the jobs of a place go, in hundredths of the map, which way they spread, and whether they pile up from there
const spot = place => {
  const [x, y] = on(ATLAS.at[place]),
    [way, down, up] = ATLAS.side[place];
  return { left: r(((x + way * 13) / W) * 100), top: r(((y + down) / H) * 100), way, up };
};
const holder = place => ATLAS.holds[place],
  key = () =>
    `<ul class="key">${Object.entries(STORY.factions)
      .map(([f, q]) => `<li><i class="of-${f}"></i>${q.s}</li>`)
      .join('')}</ul>`;

export { ground, holder, key, spot };
