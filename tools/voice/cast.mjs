// Lists everything the people in the campaign say aloud, for cast.py: [who, text], each once.
import { STORY } from '../../src/tide.js';

const out = new Map(),
  add = (who, text) => text && out.set(`${who}|${text}`, [who, text]);
for (const m of STORY.missions)
  for (const part of ['talk', 'won', 'lost'])
    for (const q of m[part]) {
      if (Array.isArray(q)) add(...q);
      else for (const [, , back] of q.ask) if (back) add(...back);
    }
for (const [id, R] of Object.entries(STORY.rivals)) for (const t of Object.values(R.lines)) add(id, t);
for (const [f, q] of Object.entries(STORY.factions))
  for (const t of Object.values(q.ace.lines)) add(`${f}Ace`, t);
const { sunny, wren, priya } = STORY.helpers;
for (const t of [sunny.hello, sunny.plain, sunny.nine, sunny.counter]) add('sunny', t);
for (const c of Object.values(sunny.clauses)) add('sunny', c.say);
for (const t of [wren.hello, wren.after, ...Object.values(wren.asks).map(a => a.say)]) add('wren', t);
for (const t of [priya.idle, priya.busy, priya.done, ...Object.values(priya.things).map(a => a.say)])
  add('priya', t);
for (const q of STORY.lesson.steps) add(STORY.lesson.who, q.say);
console.log(JSON.stringify([...out.values()]));
