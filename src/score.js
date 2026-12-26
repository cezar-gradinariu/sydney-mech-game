// The pieces of music. One is picked at random, and another takes over as the fight goes on.
// Every row is [calm, near the enemy, in the thick of it]. A character is one step; a full stop is a rest.

// drums: X loud, x medium, o soft. mid: x low, o high. shime: s taps. arp: a letter for each note of the scale, from a.
const PIECES = [
  {
    name: 'Ink and tide',
    steps: 16,
    bpm: [78, 98, 116],
    scale: ['D3', 'Eb3', 'G3', 'A3', 'Bb3', 'D4', 'Eb4', 'G4', 'A4', 'Bb4', 'D5', 'Eb5', 'G5'],
    drone: ['D2', 'A2'],
    tense: ['D2', 'Eb3'],
    drums: [
      ['X...............', '................'],
      ['X.....x.X...x...', 'X..x..x.X...x.xx'],
      ['X.xxX.x.X.xxX.xX', 'X.x.X.xxXxX.XxXx'],
    ],
    mid: ['', '....o..x....o.xo', 'x.xo.xx.xo.xx.xo'],
    shime: ['', 's...s...s...s.s.', 's.sss.sss.sss.ss'],
    koto: [0.16, 0.34, 0.42],
    flute: [0.95, 0.55, 0.4],
  },
  {
    // brighter, and quick on its feet
    name: 'Regatta',
    steps: 16,
    bpm: [96, 118, 138],
    scale: ['D3', 'E3', 'G3', 'A3', 'B3', 'D4', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5'],
    drone: ['G2', 'D3'],
    tense: ['E2', 'B2'],
    drums: [
      ['o.......o.......', 'o.......o...o...'],
      ['X..x..x.X..x..x.', 'X..x..x.X.x.x.x.'],
      ['X..xX.x.X..xX.xx', 'X.xxX.xxX.xxXxXx'],
    ],
    mid: ['', '..o...o...o...oo', 'x.ox.ox.x.ox.oxo'],
    shime: ['....s.......s...', 's.s.s.s.s.s.s.s.', 'ssssssssssssssss'],
    arp: ['f...h...i...h...', 'f.h.i.h.k.i.h.f.', 'f.h.i.k.i.h.i.h.'],
    koto: [0.08, 0.12, 0.18],
    flute: [0.6, 0.5, 0.3],
  },
  {
    // twelve steps to the bar, so it sways
    name: 'Night ferry',
    steps: 12,
    bpm: [60, 80, 100],
    scale: ['C3', 'D3', 'Eb3', 'G3', 'Ab3', 'C4', 'D4', 'Eb4', 'G4', 'Ab4', 'C5', 'D5', 'Eb5'],
    drone: ['C2', 'G2'],
    tense: ['C2', 'Ab2'],
    drums: [
      ['X...........', '......o.....'],
      ['X..x..X..x..', 'X..x..X.xx.x'],
      ['X.xX.xX.xX.x', 'X.xX.xXxxXxX'],
    ],
    mid: ['', '..o..o..o..o', 'xoxxoxxoxxoo'],
    shime: ['', 's..s..s..s..', 's.ss.ss.ss.s'],
    arp: ['a..d..f..d..', 'a.d.f.h.f.d.', 'f.h.i.h.f.d.'],
    koto: [0.1, 0.16, 0.24],
    flute: [0.9, 0.6, 0.4],
  },
  {
    // dark and bare: drums and breath, hardly any tune
    name: 'Low cloud',
    steps: 16,
    bpm: [66, 88, 124],
    scale: ['E3', 'F3', 'A3', 'Bb3', 'D4', 'E4', 'F4', 'A4', 'Bb4', 'D5', 'E5', 'F5', 'A5'],
    drone: ['E2', 'Bb2'],
    tense: ['E2', 'F3'],
    drums: [
      ['X..x............', '................'],
      ['X..x....X..x....', 'X..x....X..xx.x.'],
      ['XxxxX.x.XxxxX.x.', 'XxxxXxxxXxxxXXXX'],
    ],
    mid: ['..........o.....', '......o.......oo', '..xo..xo..xo.xxo'],
    shime: ['', '..s...s...s...s.', '.ss..ss..ss.s.ss'],
    koto: [0.06, 0.1, 0.16],
    flute: [1, 0.8, 0.5],
  },
  {
    name: 'Lantern market',
    steps: 16,
    bpm: [84, 106, 126],
    scale: ['A2', 'C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5'],
    drone: ['A2', 'E3'],
    tense: ['A2', 'C3'],
    drums: [
      ['X.......x.......', 'X.......x.x.....'],
      ['X...x..xX...x...', 'X...x..xX.x.x.xx'],
      ['X.x.X.xxX.x.X.xx', 'XxX.XxX.XxX.XXxx'],
    ],
    mid: ['....o.......o...', 'o..o..o.o..o..o.', 'o.xo.xo.o.xo.xoo'],
    shime: ['s.......s.......', 's..ss..ss..ss..s', 's.sss.sss.ssssss'],
    arp: ['f.....i.....h...', 'f..i..h.f..i..j.', 'k.i.h.i.k.i.j.h.'],
    koto: [0.12, 0.2, 0.26],
    flute: [0.7, 0.4, 0.3],
  },
];
// a piece plays for this many bars before another takes over. A new wave changes it sooner
const BARS = 40;

export { BARS, PIECES };
