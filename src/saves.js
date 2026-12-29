// Reads what was saved in the browser or in a file, and gives the mechs and missions in it the names they have now.
const NOW = {
    quokka: 'wren',
    wagtail: 'bilby',
    bandicoot: 'possum',
    frogmouth: 'redback',
    currawong: 'frilled',
    yabby: 'tassie',
    albatross: 'redbelly',
    echidna: 'koala',
    perentie: 'python',
    bunyip: 'saltie',
  },
  // the Bilby used to be a giant, and is a mech now, so only the names of missions are looked up here
  GIANT = { devil: 'crab', bilby: 'diprotodon' };
const renewed = text => {
  const d = JSON.parse(text.replace(new RegExp(`\\b(${Object.keys(NOW).join('|')})\\b`, 'g'), k => NOW[k]));
  // the choice for an instant fight, and the job a company is about to do
  if (GIANT[d?.mission]) d.mission = GIANT[d.mission];
  if (GIANT[d?.going?.kind]) d.going.kind = GIANT[d.going.kind];
  return d;
};
// what is kept under a name, or null
const stored = key => {
  const text = localStorage.getItem(key);
  return text ? renewed(text) : null;
};

export { renewed, stored };
