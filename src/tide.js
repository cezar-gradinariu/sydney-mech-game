// The Long Tide: the story of the campaign, as data. company.js plays whatever is in here, and knows no names.
// docs/story.md tells it in one go.
//
// Lines of talk are [who, what they say]. Either can have a third part, { if: 'flag' } or { if: '!flag' }, for what only
// some players hear. { ask: [...] } stops for an answer: what you say, what it sets, and the reply.
//
// A mission:
//   after    the missions that must be behind you, won or lost
//   place    where, from PLACE in balance.js. weather and time: from there too
//   kind     how it is fought, from missions.js. with: what to change about it
//   armour   how much thicker the enemy's is. bare: no repairs between waves
//   pay      in thousands. days: how long it takes, there and back
//   now      follows at once, with no time to repair
//   talk, won, lost    what is said before and after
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

const MISSIONS = [
  {
    id: 'raid',
    act: 1,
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
      [
        'fergus',
        'One of them spoke to us on the open band. Name of Halloran. Said it had been “a pleasure to be opposed”. Who talks like that?',
      ],
      ['nan', 'Somebody with a pension.'],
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
        [{ f: ['echidna', 'echidna'] }],
      ],
    },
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
    ],
    lost: [
      [
        'nan',
        'It walked straight through the Reef. It was so quiet, for its size. I was always proud of how quiet it was.',
      ],
      ['fergus', 'They’d time to get out. That was you. Remember that part.'],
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
      'Wren has found where the last lead pilot was seen: three places, high up, eight months ago. Nan is paying for this one herself.',
    talk: [
      ['nan', 'I’m the client. Don’t argue. I’ve a tin.'],
      ['nan', 'Joss Aldous. Best I ever taught. Went to look at a signal in the snow, and that was that.'],
      ['wren', 'Three places. Somebody else has been asking about them, so I’d not dawdle.'],
    ],
    won: [
      ['sparrow', 'You can stop looking. This is Joss’s mech. I’m Sparrow. Joss gave it to me.'],
      [
        'sparrow',
        'Nobody shot anybody. Joss got tired of being poor and right. Voss had an office going. With a window.',
      ],
      ['nan', 'Alive, then.'],
      ['nan', 'I’d a speech ready for a funeral. I’ve nothing at all for this.'],
    ],
    lost: [
      [
        'sparrow',
        'Go home. This is Joss’s mech. Joss is fine. Joss has an office in the city and a window that opens.',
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
    brief: 'The ship is burning. There is no time to repair anything. Go as you are.',
    with: {
      waves: [
        [{ f: ['dingo', 'magpie', 'magpie'] }],
        [{ f: ['goanna', 'dingo', 'magpie'] }],
        [{ f: ['cassowary', 'dingo'] }],
      ],
    },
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
    id: 'fox',
    act: 3,
    n: 'Something with wings',
    place: 'mountains',
    kind: 'fox',
    pay: 600,
    days: 4,
    after: ['strike'],
    armour: 0.95,
    brief:
      'Voss’s gunship keeps the mountain towns quiet. It is hangared above the snow line, and tonight it will be looking for you.',
    talk: [
      ['priya', 'Priya Raman. I used to work for her. I would like to not say on what.'],
      ['priya', 'On that. The gunship. I did the engines. They are very good. I am sorry about the engines.'],
      ['dot', 'She turned up in the rain with a suitcase full of drawings. I’ve given her a bench.'],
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
    brief:
      'Voss is bringing everything she has left to the bridge where you said no to her. So is everybody who ever rang you for help.',
    talk: [
      ['fergus', 'She’s coming herself. She’s brought everybody. I’m to tell you the offer still stands.'],
      [
        'nan',
        'I’ve run machines on this harbour for forty years. I’ve never seen the shore this full. They’ve come to watch you.',
      ],
      ['dot', 'They’ve come to help, you old misery. Tallwood sent a truck of sandwiches.'],
      ['fergus', 'Whatever happens. It’s been a privilege being broke with you.'],
    ],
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

// always on offer, so nobody is ever stuck. `grim` is the line of enemies for each act
const JOBS = [
  {
    id: 'watch',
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
];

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

const STORY = {
  id: 'tide',
  n: 'The Long Tide',
  company: 'Harbour Control',
  about:
    'Twelve missions, a leaking ship and more debt than money. You lead the last independent company on the harbour. Somebody is selling protection to every town on the coast, and somebody is making sure they need it.',
  people: PEOPLE,
  missions: MISSIONS,
  jobs: JOBS,
  endings: ENDINGS,
  // who comes with you, and what the company owns on the first day. `loan` mechs are always there and cost nothing
  crew: ['Bluey', 'Kez', 'Macca', 'Jaz'],
  mechs: [{ k: 'currawong' }, { k: 'wagtail' }, { k: 'quokka', loan: 1 }],
};

export { STORY };
