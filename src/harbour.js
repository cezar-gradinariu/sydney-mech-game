// What every campaign on this harbour has: odd jobs, the first lesson, pilots, what Sunny, Wren and Priya offer, the five
// factions, and headquarters. The story itself is in paper.js, which hands all of this on.

// Odd jobs. One of those with `here` is always on offer, where you are and never hard, so nobody is ever stuck. The
// rest take turns, and those nobody has seen for longest come first.
//   weather  always then. bare: no repairs between waves
//   from     the first act it turns up in. in: the only places for it. wild: anywhere but the city. time: always then
//   known    rivals you have met may turn up
//   waves    lines of enemies for each act, or `with`, for each act, for a mission of another kind
// tons: the most that can go, in tonnes all told, if that is less than the airship carries, and why
const JOBS = [
  {
    id: 'watch',
    by: 'port',
    n: 'Night watchman',
    pay: 110,
    days: 1,
    brief:
      'Walk up and down in front of somebody’s sheds. The sort of raiders who come are the sort who run out of petrol.',
    waves: {
      1: [['magpie'], ['dingo', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
      ],
      3: [
        ['goanna', 'magpie'],
        ['goanna', 'dingo'],
      ],
    },
    here: 1,
  },
  {
    id: 'bounty',
    by: 'port',
    // rivals you have met may turn up
    known: 1,
    n: 'Bounty on raiders',
    pay: 230,
    days: 2,
    brief: 'A pack of raiders has a price on it. They know, and have asked some friends round.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
        ['goanna', 'dingo', 'magpie'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'dingo', 'magpie'],
        ['koala', 'goanna'],
      ],
      3: [
        ['goanna', 'goanna'],
        ['koala', 'kookaburra', 'dingo'],
        ['cassowary', 'goanna', 'dingo'],
      ],
    },
  },
  {
    id: 'trucking',
    by: 'rust',
    // not in the first act, nor in the city
    from: 2,
    wild: 1,
    n: 'Repossession',
    pay: 260,
    days: 3,
    kind: 'trucks',
    brief:
      'Five trucks, not paid for since March. The owner would like them back, and isn’t fussy about how many pieces.',
    with: {
      2: { escort: ['dingo', 'magpie'], more: ['goanna', 'dingo'] },
      3: { escort: ['goanna', 'dingo', 'magpie'], more: ['koala', 'dingo'] },
    },
  },
  {
    id: 'fence',
    by: 'port',
    wild: 1,
    n: 'Somebody else’s fence',
    pay: 240,
    days: 3,
    kind: 'town',
    brief:
      'A town has clubbed together for one night’s peace. They counted the money out in coins, and then counted it again.',
    with: {
      1: { waves: [[{ f: ['dingo', 'magpie'] }], [{ f: ['goanna', 'magpie'] }]] },
      2: { waves: [[{ f: ['goanna', 'dingo'] }], [{ f: ['kookaburra', 'dingo', 'magpie'] }]] },
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['koala', 'goanna', 'dingo'] }]] },
    },
  },
  {
    id: 'lost',
    by: 'mine',
    wild: 1,
    n: 'Overdue',
    pay: 210,
    days: 2,
    kind: 'search',
    brief:
      'A surveyor walked off into the scrub with the only copy of the map. His wife would like him back. The map is extra.',
    with: {
      1: { groups: [['magpie'], ['dingo', 'magpie'], ['goanna', 'dingo']] },
      2: {
        groups: [
          ['dingo', 'magpie'],
          ['goanna', 'dingo'],
          ['kookaburra', 'goanna'],
        ],
      },
      3: {
        groups: [
          ['goanna', 'magpie'],
          ['koala', 'dingo'],
          ['cassowary', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'ferry',
    by: 'port',
    in: ['sydney'],
    n: 'The late ferry',
    pay: 200,
    tons: [140, 'The old wharf won’t stand more.'],
    days: 2,
    kind: 'ferries',
    brief:
      'Four boats, one tide, and somebody on the north shore who doesn’t care for boats. Paid again for each one that gets there.',
    with: {
      1: { groups: [['magpie'], ['dingo', 'magpie'], ['goanna'], ['goanna', 'dingo']] },
      2: {
        groups: [
          ['dingo', 'magpie'],
          ['goanna', 'magpie'],
          ['kookaburra', 'dingo'],
          ['koala', 'magpie'],
        ],
      },
      3: {
        groups: [
          ['goanna', 'dingo'],
          ['kookaburra', 'dingo'],
          ['koala', 'magpie'],
          ['cassowary', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'hill',
    by: 'port',
    n: 'Somebody on the hill',
    pay: 190,
    days: 2,
    brief:
      'They sit a long way off and shoot the tops off chimneys. The council has written to them twice. Go and be the third letter.',
    waves: {
      1: [['kookaburra'], ['kookaburra', 'magpie']],
      2: [
        ['kookaburra', 'magpie'],
        ['kookaburra', 'kookaburra'],
      ],
      3: [
        ['kookaburra', 'kookaburra'],
        ['kookaburra', 'kookaburra', 'koala'],
      ],
    },
  },
  {
    id: 'pests',
    by: 'rust',
    n: 'Pest control',
    pay: 170,
    tons: [120, 'The ground is full of their holes.'],
    days: 1,
    brief: 'Small, quick, and into everything. There were four on Monday. The client has stopped counting.',
    waves: {
      1: [
        ['magpie', 'magpie'],
        ['magpie', 'dingo', 'magpie'],
      ],
      2: [
        ['magpie', 'dingo', 'magpie'],
        ['dingo', 'dingo', 'magpie'],
      ],
      3: [
        ['magpie', 'dingo', 'magpie', 'magpie'],
        ['dingo', 'dingo', 'dingo', 'magpie'],
      ],
    },
  },
  {
    id: 'static',
    by: 'mine',
    from: 2,
    n: 'Nothing on the radio',
    pay: 260,
    days: 2,
    brief:
      'Every radio for ten miles plays the same crackle. Most people have asked for it to stop. One man has asked who it’s by.',
    waves: {
      2: [
        ['redback', 'dingo'],
        ['redback', 'goanna', 'magpie'],
      ],
      3: [
        ['redback', 'goanna', 'dingo'],
        ['redback', 'kookaburra', 'dingo'],
        ['redback', 'cassowary'],
      ],
    },
  },
  {
    id: 'hornets',
    by: 'mine',
    from: 2,
    n: 'Not his bees',
    pay: 270,
    days: 2,
    brief:
      'A beekeeper says they aren’t his. They hang over the pub, the tip and his washing, and go home about teatime. He’d like to know who’s looking.',
    waves: {
      2: [['redback'], ['redback', 'dingo', 'magpie']],
      3: [
        ['redback', 'dingo'],
        ['redback', 'redback'],
        ['redback', 'koala', 'dingo'],
      ],
    },
  },
  {
    id: 'peeping',
    by: 'mine',
    from: 2,
    wild: 1,
    n: 'Something over the fence',
    pay: 250,
    days: 3,
    kind: 'town',
    brief:
      'Something with four propellers hangs over the town every evening and looks in at the windows. The town has started to dress for it.',
    with: {
      2: { waves: [[{ f: ['redback', 'magpie'] }], [{ f: ['redback', 'goanna', 'dingo'] }]] },
      3: { waves: [[{ f: ['redback', 'dingo', 'dingo'] }], [{ f: ['redback', 'koala', 'dingo'] }]] },
    },
  },
  {
    id: 'big',
    by: 'rust',
    from: 2,
    n: 'One big one',
    pay: 270,
    days: 2,
    brief:
      'Only one of them, says the client. He says it quickly, and looks at his boots, and asks to be paid back if you die.',
    waves: { 2: [['cassowary']], 3: [['cassowary', 'cassowary']] },
  },
  {
    id: 'toll',
    by: 'port',
    from: 2,
    in: ['sydney'],
    n: 'Toll collectors',
    pay: 270,
    days: 2,
    kind: 'bridge',
    brief: 'Somebody means to charge for crossing the Harbour Bridge, or else for there not being one.',
    with: {
      2: {
        waves: [
          [{ f: ['dingo', 'magpie'] }],
          [{ f: ['goanna', 'dingo'] }],
          [{ f: ['kookaburra', 'goanna'] }],
        ],
      },
      3: {
        waves: [[{ f: ['goanna', 'dingo'] }], [{ f: ['koala', 'dingo'] }], [{ f: ['cassowary', 'goanna'] }]],
      },
    },
  },
  {
    id: 'eviction',
    by: 'rust',
    from: 2,
    n: 'Eviction notice',
    pay: 330,
    days: 3,
    kind: 'fort',
    brief:
      'Raiders have moved into an old fort and had their post sent on. The owner has a piece of paper. You are the envelope.',
    with: {
      2: { guard: [['dingo'], ['goanna', 'kookaburra']], turrets: 3 },
      3: { guard: [['dingo', 'magpie'], ['goanna', 'kookaburra'], ['koala']], turrets: 4 },
    },
  },
  {
    id: 'dark',
    by: 'rust',
    from: 2,
    n: 'Bad for the moths',
    pay: 240,
    days: 2,
    kind: 'lamps',
    time: 'dark',
    brief:
      'Three great lamps on a hill, and nobody for miles can sleep. The last man who complained was seen very clearly.',
    with: {
      2: { guards: [['dingo'], ['goanna'], ['magpie']], more: [['dingo'], ['goanna'], ['magpie']] },
      3: {
        guards: [['dingo', 'magpie'], ['goanna'], ['dingo']],
        more: [['dingo'], ['goanna', 'magpie'], ['goanna']],
      },
    },
  },
  {
    id: 'homework',
    by: 'mine',
    from: 2,
    wild: 1,
    n: 'Somebody else’s homework',
    pay: 290,
    tons: [150, 'More than that, and they would hear you coming.'],
    days: 3,
    kind: 'plans',
    time: 'dark',
    brief:
      'Raiders write everything down, and keep it on three radio masts. The client would like to read it. The raiders would rather nobody did.',
    with: {
      2: {
        guards: [['dingo'], ['magpie'], ['magpie']],
        rounds: [['magpie'], ['dingo']],
        more: [
          ['dingo', 'magpie'],
          ['goanna', 'magpie'],
        ],
      },
      3: {
        guards: [['goanna'], ['dingo'], ['kookaburra']],
        rounds: [['dingo', 'magpie'], ['dingo']],
        more: [['goanna', 'dingo'], ['koala', 'dingo'], ['goanna']],
      },
    },
  },
  {
    id: 'keeper',
    by: 'port',
    in: ['reef'],
    n: 'The keeper’s complaint',
    pay: 225,
    tons: [130, 'You are put down on sand.'],
    days: 2,
    brief:
      'Somebody keeps shooting at the lighthouse, because the light keeps them awake. The keeper says that is what it is for.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['magpie', 'magpie', 'dingo'],
      ],
      2: [
        ['goanna', 'magpie'],
        ['kookaburra', 'dingo', 'magpie'],
      ],
      3: [
        ['goanna', 'dingo', 'magpie'],
        ['koala', 'goanna'],
        ['cassowary', 'dingo'],
      ],
    },
  },
  {
    id: 'bottle',
    by: 'port',
    from: 2,
    in: ['reef'],
    n: 'Message in a bottle',
    pay: 300,
    tons: [130, 'You are put down on sand.'],
    days: 3,
    kind: 'plans',
    time: 'dark',
    brief:
      'The islands’ post has been read by strangers since June. The islanders would like to read the strangers’. Fair is fair.',
    with: {
      2: {
        rounds: [['dingo'], ['magpie']],
        more: [
          ['dingo', 'dingo'],
          ['goanna', 'magpie'],
        ],
      },
      3: { guards: [['goanna'], ['dingo', 'magpie'], ['dingo']] },
    },
  },
  {
    id: 'recipe',
    by: 'raid',
    wild: 1,
    n: 'The secret recipe',
    pay: 215,
    tons: [110, 'Anything more would wake the whole street.'],
    days: 2,
    kind: 'plans',
    time: 'dark',
    brief:
      'A bakery’s recipe has been stolen, and is being read out over the air, wrongly. Bring back the proper copy, and don’t wake anybody.',
    with: {
      1: {
        guards: [['magpie'], ['magpie']],
        rounds: [['dingo']],
        more: [['magpie'], ['dingo', 'magpie']],
      },
      2: {
        guards: [['dingo'], ['magpie']],
        rounds: [['magpie'], ['magpie']],
        more: [['dingo', 'magpie'], ['goanna']],
      },
      3: { rounds: [['dingo', 'dingo'], ['magpie']] },
    },
  },
  {
    id: 'hare',
    by: 'mine',
    from: 2,
    n: 'The hare',
    pay: 230,
    tons: [110, 'A payroll travels light, and so do you.'],
    days: 2,
    kind: 'retreat',
    brief:
      'A payroll is going north by the back road. You are going south by the front one, with a large box marked PAYROLL.',
    with: {
      2: {
        groups: [
          ['magpie', 'dingo'],
          ['dingo', 'dingo'],
          ['goanna', 'magpie'],
        ],
        ahead: ['dingo'],
      },
      3: {},
    },
  },
  {
    id: 'market',
    by: 'raid',
    here: 1,
    n: 'Market day',
    pay: 115,
    days: 1,
    brief:
      'Forty stalls, one road in, and somebody who thinks a mech counts as a queue. Stand at the end of it and look expensive.',
    waves: {
      1: [['magpie'], ['magpie', 'magpie']],
      2: [
        ['magpie', 'magpie'],
        ['dingo', 'magpie', 'magpie'],
      ],
      3: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie', 'magpie'],
      ],
    },
  },
  {
    id: 'early',
    by: 'mine',
    here: 1,
    n: 'Too early for this',
    pay: 105,
    days: 1,
    brief:
      'They come at dawn, one at a time, because none of them will wait for the others. Bring something hot in a flask.',
    waves: {
      1: [['dingo'], ['magpie'], ['dingo']],
      2: [['dingo'], ['goanna'], ['dingo']],
      3: [['goanna'], ['dingo', 'dingo'], ['goanna']],
    },
  },
  {
    id: 'scrap',
    by: 'rust',
    here: 1,
    n: 'A dispute over scrap',
    pay: 120,
    days: 1,
    brief:
      'Two yards say it’s theirs. One of them has hired somebody. The other one has hired you, and hopes you cost more.',
    waves: {
      1: [['dingo'], ['dingo', 'magpie']],
      2: [['goanna'], ['goanna', 'magpie']],
      3: [['kookaburra'], ['goanna', 'goanna']],
    },
  },
  {
    id: 'fog',
    by: 'port',
    weather: 'fog',
    time: 'day',
    n: 'Lost in the wash',
    pay: 200,
    days: 2,
    brief:
      'Something is moving about in the fog. The harbour pilot says it’s cows. The harbour pilot has moved inland.',
    waves: {
      1: [['dingo'], ['dingo', 'magpie']],
      2: [
        ['dingo', 'dingo'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['dingo', 'dingo', 'magpie'],
        ['goanna', 'goanna'],
      ],
    },
  },
  {
    id: 'wet',
    by: 'mine',
    weather: 'rain',
    time: 'dark',
    n: 'Wet work',
    pay: 215,
    days: 2,
    brief:
      'It will rain, it will be dark, and they will be late. The client is paying by the hour and has asked you to hurry.',
    waves: {
      1: [
        ['magpie', 'magpie'],
        ['dingo', 'magpie'],
      ],
      2: [
        ['goanna', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['koala', 'goanna'],
      ],
    },
  },
  {
    id: 'brothers',
    by: 'raid',
    n: 'Three brothers',
    pay: 240,
    days: 2,
    brief:
      'They fell out over a will. Each has said he will only fight alone. Get to the end of the family and there is a farm in it for somebody.',
    waves: {
      1: [['dingo'], ['dingo'], ['goanna']],
      2: [['goanna'], ['goanna'], ['koala']],
      3: [['goanna', 'magpie'], ['koala'], ['cassowary']],
    },
  },
  {
    id: 'wine',
    by: 'raid',
    wild: 1,
    kind: 'trucks',
    n: 'Somebody else’s wine',
    pay: 225,
    days: 2,
    brief:
      'Five trucks of a very good year, going to people who will put ice in it. The vineyard would sooner see it spilt.',
    with: {
      1: { escort: ['magpie', 'dingo'], more: ['dingo'] },
      2: { escort: ['dingo', 'dingo', 'magpie'], more: ['goanna', 'magpie'] },
      3: { escort: ['kookaburra', 'dingo', 'dingo'], more: ['goanna', 'goanna'] },
    },
  },
  {
    id: 'housecall',
    by: 'raid',
    wild: 1,
    kind: 'search',
    n: 'House call',
    pay: 220,
    days: 2,
    brief:
      'A doctor went out to a birth and hasn’t come back. It was twins, so she may only be busy. Look anyway.',
    with: {
      1: { groups: [['dingo'], ['magpie', 'magpie'], ['dingo', 'dingo']] },
      2: {
        groups: [
          ['dingo', 'dingo'],
          ['goanna', 'magpie'],
          ['goanna', 'dingo'],
        ],
      },
      3: {
        groups: [
          ['kookaburra', 'magpie'],
          ['goanna', 'dingo'],
          ['koala', 'goanna'],
        ],
      },
    },
  },
  {
    id: 'payday',
    by: 'raid',
    kind: 'retreat',
    n: 'The long way home',
    pay: 210,
    tons: [100, 'You are meant to look like nobody in particular.'],
    days: 2,
    brief:
      'You will be carrying a hen in a box. Don’t ask about the hen. Everybody else will, and not politely.',
    with: {
      1: { groups: [['magpie'], ['dingo'], ['magpie', 'dingo']], ahead: ['magpie'] },
      2: { groups: [['dingo', 'magpie'], ['goanna'], ['dingo', 'dingo']], ahead: ['dingo'] },
      3: {
        groups: [
          ['goanna', 'magpie'],
          ['dingo', 'dingo'],
          ['koala', 'dingo'],
        ],
        ahead: ['goanna'],
      },
    },
  },
  {
    id: 'pianos',
    by: 'port',
    wild: 1,
    kind: 'haul',
    n: 'Three pianos',
    pay: 235,
    days: 2,
    brief:
      'They came off a barge in a storm and walked inland, or that’s what it says here. Drag them back to the flag. Mind the corners.',
    with: {
      1: { loads: ['parts', 'parts', 'parts'], groups: [['magpie'], ['dingo'], ['magpie', 'magpie']] },
      2: {
        loads: ['parts', 'parts', 'parts'],
        groups: [['dingo', 'magpie'], ['goanna'], ['dingo', 'dingo']],
      },
      3: {
        loads: ['parts', 'parts', 'parts'],
        groups: [
          ['goanna', 'dingo'],
          ['dingo', 'dingo'],
          ['koala', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'scrapheap',
    by: 'rust',
    wild: 1,
    kind: 'haul',
    n: 'Finders keepers',
    pay: 215,
    days: 2,
    brief:
      'Water, timber and a crate nobody has opened. Gus says whoever drags it home first owns it. So does everybody else. If any of them fall over on the way, bring those as well.',
    with: {
      1: { groups: [['dingo'], ['magpie', 'magpie'], ['dingo', 'magpie']] },
      2: {
        groups: [
          ['dingo', 'dingo'],
          ['goanna', 'magpie'],
          ['goanna', 'dingo'],
        ],
      },
      3: {
        groups: [
          ['kookaburra', 'magpie'],
          ['goanna', 'dingo'],
          ['koala', 'goanna'],
        ],
      },
    },
  },
  {
    id: 'bees',
    by: 'rust',
    n: 'Bees',
    pay: 185,
    days: 1,
    brief: 'That’s what it says on the form. Under “how many” it says “yes”.',
    waves: {
      1: [
        ['magpie', 'magpie'],
        ['magpie', 'magpie', 'magpie'],
      ],
      2: [
        ['magpie', 'magpie', 'magpie'],
        ['magpie', 'magpie', 'magpie', 'magpie'],
      ],
      3: [
        ['magpie', 'magpie', 'magpie', 'magpie'],
        ['dingo', 'magpie', 'magpie', 'magpie', 'magpie'],
      ],
    },
  },
  {
    id: 'fireworks',
    by: 'rust',
    n: 'Fireworks',
    pay: 235,
    days: 2,
    brief:
      'All of theirs carry missiles, and it is somebody’s birthday. Find out whose and bring them home before the candles.',
    waves: {
      1: [['goanna'], ['goanna', 'magpie']],
      2: [
        ['goanna', 'goanna'],
        ['koala', 'magpie'],
      ],
      3: [
        ['goanna', 'goanna'],
        ['koala', 'goanna', 'magpie'],
      ],
    },
  },
  {
    id: 'spares',
    by: 'rust',
    from: 2,
    bare: 1,
    n: 'No spares',
    pay: 290,
    days: 2,
    brief:
      'There’s nobody to mend you out there, and nothing to do it with. What you come with is what you have. Come with plenty.',
    waves: {
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['kookaburra', 'dingo'],
        ['koala', 'goanna'],
      ],
    },
  },
  {
    id: 'fete',
    by: 'port',
    wild: 1,
    kind: 'town',
    n: 'Village fete',
    pay: 230,
    tons: [150, 'The green is soft, and they want it back.'],
    days: 2,
    brief:
      'There will be cakes. There will also be raiders, because somebody put it on a poster. Mind the marquee.',
    with: {
      1: { waves: [[{ f: ['magpie', 'magpie'] }], [{ f: ['dingo', 'magpie'] }]] },
      2: { waves: [[{ f: ['dingo', 'magpie', 'magpie'] }], [{ f: ['goanna', 'dingo'] }]] },
      3: { waves: [[{ f: ['dingo', 'dingo', 'magpie'] }], [{ f: ['kookaburra', 'goanna'] }]] },
    },
  },
  {
    id: 'outing',
    by: 'port',
    in: ['sydney'],
    kind: 'ferries',
    n: 'School outing',
    pay: 230,
    days: 2,
    brief:
      'Four ferries, two hundred children, and one teacher who has stopped counting. He says any number near two hundred will do.',
    with: {
      1: { groups: [['magpie'], ['magpie', 'magpie'], ['dingo'], ['dingo', 'magpie']] },
      2: { groups: [['dingo', 'magpie'], ['goanna'], ['dingo', 'dingo'], ['goanna', 'magpie']] },
      3: {
        groups: [
          ['goanna', 'magpie'],
          ['dingo', 'dingo', 'magpie'],
          ['kookaburra', 'dingo'],
          ['koala', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'neighbours',
    by: 'raid',
    kind: 'lamps',
    time: 'dark',
    n: 'The neighbours’ lamps',
    pay: 235,
    tons: [140, 'More than that, and they would hear you coming.'],
    days: 2,
    brief:
      'Somebody has put three great lamps up, and calls it security. Nobody has asked what they are so secure about.',
    with: {
      1: { guards: [['magpie'], ['dingo'], ['magpie']], more: [['magpie'], ['dingo'], ['magpie']] },
      2: { guards: [['dingo'], ['dingo', 'magpie'], ['magpie']], more: [['dingo'], ['dingo'], ['goanna']] },
      3: {
        guards: [['goanna'], ['dingo', 'magpie'], ['kookaburra']],
        more: [['goanna'], ['dingo', 'dingo'], ['goanna']],
      },
    },
  },
  {
    id: 'lodgers',
    by: 'port',
    from: 2,
    wild: 1,
    kind: 'fort',
    n: 'Paying guests',
    pay: 340,
    days: 3,
    brief:
      'They took the old fort for a fortnight, two years ago. There is a bill. There is also a wall, and some people on it.',
    with: {
      2: { guard: [['magpie', 'dingo'], ['goanna']], turrets: 4 },
      3: { guard: [['goanna', 'kookaburra'], ['koala'], ['dingo', 'magpie']], turrets: 5 },
    },
  },
  {
    id: 'thorn',
    by: 'mine',
    from: 3,
    kind: 'crab',
    n: 'A matter of claws',
    pay: 420,
    days: 3,
    brief:
      'Six legs, two claws, and it’s asleep in somebody’s barley. He only wants the barley. You can keep what’s left of the legs.',
    with: {
      3: {},
    },
  },
  {
    id: 'kite',
    by: 'raid',
    from: 3,
    kind: 'fox',
    n: 'Somebody’s kite',
    pay: 420,
    days: 3,
    brief:
      'It’s up there again, says the caller, and it has engines. It took the weathercock on Tuesday and the roof on Thursday.',
    with: {
      3: {},
    },
  },
  {
    id: 'quiet',
    by: 'raid',
    n: 'A quiet word',
    pay: 200,
    days: 2,
    brief:
      'Some people who used to be raiders would like to stop. Some people who still are would rather they didn’t. Stand between them.',
    waves: {
      1: [['dingo'], ['dingo', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['kookaburra', 'goanna', 'magpie'],
      ],
    },
  },
  {
    id: 'luggage',
    by: 'raid',
    from: 2,
    wild: 1,
    n: 'Lost luggage',
    pay: 250,
    days: 3,
    kind: 'trucks',
    brief: 'Five trucks of confiscated goods. The client would like it known that he confiscated them first.',
    with: {
      2: { escort: ['dingo', 'magpie'], more: ['goanna', 'dingo'] },
      3: { escort: ['goanna', 'dingo', 'magpie'], more: ['kookaburra', 'dingo'] },
    },
  },
  {
    id: 'wake',
    by: 'raid',
    wild: 1,
    n: 'A decent send-off',
    pay: 235,
    days: 3,
    kind: 'town',
    brief:
      'Everybody at the funeral is armed, and so was the deceased. Keep the neighbours out until the singing stops.',
    with: {
      1: { waves: [[{ f: ['dingo', 'magpie'] }], [{ f: ['goanna', 'magpie'] }]] },
      2: { waves: [[{ f: ['goanna', 'magpie'] }], [{ f: ['kookaburra', 'dingo', 'magpie'] }]] },
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['cassowary', 'dingo'] }]] },
    },
  },
  {
    id: 'crusher',
    by: 'rust',
    in: ['yards'],
    n: 'Mind the crusher',
    pay: 225,
    days: 2,
    brief:
      'Somebody is stealing the Rust yards, a wall at a time. The client only noticed when it began to rain on his lunch.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['koala', 'dingo'],
      ],
      3: [
        ['koala', 'goanna'],
        ['cassowary', 'goanna', 'dingo'],
      ],
    },
  },
  {
    id: 'express',
    by: 'port',
    from: 2,
    in: ['plain'],
    n: 'Not stopping here',
    pay: 360,
    days: 3,
    kind: 'train',
    brief:
      'Raiders have got hold of a train, and collect tolls from it. The client would like it to stop, in every sense.',
    with: {
      2: { crew: [['dingo'], ['magpie', 'dingo'], ['goanna'], ['goanna', 'dingo']] },
      3: {},
    },
  },
  {
    id: 'pie',
    by: 'raid',
    in: ['plain'],
    n: 'Pie in the sky',
    pay: 235,
    days: 3,
    kind: 'town',
    brief:
      'The roadhouse has a giant pie on a plinth, and raiders want it. Nobody has liked to tell them it is concrete.',
    with: {
      1: { waves: [[{ f: ['dingo', 'magpie'] }], [{ f: ['goanna', 'magpie'] }]] },
      2: { waves: [[{ f: ['goanna', 'dingo'] }], [{ f: ['kookaburra', 'dingo', 'magpie'] }]] },
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['koala', 'goanna', 'dingo'] }]] },
    },
  },
  {
    id: 'lamp',
    by: 'port',
    in: ['tasman'],
    n: 'Leave the light on',
    pay: 225,
    tons: [140, 'The headland is cracked right through.'],
    days: 3,
    brief:
      'Raiders want the lighthouse dark, so that ships come in closer than they should. The keeper has locked the door and is not taking questions. Clear the headland, and mind the edge. It is a long way down.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'dingo', 'magpie'],
      ],
      3: [
        ['koala', 'dingo'],
        ['cassowary', 'kookaburra', 'dingo'],
      ],
    },
  },
  {
    id: 'seam',
    by: 'mine',
    in: ['tasman'],
    n: 'One more shift',
    pay: 250,
    days: 3,
    kind: 'town',
    brief:
      'Red Range wants another look at the old mine, and the raiders want what Red Range pays for being left alone. The village lies between the two. The client would like it still to be there on Monday.',
    with: {
      1: { waves: [[{ f: ['dingo', 'magpie'] }], [{ f: ['goanna', 'magpie'] }]] },
      2: { waves: [[{ f: ['goanna', 'dingo'] }], [{ f: ['kookaburra', 'dingo', 'magpie'] }]] },
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['koala', 'goanna', 'dingo'] }]] },
    },
  },
  {
    id: 'whales',
    by: 'port',
    in: ['plain'],
    n: 'Whale watching',
    pay: 215,
    tons: [120, 'The clifftop is hollow underneath.'],
    days: 2,
    brief:
      'Twelve people have paid to look at whales in silence. Somebody is shooting on the clifftop. The whales have not complained, but the twelve people have.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['magpie', 'magpie', 'dingo'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'goanna'],
      ],
      3: [
        ['kookaburra', 'goanna', 'dingo'],
        ['koala', 'kookaburra'],
      ],
    },
  },
  {
    id: 'rent',
    by: 'raid',
    from: 3,
    in: ['jungle'],
    kind: 'croc',
    n: 'The rent is due',
    pay: 460,
    days: 4,
    brief:
      'He has had the river since before there was a town. He has had two boats, a jetty and a bull. They have written him a letter. Nobody will deliver it.',
    with: { 3: {} },
  },
  {
    id: 'lastone',
    by: 'raid',
    from: 1,
    in: ['jungle'],
    kind: 'samples',
    n: 'She won’t leave without them',
    pay: 330,
    days: 3,
    brief:
      'Forty people ran out of that laboratory in one afternoon. The forty-first says she is busy. Her mother is paying. The tanks are worth something too, if you don’t ask to whom.',
    with: {
      1: {
        guards: [['magpie'], ['dingo'], ['magpie']],
        more: [
          ['dingo', 'magpie'],
          ['goanna', 'magpie'],
        ],
      },
      2: {
        guards: [['dingo', 'magpie'], ['goanna'], ['magpie', 'dingo']],
        more: [
          ['goanna', 'dingo'],
          ['kookaburra', 'dingo', 'magpie'],
        ],
      },
      3: {
        guards: [
          ['goanna', 'magpie'],
          ['kookaburra', 'dingo'],
          ['goanna', 'dingo'],
        ],
        more: [
          ['goanna', 'dingo', 'magpie'],
          ['koala', 'kookaburra', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'croctours',
    by: 'raid',
    from: 1,
    in: ['jungle'],
    kind: 'trucks',
    n: 'Glass bottom tours',
    pay: 270,
    days: 3,
    brief:
      'Five trucks are taking tanks out of the laboratory, by night, very slowly, and the drivers are wearing masks. Whatever is in the back is humming. Stop them before the ferry.',
    with: {
      1: { escort: ['dingo', 'magpie'] },
      2: { escort: ['goanna', 'dingo'] },
      3: { escort: ['kookaburra', 'goanna', 'dingo'] },
    },
  },
  {
    id: 'nev',
    by: 'rust',
    from: 1,
    in: ['opal'],
    kind: 'search',
    n: 'Nev hasn’t come up',
    pay: 260,
    tons: [120, 'The roof of the cave came down once already.'],
    days: 2,
    brief:
      'The man who found the cave went down on Tuesday to have a word with whoever is digging. He took a thermos. Two of his neighbours went after him, and they had no thermos.',
    with: {
      1: { groups: [['magpie'], ['dingo', 'magpie'], ['goanna', 'dingo']] },
      2: {
        groups: [
          ['dingo', 'magpie'],
          ['goanna', 'dingo'],
          ['kookaburra', 'goanna'],
        ],
      },
      3: {
        groups: [
          ['goanna', 'dingo'],
          ['kookaburra', 'goanna'],
          ['koala', 'goanna', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'lastorders',
    by: 'rust',
    from: 1,
    in: ['opal'],
    kind: 'town',
    n: 'Last orders',
    pay: 270,
    days: 3,
    brief:
      'Nine people still live in the cave, and somebody wants them out of it by the weekend. They have voted. It was eight to one, and the one was asleep.',
    with: {
      1: { waves: [[{ f: ['dingo', 'magpie'] }], [{ f: ['goanna', 'magpie'] }]] },
      2: { waves: [[{ f: ['goanna', 'dingo'] }], [{ f: ['kookaburra', 'dingo', 'magpie'] }]] },
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['koala', 'goanna', 'dingo'] }]] },
    },
  },
  {
    id: 'inwalls',
    by: 'rust',
    from: 3,
    in: ['opal'],
    kind: 'mole',
    n: 'Something in the walls',
    pay: 440,
    days: 3,
    brief:
      'It wakes the last nine people in Coober Pedy at three every morning. Nobody down there is digging for opal any more, so find out who is, and what they’re digging with.',
    with: { 3: {} },
  },
  {
    id: 'walked',
    by: 'mine',
    from: 3,
    in: ['pit'],
    kind: 'diprotodon',
    n: 'It walked off the job',
    pay: 440,
    days: 3,
    brief:
      'The biggest digger in the mine has stopped taking orders. It has eaten a shed, two utes and the car park. The utes were insured.',
    with: { 3: {} },
  },
  {
    id: 'driverless',
    by: 'mine',
    from: 2,
    in: ['pit'],
    kind: 'trucks',
    n: 'Nobody at the wheel',
    pay: 270,
    days: 3,
    brief:
      'Five trucks have been talked into driving themselves to somebody else. The company would like that conversation ended.',
    with: {
      2: { escort: ['dingo', 'magpie'], more: ['goanna', 'dingo'] },
      3: { escort: ['goanna', 'dingo', 'magpie'], more: ['koala', 'dingo'] },
    },
  },
  {
    id: 'swim',
    by: 'raid',
    in: ['pit'],
    n: 'No swimming',
    pay: 220,
    tons: [150, 'The bank of the pool gives way.'],
    days: 2,
    brief:
      'It is forty-six degrees, and the only cold water for a day’s drive has mechs standing in it. The camp has voted. It took no time at all.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'goanna'],
      ],
      3: [
        ['kookaburra', 'goanna', 'dingo'],
        ['koala', 'kookaburra'],
      ],
    },
  },
  {
    id: 'shift',
    by: 'mine',
    in: ['outback', 'mountains'],
    n: 'The night shift',
    pay: 225,
    days: 2,
    time: 'dark',
    brief:
      'The night shift says there are lights in the old workings. The day shift says it’s the night shift. Management would like it to be nobody.',
    waves: {
      1: [
        ['magpie', 'magpie'],
        ['goanna', 'magpie'],
      ],
      2: [
        ['dingo', 'dingo'],
        ['goanna', 'kookaburra'],
      ],
      3: [
        ['goanna', 'dingo', 'magpie'],
        ['koala', 'kookaburra', 'dingo'],
      ],
    },
  },
  {
    id: 'weeding',
    by: 'root',
    in: ['gondwana'],
    n: 'Weeding',
    pay: 225,
    days: 2,
    brief:
      'Somebody keeps landing mechs in the old forest. The client calls them weeds, and would like them out by the roots before they set seed.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'goanna'],
      ],
      3: [
        ['kookaburra', 'goanna', 'dingo'],
        ['koala', 'kookaburra'],
      ],
    },
  },
  {
    id: 'closing',
    by: 'root',
    from: 1,
    in: ['gondwana'],
    n: 'Closing time',
    pay: 270,
    days: 3,
    brief:
      'Raiders want what is in the tanks. You will be put down inside the biolab, in the great hall, and are asked to still be there afterwards. Please don’t lean on the glass.',
    with: {
      1: { start: [-52, 2, 0], waves: [[{ f: ['dingo', 'magpie'] }], [{ f: ['goanna', 'magpie'] }]] },
      2: {
        start: [-52, 2, 0],
        waves: [[{ f: ['goanna', 'dingo'] }], [{ f: ['kookaburra', 'dingo', 'magpie'] }]],
      },
      3: {
        start: [-52, 2, 0],
        waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['cassowary', 'goanna'] }]],
      },
    },
  },
  {
    id: 'orchids',
    by: 'root',
    from: 1,
    in: ['gondwana'],
    kind: 'search',
    n: 'Three went to count orchids',
    pay: 265,
    tons: [120, 'The client won’t have the moss trodden flat.'],
    days: 3,
    brief:
      'Three botanists went in to count orchids, and have stopped answering. The client says they are perfectly happy where they are. Their university says to ask them in person.',
    with: {
      1: { groups: [['magpie'], ['dingo', 'magpie'], ['goanna', 'dingo']] },
      2: {
        groups: [
          ['dingo', 'magpie'],
          ['goanna', 'dingo'],
          ['kookaburra', 'goanna'],
        ],
      },
      3: {
        groups: [
          ['goanna', 'dingo'],
          ['kookaburra', 'goanna'],
          ['koala', 'goanna', 'dingo'],
        ],
      },
    },
  },
  {
    id: 'cuttings',
    by: 'root',
    from: 2,
    in: ['gondwana'],
    kind: 'trucks',
    n: 'Taking cuttings',
    pay: 275,
    days: 3,
    brief:
      'Five trucks are leaving the forest with cuttings that nobody said they could take. The cuttings have been heard to object. Stop the trucks, gently if you can.',
    with: {
      2: { escort: ['dingo', 'magpie'], more: ['goanna', 'dingo'] },
      3: { escort: ['goanna', 'dingo', 'magpie'], more: ['kookaburra', 'dingo'] },
    },
  },
  {
    id: 'corehole',
    by: 'mine',
    in: ['gondwana'],
    n: 'Third time lucky',
    pay: 230,
    days: 2,
    brief:
      'Red Range has drilled a hole in the old forest. The hole has healed, twice. Stand by the crew while they drill it again, and shoot anybody who comes to watch.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'goanna'],
      ],
      3: [
        ['kookaburra', 'goanna', 'dingo'],
        ['koala', 'kookaburra'],
      ],
    },
  },
  {
    id: 'downstream',
    by: 'root',
    in: ['jungle', 'reef'],
    n: 'Downstream',
    pay: 220,
    days: 2,
    brief:
      'Raiders are washing their mechs in the river, and the river has complained. The client didn’t say how.',
    waves: {
      1: [
        ['dingo', 'magpie'],
        ['goanna', 'magpie'],
      ],
      2: [
        ['goanna', 'dingo'],
        ['kookaburra', 'goanna'],
      ],
      3: [
        ['kookaburra', 'goanna', 'dingo'],
        ['koala', 'kookaburra'],
      ],
    },
  },
  // a way back, for a faction that will have nothing else to do with you. They pay next to nothing
  {
    id: 'sorryPort',
    by: 'port',
    peace: 1,
    n: 'Swabbing the deck',
    pay: 40,
    days: 2,
    brief:
      'The Port Trust has not forgiven you. It has, however, got something unpleasant tied up at its wharf, and has thought of you.',
    waves: {
      1: [['dingo'], ['goanna', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['koala', 'dingo', 'magpie'],
      ],
    },
  },
  {
    id: 'sorryRust',
    by: 'rust',
    peace: 1,
    n: 'Sweeping up',
    pay: 40,
    days: 2,
    brief:
      'The Ironmongers say sorry is a word, and words are cheap. Getting rid of whoever is in shed nine is not.',
    waves: {
      1: [['dingo'], ['goanna', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['koala', 'dingo', 'magpie'],
      ],
    },
  },
  {
    id: 'sorryMine',
    by: 'mine',
    peace: 1,
    n: 'Community service',
    pay: 40,
    days: 2,
    brief:
      'Red Range has a form for people like you. Box one says “unpaid”. Box two says “dangerous”. There is no box three.',
    waves: {
      1: [['dingo'], ['goanna', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['koala', 'dingo', 'magpie'],
      ],
    },
  },
  {
    id: 'sorryRaid',
    by: 'raid',
    peace: 1,
    n: 'No hard feelings',
    pay: 40,
    days: 2,
    brief:
      'The Stragglers will let it go, if you do them one small favour and don’t ask what is in the shed.',
    waves: {
      1: [['dingo'], ['goanna', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['koala', 'dingo', 'magpie'],
      ],
    },
  },
  {
    id: 'sorryRoot',
    by: 'root',
    peace: 1,
    n: 'Turning the compost',
    pay: 40,
    days: 2,
    brief:
      'The Understorey says that everything can be forgiven once it has been broken down small enough. It has some raiders for you to start on.',
    waves: {
      1: [['dingo'], ['goanna', 'magpie']],
      2: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
      ],
      3: [
        ['goanna', 'dingo'],
        ['koala', 'dingo', 'magpie'],
      ],
    },
  },
];

// The first lesson, over the radio. id: what has to be done, from lesson.js. say: what is said, and key: which button
// it is, or `touch` on a screen without any
const LESSON = {
  who: 'nan',
  steps: [
    {
      id: 'walk',
      say: 'Nan here. Nobody’s coming yet. Your legs go one way and your body goes another. Walk about a bit.',
      key: 'W and S walk, A and D turn the legs',
      touch: 'Left thumb walks and turns',
    },
    {
      id: 'aim',
      say: 'Now look round without turning your legs. You can walk one way and shoot another. That’s most of the job.',
      key: 'Move the mouse, or use the arrow keys',
      touch: 'Right thumb aims',
    },
    {
      id: 'heat',
      say: 'Shoot something that isn’t mine. Keep at it, and watch the heat climb.',
      key: 'Left and right mouse buttons, or F and E. Heat is at the bottom left',
      touch: 'Hold the weapon buttons. Heat is at the bottom left',
    },
    {
      id: 'cool',
      say: 'Stop. Stand still and let it cool. If it fills up, she shuts down, and you sit there blind like a pudding.',
      key: 'Let go of everything. Standing in water cools faster',
    },
    {
      id: 'legs',
      say: 'Here they come. Don’t shoot at the middle. Take a leg off, and it can’t get away or get close.',
      key: 'Aim low. The small figure over your target shows what is left of it',
    },
    {
      id: 'orders',
      say: 'You’ve got a friend with you, so use them. Look at one of the enemy and tell your friend to attack it.',
      key: 'Press 3 to attack your target, 1 to call them back',
      touch: 'Orders are under your squad’s names, at the top left',
    },
    {
      id: 'end',
      say: 'That’s all I’ve got. The rest you learn by being shot at. Off you go.',
    },
  ],
};

// The company's pilots on the first day, and people who may ask to join. skills: from 0 to 3, see CREW in balance.js
const CREW = [
  {
    n: 'Bluey',
    about: 'Loud laugh, bad jokes, always first out of the door.',
    look: { hair: 'curls', brow: 'light' },
    skills: { orders: 1, aim: 1 },
  },
  {
    n: 'Kez',
    about: 'Grew up racing prawn trawlers. Has never been hit by the same thing twice.',
    look: { hair: 'bob', mark: 'smudge' },
    skills: { dodge: 2 },
  },
  {
    n: 'Macca',
    about: 'Used to run a chip shop. Knows exactly how hot is too hot.',
    look: { hair: 'bald', beard: 'moustache' },
    skills: { guns: 2 },
  },
  {
    n: 'Jaz',
    about: 'Won the clay shooting at three shows and was asked not to come back to a fourth.',
    look: { hair: 'long', brow: 'heavy' },
    skills: { aim: 2 },
  },
];
const RECRUITS = [
  {
    n: 'Tilly',
    about: 'Nineteen. Says twenty-two.',
    look: { hair: 'bun', brow: 'light' },
    skills: { hide: 1 },
  },
  {
    n: 'Old Stan',
    about: 'Retired twice. His wife rang to say please.',
    look: { hair: 'bald', beard: 'full', glasses: 'round' },
    skills: { orders: 2, guns: 1 },
  },
  {
    n: 'Bronte',
    about: 'Flew crop dusters until there were no crops.',
    look: { hair: 'wave', mark: 'scar' },
    skills: { eyes: 2 },
  },
  {
    n: 'Davo',
    about: 'Has his own helmet. It is a cricket helmet.',
    look: { hair: 'short', hat: 'cap' },
    skills: {},
  },
  {
    n: 'Lin',
    about: 'Left the army over a disagreement about a goat, and won’t go into it.',
    look: { hair: 'slick', brow: 'heavy' },
    skills: { orders: 2, aim: 1 },
  },
  {
    n: 'Marnie',
    about: 'Shears two hundred a day. Says mechs kick less.',
    look: { hair: 'messy', brow: 'heavy' },
    skills: { guns: 2 },
  },
  {
    n: 'Percy',
    about: 'Very polite. Shoots like it is nobody’s business.',
    look: { hair: 'slick', glasses: 'square', beard: 'thin' },
    skills: { aim: 2 },
  },
  {
    n: 'Noor',
    about: 'Drove a road train through a cyclone, on time.',
    look: { hair: 'hood', brow: 'light' },
    skills: { guns: 2 },
  },
  {
    n: 'Wes',
    about: 'Asks a lot of questions. Some of them are good.',
    look: { hair: 'spike', glasses: 'round' },
    skills: { eyes: 1 },
  },
  {
    n: 'Oskar',
    about: 'Ran the lights and the sound for the opera. Can make a whole theatre look the other way.',
    look: { hair: 'slick', glasses: 'round', beard: 'thin' },
    skills: { eyes: 2 },
  },
  {
    n: 'Ada',
    about: 'Built her own machine out of a hay baler. It walked. Once.',
    look: { hair: 'bob', glasses: 'round', mark: 'smudge' },
    skills: { guns: 2 },
  },
  {
    n: 'Dazza',
    about: 'Drove a tow truck for ten years. Still can’t leave a wreck alone.',
    look: { hair: 'short', beard: 'full', hat: 'cap' },
    skills: { guns: 1 },
  },
  {
    n: 'Merle',
    about: 'Calls the bingo on Thursdays. Never forgets a number.',
    look: { hair: 'curls', glasses: 'round' },
    skills: { orders: 2 },
  },
  {
    n: 'Pip',
    about: 'Delivered pizzas across Sydney in eleven minutes flat.',
    look: { hair: 'messy', brow: 'light' },
    skills: { dodge: 1 },
  },
  {
    n: 'Gwen',
    about: 'Taught high school for thirty years. Nothing frightens her.',
    look: { hair: 'bob', glasses: 'square' },
    skills: { orders: 1, eyes: 1 },
  },
  {
    n: 'Tomasz',
    about: 'Repaired church organs. Hears a fault before it happens.',
    look: { hair: 'slick', beard: 'moustache' },
    skills: { guns: 2 },
  },
  {
    n: 'Shaz',
    about: 'Played roller derby. Was sent off in every final.',
    look: { hair: 'spike', brow: 'heavy' },
    skills: { dodge: 2 },
  },
  {
    n: 'Ravi',
    about: 'Was a wedding photographer. Patient, and good at waiting for the moment.',
    look: { hair: 'wave', beard: 'thin' },
    skills: { aim: 1, hide: 1 },
  },
  {
    n: 'Col',
    about: 'Flew rescue helicopters. Always goes back for people.',
    look: { hair: 'short', beard: 'moustache' },
    skills: { eyes: 1, dodge: 1 },
  },
  {
    n: 'Bea',
    about: 'Kept bees until the hives moved out. Very calm.',
    look: { hair: 'bun', brow: 'light' },
    skills: { hide: 2 },
  },
  {
    n: 'Hamish',
    about: 'Professional golfer, briefly. Blames the wind.',
    look: { hair: 'slick', hat: 'cap' },
    skills: { aim: 2 },
  },
  {
    n: 'Trudy',
    about: 'Ran the school tuckshop. Will not be rushed.',
    look: { hair: 'curls', brow: 'heavy' },
    skills: { guns: 1 },
  },
  {
    n: 'Felix',
    about: 'Magician on cruise ships. Says the sinking had nothing to do with him.',
    look: { hair: 'slick', beard: 'thin', collar: 'high' },
    skills: { hide: 1, dodge: 1 },
  },
  {
    n: 'Jo',
    about: 'Mined opal for nine years and found one.',
    look: { hair: 'short', brow: 'heavy' },
    skills: { dodge: 1 },
  },
  {
    n: 'Ines',
    about: 'Chess champion of Wagga Wagga. Has already planned this.',
    look: { hair: 'bob', brow: 'light' },
    skills: { orders: 2, eyes: 1 },
  },
  {
    n: 'Kev',
    about: 'Won his mech licence in a raffle, he says. Nobody has checked.',
    look: { hair: 'bald', beard: 'moustache' },
    skills: {},
  },
  {
    n: 'Ivan',
    about: 'Used to play soccer. His knees are the only two things that don’t do as he says.',
    look: { hair: 'short', beard: 'thin' },
    skills: { orders: 2 },
  },
];
// why somebody wants to go, for how many days, and what they say when they are home again. `any` will do for everybody
const LEAVES = {
  Bluey: [
    'best man at a wedding, and then at the other wedding',
    [3, 6],
    'Gave two speeches. One was for the wrong couple.',
  ],
  Kez: [
    'the family trawler has lost its engine',
    [3, 6],
    'Found the engine. It was further down than hoped.',
  ],
  Macca: [
    'the new owner of the chip shop has set fire to it',
    [3, 5],
    'The chip shop is fine. The new owner is thinking about a salad bar.',
  ],
  Jaz: ['a clay shooting show that hasn’t heard about the other three', [3, 5], 'Won it. They’ve heard now.'],
  Tilly: ['an exam, so perhaps not twenty-two, then', [2, 3], 'Passed. Won’t say what in.'],
  'Old Stan': [
    'his wife has put her foot down about the gutters',
    [2, 4],
    'The gutters are done. So are the shed, the fence and the other fence.',
  ],
  Bronte: [
    'somebody has found a crop, and wants it dusted',
    [3, 5],
    'Dusted it. It was the right one, as it turned out.',
  ],
  Davo: ['a cricket final, as twelfth man', [2, 4], 'Carried the drinks. Dropped the drinks.'],
  Lin: ['the goat, and no more questions', [2, 9], 'It went well with the goat. That’s all you’re getting.'],
  Marnie: [
    'it’s shearing season and they’re short of hands',
    [5, 9],
    'Two hundred and six on the last day. Mechs are a rest after that.',
  ],
  Percy: [
    'to apologise to somebody in person',
    [2, 4],
    'The apology was accepted. They’re writing to each other now.',
  ],
  Noor: [
    'one last load to Darwin',
    [6, 9],
    'On time. Nine hours early, in fact, and then a wait at the gate.',
  ],
  Wes: ['a school reunion, with a list of questions', [2, 4], 'Got answers to most of them.'],
  Oskar: [
    'the opera wants somebody who knows where the switch is',
    [3, 6],
    'It was behind the scenery. It was always behind the scenery.',
  ],
  Ada: ['the hay baler is walking again, and not where it should', [2, 5], 'Caught it at the third fence.'],
  Dazza: [
    'a pile-up on the Hume, and nobody else with a hook that size',
    [2, 4],
    'Towed eleven cars and a caravan. Kept the caravan.',
  ],
  Merle: ['the regional bingo finals', [2, 4], 'A full house every night. Two fat ladies complained.'],
  Pip: [
    'the old boss has a hundred pizzas and nobody quick',
    [2, 3],
    'All hundred out in one night. Two went to the wrong suburb.',
  ],
  Gwen: ['forty essays, as a favour', [3, 5], 'Marked them all. Nobody got full marks.'],
  Tomasz: ['an organ in Bathurst that wheezes', [3, 6], 'It was a mouse. The mouse was in tune.'],
  Shaz: ['a roller derby final that won’t win itself', [2, 4], 'Sent off in the second half. They won.'],
  Ravi: ['one more wedding, for a cousin', [2, 5], 'Got the one picture that matters. It took nine hours.'],
  Col: ['a flood up north and not enough pilots', [3, 7], 'Everybody out, and one very cross cow.'],
  Bea: ['the bees have been seen', [3, 6], 'They were somebody else’s bees. Nice bees, though.'],
  Hamish: ['a charity round, for old times’ sake', [2, 4], 'Came ninth. There was a wind.'],
  Trudy: ['the school fete can’t manage without her', [2, 3], 'Three hundred lamingtons. None left.'],
  Felix: [
    'a ship that was lost when he was on it has turned up',
    [3, 6],
    'Gave a statement. Then gave them their watches back.',
  ],
  Jo: ['a feeling about a hole near Coober Pedy', [4, 8], 'Nothing in it. Going back next year.'],
  Ines: ['a match by post has come to a head', [2, 4], 'Won it with a move written down in March.'],
  Kev: ['a raffle', [2, 3], 'Won a boat. Doesn’t know where it is.'],
  Ivan: [
    'knee surgery, with him supervising',
    [2, 4],
    'The knee is fine. The surgeon has asked for a transfer.',
  ],
  any: [
    ['a parent is ill', [2, 6], 'Everybody is on the mend at home.'],
    ['a day in court, as a witness', [2, 4], 'Told them what happened. Twice.'],
    ['a broken tooth', [2, 3], 'The tooth is mended. Soup for a while.'],
    ['a cousin is moving house', [2, 4], 'Third floor. Of course there was a piano.'],
    ['a rest, and nothing else', [3, 9], 'Slept. Ate. Slept.'],
  ],
};

// What Sunny, Wren and Priya have to offer, in their own words. from: the flag that says you have met them. The rules
// behind it are in deals.js
const HELPERS = {
  sunny: {
    from: 'sunny',
    hello:
      'Sunny Marchetti. I used to be a lawyer, and then I was a warning to other lawyers. Let me read things for you.',
    plain: 'Plain contract. You do it, they pay. I’m almost disappointed.',
    nine: 'Page nine is fine. Don’t read page nine.',
    found: 'I’ve put something aside for you. There’s only the one, so don’t tell the others.',
    counter: 'Fell off a boat. I was on the boat. Don’t ask what I was doing on the boat.',
    clauses: {
      nofee: {
        n: 'No win, no fee',
        say: 'They pay well over the odds. If you lose, they never heard of you.',
      },
      breakages: {
        n: 'Breakages paid for',
        say: 'Better money, but you pay for every house and tower that comes down, whoever leant on it.',
      },
      quick: { n: 'By teatime', say: 'More if it’s over in five minutes. A good deal less if it isn’t.' },
      alone: {
        n: 'Just you',
        say: 'The client is shy. Come alone and it’s worth your while. Bring friends and it isn’t.',
      },
      finders: { n: 'Finders keepers', say: 'Less money, and nobody counts what you put on the truck.' },
    },
  },
  wren: {
    from: 'propertyMet',
    hello: 'Ask me one thing. Not two. Two makes people curious.',
    after: 'That’s your one.',
    // what the raiders say about you, once you have fought the same way too often. See HABIT
    habits: {
      far: 'They’ve worked out you like a long shot. They’ll bring smoke, and they’ll come in fast. Get in close once or twice and they’ll have to start again.',
      near: 'Word is you like to get close. So they’ll sit back and shoot, and dig in. Try it from a distance for a bit. They’ll stop.',
      jets: 'You’re in the air a lot. They’ve noticed, and they’ve packed flak. Keep your feet on the ground for a few jobs and they’ll forget.',
    },
    // d: what it does, in plain words. share: how much armour it changes, in %. who: the pilots who won’t come
    asks: {
      count: {
        n: 'Count them for me',
        d: () =>
          'Tells you which mechs will come, and any pilot with a name among them, so you can pick your mechs and guns to suit.',
        say: 'I counted them twice. They have terrible taste in music.',
      },
      soft: {
        n: 'Loosen a few bolts',
        d: share =>
          `Damages their mechs before the fight. Every enemy has ${share}% less armour, so they go down sooner.`,
        say: 'I’ve been round with a spanner. Aim for anything that rattles.',
      },
      trail: {
        n: 'Send somebody the wrong way',
        d: (_, who) => `Keeps ${who} away from this fight. Everybody else still comes.`,
        say: 'They think it’s on Thursday, three valleys over.',
      },
      leak: {
        n: 'Sell Wren our plans',
        d: share =>
          `You get the money now, but the enemy knows you’re coming. Every enemy has ${share}% more armour.`,
        say: 'Thank you. I’ll tell somebody who’ll be very interested. No, I won’t say who.',
      },
    },
  },
  priya: {
    from: 'lastoutMet',
    idle: 'I can build one thing at a time. All of them work. All of them also do something else.',
    busy: 'Please do not open that door.',
    done: 'I have run out of ideas. That is a lie, but the others frighten me.',
    things: {
      blood: {
        n: 'Cold blood',
        d: 'Guns make 30% less heat. The coolant is heavy, and it runs 10% slower.',
        say: 'It is a very good coolant. Do not drink the coolant.',
      },
      loud: {
        n: 'Overvolted guns',
        d: 'Every shot does 20% more, and makes 25% more heat.',
        say: 'I took out the part that stops it. It was a small part.',
      },
      shell: {
        n: 'Ceramic shell',
        d: 'Hits do 20% less. Nothing sticks to it, so field repairs do nothing.',
        say: 'Like a teacup. A very angry teacup.',
      },
      shy: {
        n: 'Shimmer',
        d: 'Enemy shots stray half as far again. Your own missiles take twice as long to lock.',
        say: 'They cannot quite see you. You also cannot quite see you.',
      },
      ward: {
        n: 'A lamp for Dr Pham',
        d: 'Operations go wrong less than half as often. It is for the sick bay, not for a mech.',
        say: 'She cried a little. She says she did not.',
      },
    },
  },
};

// Who hires you for odd jobs, and lets smaller people hire you through them. rival: who they can't stand. sells: what the
// company buys from them. says: what whoever speaks for them has to say, from despised to trusted. ace: the pilot they
// send when they despise you, with the same data as in RIVALS. Only the ace’s lines are recorded
const FACTIONS = {
  port: {
    n: 'The Port Trust',
    s: 'Port Trust',
    d: 'Wharves, pilots, ferries and the coast from Sydney to the reef. It runs on tides and paperwork.',
    rival: 'raid',
    sells: 'Parts for sale at the port',
    p: { n: 'Iris Blackwood', job: 'Harbour master', look: { hair: 'bun', brow: 'heavy', collar: 'high' } },
    says: [
      'Your berth has been given to a dredger. The dredger is better company.',
      'I have a folder about you. It used to be thinner.',
      'Pay your harbour dues and don’t scratch the paint. We’ll see.',
      'You’re on the tide table now. That’s as near as I come to a compliment.',
      'If it floats, it’s ours. If it’s ours, you can have a good price on it.',
    ],
    ace: {
      n: 'Dunmore',
      job: 'Port Trust pilot',
      look: { hair: 'short', hat: 'cap', beard: 'full' },
      k: 'pelican',
      armour: 0.9,
      skill: 0.85,
      breaks: 0.4,
      fits: {
        first: {
          n: 'two storms',
          LA: 'mg',
          RA: 'llaser',
          LT: 'missile',
          RT: 'missile',
          range: 300,
          role: 'standoff',
        },
      },
      lines: {
        first: 'Dunmore, Port Trust. You’ve got unpaid dues, and I’ve got two racks of reminders.',
        again: 'Second notice.',
        jab: 'That’s coming out of your deposit.',
        breaks: 'I’m not paid to sink with it. Hauling off.',
        down: 'She’s going down. Mind the wake.',
      },
    },
  },
  rust: {
    n: 'The Ironmongers',
    s: 'Ironmongers',
    d: 'Salvagers from the Rust yards. They break up anything that stands still, and some things that don’t.',
    rival: 'mine',
    sells: 'Mechs for sale',
    p: { n: 'Gus Petrakis', job: 'Breaker of mechs', look: { hair: 'bald', beard: 'full', mark: 'smudge' } },
    says: [
      'I’d buy you for scrap, but I’d want to be paid to take you.',
      'You dropped something of ours. From quite high up.',
      'Everything’s for sale. Some of it even walks.',
      'You bring things back in big pieces. We notice that sort of thing.',
      'Family price. Don’t tell the family.',
    ],
    ace: {
      n: 'Tink',
      job: 'Ironmonger',
      look: { hair: 'messy', glasses: 'round', mark: 'smudge' },
      k: 'wombat',
      armour: 0.95,
      skill: 0.95,
      breaks: 0.3,
      fits: {
        first: { n: 'close work', RA: 'flak', LA: 'mg', LT: 'llaser', range: 45, role: 'brawl' },
      },
      lines: {
        first: 'That’s a nice machine. I’ve already sold the legs.',
        again: 'Still walking? I promised somebody that arm.',
        jab: 'I’ll have that. Ta.',
        breaks: 'Right, that’s cost me more than you’re worth.',
        down: 'Don’t scrap it! I know where everything is!',
      },
    },
  },
  mine: {
    n: 'Red Range Mining',
    s: 'Red Range',
    d: 'Iron, dams and drills, from the Red centre to the High country. Your armour plate comes from them, and so do the bills.',
    rival: 'root',
    sells: 'Steel for repairs',
    p: { n: 'Celia Thorne', job: 'Site manager', look: { hair: 'bob', glasses: 'square', collar: 'high' } },
    says: [
      'You’re a line in the risk register. In red.',
      'We’ve had to rename a safety course after you.',
      'Hard hats past this point. I don’t care how big the mech is.',
      'You finished on time. Nobody finishes on time. I’ve had it framed.',
      'You get the steel at cost. My cost, not theirs.',
    ],
    ace: {
      n: 'Boyd Marsh',
      job: 'Red Range security',
      look: { hair: 'slick', beard: 'moustache', brow: 'heavy' },
      k: 'koala',
      armour: 1,
      skill: 0.9,
      breaks: 0.35,
      fits: {
        first: { n: 'site security', RA: 'cannon', LA: 'laser', LT: 'missile', range: 180, role: 'skirmish' },
      },
      lines: {
        first: 'You’re trespassing. I don’t know on what yet, but I’ll find out.',
        again: 'You were asked to leave. That was me, asking.',
        jab: 'That’s an incident. I’ll need a form.',
        breaks: 'Site’s closed. I’m closing it.',
        down: 'This is going in the report.',
      },
    },
  },
  raid: {
    n: 'The Stragglers',
    s: 'Stragglers',
    d: 'Raiders with nobody’s name on them, in the hills of Tasmania. They aren’t Voss’s, and are tired of being asked.',
    rival: 'port',
    sells: 'What Sunny has under the counter',
    p: { n: 'Kit Moran', job: 'Speaks for the raiders', look: { hair: 'long', mark: 'scar', brow: 'light' } },
    says: [
      'We voted on you. It was the shortest meeting we’ve had.',
      'There’s a song about you now. You wouldn’t like the chorus.',
      'We’re not raiders. We’re late for work that isn’t ours.',
      'Somebody left you a cake. It’s safe. Mostly.',
      'You’ve got a chair by the fire. Don’t ask whose it was.',
    ],
    ace: {
      n: 'Ash',
      job: 'Straggler',
      look: { hair: 'spike', mark: 'scar', collar: 'high' },
      k: 'quoll',
      armour: 1.05,
      skill: 0.8,
      breaks: 0.4,
      fits: {
        first: {
          n: 'hit and run',
          RA: 'mg',
          LA: 'laser',
          LT: 'llaser',
          RT: 'llaser',
          range: 95,
          role: 'brawl',
        },
      },
      lines: {
        first: 'Remember us? We remember you. We’ve got it written on a wall.',
        again: 'Me again. I said I’d see you home.',
        jab: 'Finders keepers!',
        breaks: 'Going, going, gone.',
        down: 'Worth it!',
      },
    },
  },
  root: {
    n: 'The Understorey',
    s: 'Understorey',
    d: 'The people, or whatever they are by now, from a biolab that lost control of its experiments. They stayed. They hold the far north and the old forest behind it, and what they brew there Sunny sells in a tin.',
    rival: 'rust',
    sells: 'Pick-me-ups under Sunny’s counter',
    p: {
      n: 'Dr Maud Hallam',
      job: 'Director, once',
      look: { hair: 'long', mark: 'moss', collar: 'coat' },
    },
    says: [
      'You are a blight. We are good with blights.',
      'The forest has stopped moving aside for you. You’ll have noticed.',
      'Wipe your feet. Both of them, if you still have two. And don’t mind the glow.',
      'Something has flowered where you walked. That’s rarer than you think.',
      'We’ve grown you a room. It has a door, and it likes you.',
    ],
    ace: {
      n: 'Number Eleven',
      job: 'Understorey',
      look: { hair: 'hood', mark: 'moss', brow: 'light' },
      k: 'frilled',
      armour: 0.95,
      skill: 0.85,
      breaks: 0.35,
      fits: {
        first: { n: 'thorns', RA: 'cannon', LA: 'laser', LT: 'missile', range: 150, role: 'skirmish' },
      },
      lines: {
        first: 'I am Number Eleven. There were ten before me. They say hello.',
        again: 'You came back. We kept your footprints.',
        jab: 'Does that sting? It is meant to.',
        breaks: 'I am needed at home. Something is about to flower.',
        down: 'It does not hurt. It only grows.',
      },
    },
  },
};
// The rooms at headquarters and on the airship. who: whose room it is. does: what a step gives, with what comes to in
// place of the #
const ROOMS = {
  shop: {
    n: 'Workshop',
    who: 'dot',
    d: 'Cranes, a forge and somewhere dry to swear.',
    does: 'Repairs cost # less',
    say: 'A crane that goes up AND down. I could cry.',
  },
  hall: {
    n: 'Academy hall',
    who: 'nan',
    d: 'Desks, a blackboard and half a cockpit.',
    does: '# at the academy at once, and lessons take # less',
    say: 'A roof. We’ll have to teach them about rain separately.',
  },
  bunks: {
    n: 'Dorms',
    who: 'fergus',
    d: 'Two sides of the yard, all beds, and a stove that works.',
    does: 'Room for #',
    say: 'More beds. That’s more mouths, mind.',
  },
  ward: {
    n: 'Ward',
    who: 'pham',
    d: 'Quiet, clean sheets, and a door that shuts.',
    does: 'Rest takes # and bruises heal # sooner',
    say: 'A door that shuts. Thank you. Now go away and let them sleep.',
  },
  radio: {
    n: 'Radio room',
    who: 'wren',
    d: 'A taller mast, and somebody awake at night.',
    does: '# on the map every day',
    say: 'I can hear Darwin now. Darwin is very dull.',
  },
  lab: {
    n: 'Laboratory wing',
    who: 'priya',
    d: 'Thicker walls, for everybody’s sake.',
    does: 'Prototypes cost # less and take # less',
    say: 'The walls are much thicker. I asked for that. Do not ask why.',
  },
  store: {
    n: 'Storehouse',
    who: 'sunny',
    d: 'Shelves, a counter and a man who knows a man.',
    does: 'You get # of the price when you sell, and the port has # for sale',
    say: 'Shelves! Do you know what people pay for a thing that’s been on a shelf?',
  },
  engine: {
    n: 'Engines',
    who: 'dot',
    d: 'Two more propellers and a tailwind.',
    does: 'Jobs of # or more take a day less',
    say: 'She pulls like a tram now. A nice tram.',
  },
  hoist: {
    n: 'Hoist',
    who: 'dot',
    d: 'Stronger winches, to have you away sooner when it goes wrong.',
    does: 'Calling a fight off: # to the flag, and up in #',
    say: 'Up in no time. Down’s always been quick.',
  },
  bay: {
    n: 'Repair cradle',
    who: 'dot',
    d: 'Dot’s people start on the armour before you are home.',
    does: 'Mends # of the damage on the way home, for nothing, and patches armour up to # where there is no workshop',
    say: 'We can weld on the way home. Nobody look down.',
  },
  hold: {
    n: 'Hold',
    who: 'sunny',
    d: 'Room for more of what they left lying about.',
    does: 'Carry # home from the wrecks, # tonnes of plate and # parts in the locker',
    say: 'A bigger hold. I’ve never been so moved by an empty room.',
  },
  berth: {
    n: 'Sick berth',
    who: 'pham',
    d: 'A surgeon’s table and somebody to hold the lamp.',
    does: 'Pilots who are shot down are killed or badly hurt # less often',
    say: 'I can start on them in the air. It matters more than you would think.',
  },
  lift: {
    n: 'Gas cells',
    who: 'dot',
    d: 'More gas in the bag, and thicker cable under it.',
    does: 'Carries # into a fight, you and your squad together',
    say: 'She’ll take more now. Ask me before you ask her, though.',
  },
};
// for pilots with time off, once the island is ours
Object.assign(ROOMS, {
  rods: {
    n: 'Fishing jetty',
    who: 'fergus',
    d: 'Four rods, a bucket, and a rule about not talking.',
    does: 'Whoever comes back from leave stays calm for #',
    say: 'I caught nothing for three hours. Best morning I’ve had in years.',
  },
  boats: {
    n: 'Sailing boats',
    who: 'nan',
    d: 'Three little ones. They tip over if you’re careless, and that’s why I like them.',
    does: 'Whoever comes back from leave brings # experience',
    say: 'They’ll get wet. Then they’ll learn.',
  },
  swim: {
    n: 'Swimming spot',
    who: 'pham',
    d: 'A ladder, a rope with floats, and a net nobody has tested.',
    does: 'Whoever you say no to sulks # less',
    say: 'Cold water. It is very hard to sulk in cold water.',
  },
  gym: {
    n: 'Gym',
    who: 'pham',
    d: 'In the dorms. Weights made of old road wheels.',
    does: 'Everybody who is hurt is up # sooner',
    say: 'Nobody lifts anything until I say so.',
  },
});
// what there is to practise at Holsworthy, as it stands on the board, and what Nan says afterwards
const PRACTICE = {
  nan: {
    shoot: 'Now you know what it does out there. Write it down, or come back and learn it again.',
    looked: 'You didn’t hit one of them. Nice walk, was it?',
    left: 'Gone already? I’d only just wound the watch.',
    beat: 'That’s under mine. I was younger, and it was raining. But that’s under mine.',
    done: 'You got them all. My gran got them all. Be quicker.',
    slow: 'I stopped the watch. I’ve a dinner to get to. Again tomorrow.',
    won: 'They’ll be sore about that one. Good. Sore is how they learn.',
    lost: 'Beaten by my class, in your own mechs. They’ll be telling that one for a month.',
  },
  shoot: {
    n: 'An hour on the range',
    brief:
      'Take any mech you like and see what its guns do at 150 metres, and at 800. No days, no bill, and nothing shoots back.',
  },
  drill: { n: 'Five down', brief: 'Five targets, one after another, near and far. Nan holds the watch.' },
  village: {
    n: 'The empty village',
    brief: 'Eight targets between walls nobody ever lived in. Nan holds the watch.',
  },
  mock: {
    n: 'Us against us',
    brief:
      'You and whoever you bring, against the mechs you leave behind, with Nan’s pupils in them. It takes a day and everybody learns a little. Nothing breaks.',
  },
};
// Cockatoo Island, a piece at a time. has: what is there
const LANDS = {
  cliff: {
    n: 'The cliff top',
    has: 'Academy, ward, dorms and radio room',
    say: 'The cliff’s ours. I’ve told the gulls. They don’t accept it.',
  },
  yard: {
    n: 'The workshop yard',
    has: 'Workshop',
    say: 'Dot’s out there with a broom already. I’ve never seen Dot with a broom.',
  },
  east: {
    n: 'The east shore',
    has: 'Storehouse',
    say: 'That’s the east side. Sunny says he can see a fortune in it. I can see a shed.',
  },
  tunnels: {
    n: 'The tunnels',
    has: 'Laboratory, once you have somebody for it',
    say: 'Two holes through a rock. They’re our holes now, though.',
  },
  north: {
    n: 'The north shore',
    has: 'The Shearwater’s mast, and a beach of sorts',
    say: 'She’s tied up to our own mast now. I may have touched it once or twice.',
  },
};
const SHIP = {
  n: 'The Shearwater',
  d: 'An old survey airship. Your whole squad hangs under it, and nobody has ever counted the patches.',
};

// what the second crew has to say for itself when it is home again
const SECOND = {
  won: [
    'All done. Nobody even asked where you were.',
    'Job’s finished, and the client shook my hand. Twice. I think they wanted to see if it came off.',
    'Went about how we said it would. I know. I’m as surprised as you are.',
    'They ran out of raiders before we ran out of shells. Only just, mind.',
    'Done, and paid. Somebody owes me a pie.',
  ],
  lost: [
    'We couldn’t hold it. We got out, and that’s the good news.',
    'There were more of them than it said on the paper. There always are.',
    'It went wrong early and it stayed wrong. I’d like to sit down now.',
    'We had it, and then we didn’t. Sorry, boss.',
  ],
};

export { SECOND, LEAVES, CREW, FACTIONS, HELPERS, JOBS, LANDS, LESSON, PRACTICE, RECRUITS, ROOMS, SHIP };
