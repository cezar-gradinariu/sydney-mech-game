// The Long Tide: the story of the campaign, as data. company.js plays whatever is in here, and knows no names.
// docs/story.md tells it in one go.
//
// Lines of talk are [who, what they say]. Either can have a third part, { if: 'flag' } or { if: '!flag' }, for what only
// some players hear, or a list of flags that all have to be so. { ask: [...] } stops for an answer: what you say, what it sets, and the reply.
//
// A mission:
//   after    the missions that must be behind you, won or lost
//   place    where, from PLACE in balance.js. weather and time: from there too
//   kind     how it is fought, from missions.js. with: what to change about it
//   armour   how much thicker the enemy's is. bare: no repairs between waves
//   pay      in thousands. days: how long it takes, there and back
//   now      follows at once, with no time to repair
//   talk, won, lost    what is said before and after
//   rivals   named pilots who turn up: who, when (at: the number of a wave or a group, or `flag` once you carry the
//            fort's), if what, and `leaves` for one who has not come to fight
//   guests   who fights beside you, and if what
//   side     can be left out. until: the mission after which it is too late
//   eased    flags that make it easier, and by how much: a share of the enemy's armour
//   teach    Nan teaches you while you fight, unless you would rather not. See `lesson`
//   sets     flags for how it ended: won, lost, or a way of winning the mission has of its own

const PEOPLE = {
  fergus: {
    n: 'Fergus Baird',
    job: 'Commander',
    look: { hair: 'short', beard: 'full', hat: 'cap', brow: 'heavy' },
  },
  dot: { n: 'Dot Mazur', job: 'Chief engineer', look: { hair: 'bun', glasses: 'round', mark: 'smudge' } },
  pham: { n: 'Dr Anh Pham', job: 'Doctor', look: { hair: 'bob', collar: 'coat' } },
  nan: { n: 'Nan Kelleher', job: 'Runs the academy', look: { hair: 'curls', mark: 'scar', brow: 'heavy' } },
  wren: { n: 'Wren', job: 'Knows things', look: { hair: 'hood', brow: 'light' } },
  sunny: { n: 'Sunny Marchetti', job: 'Fixer', look: { hair: 'slick', glasses: 'dark', beard: 'thin' } },
  priya: { n: 'Dr Priya Raman', job: 'Scientist', look: { hair: 'long', glasses: 'square', collar: 'coat' } },
  voss: { n: 'Adelaide Voss', job: 'Southern Cross Surety', foe: 1, look: { hair: 'wave', collar: 'high' } },
  halloran: {
    n: 'Halloran',
    job: 'Surety pilot',
    foe: 1,
    look: { hair: 'short', beard: 'moustache', collar: 'high' },
  },
  minh: { n: 'Minh Tran', job: 'Surety pilot', foe: 1, look: { hair: 'spike', brow: 'heavy' } },
  mai: { n: 'Mai Tran', job: 'Surety pilot', foe: 1, look: { hair: 'spike', mark: 'scar' } },
  sparrow: { n: 'Sparrow', job: 'Surety pilot', foe: 1, look: { hair: 'messy', brow: 'light' } },
  mayor: {
    n: 'The mayor of Tallwood',
    job: 'Client',
    look: { hair: 'bald', beard: 'full', glasses: 'round' },
  },
};

// The pilots who fight for the other side. armour: share of the usual. skill: share of the usual error. breaks: share
// of armour left when they have had enough, or 0 for never. hold: holds fire once, when you are nearly done.
//
// fits: what they bring the first time, and afterwards when you like to fight from close or from far.
// lines: what they say as they arrive depends on the last time. `near` and `far` are for when they changed their fit,
// `grudge` for when the other of a pair is no more. The rest: jab when you lose something, breaks, hold, alone and
// after when the other one is down or gone, down, and leaves and betrayed for one who came to talk.
//
// After a mission these flags are set, for each: halloranMet, halloranDown, halloranSpared, halloranChased
const RIVALS = {
  halloran: {
    k: 'kookaburra',
    armour: 1.2,
    skill: 0.8,
    breaks: 0.4,
    hold: 1,
    fits: {
      first: { n: 'duelling lasers', RA: 'laser', LA: 'laser', range: 230, role: 'skirmish' },
      near: { n: 'rail cannon', RA: 'rail', LA: 'llaser', range: 430, role: 'standoff' },
      far: { n: 'autocannons', RA: 'cannon', LA: 'cannon', range: 150, role: 'skirmish' },
    },
    lines: {
      first: 'Good evening. Halloran, Southern Cross Surety. It is a pleasure to be opposed.',
      again: 'We meet again. I’ve been looking forward to it. One gets so tired of farmers.',
      near: 'You like to get close, as I recall. So I have brought something for a distance.',
      far: 'You shot rather well from a long way off. Today I thought we might talk face to face.',
      spared: 'You let me walk, last time. I haven’t forgotten. I am still being paid, I’m afraid.',
      chased: 'You shot at my back. I had thought better of you. Shall we?',
      jab: 'That will want seeing to.',
      breaks: 'I believe that’s mine for today. Good evening to you.',
      hold: 'You’re finished, and we both know it. Go home. I shan’t shoot at somebody who limps.',
      down: 'Oh, well shot. No, no, I can walk from here.',
    },
  },
  mai: {
    k: 'dingo',
    armour: 1.5,
    skill: 0.8,
    breaks: 0.4,
    pair: 'minh',
    fits: {
      first: { n: 'spotter', RA: 'llaser', LA: 'llaser', range: 190, role: 'skirmish' },
      near: { n: 'missiles', LT: 'missile', RA: 'llaser', range: 300, role: 'standoff', cm: 'flare' },
      far: { n: 'raider', RA: 'mg', LA: 'laser', range: 80, role: 'brawl' },
    },
    lines: {
      first: 'I have you. Minh, two hundred metres, by the big tree. There’s no grain, by the way.',
      again: 'Same one as before, Minh. Same bad habits.',
      near: 'You want to come close. I’ve told Minh, and I’m staying over here.',
      far: 'You like it far away. I’m quicker than you are.',
      spared: 'You could have shot me. Minh says that makes us even. I say it makes you slow.',
      chased: 'You chased me for a kilometre. Your turn to run.',
      grudge: 'No jokes today. You know what you did.',
      jab: 'Something fell off you.',
      breaks: 'I’m hit. Minh, I’m out, I’m out!',
      alone: 'Minh? Minh! Leave him. Leave him alone, I’m going!',
      after: 'He’s leaving? Then so am I. We charge for two.',
      down: 'Minh, don’t come back for m—',
    },
  },
  minh: {
    k: 'echidna',
    armour: 1.1,
    skill: 0.9,
    breaks: 0.35,
    pair: 'mai',
    fits: {
      first: { n: 'assault', RA: 'flak', LA: 'laser', LT: 'missile', range: 70, role: 'brawl' },
      near: { n: 'long guns', RA: 'cannon', LA: 'laser', LT: 'missile', range: 240, role: 'standoff' },
      far: { n: 'twin flak', RA: 'flak', LA: 'flak', range: 40, role: 'brawl' },
    },
    lines: {
      first: 'I see it. Stay high, Mai.',
      again: 'You again. Good. I’ve been practising.',
      near: 'Not so close this time.',
      far: 'I’m coming over there.',
      spared: 'You let her go. I noticed. I’ll be quick.',
      chased: 'You shot at my sister while she was running. I’ve thought about it a lot.',
      grudge: 'She had a list of songs for the drive home. I haven’t played it.',
      jab: 'One off.',
      breaks: 'That’s enough. Mai, home.',
      alone: 'Mai? … Mai, say something.',
      after: 'Wait for me.',
      down: 'Go, Mai. Go!',
    },
  },
  sparrow: {
    k: 'quoll',
    armour: 1.1,
    skill: 0.65,
    breaks: 0.4,
    fits: {
      first: {
        n: 'four lasers',
        RA: 'llaser',
        LA: 'laser',
        LT: 'llaser',
        RT: 'llaser',
        range: 180,
        role: 'skirmish',
      },
      near: {
        n: 'hit and run',
        RA: 'llaser',
        LA: 'llaser',
        LT: 'missile',
        range: 270,
        role: 'standoff',
        cm: 'flare',
      },
      far: { n: 'close work', RA: 'mg', LA: 'laser', LT: 'llaser', RT: 'llaser', range: 85, role: 'brawl' },
    },
    lines: {
      first: 'You’re looking for this one, aren’t you? Come and get it, then.',
      again: 'Harbour Control. You’re harder to get rid of than Joss said.',
      near: 'You’re all elbows up close. So I won’t be close.',
      far: 'You shoot like somebody with all day. You haven’t got all day.',
      spared: 'You should’ve finished it in the snow. Joss would have.',
      chased: 'You kept shooting. Joss said you’d be the good ones.',
      jab: 'Joss taught me that. Somebody called Nan taught Joss.',
      breaks: 'All right. All right! I’m going.',
      down: 'She was never mine anyw—',
      leaves: 'I’m meant to stop you. I’m telling you I looked the other way. Tell Nan … no. Just go.',
      betrayed: 'I came to HELP you!',
    },
  },
  voss: {
    k: 'cassowary',
    armour: 1.25,
    skill: 0.85,
    breaks: 0,
    fits: {
      first: {
        n: 'company car',
        RA: 'rail',
        LA: 'laser',
        LT: 'missile',
        range: 260,
        role: 'skirmish',
        cm: 'both',
      },
    },
    lines: {
      first: 'I do so dislike doing this personally. The offer is withdrawn, by the way.',
      again: 'Back again? I did say I was patient.',
      jab: 'That would have been covered, you know.',
      down: 'Do you know what this costs? Do you know what any of it—',
    },
  },
};

const MISSIONS = [
  {
    id: 'raid',
    act: 1,
    teach: 1,
    n: 'No markings',
    place: 'sydney',
    kind: 'waves',
    pay: 300,
    days: 1,
    brief: 'Unmarked machines are coming in on the tide. The port will pay whoever sends them home.',
    with: {
      waves: [
        [{ f: ['magpie', 'magpie'] }],
        [{ f: ['dingo', 'dingo', 'magpie'] }],
        [{ f: ['goanna', 'magpie', 'dingo'] }],
      ],
    },
    talk: [
      ['fergus', 'You’ll be the new lead pilot. Fergus Baird. I run Harbour Control, such as it is.'],
      [
        'fergus',
        'We were a tug and salvage office once. Now we’ve one leaking ship, four pilots, and a bank that rings on Mondays.',
      ],
      ['dot', 'And two mechs. The Currawong’s yours. She pulls left when she’s nervous. Be nice to her.'],
      [
        'fergus',
        'There’s a raid on its way in. No markings, no demands. Third one on this coast since winter.',
      ],
      [
        'fergus',
        'Beat them off and the port pays. Don’t, and I’ll be asking the bank for a day it won’t give me.',
      ],
    ],
    won: [
      [
        'dot',
        'I’ve been over the wrecks. Somebody filed the serial numbers off. Neatly. Raiders don’t own files.',
      ],
      [
        'fergus',
        'Get some rest. Word’s out that somebody on this harbour can shoot, and the phone’s ringing.',
      ],
    ],
    lost: [
      [
        'fergus',
        'They took the fuel, and two of the cranes. The port paid us for turning up. Half of nothing, but it’s something.',
      ],
      ['dot', 'I can fix a mech. I can’t fix a pilot who won’t back off when she’s hot. Think about it.'],
    ],
  },
  {
    id: 'ferries',
    act: 1,
    n: 'Four ferries and an accordion',
    place: 'sydney',
    kind: 'ferries',
    pay: 340,
    days: 2,
    after: ['raid'],
    brief:
      'Families are leaving the harbour for the farms up north. Four old ferries, and somebody who would rather they stayed frightened.',
    talk: [
      ['fergus', 'Four ferries, full. They sail with or without us. I’d like it to be with.'],
      [
        'nan',
        'You’re the new one, then. I taught the last one. Good hands. Went out to the mountains and never came back.',
      ],
      ['nan', 'Stay close to the boats. A pilot who chases kills on an escort is a tourist.'],
    ],
    won: [
      [
        'fergus',
        'They’re through. One of the skippers sent a crate of oranges. And a man with an accordion, whom we’ve sent back.',
      ],
      [
        'nan',
        'Not bad. You looked at the boats more than at the enemy. That can’t be taught, and I’ve tried.',
      ],
    ],
    lost: [
      ['fergus', 'Boats went down. The other ferries got most of them out of the water. Most.'],
      ['nan', 'Sit with it a while. Then get up. That’s all the wisdom there is about that.'],
    ],
  },
  {
    id: 'timber',
    act: 1,
    n: 'Tallwood says no',
    place: 'forest',
    kind: 'town',
    pay: 380,
    days: 4,
    after: ['raid'],
    brief: 'A timber town turned down an insurance salesman. A week later, machines were seen on the ridge.',
    with: {
      waves: [
        [{ f: ['dingo', 'dingo'] }],
        [{ f: ['goanna', 'magpie', 'dingo'] }],
        [{ f: ['kookaburra', 'magpie', 'dingo'] }],
      ],
    },
    rivals: [{ id: 'halloran', at: 3 }],
    talk: [
      [
        'mayor',
        'A lady came. Lovely manners. Southern Cross Surety. For a monthly sum, she said, nothing would happen to us.',
      ],
      ['mayor', 'I said nothing had ever happened to us. She said: exactly.'],
      [
        'fergus',
        'Ten days ago. And now there’s smoke on the ridge. I don’t like coincidences that keep a diary.',
      ],
    ],
    won: [
      ['mayor', 'You’ve a room here for life. It leaks. They all do.'],
      ['fergus', 'That Halloran. “A pleasure to be opposed.” Who talks like that?'],
      ['nan', 'Somebody with a pension.'],
      [
        'mayor',
        'He came down out of the trees with his hat in his hand and asked for the train times. So I gave him a sandwich.',
        { if: 'halloranDown' },
      ],
      [
        'nan',
        'You let him walk. There’s people who’d call that soft. I’ve buried most of them.',
        { if: 'halloranSpared' },
      ],
    ],
    lost: [
      ['mayor', 'We’re signing with the lady. I’ve houses to put back up. Don’t look at me like that.'],
      [
        'fergus',
        'One of them wished us a good evening on the open band. Halloran, he’s called. I hope his tea goes cold.',
      ],
    ],
  },
  {
    id: 'bridge',
    act: 1,
    n: 'The coathanger',
    place: 'sydney',
    kind: 'bridge',
    pay: 460,
    days: 2,
    after: ['ferries', 'timber'],
    brief:
      'If the Harbour Bridge goes, the north shore is an island and pays what it is told to pay. Hold it.',
    talk: [
      ['fergus', 'They’re done testing us. This time it’s the bridge.'],
      [
        'dot',
        'It’ll take a pounding. She was built by people who didn’t trust their own sums and doubled everything.',
      ],
      ['nan', 'Some of them won’t even look at you. Those are the ones to shoot.'],
    ],
    won: [
      ['fergus', 'You’ve a visitor. She let herself in.'],
      [
        'voss',
        'Adelaide Voss, Southern Cross Surety. I watched the whole thing from the hotel. You are wasted on these people.',
      ],
      [
        'voss',
        'I should like to buy your company. The debts too. Everybody keeps their job, and you never have to be brave again.',
      ],
      {
        ask: [
          ['We’re not for sale.', { refused: 1 }, ['voss', 'No. Not yet. Do keep the pen, though.']],
          [
            'Leave your card.',
            { card: 1 },
            ['voss', 'How sensible. It has my private number. Most people only ever get the other one.'],
          ],
          [
            'Did you send them?',
            { asked: 1, refused: 1 },
            ['voss', 'What a thing to say to a woman who sells insurance. Good evening.'],
          ],
        ],
      },
      ['fergus', 'She paid our bank this morning. The whole debt. We owe it to her now.'],
    ],
    lost: [
      [
        'fergus',
        'They’ll sling a new deck in time. They’ve done it before. The ferries are running round the clock.',
      ],
      [
        'voss',
        'Such a pity. Adelaide Voss, Southern Cross Surety. I insure bridges. I should like to buy your company, while it is still one.',
      ],
      {
        ask: [
          [
            'We’re not for sale.',
            { refused: 1 },
            ['voss', 'You will be. I am very patient, and you are very expensive.'],
          ],
          ['Leave your card.', { card: 1 }, ['voss', 'Good. Pride is such a poor sort of roof.']],
        ],
      },
      ['fergus', 'She’s bought our debt from the bank. We owe it to her now.'],
    ],
  },
  {
    id: 'depot',
    act: 2,
    n: 'Lost property',
    place: 'outback',
    kind: 'fort',
    pay: 420,
    days: 5,
    after: ['bridge'],
    brief:
      'The raiders’ fuel goes somewhere. It goes to a walled depot in the desert that is on no map. Break in, or pinch the flag that says whose it is.',
    with: { guard: [['dingo'], ['goanna', 'kookaburra']], turrets: 4 },
    talk: [
      ['wren', 'You don’t know me. That’s how I like it. Call me Wren.'],
      [
        'wren',
        'I followed a fuel truck for nine days. There’s a depot out past the salt. Somebody has painted over the sign.',
      ],
      ['fergus', 'And what do you want for this?'],
      ['wren', 'To be asked again.'],
    ],
    won: [
      ['dot', 'I had a scrape at that paint. Southern Cross Surety. Every crate, every barrel. And these.'],
      [
        'dot',
        'Parts. Same ones, same filed-off numbers as our raiders. She sells the umbrella and she makes the rain.',
      ],
      ['fergus', 'We can’t prove it. Not with a crate. But now we know, and she knows we were there.'],
    ],
    lost: [
      [
        'wren',
        'They burnt the lot before you’d reached the salt. But I got close enough to read a crate. Southern Cross Surety.',
      ],
      ['fergus', 'So she sells the umbrella and makes the rain. And we can’t prove a word of it.'],
    ],
  },
  {
    id: 'trucks',
    act: 2,
    side: 1,
    n: 'Nine days of fuel',
    place: 'outback',
    kind: 'trucks',
    pay: 380,
    days: 4,
    after: ['depot'],
    until: 'missing',
    brief:
      'Every machine Voss owns drinks fuel, and all of it comes down one road in five trucks. Stop them, and her next raid will have to walk.',
    talk: [
      [
        'wren',
        'The fuel truck I followed has four friends. They all leave on the same morning, by the same road.',
      ],
      ['dot', 'You’re not to scratch the fuel. I could run the ship till spring on that.'],
      ['wren', 'They’ll call for help as soon as you say hello. So say it loudly, and say it once.'],
    ],
    won: [
      ['dot', 'I got three barrels out before it all went up. I smell wonderful.'],
      [
        'wren',
        'She’s rationing. Half of her pilots are playing cards. When she does come, she’ll come thin.',
      ],
    ],
    lost: [
      ['wren', 'They got through. I’m told the drivers were given a bonus. And a cake.'],
      ['fergus', 'Then she’s all the fuel she wants, and she knows we want it too.'],
    ],
  },
  {
    id: 'twins',
    act: 2,
    n: 'The road through the trees',
    place: 'forest',
    kind: 'waves',
    weather: 'fog',
    pay: 430,
    days: 4,
    after: ['depot'],
    brief:
      'A convoy of seed grain needs seeing through the forest. It is an easy job, in fog, offered by somebody Fergus has never heard of.',
    with: {
      waves: [
        [{ f: ['magpie', 'dingo', 'dingo'] }],
        [{ f: ['echidna', 'dingo', 'magpie'] }],
        [{ f: ['echidna', 'dingo'] }],
      ],
    },
    rivals: [
      { id: 'mai', at: 3 },
      { id: 'minh', at: 3 },
    ],
    talk: [
      ['fergus', 'Seed grain. Good money, half up front, and the client’s in a hurry.'],
      ['nan', 'Nobody has ever been in a hurry about seed grain.'],
      ['fergus', 'We need the money, Nan.'],
      ['nan', 'Aye. That’s what the client said to somebody, I expect.'],
    ],
    won: [
      ['fergus', 'There was no grain. I’ve checked. There was no client either.'],
      [
        'wren',
        'Two pilots, brother and sister. Minh and Mai Tran. She finds the ground, he does the damage. They’ve never lost anybody who hired them.',
      ],
      ['wren', 'They have now lost an argument.'],
      [
        'wren',
        'One of them won’t be going home. The other one will want to talk to you about that.',
        { if: ['maiDown', '!minhDown'] },
      ],
      [
        'wren',
        'One of them won’t be going home. The other one will want to talk to you about that.',
        { if: ['minhDown', '!maiDown'] },
      ],
    ],
    lost: [
      ['fergus', 'There was no grain. There was no client. There was just us, in the fog, like fools.'],
      ['wren', 'The Tran twins. Minh and Mai. If it’s any comfort, they charge a great deal.'],
    ],
  },
  {
    id: 'devil',
    act: 2,
    n: 'What Nan built',
    place: 'outback',
    kind: 'devil',
    pay: 560,
    days: 5,
    after: ['depot'],
    armour: 0.9,
    brief:
      'A mining town that cancelled its policy says the hills are moving. They have sent a photograph. Nan has gone very quiet.',
    talk: [
      ['fergus', 'It’s the size of a church and it’s walking to Cutler’s Reef.'],
      ['nan', 'It’s a wall layer. Six legs, so it could stand in a storm. I drew it. I was twenty-six.'],
      ['nan', 'It was meant to put a wall round every town on this coast. They told me the money ran out.'],
      [
        'nan',
        'The legs go first. I never liked the legs. And there are vents on its back that I argued about for a year.',
      ],
    ],
    won: [
      ['nan', 'I went out to look at it. It still had my initials on the frame.'],
      ['nan', 'The money didn’t run out. Somebody bought the wall, and left out the wall part.'],
      ['dot', 'I kept you a rivet, Nan.'],
      [
        'dot',
        'And there’s a woman out in the rain with a suitcase full of drawings. I’ve given her a bench.',
      ],
      ['priya', 'Priya Raman. I used to work for Voss. I would like to not say on what. I can build things.'],
    ],
    lost: [
      [
        'nan',
        'It walked straight through the Reef. It was so quiet, for its size. I was always proud of how quiet it was.',
      ],
      ['fergus', 'They’d time to get out. That was you. Remember that part.'],
      ['dot', 'There’s a woman out in the rain with a suitcase full of drawings. I’ve given her a bench.'],
      ['priya', 'Priya Raman. I used to work for Voss. I would like to not say on what. I can build things.'],
    ],
  },
  {
    id: 'missing',
    act: 2,
    n: 'The one before you',
    place: 'mountains',
    kind: 'search',
    pay: 300,
    days: 4,
    after: ['twins', 'devil'],
    brief:
      'Wren has found where the last lead pilot was seen: three places, high up, eight months ago. A green marker and your map lead you to each. Nan is paying for this one herself.',
    talk: [
      ['nan', 'I’m the client. Don’t argue. I’ve a tin.'],
      ['nan', 'Joss Aldous. Best I ever taught. Went to look at a signal in the snow, and that was that.'],
      ['wren', 'Three places. Somebody else has been asking about them, so I’d not dawdle.'],
    ],
    rivals: [{ id: 'sparrow', at: 3 }],
    won: [
      [
        'sparrow',
        'Can you hear me? You can stop looking. I’m Sparrow. It’s Joss’s mech. Joss gave it to me.',
        { if: '!sparrowDown' },
      ],
      [
        'sparrow',
        'Nobody shot anybody. Joss got tired of being poor and right. Voss had an office going. With a window.',
        { if: '!sparrowDown' },
      ],
      [
        'wren',
        'I went through what’s left. It is Joss’s mech. The pilot got out and is gone, and wears smaller boots.',
        { if: 'sparrowDown' },
      ],
      [
        'wren',
        'There was a letter in it, from Joss. Office paper. It’s about the view from the window.',
        { if: 'sparrowDown' },
      ],
      ['nan', 'Alive, then.'],
      {
        if: 'sparrowSpared',
        ask: [
          [
            'Nan taught Joss. She’d teach you.',
            { sparrowDoubt: 1 },
            ['sparrow', '… Is she really that rude? Joss said she threw a boot.'],
          ],
          [
            'Is that what they pay you for? Burning houses?',
            { sparrowDoubt: 1 },
            ['sparrow', 'I don’t do the houses. I just … I don’t do the houses.'],
          ],
          ['Next time you won’t walk away.', {}, ['sparrow', 'Yeah. That’s what Voss says you’re like.']],
        ],
      },
      ['nan', 'I’d a speech ready for a funeral. I’ve nothing at all for this.'],
    ],
    lost: [
      [
        'sparrow',
        'Go home. This is Joss’s mech. Joss is fine. Joss has an office in the city and a window that opens.',
        { if: '!sparrowDown' },
      ],
      ['nan', 'Alive. Working for her. I’d have rather had a grave to be angry at.'],
    ],
  },
  {
    id: 'strike',
    act: 3,
    n: 'High water',
    place: 'sydney',
    kind: 'waves',
    time: 'night',
    pay: 250,
    days: 1,
    after: ['missing'],
    now: 1,
    bare: 1,
    armour: 0.85,
    eased: { trucksWon: 0.9 },
    brief: 'The ship is burning. There is no time to repair anything. Go as you are.',
    with: {
      waves: [
        [{ f: ['dingo', 'magpie', 'magpie'] }],
        [{ f: ['goanna', 'dingo', 'magpie'] }],
        [{ f: ['cassowary', 'dingo'] }],
      ],
    },
    rivals: [{ id: 'halloran', at: 3, if: '!halloranSpared' }],
    talk: [
      ['fergus', 'Get up. Get up! They’re on the wharf. They’re on the ship!'],
      ['dot', 'I’ve nothing ready. Whatever I didn’t mend is still broken. I’m sorry. Go!'],
    ],
    won: [
      ['fergus', 'We’ve still a ship. I wouldn’t call it more than that.'],
      [
        'fergus',
        'I ought to have told you. The money ran out in March. I’ve been paying the wages out of my house.',
      ],
      ['dot', 'We knew, Fergus. You’ve been sleeping in the crane.'],
      [
        'wren',
        'Halloran was meant to lead that. He told them he had a cold. He sends his regards, and says he owes you one evening.',
        { if: 'halloranSpared' },
      ],
    ],
    lost: [
      ['fergus', 'She’s on the bottom. We’ve the slip, two sheds and whatever you walked out in.'],
      [
        'fergus',
        'I ought to have told you. The money ran out in March. I’ve been paying the wages out of my house.',
      ],
      ['dot', 'We knew, Fergus. Pass me that hose.'],
    ],
    sets: { lost: { sunk: 1 } },
    fine: 200,
  },
  {
    id: 'lamps',
    act: 3,
    side: 1,
    n: 'Lights out',
    place: 'mountains',
    kind: 'lamps',
    time: 'night',
    pay: 340,
    days: 3,
    after: ['strike'],
    until: 'fox',
    brief:
      'Voss’s gunship is mended at night, under three great lamps, above the snow line. Mechanics can’t mend what they can’t see.',
    talk: [
      ['priya', 'It is mended every night. It has to be. I did tell them the engines were too good.'],
      ['dot', 'So it can’t fly if nobody can find the spanner.'],
      ['priya', 'Yes. Three lamps. I chose the bulbs.'],
      ['nan', 'Go in slow. Go in dark. And if somebody shouts, stop being slow.'],
    ],
    won: [
      [
        'priya',
        'They are mending it with torches in their teeth. I know those people. They will put a panel on backwards.',
      ],
      ['dot', 'I’ve put a panel on backwards. It’s never the panel you think.'],
    ],
    lost: [
      ['priya', 'They have more lamps now. I am sorry. I should not have chosen such good bulbs.'],
      ['nan', 'Well, they know somebody’s coming. We’ll have to be somebody worse than they expect.'],
    ],
  },
  {
    id: 'leaving',
    act: 3,
    side: 1,
    n: 'Last out of Tallwood',
    place: 'forest',
    kind: 'retreat',
    pay: 360,
    days: 4,
    after: ['strike'],
    brief:
      'Voss is sending everything at Tallwood, to show the coast how it’s done. The town is walking out tonight. Somebody has to be what the raiders chase instead.',
    talk: [
      [
        'mayor',
        'We can’t hold it. I’ve counted what’s on the ridge, twice. I ran out of fingers both times.',
      ],
      [
        'mayor',
        'The children are going by the creek. If something large and loud went the other way, I’d be grateful.',
      ],
      ['nan', 'This isn’t a fight. You’re the bait. Bait that stops to argue gets eaten.'],
      [
        'fergus',
        'The ship will be at the green flag with the ramp down. Don’t be a hero. I can’t afford one.',
      ],
    ],
    won: [
      ['mayor', 'All of us. Every one. Even the dog that bites.'],
      ['mayor', 'We’ve nowhere to live and we’ve never been so pleased. When you need us, you just ring.'],
      ['nan', 'I’ve seen people win battles and do less.'],
    ],
    lost: [
      ['mayor', 'They turned round when you went down. We got most of the way to the creek.'],
      ['fergus', 'They’re out, the ones who could run. Tallwood’s a car park now.'],
    ],
  },
  {
    id: 'fox',
    act: 3,
    n: 'Something with wings',
    place: 'mountains',
    kind: 'fox',
    pay: 600,
    days: 4,
    after: ['strike'],
    armour: 0.95,
    eased: { lampsWon: 0.88 },
    brief:
      'Voss’s gunship keeps the mountain towns quiet. It is hangared above the snow line, and tonight it will be looking for you.',
    talk: [
      ['priya', 'I said I would not say what I worked on. It is that. The gunship.'],
      ['priya', 'I did the engines. They are very good. I am sorry about the engines.'],
      ['dot', 'You’ve been eating my biscuits for weeks, and you didn’t think to mention the engines?'],
      ['priya', 'If you break one engine it can still fly. If you break both, it finds out what it weighs.'],
    ],
    won: [
      ['priya', 'I watched it come down. I thought I would feel worse.'],
      ['fergus', 'Nine towns rang this morning. They’ve stopped paying her. Now she has to win.'],
    ],
    lost: [
      ['priya', 'It is a very good machine. I did tell you. I did not tell you loudly enough.'],
      ['fergus', 'Six towns have signed up again. We’ve one card left.'],
    ],
  },
  {
    id: 'records',
    act: 3,
    n: 'The filing cabinet',
    place: 'outback',
    kind: 'fort',
    pay: 550,
    days: 5,
    after: ['strike'],
    armour: 1.05,
    brief:
      'Every raid Voss ever ordered was written down, because she is that sort of person. The books are in the middle of her fortress, under the flag. Carry them out, or leave nothing standing.',
    talk: [
      ['wren', 'She keeps records. Dates, towns, prices. All of it, under the flag in the middle.'],
      ['fergus', 'Bring those out and she’s finished. In court, in the papers, everywhere.'],
      ['nan', 'Or knock the lot flat and she’s finished by teatime.'],
      ['fergus', 'Aye. And then somebody else rents the building.'],
    ],
    rivals: [
      { id: 'sparrow', at: 'flag', if: ['sparrowDoubt', 'sparrowSpared'], leaves: 14 },
      { id: 'sparrow', at: 'flag', if: ['sparrowMet', '!sparrowDoubt'] },
    ],
    won: [
      [
        'fergus',
        'I’ve read them. All night. There’s a column for how many houses. She had it totalled.',
        { if: 'records' },
      ],
      [
        'wren',
        'Copies have gone to every town with a printing press. I may have kept one.',
        { if: 'records' },
      ],
      ['nan', 'Well. It’s flat.', { if: 'flattened' }],
      [
        'wren',
        'The books burnt with it. I’d have liked to have read them. So would nine towns.',
        { if: 'flattened' },
      ],
    ],
    lost: [
      ['wren', 'She’s moving the books. By boat, tonight. We won’t find them twice.'],
      ['fergus', 'Then it’s the harbour. It was always going to be the harbour.'],
    ],
    // the flag carried home, or everybody in there destroyed
    sets: { won: { records: 1 }, cleared: { flattened: 1 } },
  },
  {
    id: 'stand',
    act: 3,
    n: 'The long tide',
    place: 'sydney',
    kind: 'bridge',
    pay: 800,
    days: 1,
    after: ['fox', 'records'],
    last: 1,
    armour: 1.1,
    eased: { leavingWon: 0.93 },
    brief:
      'Voss is bringing everything she has left to the bridge where you said no to her. So is everybody who ever rang you for help.',
    talk: [
      ['fergus', 'She’s coming herself. She’s brought everybody. I’m to tell you the offer still stands.'],
      [
        'nan',
        'I’ve run machines on this harbour for forty years. I’ve never seen the shore this full. They’ve come to watch you.',
      ],
      [
        'dot',
        'They’ve come to help, you old misery. Tallwood sent a truck of sandwiches.',
        { if: '!leavingWon' },
      ],
      [
        'dot',
        'They’ve come to help, you old misery. Tallwood’s here. All of it. They’ve brought axes.',
        { if: 'leavingWon' },
      ],
      [
        'sparrow',
        'Is this where … I’ve brought Joss’s mech back. I’d like to stay in it, if that’s all right. Just for today.',
        { if: ['sparrowDoubt', 'sparrowSpared'] },
      ],
      ['nan', 'You hold your left arm too low. Get in line.', { if: ['sparrowDoubt', 'sparrowSpared'] }],
      [
        'halloran',
        'Halloran here. I find I have a prior engagement this evening, and shan’t be on the bridge. Good luck to you.',
        { if: 'halloranSpared' },
      ],
      ['fergus', 'Whatever happens. It’s been a privilege being broke with you.'],
    ],
    rivals: [
      { id: 'halloran', at: 2, if: '!halloranSpared' },
      { id: 'mai', at: 3 },
      { id: 'minh', at: 3 },
      { id: 'sparrow', at: 3, if: '!sparrowDoubt' },
      { id: 'sparrow', at: 3, if: ['sparrowDoubt', '!sparrowSpared'] },
      { id: 'voss', at: 4 },
    ],
    guests: [{ id: 'sparrow', if: ['sparrowDoubt', 'sparrowSpared'] }],
    won: [],
    lost: [],
    sets: { won: { stood: 1 }, lost: { fell: 1 } },
  },
  {
    id: 'turncoat',
    act: 3,
    n: 'The window that opens',
    place: 'sydney',
    kind: 'fort',
    pay: 1500,
    days: 1,
    after: ['fox', 'records'],
    if: 'card',
    last: 1,
    armour: 1.1,
    brief:
      'Ring the number on the card. Voss wants one thing done first: the last free yard on the harbour, flattened, by you.',
    talk: [
      [
        'voss',
        'I knew you had kept it. One small job, and then the desk is yours. Joss is so looking forward to the company.',
      ],
      [
        'voss',
        'They have barricaded themselves in on the south shore. You will know some of the faces. Do try not to look.',
      ],
      ['fergus', 'I’ll not stop you. I couldn’t pay you if I did. Just leave the keys.'],
    ],
    won: [],
    lost: [],
    sets: { won: { bought: 1 }, cleared: { bought: 1 }, lost: { fell: 1 } },
  },
];

// Odd jobs. One of those with `here` is always on offer, where you are and never hard, so nobody is ever stuck. The
// rest take turns, and those nobody has seen for longest come first.
//   weather  always then. bare: no repairs between waves
//   from     the first act it turns up in. in: the only places for it. wild: anywhere but the city. time: always then
//   known    rivals you have met may turn up
//   waves    lines of enemies for each act, or `with`, for each act, for a mission of another kind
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
        ['echidna', 'goanna'],
      ],
      3: [
        ['goanna', 'goanna'],
        ['echidna', 'kookaburra', 'dingo'],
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
      3: { escort: ['goanna', 'dingo', 'magpie'], more: ['echidna', 'dingo'] },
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
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['echidna', 'goanna', 'dingo'] }]] },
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
          ['echidna', 'dingo'],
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
          ['echidna', 'magpie'],
        ],
      },
      3: {
        groups: [
          ['goanna', 'dingo'],
          ['kookaburra', 'dingo'],
          ['echidna', 'magpie'],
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
        ['kookaburra', 'kookaburra', 'echidna'],
      ],
    },
  },
  {
    id: 'pests',
    by: 'rust',
    n: 'Pest control',
    pay: 170,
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
        ['frogmouth', 'dingo'],
        ['frogmouth', 'goanna', 'magpie'],
      ],
      3: [
        ['frogmouth', 'goanna', 'dingo'],
        ['frogmouth', 'kookaburra', 'dingo'],
        ['frogmouth', 'cassowary'],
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
      'A beekeeper says they aren’t his. They took the washing, the weathercock and a corner off the pub. He’d still like to know how it’s done.',
    waves: {
      2: [['frogmouth'], ['frogmouth', 'dingo', 'magpie']],
      3: [
        ['frogmouth', 'dingo'],
        ['frogmouth', 'frogmouth'],
        ['frogmouth', 'echidna', 'dingo'],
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
      2: { waves: [[{ f: ['frogmouth', 'magpie'] }], [{ f: ['frogmouth', 'goanna', 'dingo'] }]] },
      3: { waves: [[{ f: ['frogmouth', 'dingo', 'dingo'] }], [{ f: ['frogmouth', 'echidna', 'dingo'] }]] },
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
        waves: [
          [{ f: ['goanna', 'dingo'] }],
          [{ f: ['echidna', 'dingo'] }],
          [{ f: ['cassowary', 'goanna'] }],
        ],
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
      3: { guard: [['dingo', 'magpie'], ['goanna', 'kookaburra'], ['echidna']], turrets: 4 },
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
        more: [['goanna', 'dingo'], ['echidna', 'dingo'], ['goanna']],
      },
    },
  },
  {
    id: 'keeper',
    by: 'port',
    in: ['reef'],
    n: 'The keeper’s complaint',
    pay: 225,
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
        ['echidna', 'goanna'],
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
        ['echidna', 'goanna'],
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
      2: [['goanna'], ['goanna'], ['echidna']],
      3: [['goanna', 'magpie'], ['echidna'], ['cassowary']],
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
          ['echidna', 'goanna'],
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
          ['echidna', 'dingo'],
        ],
        ahead: ['goanna'],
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
        ['echidna', 'magpie'],
      ],
      3: [
        ['goanna', 'goanna'],
        ['echidna', 'goanna', 'magpie'],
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
        ['echidna', 'goanna'],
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
          ['echidna', 'dingo'],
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
      3: { guard: [['goanna', 'kookaburra'], ['echidna'], ['dingo', 'magpie']], turrets: 5 },
    },
  },
  {
    id: 'thorn',
    by: 'mine',
    from: 3,
    kind: 'devil',
    n: 'A thorny matter',
    pay: 420,
    days: 3,
    brief:
      'Six legs, four guns, and it’s asleep in somebody’s barley. He only wants the barley. You can keep what’s left of the legs.',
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
        ['echidna', 'dingo'],
      ],
      3: [
        ['echidna', 'goanna'],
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
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['echidna', 'goanna', 'dingo'] }]] },
    },
  },
  {
    id: 'whales',
    by: 'port',
    in: ['plain'],
    n: 'Whale watching',
    pay: 215,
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
        ['echidna', 'kookaburra'],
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
          ['echidna', 'kookaburra', 'dingo'],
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
          ['echidna', 'goanna', 'dingo'],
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
      3: { waves: [[{ f: ['goanna', 'dingo', 'magpie'] }], [{ f: ['echidna', 'goanna', 'dingo'] }]] },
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
    kind: 'bilby',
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
      3: { escort: ['goanna', 'dingo', 'magpie'], more: ['echidna', 'dingo'] },
    },
  },
  {
    id: 'swim',
    by: 'raid',
    in: ['pit'],
    n: 'No swimming',
    pay: 220,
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
        ['echidna', 'kookaburra'],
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
        ['echidna', 'kookaburra', 'dingo'],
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
        ['echidna', 'kookaburra'],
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
          ['echidna', 'goanna', 'dingo'],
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
        ['echidna', 'kookaburra'],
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
        ['echidna', 'kookaburra'],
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
        ['echidna', 'dingo', 'magpie'],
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
        ['echidna', 'dingo', 'magpie'],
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
        ['echidna', 'dingo', 'magpie'],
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
        ['echidna', 'dingo', 'magpie'],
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
        ['echidna', 'dingo', 'magpie'],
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

// the first one whose flag is set is how it ends
const ENDINGS = [
  {
    if: 'bought',
    n: 'A window that opens',
    text: [
      'The desk is real wood. The window opens. Nobody rings on Mondays.',
      'The towns pay on the first of the month, and nothing happens to them. You sign the forms that say how much nothing costs.',
      'Joss brings you a coffee. Down on the slip somebody has bought the old ship for scrap, and is painting a new name over “Harbour Control”. She makes the letters very carefully. She has one pilot and no money at all.',
    ],
  },
  {
    if: 'fell',
    n: 'Low water',
    text: [
      'The harbour signs. It takes an afternoon.',
      'You find Fergus on the slip with a kettle and a list of names: pilots, towns, people who owe him a favour. “I was a tug man,” he says. “You don’t win against the tide. You wait six hours.”',
      'The bridge can still be held. It only takes somebody to go back and try.',
    ],
    again: 1,
  },
  {
    if: 'records',
    n: 'In black and white',
    text: [
      'They printed all of it. The dates, the towns, the prices, and the column she had totalled.',
      'Adelaide Voss was arrested at the hotel, at breakfast. She asked whether she might finish her egg. Every policy in the country was torn up inside a week, and for the first time in years it rained and was only rain.',
      'Nan has a letter from a town that wants a wall. A real one. She has got her old drawings out, and is being rude about the legs.',
      'The bank rang on Monday. Fergus let it ring.',
    ],
  },
  {
    n: 'Gone by teatime',
    text: [
      'Southern Cross Surety is a hole in the desert and a row of empty offices. Voss was seen getting on a boat, with one suitcase and no hurry.',
      'The towns cheered you through the streets. Then they went home, and looked at the ridge, and wondered who was on it.',
      'On Friday a man came to the slip. Lovely manners. For a monthly sum, he said, Harbour Control could see to it that nothing happened to anybody.',
      'Fergus looked at you. You both looked at the bridge. “It’s a good question,” he said. “What do we say to him?”',
    ],
  },
];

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
    skills: { cool: 2 },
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
    skills: { orders: 2, cool: 1 },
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
    skills: { load: 2 },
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
    skills: { cool: 2 },
  },
  {
    n: 'Wes',
    about: 'Asks a lot of questions. Some of them are good.',
    look: { hair: 'spike', glasses: 'round' },
    skills: { decoy: 1 },
  },
  {
    n: 'Oskar',
    about: 'Ran the lights and the sound for the opera. Can make a whole theatre look the other way.',
    look: { hair: 'slick', glasses: 'round', beard: 'thin' },
    skills: { ew: 2 },
  },
  {
    n: 'Ada',
    about: 'Built her own machine out of a hay baler. It walked. Once.',
    look: { hair: 'bob', glasses: 'round', mark: 'smudge' },
    skills: { guns: 2 },
  },
];

// what became of the others, after any of the endings
const EPILOGUE = [
  {
    if: ['leaked', 'stood'],
    text: 'Wren sends back every plan you ever sold, in one envelope, unopened. “I was curious whether you would,” says the note.',
  },
  {
    if: ['halloranSpared', 'stood'],
    text: 'A postcard comes from Halloran, who has taken up sailing. “Dreadful at it,” he writes. “Nobody shoots.”',
  },
  {
    if: ['halloranDown', 'stood'],
    text: 'Halloran walked to the station and took the early train. He left his hat with the mayor of Tallwood, who wears it on Sundays.',
  },
  {
    if: ['sparrowDoubt', 'sparrowSpared', 'stood'],
    text: 'Sparrow holds her left arm higher now. Nan has not said that it is right. She has only stopped saying that it is wrong.',
  },
  {
    if: ['maiSpared', 'minhSpared', 'stood'],
    text: 'The Tran twins send an invoice for the evening: two pilots, half a battle. Fergus frames it.',
  },
  {
    if: ['maiDown', '!minhDown', 'stood'],
    text: 'Minh Tran came to the slip once, and stood there a while. Nobody knew what to say to him, and he didn’t say anything either.',
  },
  {
    if: ['minhDown', '!maiDown', 'stood'],
    text: 'Mai Tran came to the slip once, and stood there a while. Nobody knew what to say to her, and she didn’t say anything either.',
  },
];

// What Sunny, Wren and Priya have to offer, in their own words. from: the flag that says you have met them. The rules
// behind it are in deals.js
const HELPERS = {
  sunny: {
    from: 'raidMet',
    hello:
      'Sunny Marchetti. I used to be a lawyer, and then I was a warning to other lawyers. Let me read things for you.',
    plain: 'Plain contract. You do it, they pay. I’m almost disappointed.',
    nine: 'Page nine is fine. Don’t read page nine.',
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
    from: 'depotMet',
    hello: 'Ask me one thing. Not two. Two makes people curious.',
    after: 'That’s your one.',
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
    from: 'devilMet',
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
      k: 'echidna',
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
      k: 'currawong',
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
    n: 'Bunkhouse',
    who: 'fergus',
    d: 'More beds, and a stove that works.',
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
    does: 'Mends # of the damage on the way home, for nothing',
    say: 'We can weld on the way home. Nobody look down.',
  },
  hold: {
    n: 'Hold',
    who: 'sunny',
    d: 'Room for more of what they left lying about.',
    does: 'Carry # home from the wrecks',
    say: 'A bigger hold. I’ve never been so moved by an empty room.',
  },
  berth: {
    n: 'Sick berth',
    who: 'pham',
    d: 'A surgeon’s table and somebody to hold the lamp.',
    does: 'Pilots who are shot down are killed or badly hurt # less often',
    say: 'I can start on them in the air. It matters more than you would think.',
  },
};
const SHIP = {
  n: 'The Shearwater',
  d: 'An old survey airship. Your whole squad hangs under it, and nobody has ever counted the patches.',
};

const STORY = {
  id: 'tide',
  n: 'The Long Tide',
  company: 'Harbour Control',
  about:
    'Fifteen missions, a leaking ship and more debt than money. You lead the last independent company on the harbour. Somebody is selling protection to every town on the coast, and somebody is making sure they need it.',
  people: PEOPLE,
  missions: MISSIONS,
  rivals: RIVALS,
  epilogue: EPILOGUE,
  helpers: HELPERS,
  lesson: LESSON,
  jobs: JOBS,
  factions: FACTIONS,
  rooms: ROOMS,
  ship: SHIP,
  endings: ENDINGS,
  // who comes with you, and what the company owns on the first day. `loan` mechs are always there and cost nothing
  crew: CREW,
  recruits: RECRUITS,
  mechs: [{ k: 'currawong' }, { k: 'wagtail' }, { k: 'quokka', loan: 1 }],
};

export { STORY };
