// Paper Water: the story of the campaign, as data. company.js plays whatever is in here, and knows no names.
// docs/story.md tells it in one go. What isn't story, such as odd jobs and factions, is in harbour.js.
//
// Lines of talk are [who, what they say]. Either can have a third part, { if: 'flag' }, for what only some players hear.
// It can also hold { mood: 'glad' }, or plain, low or sharp: the face they pull. Without it, comic.js makes a guess.
// `has` in company.js says what can stand there: `!flag`, `a|b`, `pumps>=6`, `chair:river`, or a list. Three things stop
// for an answer, and can have an `if` of their own:
//   { ask: [...] }     what you say, what it sets, the reply, and { if, cost, why } for one that isn't always there or free
//   { claim: 'id' }    what becomes of a claim: collect it, let Voss have it, or put it in the tin
//   { due: 'first' }   the Auditor, and what you pay with
// { chairs: 1 } shows who would sit down with whom.
//
// A mission:
//   after    the missions that must be behind you, won or lost
//   place    where, from PLACE in balance.js. weather and time: from there too
//   kind     how it is fought, from missions.js. with: what to change about it. In it, `says` is what is said on the radio
//            and when: `moment` in rivals.js
//   armour   how much thicker the enemy's is. bare: no repairs between waves
//   pay      in thousands. days: how long it takes, there and back. pays: for a way of winning with a price of its own
//   now      follows at once, with no time to repair. alone: nobody goes with you, and why
//   talk, won, lost    what is said before and after
//   rivals   named pilots who turn up: who, when (at: the number of a wave or a group, or `flag` once you carry the
//            fort's), if what, and `leaves` for one who has not come to fight
//   guests   who fights beside you, and if what
//   side     can be left out. until: the mission after which it is too late
//   eased    flags that make it easier, and by how much: a share of the enemy's armour
//   either   other ways it can go: the first whose `if` is so replaces what it says
//   teach    Nan teaches you while you fight, unless you would rather not. See `lesson`
//   moss     the tanks in the laboratory matter to somebody
//   sets     flags for how it ended: won, lost, or a way of winning the mission has of its own
//
// Set by itself after a mission: its id with Met, and with Won or Lost.
import {
  CREW,
  FACTIONS,
  HELPERS,
  JOBS,
  LANDS,
  LEAVES,
  LESSON,
  PRACTICE,
  RECRUITS,
  ROOMS,
  SECOND,
  SHIP,
} from './harbour.js';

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
  // foe: from when on you know it
  voss: {
    n: 'Adelaide Voss',
    job: 'Southern Cross Surety',
    foe: 'clientMet',
    look: { hair: 'wave', collar: 'high' },
  },
  auditor: {
    n: 'The Auditor',
    job: 'Southern Cross Surety',
    foe: 'clientMet',
    look: { hair: 'bald', glasses: 'square', collar: 'high' },
  },
  halloran: {
    n: 'Halloran',
    job: 'Surety pilot',
    foe: 1,
    look: { hair: 'short', beard: 'moustache', collar: 'high' },
  },
  minh: { n: 'Minh Tran', job: 'Surety pilot', foe: 1, look: { hair: 'spike', brow: 'heavy' } },
  mai: { n: 'Mai Tran', job: 'Surety pilot', foe: 1, look: { hair: 'spike', mark: 'scar' } },
  sparrow: { n: 'Sparrow', job: 'Surety pilot', foe: 1, look: { hair: 'messy', brow: 'light' } },
  nine: { n: 'Unit Nine', job: 'Surety machine', foe: 1, look: { hair: 'bald', glasses: 'dark' } },
  // Nan, on the wrong side of you
  oldhand: {
    n: 'Nan Kelleher',
    job: 'In the gate',
    foe: 1,
    look: { hair: 'curls', mark: 'scar', brow: 'heavy' },
  },
  mayor: {
    n: 'The mayor of Tallwood',
    job: 'Has kept you a room',
    look: { hair: 'bald', beard: 'full', glasses: 'round' },
  },
  guard: { n: 'A guard', job: 'Out of the fight', look: { hair: 'short', brow: 'light' } },
  kaye: { n: 'Kaye', job: 'Runs the weir', look: { hair: 'wave', brow: 'heavy', glasses: 'round' } },
  tyson: { n: 'Tyson', job: 'Keeps the gates', look: { hair: 'curls', brow: 'heavy' } },
  nora: { n: 'Nora', job: 'Speaks for downriver', look: { hair: 'bun', collar: 'plain' } },
  bess: { n: 'Bess Tully', job: 'Drives the water truck', look: { hair: 'messy', hat: 'cap' } },
  len: { n: 'Len Kelleher', job: 'Water Board', look: { hair: 'short', glasses: 'round', collar: 'coat' } },
  joss: { n: 'Joss Aldous', job: 'Lead pilot, once', look: { hair: 'messy', beard: 'thin' } },
  // who speaks for the factions
  iris: FACTIONS.port.p,
  gus: FACTIONS.rust.p,
  celia: FACTIONS.mine.p,
  kit: FACTIONS.raid.p,
  hallam: FACTIONS.root.p,
};

// Water you hold a certificate for. from: since when. at: the mission that settles it. s: its short name. who: whose
// chair it is. drinks: what is said of it while it lies in the tin. says: the reply to each answer
const CLAIMS = {
  menindee: {
    n: 'the weir at Menindee',
    s: 'Menindee',
    from: 'markingsMet',
    at: 'gauges',
    who: 'river',
    d: 'All the water behind one weir on the Darling. Eleven towns drink it, one below the other.',
    drinks: 'Kaye runs the gates, and the eleven towns go on drinking.',
    says: {
      cashed: [
        'kaye',
        'It’s that wheel there. Turn it left to shut. You can do it yourself, because I’m not going to.',
      ],
      sold: ['fergus', 'She’s sending somebody round. She said we don’t have to be there.'],
      kept: ['sunny', 'Leave it in the tin for now. I’ve got a feeling about that one.'],
    },
  },
  tanks: {
    n: 'the railway tanks',
    s: 'Railway tanks',
    from: 'bridgeMet',
    at: 'railway',
    who: 'raid',
    d: 'Four iron tanks on the Nullarbor, filled for steam engines that don’t come any more.',
    drinks: 'Four hundred people the coast turned away are living round them.',
    says: {
      cashed: ['bess', 'Right. I’ll go and tell them. No, you stay here.'],
      sold: ['bess', 'You sold it? Who to? So you don’t even know when they’re coming.'],
      kept: ['bess', 'You’re putting it in a tin? And that’s it? Sorry, I need to sit down.'],
    },
  },
  quench: {
    n: 'the quench bore',
    s: 'Quench bore',
    from: 'propertyMet',
    at: 'property',
    who: 'rust',
    d: 'It was sunk to cool hot steel. The Ironmongers pay their rent with it when they have nothing else.',
    drinks: 'The breakers and their children drink it. It tastes of nails.',
    says: {
      cashed: ['gus', 'Fair enough, it’s yours. That was our rent. I’ll tell the kids the tap’s broken.'],
      sold: [
        'gus',
        'You sold it to HER? I’d have given you double! I mean, I haven’t got double, but I’d have found it.',
      ],
      kept: ['gus', 'You what? No. Nobody does that. Tink, go and check we’ve still got the spoons.'],
    },
  },
  cutler: {
    n: 'the Cutler’s Reef bore',
    s: 'Cutler’s Reef',
    from: 'builtMet',
    at: 'built',
    who: 'mine',
    d: 'The deepest bore in the Red centre. The town came for the iron, and stayed for this.',
    drinks: 'A mining town drinks it, and signs for it in triplicate.',
    says: {
      cashed: ['celia', 'I’ll need that in writing. I’ve got nine hundred people to tell.'],
      sold: ['celia', 'I see. On the form, under cause, I’m putting your name.'],
      kept: ['celia', 'I haven’t got a form for that. I’ll have to make one up.'],
    },
  },
  spring: {
    n: 'the spring above the laboratory',
    s: 'The spring',
    from: 'lastoutMet',
    at: 'lastout',
    who: 'root',
    d: 'The only clean water in the river, because it comes out above the laboratory and not below.',
    drinks: 'The Understorey drink it. So does something else, at night. Nobody has asked what.',
    says: {
      cashed: [
        'hallam',
        'Take it. We will drink from further down. We have done that before, and you can see what it did.',
      ],
      sold: ['hallam', 'So our spring belongs to somebody we have never met. How strange for her.'],
      kept: [
        'hallam',
        'Thank you. Something is about to flower where you are standing. You may want to move.',
      ],
    },
  },
  harbour: {
    n: 'the harbour main',
    s: 'Harbour main',
    from: 'waterMet',
    at: 'water',
    who: 'port',
    d: 'The last mile of the long pipe from inland. It runs under the dock streets, and under your own slip.',
    drinks: 'The dock streets go on drinking, and so do you.',
    says: {
      cashed: ['fergus', 'You know that’s us, don’t you? That’s the tap in our own galley.'],
      sold: ['iris', 'You have sold the harbour its own water. I am going to need a bigger folder.'],
      kept: [
        'iris',
        'I had prepared a speech for this. It was not a kind one. Now I suppose I must thank you.',
      ],
    },
  },
};
// who a claim that was kept brings to the table. never: a flag that keeps them away all the same
const CHAIRS = {
  river: { n: 'The river', who: 'Kaye, for eleven towns' },
  rust: { n: 'The Ironmongers', who: 'Gus Petrakis' },
  port: { n: 'The Port Trust', who: 'Iris Blackwood' },
  raid: { n: 'The Stragglers', who: 'Kit Moran', never: 'raided' },
  mine: { n: 'Red Range', who: 'Celia Thorne' },
  root: { n: 'The Understorey', who: 'Dr Maud Hallam' },
};
// three pairs who can't be in a room together: the second walks out. settled: the flag that ends it. after: once it has
const QUARRELS = [
  {
    pair: ['river', 'rust'],
    settled: 'motors',
    about: 'The Ironmongers took the motors off the weir gates at Menindee, and sold them.',
    after: 'You carried the gate motors home. Tyson has bolted them back on, and counted the bolts.',
  },
  {
    pair: ['port', 'raid'],
    settled: 'gateOpen',
    about:
      'When the sea rose, the Port let in four hundred families and shut the gate. The Stragglers were numbers 401 and up.',
    after: 'The gate of your slip is open, and their boats are inside it.',
  },
  {
    pair: ['mine', 'root'],
    settled: ['tanksWhole', 'mossSent'],
    about: 'Red Range lost nine people to the laboratory, and wants it burnt.',
    after: 'The bore at Cutler’s Reef had turned salt. The moss is growing in it, and Red Range is drinking.',
  },
];

// Who offers a duel for a mech (dare.js). n and brief: the offer on the board. again: when they have one of yours. in: as it
// begins. yields: when they give up. lost: in the report, when you have
const DARES = {
  halloran: {
    n: 'A letter, by hand',
    brief:
      'Halloran has written to you, with a stamp on it. One mech each, nobody else within a mile, and whoever is still standing keeps both.',
    again:
      'Halloran writes that your mech is running beautifully, and asks whether you would care to try for it.',
    in: 'You came alone. I am glad. I told my people to stay at home as well, and they were rather hurt.',
    yields: 'That’s quite enough, thank you. She’s yours. Do watch the left knee, it sticks when it’s cold.',
    lost: 'That was well fought, and I shall tell anybody who asks. I’ll see she’s looked after.',
  },
  mai: {
    n: 'Only the one Tran',
    brief: 'Mai Tran has a bet on with Minh, and you’re in it. One mech each, and the loser walks home.',
    again: 'Mai Tran says your mech pulls to the left, and that you can have it back if you can take it.',
    in: 'Minh’s at home, with the radio on. Say hello. Right, just you and me.',
    yields: 'All right, stop! It’s yours. You can explain it to Minh.',
    lost: 'Minh, did you hear that? I’ve got a new one. No, you can’t drive it.',
  },
  minh: {
    n: 'The other Tran',
    brief:
      'Minh Tran wants to find out how he does without his sister in his ear. One mech each, and the loser walks home.',
    again: 'Minh Tran has your mech, and thinks it only fair to give you another go at it.',
    in: 'Mai doesn’t know I’m here. Let’s be quick about it.',
    yields: 'That’s me done. Take it. I’ll ring Mai for a lift.',
    lost: 'I won? I won. She’ll never believe it.',
  },
  sparrow: {
    n: 'No help from anybody',
    brief:
      'Sparrow wants to win something without anybody helping. One mech each, no friends, and the winner takes both home.',
    again: 'Sparrow feels bad about your mech. Not bad enough to hand it back, but you can come and try.',
    in: 'You really did come alone. I thought you’d bring somebody. I nearly did.',
    yields: 'Stop, stop, I’m getting out! She’s yours. Be nice to her, will you? She doesn’t like the cold.',
    lost: 'I did it? I did it! Sorry. Do you want a lift? I’ve room for two now. That came out wrong.',
  },
};
// The pilots who fight for the other side. armour: share of the usual. skill: share of the usual error. breaks: share
// of armour left when they have had enough, or 0 for never. hold: holds fire once, when you are nearly done. yours: comes
// in the mech you have driven most, with guns against the way you fight.
//
// fits: what they bring the first time, and afterwards when you like to fight from close or from far.
// lines: what they say as they arrive depends on the last time. `near` and `far` are for when they changed their fit,
// `grudge` for when the other of a pair is no more. The rest: jab when you lose something, hot when you are running hot,
// low when they are nearly beaten, breaks, hold, alone and after when the other one is down or gone, down, and leaves and
// betrayed for one who came to talk.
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
      first:
        'I have you. Minh, two hundred metres, under the gauge. It’s a nice riverbed, this. Mind the bottles.',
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
    k: 'koala',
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
      first: 'This is his old mech, before you ask. He gave it to me. Nobody’s shooting today, all right?',
      again: 'Harbour Control. You’re harder to get rid of than Joss said.',
      near: 'You’re all elbows up close. So I won’t be close.',
      far: 'You shoot like somebody with all day. You haven’t got all day.',
      spared: 'You let me walk. Joss said you’d be the sort.',
      chased: 'You kept shooting. Joss said you’d be the good ones.',
      jab: 'Joss taught me that. Somebody called Nan taught Joss.',
      breaks: 'All right. All right! I’m going.',
      down: 'She was never mine anyw—',
      leaves:
        'Don’t shoot. I’m only here to mind him. I bring the biscuits. … What’s that? That isn’t one of ours. Is it?',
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
      first:
        'I do so dislike doing this personally. You never could prove it, could you? I did wonder whether you’d mind.',
      again: 'Back again? I did say I was patient.',
      jab: 'That would have been covered, you know.',
      down: 'There’s no money, you know. If they stop paying, there never was any. I only wanted nothing to happen to any—',
    },
  },
  // what Joss taught it, and what it has seen of you since
  nine: {
    yours: 1,
    armour: 1.35,
    skill: 0.7,
    breaks: 0,
    lines: {
      first: 'Good afternoon. You are both overdue.',
      again: 'Good afternoon. I have prepared. You lean to the right before you fire.',
      jab: 'You usually turn away now. Please do.',
      hot: 'You are at ninety. You will stop soon. You always do.',
      low: 'This was not in the examples.',
      down: 'Thank you. That was new.',
    },
  },
  // Nan, in the mech she taught you in
  oldhand: {
    // nobody pays for this one
    free: 1,
    k: 'frilled',
    armour: 1.7,
    skill: 0.6,
    breaks: 0,
    fits: {
      first: { n: 'by the book', RA: 'cannon', LA: 'laser', LT: 'missile', range: 170, role: 'skirmish' },
    },
    lines: {
      first: 'You’re late. I taught you better than that.',
      again: 'Back again? Then listen this time.',
      jab: 'Left. You always forget your left.',
      hot: 'There’s a whole harbour there. I told you that the first night. Stand in it.',
      low: 'Well, that was very nice. Who taught you that?',
      down: 'That’ll do. That’ll do. I’m getting out.',
    },
  },
  // whoever comes to the pumps for the river, or against you
  bess: {
    k: 'tassie',
    by: 'river',
    armour: 1,
    skill: 0.9,
    breaks: 0.35,
    fits: {
      first: { n: 'what was in the shed', RA: 'cannon', LA: 'mg', range: 110, role: 'brawl' },
    },
    lines: {
      first: 'I drove those people out of there. Two hundred trips. You could have been carrying something.',
      again: 'You again. I haven’t the petrol for this.',
      jab: 'That’s for the third tank.',
      breaks: 'I’ve people waiting. I’m going.',
      down: 'Somebody’ll have to do the water run. It’s Tuesday.',
    },
  },
};

const MISSIONS = [
  /* ---------- act 1: paper ---------- */
  {
    id: 'markings',
    act: 1,
    teach: 1,
    n: 'No markings',
    place: 'sydney',
    kind: 'waves',
    weather: 'rain',
    time: 'night',
    pay: 150,
    days: 1,
    brief: 'Unmarked machines are coming in on the tide. The Port Trust will pay whoever sends them home.',
    with: {
      waves: [
        [{ f: ['magpie', 'magpie'] }],
        [{ f: ['dingo', 'dingo', 'magpie'] }],
        [{ f: ['goanna', 'magpie', 'dingo'] }],
      ],
      // the last wave has come for something
      tank: 3,
      says: {
        'wave:1': [
          ['nan', 'I’m Nan Kelleher. I taught the last one. Learn to walk before you start shooting.'],
        ],
        'wave:2': [['nan', 'You’re getting hot. You’re standing next to a whole harbour. Get in it.']],
        'wave:3': [['dot', 'They went straight past the money. What do they want with a water tank?']],
        tank: [['fergus', 'Who shoots a tank?']],
      },
    },
    talk: [
      ['fergus', 'You’ll be the new lead pilot, then. I’m Fergus Baird. I run this place, such as it is.'],
      ['dot', 'You’ve got the Frilled Lizard. She pulls left when she’s nervous, so be nice to her.'],
      [
        'fergus',
        'There’s a raid coming in on the tide. No markings on them, and nobody’s asked us for anything. It’s the third since winter.',
      ],
      ['fergus', 'If you beat them, the Port Trust pays us. We need it. The bank rings every Monday.'],
    ],
    won: [
      ['fergus', 'Iris Blackwood says thank you. She hasn’t said anything about the money.'],
      [
        'voss',
        'Then I’m glad I was passing. Adelaide Voss, Southern Cross Surety. Would you mind holding my umbrella?',
      ],
      [
        'voss',
        'This is worth four hundred thousand. It’s a claim on the weir at Menindee, and I’ve stamped it. It’s as good as cash.',
      ],
      ['fergus', 'So why isn’t it cash?'],
      ['voss', 'Because somebody has to go out there and collect it.'],
    ],
    lost: [
      [
        'fergus',
        'We lost two cranes, the fuel and the water tank. The Port gave us something for turning up.',
      ],
      [
        'voss',
        'Adelaide Voss, Southern Cross Surety. I was watching. You were doing rather well until the end.',
      ],
      ['voss', 'This is a claim on some water. If you go and collect it, it’s worth four hundred thousand.'],
      ['dot', 'We can do that. Can’t we?'],
    ],
  },
  {
    id: 'ferries',
    act: 1,
    side: 1,
    n: 'Four ferries and an accordion',
    place: 'sydney',
    kind: 'ferries',
    pay: 340,
    days: 2,
    after: ['markings'],
    until: 'bridge',
    brief:
      'Families are leaving the harbour for wherever the taps still run sweet. Four old ferries, and somebody who would rather they stayed.',
    with: {
      says: {
        start: [['nan', 'Stay close to the boats. Don’t go chasing kills.']],
      },
    },
    talk: [
      [
        'fergus',
        'There are four ferries full of families, and they’re leaving whether we go or not. I want us to go.',
      ],
      ['pham', 'I went and saw the skippers. One of them’s got a cough, and one of them’s got an accordion.'],
      ['fergus', 'Can you do anything about that?'],
      ['pham', 'I can fix the cough.', { mood: 'glad' }],
    ],
    won: [
      [
        'fergus',
        'They all got through. The skippers say if we ever need anything carried, just ring, any hour.',
        { mood: 'glad' },
      ],
      [
        'nan',
        'You kept looking at the boats and not at the enemy. I’ve never managed to teach anybody that.',
        { mood: 'glad' },
      ],
      ['dot', 'They left us the accordion.', { mood: 'glad' }],
    ],
    lost: [
      ['fergus', 'We lost boats. The others pulled most of the people out. Not all of them.'],
      ['nan', 'You’re allowed to feel rotten about it. Have a sit down, and then we’ll get on.'],
    ],
  },
  {
    id: 'boat',
    act: 1,
    n: 'Fell off a boat',
    place: 'reef',
    kind: 'search',
    weather: 'fog',
    pay: 200,
    days: 3,
    after: ['markings'],
    brief:
      'Three boats went onto the sandbars in one night. An owner who won’t give a name would like to know whether anybody is sitting on them.',
    with: {
      groups: [
        ['dingo', 'magpie'],
        ['dingo', 'dingo'],
        ['kookaburra', 'magpie', 'magpie'],
      ],
      props: ['wreck', 'wreck', 'wreck'],
      // what they are after at the last one
      crate: 1,
      finds: [
        'A crate of biscuit tins, all of them dry',
        'A life jacket, and a business card that says “Lawyer”, crossed out by hand',
        'Somebody is sitting on the last dry crate, in a good suit',
      ],
      says: {
        'place:1': [
          ['dot', 'It’s all biscuit tins. Who sails about at night with four hundred biscuit tins?'],
        ],
        'place:2': [
          ['fergus', 'It says “Lawyer”, and that’s crossed out. Then “retired”, and that’s crossed out too.'],
        ],
        'place:3': [
          ['sunny', 'You took your time. Not that I was waiting. I was just enjoying the fog.'],
          ['nan', 'They’re not searching for anybody. They’re shooting at the crate!'],
        ],
      },
    },
    talk: [
      [
        'fergus',
        'There are three wrecks out on the sandbars, and somebody’s paying us to look at them. Cash in an envelope, and no name.',
      ],
      ['nan', 'If they thought the wrecks were empty, they wouldn’t be paying.'],
      ['fergus', 'Aye, that’s what I thought.'],
    ],
    won: [
      [
        'sunny',
        'Sunny Marchetti. The boat was a misunderstanding, and so was what was on it. The suit’s mine, though.',
      ],
      ['fergus', 'Why were they shooting at you?'],
      [
        'sunny',
        'I used to write things, and now some people have read them. Is there somewhere dry? I’ve brought a tin.',
      ],
      ['dot', 'There are no biscuits in it.'],
      ['sunny', 'No, it’s for paper. And I hear you’ve just been given a piece of paper.'],
    ],
    lost: [
      ['fergus', 'All we found was two boats and a shoe. It’s a very nice shoe.'],
      ['nan', 'So somebody’s out there hopping.'],
    ],
    sets: { won: { sunny: 1 } },
  },
  {
    id: 'timber',
    act: 1,
    n: 'Tallwood says no',
    place: 'forest',
    kind: 'town',
    pay: 250,
    days: 3,
    after: ['boat'],
    brief: 'A timber town let its insurance lapse. The next evening, there were machines on the ridge.',
    with: {
      waves: [
        [{ f: ['dingo', 'dingo'] }],
        [{ f: ['goanna', 'magpie', 'dingo'] }],
        [{ f: ['kookaburra', 'magpie', 'dingo'] }],
      ],
      says: {
        'wave:1': [['mayor', 'We’re all in the hall. It’s the one with the lamp over the door.']],
        'wave:2': [['mayor', 'It’s raining on us. No, inside. The roof’s always leaked.']],
      },
    },
    rivals: [{ id: 'halloran', at: 3 }],
    talk: [
      ['mayor', 'Yeah, the insurance ran out yesterday. We were still umming and ahing about it.'],
      [
        'mayor',
        'There are 206 of us, counting the baby. I’ll get everyone down the hall. It’s the one with the light on.',
      ],
      ['fergus', 'And they turn up the very next day? Somebody’s been reading your mail.'],
    ],
    won: [
      ['mayor', 'There’s a room over the hall any time you want it. Bring a bucket.', { mood: 'glad' }],
      ['voss', 'Could you send me a list of the damaged houses? We’ll pay for the lot.'],
      ['mayor', 'Hang on, we’d lapsed! The day before!'],
      ['voss', 'By one day. I’m not going to quibble over a day.'],
      ['nan', 'She didn’t have to do that. That’s a fair bit of money.'],
      ['fergus', 'Aye, I know. And I was all set to hate her.'],
      [
        'mayor',
        'That Halloran walked out of the trees after, holding his hat, and asked when the next train was. So I made him a sandwich.',
        { if: 'halloranDown' },
      ],
      ['nan', 'You let him go. Plenty of people would call that soft. I wouldn’t.', { if: 'halloranSpared' }],
      [
        'sunny',
        'Sunny Marchetti. I hear you were out looking for me. That was my shoe, yes. I’ve brought a tin.',
        { if: 'boatLost' },
      ],
    ],
    lost: [
      [
        'mayor',
        'We all got to the hall in time. No one’s heading home for a while, though. Half of them haven’t got one.',
      ],
      [
        'voss',
        'We’ll pay to rebuild the houses, all of them. I know you’d lapsed. It was one day. Don’t worry about it.',
      ],
      ['fergus', 'She didn’t have to do that.'],
      [
        'sunny',
        'Sunny Marchetti. I hear you were out looking for me. That was my shoe, yes. I’ve brought a tin.',
        { if: 'boatLost' },
      ],
    ],
    sets: { won: { sunny: 1 }, lost: { sunny: 1 } },
  },
  {
    id: 'gauges',
    act: 1,
    n: 'You could have knocked',
    place: 'menindee',
    kind: 'plans',
    pay: 60,
    days: 3,
    after: ['timber'],
    brief:
      'You have a certificate for the water behind a weir, and nobody will say how much there is. There are three gauges along it. Read two of them, and don’t be seen.',
    with: {
      type: 'Stealth',
      task: 'Stand beside two of the three gauges along the weir and read them, without being seen. Then get to the green flag.',
      gauges: 1,
      guards: [['magpie'], ['dingo'], ['goanna']],
      rounds: [['magpie']],
      more: [['dingo', 'magpie'], ['goanna']],
      says: {
        start: [['nan', 'Those guards are all somebody’s cousin. Try not to shoot anybody’s cousin.']],
        'copy:1': [['sunny', 'Is that metres? … That’s metres. Oh, that’s a lot of river.']],
        'copy:2': [
          [
            'kaye',
            'That’s the last one, love. You’re reading it upside down. I’ve been sitting under here for an hour.',
          ],
        ],
      },
    },
    talk: [
      [
        'fergus',
        'I’ve rung Menindee four times now. They’re very polite, and they won’t tell me how much water there is.',
      ],
      ['sunny', 'Then somebody should go and read the gauges. I don’t mean steal anything. Just read them.'],
      ['nan', 'So we sneak in at night. In a forty-tonne machine.'],
      ['sunny', 'Yes, but quietly.'],
    ],
    won: [
      ['kaye', 'I’m Kaye. I run the weir. You could have knocked, you know.', { if: '!harm' }],
      [
        'kaye',
        'I’m Kaye. I run the weir. Come and see what you broke, and then I’ll show you the books.',
        { if: 'harm' },
      ],
      [
        'kaye',
        'Eleven towns live off this. This column’s what comes in, and this one’s what we send on down. I sign it every night.',
      ],
      ['tyson', 'She gives half of it away. Put that in your report.'],
      [
        'kaye',
        'There are people down there too, Tyson. Anyway. You’ve got a piece of paper that says it’s yours.',
      ],
      { claim: 'menindee' },
    ],
    lost: [
      [
        'kaye',
        'I’m Kaye. I run the weir. Those were my nephew’s boys you knocked over. Come and see the damage.',
      ],
      [
        'kaye',
        'Now have a look at the books. Eleven towns live off this. That’s what comes in, and that’s what we send on down.',
      ],
      [
        'kaye',
        'And you’ve got a piece of paper that says it’s yours. It’s only half now. The rest went out through the hole tonight.',
      ],
      { claim: 'menindee' },
    ],
  },
  {
    id: 'bridge',
    act: 1,
    n: 'The coathanger',
    place: 'sydney',
    kind: 'bridge',
    time: 'show',
    pay: 300,
    days: 2,
    after: ['gauges'],
    brief:
      'New Year’s Eve. Everybody will be looking up. Somebody means to use that, and Voss says they will come for the Harbour Bridge.',
    with: {
      waves: [
        [{ f: ['magpie', 'magpie'] }],
        [{ f: ['goanna', 'magpie', 'magpie'] }],
        [{ f: ['koala', 'dingo', 'dingo'] }],
        [{ f: ['cassowary', 'magpie', 'magpie'] }],
      ],
      says: {
        'wave:1': [['fergus', 'It’s the bridge! She was right. She’s always right about where.']],
        'wave:2': [['dot', 'They’re still doing the fireworks! In the middle of all this!']],
        'wave:4': [['nan', 'Some of them aren’t even looking at you. Shoot those ones.']],
      },
    },
    talk: [
      [
        'fergus',
        'The bank rang, and it’s not even Monday. They’re taking the slip. The ship, the sheds, the crane, everything.',
      ],
      ['voss', 'Not any more. I bought your debt this morning. I thought you’d rather owe it to a friend.'],
      ['dot', 'Can she do that?'],
      ['sunny', 'She can do nearly anything. I should know, I … Well, I read a lot.'],
      [
        'fergus',
        'There’s a raid tonight. I think they’re after the docks, because that’s where the fuel is.',
      ],
      ['voss', 'It’ll be the bridge, Commander. Trust me.'],
    ],
    won: [
      [
        'fergus',
        'It’s still standing. There are four people up there who never even stopped their picnic.',
        { mood: 'glad' },
      ],
      [
        'dot',
        'I pulled a knee out of that Koala, and it’s like new. Lot 44, it says. It’ll fit ours.',
        { mood: 'glad' },
      ],
      [
        'voss',
        'Well done. Here’s something for your trouble. It’s a claim on the old railway tanks on the Nullarbor, worth three hundred and fifty thousand.',
      ],
    ],
    lost: [
      ['fergus', 'They’ll get a new deck up eventually. Until then we go the long way round for everything.'],
      ['dot', 'At least I got a knee out of the Koala. Lot 44, it says. It’ll fit ours.'],
      [
        'voss',
        'You did try, and I’ll make sure that’s in the file. This is a claim on the old railway tanks on the Nullarbor. Do go and collect it.',
      ],
    ],
    sets: { lost: { cutOff: 1 } },
  },
  /* ---------- act 2: collecting ---------- */
  {
    id: 'railway',
    act: 2,
    n: 'The 4.15 to nowhere',
    place: 'plain',
    kind: 'train',
    pay: 250,
    days: 4,
    after: ['bridge'],
    brief:
      'Your certificate is for four old railway tanks in the middle of nothing. So is somebody’s timetable: an armoured train goes through there at a quarter past four.',
    with: {
      crew: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
        ['kookaburra', 'dingo'],
      ],
      says: {
        start: [
          [
            'bess',
            'I’ve got four hundred people behind me and a full tank. If you’re going to do something, do it now!',
          ],
        ],
        'pass:1': [
          ['dot', 'There’s nothing in those wagons but pipe. Miles of it. What are they guarding it for?'],
        ],
        'pass:2': [
          ['bess', 'They’re running it straight through the tanks. I’ve seen the drawing. We’re not on it.'],
        ],
      },
    },
    talk: [
      ['bess', 'Bess Tully. I drive the water truck. I can’t stop, so you’ll have to walk with me.'],
      [
        'bess',
        'There are four hundred of us. The coast wouldn’t have us, so we live round the tanks. It’s not much, but it’s wet.',
      ],
      ['fergus', 'We’ve got … it’s a certificate. For the tanks.'],
      ['bess', 'Have you? Well, there’s a train coming for them too. You can fight over it.'],
    ],
    won: [
      [
        'bess',
        'It’s stopped. The kids are chucking rocks at it. I’m not going to tell them off.',
        { mood: 'glad' },
      ],
      [
        'dot',
        'I found their timetable. Every bit of pipe’s got a number, and every number’s got a time. It’s signed “L. Kelleher”.',
      ],
      ['fergus', 'Kelleher? Nan, isn’t that …'],
      ['nan', 'There are lots of Kellehers.'],
      [
        'bess',
        'So, this certificate. There are four tanks. One’s for washing and the other three are for drinking. Which ones do you want?',
      ],
      { claim: 'tanks' },
    ],
    lost: [
      ['bess', 'It drove straight through two of them. Didn’t even slow down.'],
      [
        'dot',
        'I found a timetable in the ditch. Every bit of pipe’s got a number, and every number’s got a time. It’s signed “L. Kelleher”.',
      ],
      ['fergus', 'Kelleher? Nan, isn’t that …'],
      ['nan', 'There are lots of Kellehers.'],
      ['bess', 'So, this certificate. It says four tanks. We’ve got two. Do you want both?'],
      { claim: 'tanks' },
    ],
  },
  {
    id: 'property',
    act: 2,
    n: 'Lost property',
    place: 'yards',
    kind: 'fort',
    weather: 'fog',
    pay: 300,
    days: 3,
    after: ['railway'],
    brief:
      'Somebody puts raiders together, in a hall in the Rust yards that was let to a stranger who paid cash. Break in and see whose they are.',
    with: {
      guard: [['dingo'], ['redback'], ['koala'], ['goanna']],
      turrets: 4,
      says: {
        start: [
          ['gus', 'He paid a year in advance, in cash. I run a business. I didn’t ask about the noise.'],
        ],
        flag: [
          ['wren', 'You’re very loud. I’ve been reading in here since Tuesday. I’ll leave when you do.'],
        ],
      },
    },
    talk: [
      [
        'gus',
        'Gus Petrakis. I rented that hall to a bloke with a clean collar. Nobody round here’s got a clean collar.',
      ],
      ['gus', 'Get him out and I’ll pay you. I’d pay you in water, but somebody’s got a claim on my bore.'],
      ['sunny', 'Ah. Yes. Mrs Voss sent this with the invitation. It’s a claim on a bore.'],
      ['gus', 'That’s MY bore! Right. You’d better win, then, because I’m not arguing with a loser.'],
    ],
    won: [
      ['wren', 'You don’t know me, and I’d like to keep it that way. Call me Wren. I came for the files.'],
      ['wren', 'See that crate? Somebody’s filed the numbers off. It’d prove who the raiders work for.'],
      ['dot', 'And there’s these. They’re gate motors, big ones, with MENINDEE on the side.'],
      ['gus', 'They were just lying there! On top of a weir. Bolted down.'],
      ['wren', 'There’s only room on the truck for one.'],
      {
        ask: [
          [
            'Take the crate. We need to know.',
            { proof: 1 },
            ['wren', 'Good. I’ll keep it somewhere safe. You’ll want it when she says it wasn’t her.'],
          ],
          [
            'Take the motors. They belong in Menindee.',
            { motors: 1 },
            ['wren', 'Fine. You’ll just have to believe me about the rest. People don’t, usually.'],
          ],
        ],
      },
      ['dot', 'Whoever filed these missed a bit. Hold it up to the light. See? 44.', { if: 'proof' }],
      [
        'dot',
        'I had a quick look at that crate on the way out. They missed a bit with the file. It says 44.',
        { if: 'motors' },
      ],
      ['gus', 'Now, about my bore. Come on, show me this bit of paper.'],
      { claim: 'quench' },
    ],
    lost: [
      ['gus', 'They’ve changed the locks on my own hall! And you’ve broken my fence.'],
      [
        'wren',
        'Is this Harbour Control? I was in that hall when you didn’t get in. It took me two days to get here by bus.',
      ],
      [
        'wren',
        'There was a crate with the numbers filed off, and some gate motors from a weir. It’s all gone now. I’m Wren. Can I stay a while?',
      ],
      [
        'dot',
        'One of theirs dropped a hip on the way out. Somebody’s had a go at it with a file, but you can still read a 44.',
      ],
      ['gus', 'And you’ve still got that claim on my bore. Go on, then. Let’s get it over with.'],
      { claim: 'quench' },
    ],
  },
  {
    id: 'client',
    act: 2,
    n: 'The client is shy',
    place: 'forest',
    kind: 'raid',
    weather: 'fog',
    time: 'dark',
    pay: 500,
    pays: { turned: 0 },
    days: 3,
    after: ['property'],
    brief:
      'Raiders have a camp in the hills, with three great lamps. The client would like it to be dark, pays half in advance, and won’t be named.',
    with: {
      guards: [['magpie', 'dingo'], ['magpie'], ['magpie']],
      relief: [
        ['dingo', 'dingo', 'goanna'],
        ['cassowary', 'dingo', 'dingo'],
      ],
      says: {
        'lamp:1': [['nan', 'They’re poor shots, for raiders.']],
        guard: [['guard', 'I’m out! Harold, I’m out, I’m sorry!']],
        'lamp:2': [['fergus', 'One more, and then we go home and get paid, and we don’t talk about it.']],
        near: [['mayor', 'It’s them again, Harold. Get the kids down to the creek. No, leave the kettle.']],
        dark: [['voss', 'Beautifully done. You may go home. Somebody else will see to the rest.']],
        door: [
          ['mayor', 'It’s stopped. Harold, it’s stopped at the door. What’s it doing?'],
          ['nan', 'Turn your lights on. Let them see who you are.'],
          ['mayor', 'That’s … You’ve a room here.'],
          ['voss', 'You seem to have stopped. Is something the matter?'],
        ],
        relief: [['dot', 'Behind you. Same paint. Same paint as ours!']],
      },
    },
    talk: [
      [
        'voss',
        'There are raiders in the hills. They have a camp with three big lamps, and I’d like you to put the lamps out.',
      ],
      ['fergus', 'It says half in advance. Who’s the client?'],
      ['voss', 'The client would rather not say. And you may want to paint over your name.'],
      ['dot', 'It’s done. I didn’t like doing it, though. Funny, I’ve seen this paint before.'],
    ],
    won: [
      ['mayor', 'You shot our lights out.', { if: 'turned' }],
      ['fergus', 'Aye. That was us.', { if: 'turned' }],
      [
        'mayor',
        'And then you stood in the doorway and kept the rest of them out. I don’t know what to say to you.',
        { if: 'turned' },
      ],
      [
        'wren',
        'She told you about the bridge too, didn’t she? She always knows where they’re going to be.',
        { if: 'turned' },
      ],
      ['fergus', 'I held her umbrella for her.', { if: 'turned' }],
      [
        'voss',
        'That’s you paid in full, and it isn’t even breakfast time. You see how easy it can be.',
        { if: 'raided' },
      ],
      ['wren', 'Do you want to know what that place was called?', { if: 'raided' }],
      ['fergus', 'No.', { if: 'raided' }],
      ['wren', 'Tallwood.', { if: 'raided' }],
      ['dot', 'Forty-four. I told you that number twice. It’s on everything she sends us.'],
    ],
    lost: [
      [
        'mayor',
        'The hall’s gone. We hid in the creek, all of us. It’s freezing, that creek.',
        { if: 'burnt' },
      ],
      [
        'mayor',
        'They came in after you went down. The hall’s gone. We hid in the creek. It’s freezing, that creek.',
        { if: '!burnt' },
      ],
      [
        'wren',
        'That was Tallwood. I had a look at the machines that did it. They had no markings. Neither did you.',
      ],
      ['dot', 'I’m scrubbing that paint off tonight. I don’t care what the client thinks.'],
    ],
    // finishing it is a win as well, for whoever pays
    sets: { won: { raided: 1 }, turned: { turned: 1 }, lost: { hallGone: 1 } },
  },
  {
    id: 'bed',
    act: 2,
    n: 'Down the bed',
    place: 'menindee',
    dry: 1,
    kind: 'trucks',
    pay: 250,
    days: 3,
    after: ['client'],
    brief:
      'There is no river at Menindee any more, only where it went. Five tankers are driving along the bottom of it with the last pool on their backs.',
    with: {
      type: 'Convoy raid',
      task: 'Stop at least three of the five tankers before they are out of the river bed. The water in them runs back.',
      road: 'bed',
      tankers: 1,
      escort: ['dingo'],
      more: ['kookaburra', 'dingo', 'dingo'],
      says: {
        start: [
          ['kaye', 'You’re walking down the middle of the river. That stick over your head is my gauge.'],
        ],
        'truck:1': [['tyson', 'It’s running back in! Look at it go!']],
        help: [
          ['nan', 'They’ve called for help. Stay in the deep part. It’s shady, and you know the way out.'],
        ],
      },
    },
    rivals: [
      { id: 'mai', at: 1 },
      { id: 'minh', at: 1 },
    ],
    talk: [
      [
        'pham',
        'I tested the tap in the galley. That’s not harbour water. It’s Menindee’s, and we’ve been drinking it since March.',
      ],
      ['fergus', 'I signed for it. The crew had to drink something. I was going to tell you.'],
      [
        'kaye',
        'Well, it’s gone now. I opened the gates. There were towns below us with nothing at all.',
        { if: 'menindeeKept' },
      ],
      ['tyson', 'I told her not to. It’s always us who has to share.', { if: 'menindeeKept' }],
      ['nora', 'She should have done it a month ago. I’ve said so at every meeting.', { if: 'menindeeKept' }],
      ['kaye', 'It’s gone. But you know that. You signed for it.', { if: '!menindeeKept' }],
      [
        'tyson',
        'The pumps ran for nine days. I counted. There’s not much else to do when you mind gates and there’s no water.',
        { if: '!menindeeKept' },
      ],
      [
        'kaye',
        'There was one pool left, and five tankers are driving off with it. Nobody asked us. Maybe you could ask them.',
      ],
    ],
    won: [
      ['kaye', 'See that? That’s a pool. Give it some rain and it’s a river.', { mood: 'glad' }],
      [
        'wren',
        'The two out front were Minh and Mai Tran. They’re brother and sister. They’re saving up for a boat.',
      ],
      [
        'wren',
        'One of them isn’t going home. The other one’s going to come looking for you.',
        { if: ['maiDown', '!minhDown'] },
      ],
      [
        'wren',
        'One of them isn’t going home. The other one’s going to come looking for you.',
        { if: ['minhDown', '!maiDown'] },
      ],
      ['dot', 'Tyson wants a hand with the gate motors. I said we’d come up and do it.', { if: 'motors' }],
    ],
    lost: [
      [
        'kaye',
        'That’s it, then. We’ll walk down to the next town and ask. It’ll feel strange, being the ones who ask.',
      ],
      [
        'wren',
        'Those were the Tran twins, Minh and Mai. They’re expensive, if that makes you feel any better.',
      ],
    ],
  },
  {
    id: 'built',
    act: 2,
    n: 'What Nan built',
    place: 'outback',
    kind: 'crab',
    pay: 400,
    days: 4,
    after: ['bed'],
    armour: 0.9,
    brief:
      'The Water Board is laying pipe straight through a mining town, with a machine on six legs. The town has sent a photograph. Nan has gone very quiet.',
    with: {
      beside: [
        ['goanna', 'dingo'],
        ['dingo', 'dingo'],
      ],
      says: {
        start: [['nan', 'Go for the legs. I never liked those legs. Len drew them.']],
        'part:1': [['nan', 'Now it’ll swing left, to keep its balance. It didn’t. Why didn’t it?']],
        'part:3': [['nan', 'He’s changed the hips. He never told me he’d fixed that.']],
      },
    },
    talk: [
      [
        'celia',
        'There’s a thing the size of a church walking towards Cutler’s Reef. I’ve asked to see its permit. It hasn’t got one.',
      ],
      ['nan', 'It’s a wall layer. I drew it when I was twenty-six. It was meant to hold the sea back.'],
      [
        'nan',
        'Len did the legs. Len Kelleher. He’s chief engineer at the Water Board now. We were married for eleven years.',
      ],
      ['fergus', 'You said there were lots of Kellehers.'],
      ['nan', 'There are. We were two of them.'],
    ],
    won: [
      [
        'nan',
        'I went and had a look at it. Our initials are still on the frame, his and mine. He never painted them over.',
      ],
      ['dot', 'I kept you a rivet, Nan.', { mood: 'glad' }],
      ['celia', 'The town’s fine, apart from one fence. I’ll be sending you the bill for the fence.'],
      ['celia', 'I’m told you have a claim on our bore. I’ve read it twice. Which box do I tick?'],
      { claim: 'cutler' },
    ],
    lost: [
      [
        'celia',
        'Everybody in Cutler’s Reef is living in tents, but nobody got hurt. We do the drill every Thursday. They hate it.',
      ],
      ['nan', 'It’s so quiet, for something that big. I used to be proud of that.'],
      ['celia', 'The Board’s got the bore now, and you’ve got a claim on what’s left. Which box do I tick?'],
      { claim: 'cutler' },
    ],
  },
  /* ---------- act 3: page nine ---------- */
  {
    id: 'joss',
    act: 3,
    side: 1,
    n: 'The one before you',
    place: 'mountains',
    kind: 'search',
    if: '!desk',
    pay: 150,
    days: 3,
    after: ['built'],
    until: 'eleven',
    brief:
      'Wren has found where the last lead pilot was seen: three places, high up in the snow. Nan is paying for this one herself, out of a tin of her own.',
    with: {
      groups: [['goanna', 'dingo'], ['kookaburra', 'magpie', 'magpie'], []],
      props: ['camp', 'camp', 'hut'],
      finds: [
        'An enamel mug, frozen to a rock',
        'A table, a candle, and a great deal of office paper',
        'There is smoke from the chimney',
      ],
      says: {
        'place:1': [['nan', 'That’s Joss’s mug. He always left it where he stood up.']],
        'place:2': [['wren', 'Office paper. He’s been writing letters and not posting them.']],
        'place:3': [
          ['joss', 'You can stop now. The kettle’s on. It’s only me.'],
          [
            'joss',
            'I didn’t run off, Nan. We were about to be shut down. She paid the debt, and I was the price.',
          ],
          ['joss', 'It got you two more years. I’d do it again. I’d bring a coat, though.'],
        ],
        'rival:nine': [
          ['nan', 'Look at its arm. Joss. Look at its left arm.'],
          ['joss', 'They said it was for training people.'],
        ],
      },
    },
    rivals: [
      { id: 'sparrow', at: 3, leaves: 24 },
      { id: 'nine', at: 3, wait: 26 },
    ],
    talk: [
      ['nan', 'I’m paying for this one myself. Don’t argue, I’ve got a tin of my own.'],
      [
        'nan',
        'Joss Aldous. Best pilot I ever taught. He went to check a signal up in the snow and never came back.',
      ],
      ['wren', 'He was seen in three places. Somebody’s still keeping one of them warm.'],
    ],
    won: [
      ['joss', 'I sat in a room and told it how I’d fight. Every day, for months. It never got bored of me.'],
      ['nan', 'I had a whole speech worked out for your funeral. I’ve got nothing for this.'],
      {
        ask: [
          [
            'Come home, Joss.',
            { jossHome: 1 },
            ['joss', 'Is the crane still there? I could sleep in the crane.'],
          ],
          [
            'Go back and wreck it for them.',
            { spoilt: 1 },
            ['joss', 'They’ll know it was me. No, you’re right. Post those letters for me, will you?'],
          ],
          ['…', {}, ['joss', 'No. That’s fair enough.']],
        ],
      },
    ],
    lost: [
      ['sparrow', 'I’ve got him! He’s all right, I’ve got him. Don’t follow us. That thing’s following you!'],
      ['nan', 'He had the kettle on. Did you see? He’d got two cups out.'],
    ],
  },
  {
    id: 'lastout',
    act: 3,
    moss: 1,
    n: 'The last one out',
    place: 'jungle',
    kind: 'samples',
    weather: 'rain',
    pay: 300,
    days: 4,
    after: ['built'],
    brief:
      'Everybody has left the laboratory but one, and she won’t come without her samples: a moss that drinks salt water and gives back sweet. Red Range pays if the tanks burn. Whether they do is up to you.',
    with: {
      guards: [['dingo', 'magpie'], ['goanna'], ['redback', 'dingo']],
      more: [
        ['kookaburra', 'dingo'],
        ['koala', 'dingo'],
      ],
      says: {
        start: [
          ['hallam', 'Maud Hallam. We are moving in. You may make a noise. We shall be polite about it.'],
        ],
        'sample:1': [
          [
            'priya',
            'That’s the good one. Keep it upright, please. It’s alive, and it doesn’t like left turns.',
          ],
        ],
        'sample:3': [['wren', 'Did something in that tree just pass you a jar?']],
        aboard: [
          [
            'celia',
            'Celia Thorne. Red Range will pay two hundred thousand to see those tanks burn. We lost nine people in there.',
          ],
        ],
      },
    },
    talk: [
      [
        'wren',
        'There’s a woman up north who can take the salt out of water with moss. She’s the last one left in the building.',
      ],
      [
        'sunny',
        'And there’s a claim on the spring above it. It’s in the tin already. I’ve stopped asking how.',
      ],
      [
        'celia',
        'I lost nine people in that laboratory. If you’re going up there, burn the tanks. I’ll pay, and I don’t need a receipt.',
      ],
      ['hallam', 'Please do not. Some of us came out of those tanks.'],
    ],
    won: [
      [
        'priya',
        'I’m Priya Raman. This is the moss. It takes in salt water and gives back fresh. Somebody really should check my results.',
      ],
      ['dot', 'You can have the bench by the boiler. Just don’t let that stuff drip on anything.'],
      [
        'celia',
        'It burnt for six hours. I watched the whole thing. I thought I’d feel better.',
        { if: 'tanksBurnt' },
      ],
      [
        'hallam',
        'Some of those tanks had names on them. You could not have known that. But you did not ask.',
        { if: 'tanksBurnt' },
      ],
      [
        'wren',
        'The bore at Cutler’s Reef has gone salty. First it was the coast, and now it’s got as far as Red Range.',
      ],
      {
        if: 'tanksWhole',
        ask: [
          [
            'Send the moss to Cutler’s Reef.',
            { mossSent: 1 },
            ['priya', 'It can only be moved once. All right. Tell them to talk to it. It seems to help.'],
          ],
          [
            'Keep it here, where it’s safe.',
            {},
            ['priya', 'Thank you. It’s safer here. It’s less use here, too. But it’s safer.'],
          ],
        ],
      },
      ['hallam', 'And now our spring. I believe you have a paper for it. We only have the spring.'],
      { claim: 'spring' },
    ],
    lost: [
      [
        'priya',
        'I’m Priya Raman. I’ve only got one jar left. It isn’t enough to send anywhere. I’m sorry, I ran.',
      ],
      ['dot', 'You can have the bench by the boiler. But sit down a minute first.'],
      ['wren', 'The bore at Cutler’s Reef has gone salty. They could have used that moss.'],
      ['hallam', 'Half of our spring is under the mud now. I believe you have a paper for the rest.'],
      { claim: 'spring' },
    ],
  },
  {
    id: 'water',
    act: 3,
    if: '!desk',
    n: 'High water',
    place: 'sydney',
    kind: 'waves',
    time: 'night',
    pay: 100,
    days: 1,
    after: ['lastout'],
    now: 1,
    bare: 1,
    armour: 0.85,
    brief:
      'The tide is over the wharf, and they are coming in with it. There is no time to mend anything. Go as you are.',
    with: {
      waves: [
        [{ f: ['dingo', 'dingo', 'magpie'] }],
        [{ f: ['goanna', 'redback', 'dingo'] }],
        [{ f: ['koala', 'dingo', 'dingo'] }],
      ],
      boats: 3,
      says: {
        'wave:1': [
          ['pham', 'The sick bay’s up on the crane. All of it. Don’t ask. Just keep them away from it.'],
        ],
        'wave:2': [
          [
            'pham',
            'The ferry skippers have come for the wounded, all four of them. One of them’s playing something.',
            { if: 'ferriesWon' },
          ],
        ],
        'wave:3': [
          ['fergus', 'There’s lights coming in from the heads. Little ones. Dozens of them. Whose are they?'],
          [
            'kit',
            'Kit Moran, from the Stragglers. We heard you were on fire, so we brought buckets.',
            { if: 'tanksKept' },
          ],
          [
            'iris',
            'Those are families, Commander. They have been turned away from everywhere else.',
            { if: '!tanksKept' },
          ],
        ],
      },
    },
    rivals: [{ id: 'halloran', at: 3, if: '!halloranSpared', also: 1 }],
    talk: [
      ['fergus', 'Get up! They’re on the wharf! It’s under water and they’re still coming!'],
      ['dot', 'I haven’t had time to fix anything! If it was broken, it’s still broken. I’m sorry. Go!'],
      ['fergus', 'She took our money, gave me a receipt, and then sent them anyway.', { if: 'paidOff' }],
    ],
    won: [
      ['fergus', 'We’ve still got a slip. Just about.'],
      [
        'wren',
        'Halloran was supposed to lead that lot. He called in sick. He says now you’re even.',
        { if: 'halloranSpared' },
      ],
      [
        'iris',
        'There are sixty boats outside your gate, and I must ask you to keep it shut. We shut ours. It was the worst thing I have ever done, and I would do it again.',
      ],
      {
        ask: [
          [
            'Open the gate.',
            { gateOpen: 1 },
            [
              'pham',
              'That’s four hundred so far. They’re sleeping in the repair sheds. Dot gave up her bed, but she doesn’t want anyone to know.',
            ],
          ],
          [
            'Shut the gate.',
            { gateShut: 1 },
            ['iris', 'Thank you. It does not get any easier. They tell me you stop noticing.'],
          ],
        ],
      },
      [
        'iris',
        'There is one more thing. You hold the claim on the harbour main. It is the last one, and it is the water you drink yourselves.',
      ],
      { claim: 'harbour' },
    ],
    lost: [
      [
        'fergus',
        'The ship’s on the bottom. We’ve got the airship, what’s in it, and whatever you came out in.',
        { if: '!paidOff' },
      ],
      [
        'fergus',
        'Well, the slip’s paid for. I’ve got the receipt. It’s under a metre of water, but it’s ours.',
        { if: 'paidOff' },
      ],
      [
        'iris',
        'There are sixty boats outside what is left of your gate, and I must ask you to keep it shut. We shut ours. It was the worst thing I have ever done, and I would do it again.',
      ],
      {
        ask: [
          [
            'Open the gate.',
            { gateOpen: 1 },
            [
              'pham',
              'That’s four hundred so far. They’ve started pumping the place out. Nobody even asked them.',
            ],
          ],
          [
            'Shut the gate.',
            { gateShut: 1 },
            ['iris', 'Thank you. It does not get any easier. They tell me you stop noticing.'],
          ],
        ],
      },
      [
        'iris',
        'There is one more thing. You hold the claim on the harbour main. It is the last one. After tonight it is worth half.',
      ],
      { claim: 'harbour' },
    ],
  },
  {
    id: 'cockatoo',
    act: 3,
    if: 'desk',
    n: 'Whoever wouldn’t come',
    place: 'sydney',
    kind: 'waves',
    weather: 'rain',
    time: 'night',
    pay: 0,
    days: 1,
    after: ['lastout'],
    now: 1,
    last: 1,
    alone: 'Everybody else has left. Nobody is coming with you.',
    brief: 'One slip on Cockatoo Island, to be taken over for Surety. Everybody has gone but one.',
    with: {
      type: 'Repossession',
      task: 'One mech is standing in the gate of the slip. Move it.',
      foes: 'one mech, and you know it',
      waves: [[{ f: ['frilled'] }]],
      isle: 1,
      says: {},
    },
    rivals: [{ id: 'oldhand', at: 1 }],
    talk: [
      ['voss', 'There’s one person left on the slip. I’d like it to be you who asks her to leave.'],
      ['fergus', 'I won’t be on the radio for this one. I’m sorry.'],
    ],
    won: [
      ['nan', 'She pulls left when she’s nervous. Tell whoever gets her next.'],
      ['nan', 'The key’s on the hook. I’m taking the kettle.'],
    ],
    lost: [
      ['nine', 'Good evening. I will take it from here.'],
      ['nan', 'So that’s what you were both for.'],
    ],
  },
  {
    id: 'wings',
    act: 3,
    side: 1,
    n: 'Something with wings',
    place: 'mountains',
    kind: 'fox',
    time: 'night',
    if: '!desk',
    pay: 600,
    days: 3,
    after: ['water'],
    until: 'sum',
    armour: 0.95,
    brief:
      'A gunship keeps the mountain towns indoors, so that nobody there sends anybody to any table. They have clubbed together for somebody who isn’t indoors.',
    with: {
      says: {
        start: [['priya', 'I know those engines. They are very good. I am sorry. I did the engines.']],
      },
    },
    talk: [
      [
        'wren',
        'There are nine towns up there that would come to a meeting, if that thing let them out the door.',
      ],
      [
        'priya',
        'If you break one engine, it can still fly. If you break both, it can’t. Sorry, that’s obvious.',
      ],
    ],
    won: [
      ['priya', 'I watched it come down. I thought I’d feel worse than this.'],
      ['wren', 'All nine towns are out and about again. One of them’s sent you a jumper.', { mood: 'glad' }],
    ],
    lost: [
      ['priya', 'It’s a very good machine. I did say so. I should have said it louder.'],
      ['wren', 'They’ve all gone back inside. I don’t blame them. I heard it go over.'],
    ],
  },
  /* ---------- act 4: the table ---------- */
  {
    id: 'weir',
    act: 4,
    n: 'As you left it',
    place: 'menindee',
    kind: 'retreat',
    dry: 1,
    time: 'day',
    pay: 200,
    days: 3,
    after: ['water'],
    brief:
      'The Board has come for the weir, and there is nothing behind it. The town is walking out along the river bed. Somebody has to be what the machines follow instead.',
    with: {
      groups: [
        ['dingo', 'magpie'],
        ['goanna', 'dingo'],
        ['koala', 'dingo'],
        ['cassowary', 'dingo'],
      ],
      says: {
        start: [
          ['kaye', 'Forty-one of us. We’re going down the bed. It’s flat, and there’s nobody left to mind.'],
          ['tyson', 'I’ve shut the gates behind us. I know. I know there’s nothing in it.'],
        ],
      },
    },
    either: [
      {
        if: ['menindeeKept', 'bedWon'],
        kind: 'town',
        dry: 0,
        brief:
          'The river came back. So has the Water Board, for the weir. The people of Menindee are standing on the gates, and would like you to stand in front of them.',
        with: {
          waves: [
            [{ f: ['dingo', 'dingo', 'redback'] }],
            [{ f: ['koala', 'goanna', 'dingo'] }],
            [{ f: ['cassowary', 'kookaburra', 'dingo', 'dingo'] }],
          ],
          says: {
            'wave:1': [['kaye', 'It’s up to the top mark. That’s cold, that water. Use it.']],
            'wave:2': [
              [
                'tyson',
                'The motors are running. All four gates. Say the word, and I’ll wet somebody’s feet.',
                { if: 'motors' },
              ],
              [
                'tyson',
                'We’re working the gates by hand. Six to a wheel. We’ve done it for years.',
                { if: '!motors' },
              ],
            ],
            'wave:3': [
              ['nora', 'The towns below have sent forty people and a tractor. I told them it was a meeting.'],
            ],
          },
        },
      },
    ],
    talk: [
      ['kaye', 'The Board’s sent a man to take over the gates. He’s brought a pen and eleven machines.'],
      [
        'kaye',
        'It’s full again. Come and have a look before you do anything else.',
        { if: ['menindeeKept', 'bedWon'] },
      ],
      [
        'kaye',
        'There’s nothing here to take. I told him that. He’s going to put a fence round it.',
        { if: '!menindeeKept' },
      ],
      [
        'kaye',
        'There’s nothing here to take. I told him that. He’s going to put a fence round it.',
        { if: ['menindeeKept', 'bedLost'] },
      ],
    ],
    won: [
      [
        'tyson',
        'It’s still ours. And I’ll only say this once. She was right to share it.',
        { if: ['menindeeKept', 'bedWon'] },
      ],
      [
        'kaye',
        'I heard about this table of yours. I’ll come. I want a chair with a back.',
        { if: ['menindeeKept', 'bedWon'] },
      ],
      [
        'kaye',
        'Everybody got out. Nora’s towns have taken us in, two to a house. They hadn’t forgotten.',
        { if: ['menindeeKept', 'bedLost'] },
      ],
      [
        'kaye',
        'Everybody got out. We won’t be coming to your table. You know what I’d say.',
        { if: '!menindeeKept' },
      ],
    ],
    lost: [
      [
        'kaye',
        'They’ve got the weir, and we’ve got what we could carry. I’m still coming to your table. I’ve packed a bag.',
        { if: 'menindeeKept' },
      ],
      [
        'kaye',
        'They’ve got the weir, and we’ve got what we could carry. I don’t think I want to sit down with you.',
        { if: '!menindeeKept' },
      ],
    ],
  },
  {
    id: 'blind',
    act: 4,
    side: 1,
    n: 'Not for opal',
    place: 'opal',
    kind: 'mole',
    pay: 450,
    days: 3,
    after: ['weir'],
    until: 'eleven',
    brief:
      'Something is digging under Coober Pedy, and it isn’t for opal. It is the last tunnel on Len Kelleher’s drawing, and it goes through people’s kitchens.',
    with: {
      says: { start: [['dot', 'It’s blind, it’s in a hurry, and it’s as big as a pub. Listen for it.']] },
    },
    talk: [
      [
        'wren',
        'That’s the last mile to the pumps. The Board’s digging it from underneath so nobody notices.',
      ],
      ['dot', 'They’ve noticed in Coober Pedy. It came up through the bowling club.'],
    ],
    won: [
      ['dot', 'It’s stopped. It’s dead quiet down there now.', { mood: 'glad' }],
      ['wren', 'Good. If somebody we know wanted to go down there on her own, it’d be safer now.'],
    ],
    lost: [
      ['dot', 'It’s gone deeper. You can feel it in your teeth.'],
      ['wren', 'It’ll get to the pumps by the end of the week.'],
    ],
  },
  {
    id: 'eleven',
    act: 4,
    n: 'Eleven years',
    place: 'opal',
    kind: 'search',
    pay: 100,
    days: 3,
    after: ['weir'],
    brief:
      'Nan has taken a mech and gone down into the caves to talk to Len. She has left a hundred thousand dollars on the table, for the fuel.',
    with: {
      groups: [['goanna', 'redback'], ['koala', 'dingo', 'dingo'], []],
      props: ['camp', 'camp', 'desk'],
      finds: [
        'Her boot prints, and nobody else’s',
        'A letter, opened at last, and folded up again',
        'A desk, a lamp, and two people who aren’t shouting',
      ],
      says: {
        start: [
          [
            'nan',
            'You never could leave a thing alone, Len. I went out for milk once, and you’d moved the stairs.',
          ],
          ['len', 'They were in the wrong place.'],
        ],
        'place:1': [
          ['len', 'I wrote to you. In April. I put my working in.'],
          ['nan', 'I know. I’ve got it here. I thought it’d be about us.'],
          ['len', 'It’s half the people, Nan. There’s enough for half. Somebody had to choose which.'],
        ],
        'place:2': [
          ['nan', 'Did you never ask how the towns came to be empty?'],
          ['len', 'They sent me a list. It said “vacant”. … It said it very often.'],
        ],
        'rival:nine': [
          [
            'joss',
            'It’s going to feint left and go right. I always went right. … There. Now!',
            { if: 'jossHome' },
          ],
          [
            'joss',
            'I took a gun off it. It’s all I had time for. They’re at the door. Good luck.',
            { if: 'spoilt' },
          ],
          [
            'nan',
            'That’s you. That’s your mech, that is. It’s been watching you all year.',
            { if: 'jossMet' },
          ],
          [
            'nan',
            'That’s Unit Nine. Joss taught it, and then it watched you. It’s your own bad habits, with no nerves.',
            { if: '!jossMet' },
          ],
        ],
      },
    },
    either: [
      {
        if: 'blindWon',
        // with the Mole gone, the second place is empty
        less: 1,
      },
    ],
    rivals: [{ id: 'nine', at: 3, wait: 8 }],
    talk: [
      [
        'fergus',
        'Nan’s gone. She took the old training mech and left this for the fuel. She’s counted it and everything.',
      ],
      [
        'wren',
        'There was a letter from Len. It’s been sitting there for eight months, and last night she opened it.',
      ],
      [
        'dot',
        'She’s gone to talk to him, on her own, through all that. Bring her back, will you? She’s got my good spanner.',
      ],
    ],
    won: [
      [
        'len',
        'This is the sum, with all the working. There’s one number I guessed. That one. I’ve known for a year it was wrong to.',
      ],
      ['nan', 'He’d never have told me that before. Eleven years, and now he tells me.'],
      {
        ask: [
          [
            'Publish it, so people can check it.',
            { published: 1 },
            [
              'wren',
              'It’ll be in every paper by morning. There’ll be queues for buckets all down the coast. But they’ll know.',
            ],
          ],
          [
            'Keep it for the table.',
            { lenCame: 1 },
            [
              'len',
              'Then I’d better come too. Nobody can read my sevens. And I know how to stand near a pump.',
            ],
          ],
        ],
      },
    ],
    lost: [
      ['nan', 'I came back up on my own. He wouldn’t leave his desk. He said he wasn’t finished.'],
      ['fergus', 'They ran the pumps flat out all night, just to spite us. Two of the ten are wrecked.'],
      ['nan', 'He put it in my coat, though. The whole sum, with the working.'],
      {
        ask: [
          [
            'Publish it, so people can check it.',
            { published: 1 },
            [
              'wren',
              'It’ll be in every paper by morning. There’ll be queues for buckets all down the coast. But they’ll know.',
            ],
          ],
          ['Keep it for the table.', {}, ['nan', 'He’d like that. Somebody taking the time to read it.']],
        ],
      },
    ],
  },
  {
    id: 'sum',
    act: 4,
    last: 1,
    n: 'The sum',
    place: 'outback',
    kind: 'pumps',
    // the Diprotodon with somebody always beside it is enough
    armour: 0.8,
    pay: 0,
    days: 3,
    after: ['eleven'],
    brief:
      'Ten great pumps stand over the last of the old water, and the Board has walked a digger the size of a hill over them, to guard them. It guards badly. Everybody with a chair has been sent a letter.',
    with: {
      beside: [
        { f: ['dingo', 'dingo'] },
        { f: ['cassowary'], if: '!wingsWon' },
        { f: ['kookaburra', 'dingo', 'dingo'], if: 'published' },
      ],
      says: {
        start: [
          [
            'len',
            'Lead it away from them. One step at a time. It follows whoever is nearest.',
            { if: 'lenCame' },
          ],
        ],
        'pump:first': [['fergus', 'There goes one. That’s all right. We’ve the others. That’s all right.']],
        'pump:7': [
          ['len', 'Seven. Please.', { if: 'lenCame' }],
          ['nan', 'Seven. He said six for any answer at all. Seven!', { if: '!lenCame' }],
        ],
        'friend:portAce': [['portAce', 'Port Trust. I’m to stand by number four and not enjoy it.']],
        'friend:raidAce': [['raidAce', 'We were told there’d be chairs.']],
        'friend:rustAce': [['rustAce', 'Nobody’s to scrap anything till I’ve had a look.']],
        'friend:mineAce': [['mineAce', 'I’ve a permit to be here. I wrote it myself.']],
        'friend:rootAce': [['rootAce', 'We have brought moss. Please do not step on it.']],
        'friend:bess': [['bess', 'I’m parked across the gate. They can go through me or they can go home.']],
        foe: [['fergus', 'That’s one of the empty chairs. I’d hoped they’d only stay at home.']],
        pair: [['kaye', 'Look at that. Nobody’s even shouting.']],
        down: [['dot', 'Everybody stand still. Listen. They’re running.']],
      },
    },
    rivals: [{ id: 'voss', at: 'late', if: '!proof' }],
    talk: [
      [
        'len',
        'There are ten pumps. If fewer than six are left, there isn’t a sum to do at all. Please be careful.',
        { if: 'lenCame' },
      ],
      [
        'nan',
        'He says here there are ten pumps. If fewer than six are left, there’s no sum to do at all.',
        { if: ['!lenCame', 'elevenWon'] },
      ],
      [
        'nan',
        'There are eight pumps left. If it drops below six, there’s no sum to do at all.',
        { if: 'elevenLost' },
      ],
      [
        'nan',
        'It’s a digger. When it stands up, shoot it in the belly. And don’t be next to a pump when it does.',
      ],
      ['sunny', 'I’ve sent the letters. Page nine, all perfectly legal. Now we find out who turns up.'],
      { chairs: 1 },
      [
        'fergus',
        'We’ve got nothing left to collect. I’ve never been so proud of being broke.',
        { if: ['menindeeKept', 'tanksKept', 'quenchKept', 'cutlerKept'] },
      ],
      ['fergus', 'If you think nobody should have it, none of us can stop you. Just be sure.'],
    ],
    won: [],
    lost: [
      ['len', 'What’s left of the pumps are running. So it’s my answer, then.', { if: 'lenCame' }],
      ['nan', 'It was a good sum, Len. It was just too small.', { if: 'lenCame' }],
      [
        'nan',
        'What’s left of the pumps are running. So it’s his answer. It was a good sum. It was just too small.',
        { if: '!lenCame' },
      ],
      ['fergus', 'We can go back. The letters are still good. Somebody just has to get up and go.'],
    ],
    // with too few pumps left there is nothing to sit down about
    sets: { won: { sat: 1 }, dry: { ranDry: 1 } },
  },
];

// Between two missions, and heard before there is any more work. after: the mission that must be behind you
const SCENES = [
  {
    id: 'crate',
    after: 'timber',
    n: 'The next morning',
    talk: [
      ['dot', 'A crate’s turned up from Mrs Voss, to say thanks. It’s leg parts. They’re good ones, too.'],
      ['dot', 'I have to sign for it. “Lot 44.” Somebody’s packed it beautifully.'],
    ],
    // what comes with it, for the store
    gift: 'f:frilled:legs',
  },
  {
    id: 'first',
    after: 'bridge',
    n: 'The Auditor',
    talk: [
      [
        'auditor',
        'Southern Cross Surety. I have come for the first payment. I shall count it aloud, if you do not mind.',
      ],
      ['fergus', 'Do you want a cup of tea?'],
      ['auditor', 'I would have to declare it.'],
      { due: 'first' },
      ['fergus', 'Did you see him fold that receipt? I’ve never seen a man so happy.', { mood: 'glad' }],
    ],
  },
  {
    id: 'second',
    after: 'built',
    n: 'The Auditor',
    talk: [
      ['auditor', 'I have come for the second payment. It is raining again. I have allowed for that.'],
      [
        'auditor',
        'There is also one broken lamp at Tallwood, and one job not finished. I have made a note of it. She did not ask me to.',
        { if: 'turned' },
      ],
      { due: 'second' },
      ['wren', 'I got a look at his book. He’s been adding up her side as well. It doesn’t come out.'],
    ],
  },
  {
    id: 'nine',
    after: 'built',
    n: 'Page nine',
    talk: [
      [
        'sunny',
        'Has he gone? Good. Shut the door. Dot, pass me the tin. No, there are no biscuits. There were never any biscuits.',
      ],
      ['sunny', 'I wrote her contracts. All of them. I was very expensive. And I put a joke on page nine.'],
      [
        'sunny',
        '“Whoever holds a claim and has not drawn on it may call a meeting of everybody who drinks the same water. All of them must be asked. Whatever they agree is binding.”',
      ],
      ['fergus', 'That’s not very funny.'],
      ['sunny', 'It was at the time. Nobody has ever held on to one without cashing it in. Why would you?'],
      ['nan', 'Hang on. It’s all the same water. There’s one basin under the lot of us.'],
      [
        'sunny',
        'There is. So here’s what’s in the tin, who would come for it, and who can’t stand whom.',
        { if: 'chairs>=1' },
      ],
      [
        'sunny',
        'There is. And we’ve got nothing in the tin. But there are two more claims coming, and she might sell one back, for a price.',
        { if: 'chairs<1' },
      ],
      { chairs: 1 },
      ['fergus', 'And if we got four of them round a table?'],
      ['sunny', 'Then I’d be a lawyer again, for one afternoon.', { mood: 'glad' }],
    ],
    sets: { pageNine: 1 },
  },
  {
    id: 'offer',
    after: 'lastout',
    n: 'A visitor',
    talk: [
      ['voss', 'No, don’t get up. I came on my own. I’d like the tin, please.'],
      [
        'voss',
        'You know what’s in it, I think, and so do I. Mr Marchetti was always very proud of page nine.',
      ],
      [
        'voss',
        'So here it is. Sign, and the debt’s gone, and the tin comes with me. You’ll work for me from tomorrow. There’s one job to do, and then it’s a desk. That’s the end of it, and I want you to know that before you sign.',
      ],
      [
        'voss',
        'Or you pay what you still owe me. You’ll get a receipt, and the slip is yours. But they’re still coming tonight.',
      ],
      ['voss', 'Or you can say no.'],
      {
        ask: [
          [
            'Where do I sign?',
            { desk: 1 },
            ['voss', 'Here. And here. I thought you’d take longer. I don’t know why.'],
          ],
          [
            'We’ll pay what’s left.',
            {},
            ['voss', 'Here’s your receipt. I’m sorry about tonight. I did look for a way to stop it.'],
            { pays: 'rest', sets: 'paidOff' },
          ],
          [
            'No.',
            { refused: 1 },
            ['voss', 'No. Well, thank you for the tea. I’m sorry about tonight. I really am.'],
          ],
        ],
      },
      ['nan', '…', { if: 'desk' }],
      ['fergus', 'She’s taken her headset off. Nan has. She’s just walked off the ship.', { if: 'desk' }],
      ['fergus', 'She’s left her umbrella.', { if: '!desk' }],
      ['dot', 'I’m not touching it.', { if: '!desk' }],
    ],
  },
];

const AUDITOR = {
  nothing: [
    'It should all be there, in claims.',
    ['auditor', 'It is, to the dollar. How restful. Here is your receipt.'],
  ],
  pay: [
    n => `Here’s $${n.toLocaleString('en-AU')}k. Count it.`,
    ['auditor', 'I have. Here is your receipt.'],
  ],
  took: [
    'auditor',
    'That will do instead. I have put it down as a kindness, although there is no column for that.',
  ],
  over: [
    'There’s nothing left to take.',
    [
      'auditor',
      'No, I can see that. It will have to wait. I shall take what is in the till, and the biscuit.',
    ],
  ],
};

// the first one whose flag is set is how it ends
const ENDINGS = [
  {
    if: 'desk',
    n: 'A window that opens',
    pic: 'town-desk',
    text: [
      'The desk is real wood. You have a stamp.',
      'The first certificate you stamp is for a slip on Cockatoo Island, and it is good for one leaking ship. The slip has been painted.',
      'There are six chairs round the long table, and nobody has ever sat in them. You ask what they are for. “In case,” says Voss, and she looks, for a moment, as if she would like to know too.',
      'The window opens. You can see the gate from here. Somebody has hung up a key.',
    ],
  },
  {
    if: 'sumLost',
    n: 'Half',
    pic: 'sum-pumps',
    text: [
      'The pumps run. Half the towns send flowers. The other half can’t.',
      '“It’s an answer,” says Len. He has said it several times now, to different people.',
      'The letters still stand, and everybody who was coming is still coming. It only takes somebody to get up.',
    ],
    again: 1,
  },
  {
    if: 'pumps<6',
    n: 'Nobody’s water',
    pic: 'sum-won',
    text: [
      'The basin is safe. It was there for two million years, and it will be there when everybody has gone.',
      'In the harbour they are boiling the tide. It takes a long time and a great deal of wood.',
      'A child in Tallwood asks what the tall pipe was for. The mayor thinks about it. “It was for tomorrow,” he says, and goes to see about the wood.',
    ],
  },
  {
    if: 'chairs>=4',
    n: 'Page nine',
    pic: 'town-river',
    text: [
      'The table sits for nineteen hours. Dot made it, out of a wing.',
      'Kaye asks everybody to say how much they use. Out loud. Then she waits. Nobody has ever been waited at like that. Sunny writes it down.',
      'It comes to less than half for everybody, and nobody is moved. The harbour streets queue at standpipes on Tuesdays. There is a good deal of grumbling, all of it by people who are still there to grumble.',
      'On page nine it says that anybody who has read this far may call another meeting. Len asks whether he may keep the pencil.',
      'The bank rang on Monday. Fergus told them we were in a meeting.',
    ],
  },
  {
    n: 'A short table',
    pic: 'town-short',
    text: [
      'There are more chairs than people. You read out who gets what, because nobody else is there to do it.',
      'It is Len’s desk, with you behind it. You are fairer than he was. You check the sum twice, and it is a good sum.',
      'The ones who weren’t there hear about it on the radio. Some of them turn it off.',
      '“You did your best,” says Fergus. He means it, and neither of you likes how it sounds.',
    ],
  },
];

// what became of the others, after the table. `table` stands for any ending that has one
const EPILOGUE = [
  {
    if: ['sat', 'chair:river'],
    text: 'Kaye ran the table, and then went home. She signs the book every night, and reads the total out loud, because somebody once said they’d like to hear it.',
  },
  {
    if: ['sat', 'turned'],
    text: 'Tallwood mended its lamp. The mayor kept the old glass, and won’t say why. There is a bucket under the leak in your room, and somebody empties it.',
  },
  {
    if: ['sat', 'raided'],
    text: 'There is no lamp in the hills any more. The people from Tallwood live in the railway carriages with the Stragglers. The mayor writes to you once a year. The envelope is always empty.',
  },
  {
    if: ['sat', 'halloranSpared'],
    text: 'A postcard comes from Halloran, who has taken up sailing. “Dreadful at it,” he writes. “Nobody shoots.”',
  },
  {
    if: ['sat', 'halloranDown'],
    text: 'Halloran walked to the station and took the early train. He left his hat with the mayor, who wears it on Sundays.',
  },
  {
    if: ['sat', '!maiDown', '!minhDown', 'maiMet'],
    text: 'The Tran twins have a boat. They send a picture. It is a very small boat, and they are both shouting.',
  },
  {
    if: ['sat', 'maiDown', '!minhDown'],
    text: 'Minh Tran came to the slip once, and stood there a while. Nobody knew what to say to him, and he didn’t say anything either.',
  },
  {
    if: ['sat', 'minhDown', '!maiDown'],
    text: 'Mai Tran came to the slip once, and stood there a while. Nobody knew what to say to her, and she didn’t say anything either.',
  },
  {
    if: ['sat', 'jossHome'],
    text: 'Joss sleeps in the crane. Sparrow brings the biscuits. Nan has told them both that they hold their left arms too low, on the same day, in the same words.',
  },
  {
    if: ['sat', 'spoilt'],
    text: 'Nan posted Joss’s letters. There were nineteen. The last one said that they had found out, that the window opened after all, and that he had taken a coat.',
  },
  {
    if: ['sat', '!jossHome', '!spoilt'],
    text: 'Sparrow turned up at the slip with an old mech and no pilot. Joss had written to say she might, and that he was still thinking about it.',
  },
  {
    if: ['sat', 'mossSent'],
    text: 'The moss has got into the pub at Cutler’s Reef. Celia Thorne has issued it with a hard hat.',
  },
  {
    if: ['sat', 'railwayMet'],
    text: 'Bess Tully still drives the water. It is a shorter run now. She has had the third tank mended, and told everybody that it was never broken.',
  },
  {
    if: ['sat', 'lenCame'],
    text: 'Len has a new sum, for anybody who wants to see it. It has a column for people who will change their minds. Nan says that the sevens are a disgrace.',
  },
  {
    if: ['sat', 'leaked'],
    text: 'Wren sends back every plan you ever sold, in one envelope, unopened. “I was curious whether you would,” says the note.',
  },
  {
    if: ['sat', '!vossDown', 'menindeeSold|tanksSold|quenchSold|cutlerSold|springSold|harbourSold'],
    text: 'Adelaide Voss has a seat at the table for each claim you let her have. She comes early, she has read everything, and she is good at it. Nobody sits next to her.',
  },
  {
    if: [
      'sat',
      '!vossDown',
      '!menindeeSold',
      '!tanksSold',
      '!quenchSold',
      '!cutlerSold',
      '!springSold',
      '!harbourSold',
    ],
    text: 'Surety ran out of money in nine days, as it was always going to. Adelaide Voss was seen on a wharf in the rain, holding an umbrella over somebody she didn’t know.',
  },
  {
    if: ['sat', 'vossDown'],
    text: 'They pulled Adelaide Voss out of the wreck with a broken arm and a very straight back. She asked who was insured. It turned out that nobody was.',
  },
  {
    if: 'sat',
    text: 'The Auditor sent back your receipts, all of them, in order. On the last one he has written, in pencil: “Agrees.”',
  },
];

// The line on the picture that opens each page of talk. The pictures are in assets/comic, by the same names
const CAPTIONS = {
  markings: {
    talk: 'Sydney Harbour. It’s your first night on the job.',
    won: 'The raid’s over. It’s still raining.',
    lost: 'They got as far as the wharf.',
  },
  ferries: {
    talk: 'The ferries leave at sundown.',
    won: 'The ferries on their way out.',
    lost: 'The harbour, after it was over.',
  },
  boat: {
    talk: 'Up on the reef, in thick fog.',
    won: 'There was somebody in the last wreck.',
    lost: 'Somebody was waiting at the wrecks.',
  },
  timber: {
    talk: 'Tallwood, Tasmania. 206 people live here, counting the baby.',
    won: 'Hardly a scratch on the hall.',
    lost: 'The next morning.',
  },
  gauges: {
    talk: 'The weir at Menindee, a long way inland.',
    won: 'Menindee, the next morning.',
    lost: 'They heard you coming.',
  },
  bridge: {
    talk: 'The bridge, on the night of the fireworks.',
    won: 'Under the bridge, a bit after midnight.',
    lost: 'They brought the deck down.',
  },
  railway: {
    talk: 'The Nullarbor. The train’s on time.',
    won: 'The train got this far.',
    lost: 'The train didn’t stop.',
  },
  property: {
    talk: 'The Rust yards, in fog.',
    won: 'The yards, once it had gone quiet.',
    lost: 'They’ve still got the hall.',
  },
  client: {
    talk: 'A camp in the hills. Mrs Voss didn’t say which hills.',
    won: 'Later that night.',
    lost: 'The same hills, before dawn.',
  },
  bed: {
    talk: 'The Darling at Menindee. This is the bottom of the river.',
    won: 'What’s left of the convoy.',
    lost: 'The tankers got away.',
  },
  built: {
    talk: 'The road to Cutler’s Reef.',
    won: 'It came down just outside town.',
    lost: 'It got to Cutler’s Reef.',
  },
  joss: {
    talk: 'Up in the mountains. Somebody’s been camping here.',
    won: 'He was at the last place we looked.',
    lost: 'We found him, but so did they.',
  },
  lastout: {
    talk: 'The far north, in the wet.',
    won: 'The way back out of the jungle.',
    lost: 'A lot of the laboratory didn’t make it out.',
  },
  water: {
    talk: 'Sydney Harbour, in the middle of the night.',
    won: 'Nearly morning.',
    lost: 'The tide came in over the slip.',
  },
  cockatoo: {
    talk: 'The slip, in the rain. There’s one mech still here.',
    won: 'The slip, afterwards.',
    lost: 'You weren’t the only one they sent.',
  },
  wings: {
    talk: 'It flies most nights.',
    won: 'It came down in the next valley.',
    lost: 'It’s still up there.',
  },
  weir: {
    talk: 'Menindee. The Board’s machines are on the road.',
    won: 'Menindee, that evening.',
    lost: 'The Board has the weir now.',
  },
  blind: {
    talk: 'Under Coober Pedy.',
    won: 'It stopped a fair way short of the pumps.',
    lost: 'It went on digging.',
  },
  eleven: {
    talk: 'The opal fields, a long way down.',
    won: 'The bottom of the mine.',
    lost: 'On the way back up.',
  },
  sum: {
    talk: 'The pumps, out in the Red centre.',
    won: 'It’s lying in among the pumps.',
    lost: 'It got in among the pumps.',
  },
  crate: { scene: 'Somebody’s left a crate at the gate.' },
  first: { scene: 'Sydney. The first payment’s due today.' },
  second: { scene: 'Sydney. The second payment’s due today.' },
  nine: { scene: 'Late that night.' },
  offer: { scene: 'She came across the harbour by herself.' },
};

// films, by mission, shown when it is won. shot: from SHOTS in film.js. secs: at least this long. says: who and what, with
// `you` for the pilot. t: a line on where it is. mood: the face. clears: the fog lifts from here,
// as much as it would have in so many seconds
const FILMS = {
  boat: [
    { shot: 'fog', secs: 4.5, t: 'Up on the reef, after the shooting' },
    { shot: 'feet', secs: 4.2 },
    {
      shot: 'small',
      secs: 4,
      says: ['sunny', 'Oh, good. You’re even bigger up close. You are on my side, I hope?'],
    },
    { shot: 'up', says: ['you', 'Are you hurt?'] },
    {
      shot: 'face',
      mood: 'glad',
      says: [
        'sunny',
        'Only my shoes. One of them’s out there with the boat, and I’d rather not talk about it.',
      ],
    },
    { shot: 'up2', clears: 0.1, says: ['you', 'There’s only one seat in here.'] },
    {
      shot: 'face',
      says: ['sunny', 'Then I’ll sit on top, if you promise not to run. The tin comes too.'],
    },
    { shot: 'both', clears: 14, says: ['you', 'Where do you want to go?'] },
    {
      shot: 'face',
      mood: 'low',
      says: ['sunny', 'Somewhere dry, with a door that locks. And if anybody asks, you never saw a boat.'],
    },
    {
      shot: 'off',
      secs: 9,
      says: ['sunny', 'You can wave at people from up here. Does anybody ever wave back?'],
    },
  ],
};
const STORY = {
  id: 'paper',
  n: 'Paper Water',
  company: 'Harbour Control',
  acts: 4,
  about:
    'You run Harbour Control: one leaking ship, four pilots, two mechs and a bank that rings on Mondays. The mains have turned salt, and water is traded on paper. A client who can’t pay gives you some of that instead: four hundred thousand dollars’ worth of somebody else’s river. All you have to do is go and collect it.',
  // the page a new campaign opens with. pic: from assets/intro. says: what Fergus says in it
  intro: [
    { pic: 'storm', t: 'Forty years ago the storms got worse, and the sea came up.' },
    { pic: 'wall', t: 'Australia built walking machines to raise the sea walls.' },
    {
      pic: 'fight',
      t: 'When that work ran out, people put guns on them. Now towns pay companies to keep the others away.',
    },
    {
      pic: 'river',
      t: 'The sea got into Sydney’s water as well. What comes out of the tap is pumped from inland now, and it’s running out.',
    },
    {
      pic: 'claim',
      t: 'So people trade it on paper. A claim says how much water is yours. Usually somebody is already drinking it.',
    },
    {
      pic: 'office',
      t: 'Harbour Control is the last independent company in Sydney. It has one ship, an old airship and a lot of debt, and it’s just hired you.',
      says: 'Come in out of the rain. Mind the bucket.',
    },
  ],
  people: PEOPLE,
  missions: MISSIONS,
  captions: CAPTIONS,
  films: FILMS,
  rivals: RIVALS,
  dares: DARES,
  claims: CLAIMS,
  chairs: CHAIRS,
  quarrels: QUARRELS,
  scenes: SCENES,
  auditor: AUDITOR,
  tin: {
    before: 'It’s a biscuit tin. It had biscuits. Put your papers in it, and don’t ask me yet.',
    after: 'Anybody who hasn’t drawn on it may call a meeting. My finest work. Nobody ever read that far.',
  },
  epilogue: EPILOGUE,
  helpers: HELPERS,
  lesson: LESSON,
  jobs: JOBS,
  factions: FACTIONS,
  rooms: ROOMS,
  lands: LANDS,
  practice: PRACTICE,
  ship: SHIP,
  endings: ENDINGS,
  // who comes with you, and what the company owns on the first day. `loan` mechs are always there and cost nothing
  crew: CREW,
  recruits: RECRUITS,
  // why they want some days off
  leaves: LEAVES,
  second: SECOND,
  // what Dot's people paint on the nose of a mech
  names: [
    'Doris',
    'Beryl',
    'Noeline',
    'Shirl',
    'Gladys',
    'Mavis',
    'Ethel',
    'Joyce',
    'Dulcie',
    'Edna',
    'Norma',
    'Thelma',
    'Maude',
    'Enid',
    'Clive',
    'Merv',
    'Stan',
    'Reg',
    'Les',
    'Nev',
    'Barry',
    'Wally',
    'Arthur',
    'Cyril',
    'Ern',
    'Horace',
    'Bert',
    'Perce',
    'Vic',
    'Alf',
  ],
  mechs: [{ k: 'frilled' }, { k: 'bilby' }, { k: 'wren', loan: 1 }],
};

export { STORY };
