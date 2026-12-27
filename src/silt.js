// Silt and foam on the water: a small picture of what mechs, ships and explosions have stirred up, which the sea in
// ink.js is painted with. It repeats every SILT.n * SILT.cell metres, and settles long before anybody gets that far.
import * as T from 'three';
import { SILT } from './balance.js';

const { n: N, cell } = SILT,
  // for each square: silt, then foam, from 0 to 1
  now = new Float32Array(N * N * 2),
  bytes = new Uint8Array(N * N * 2),
  siltT = new T.DataTexture(bytes, N, N, T.RGFormat);
siltT.wrapS = siltT.wrapT = T.RepeatWrapping;
siltT.magFilter = siltT.minFilter = T.LinearFilter;
siltT.needsUpdate = true;

let awake = 0,
  wait = 0;
const at = (i, j) => ((j & (N - 1)) * N + (i & (N - 1))) * 2;
// a cloud at x, z, `r` metres wide each way
const stir = (x, z, r, silt, foam = 0) => {
  const a = x / cell - 0.5,
    b = z / cell - 0.5,
    k = r / cell;
  for (let j = Math.floor(b - k); j <= b + k + 1; j++)
    for (let i = Math.floor(a - k); i <= a + k + 1; i++) {
      const f = 1 - ((i - a) ** 2 + (j - b) ** 2) / (k * k);
      if (f <= 0) continue;
      const q = at(i, j);
      now[q] = Math.min(1, now[q] + silt * f);
      now[q + 1] = Math.min(1, now[q + 1] + foam * f);
    }
  awake = SILT.sleep;
};
// how muddy the water is there, from 0 to 1
const murk = (x, z) => now[at(Math.floor(x / cell), Math.floor(z / cell))];
const siltStep = dt => {
  if (awake <= 0 || (wait += dt) < SILT.every) return;
  const keep = Math.exp(-wait / SILT.settle),
    gone = Math.exp(-wait / SILT.foam),
    drift = Math.min(0.2, SILT.spread * wait);
  awake -= wait;
  wait = 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const q = (j * N + i) * 2,
        l = at(i - 1, j),
        r = at(i + 1, j),
        u = at(i, j - 1),
        d = at(i, j + 1);
      // spreads into the squares beside it, and sinks
      const s = now[q] + (now[l] + now[r] + now[u] + now[d] - now[q] * 4) * drift;
      now[q] = s < 0.004 ? 0 : s * keep;
      now[q + 1] *= gone;
      bytes[q] = now[q] * 255;
      bytes[q + 1] = now[q + 1] * 255;
    }
  siltT.needsUpdate = true;
};
const clearSilt = () => {
  now.fill(0);
  bytes.fill(0);
  awake = 0;
  siltT.needsUpdate = true;
};

export { clearSilt, murk, siltStep, siltT, stir };
