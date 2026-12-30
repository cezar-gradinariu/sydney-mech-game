// Lists everything the people in the campaign say aloud, for cast.py: [who, text], each once.
import { STORY } from '../../src/paper.js';

const out = new Map(),
  // three dots are a silence, and nobody is recorded saying nothing
  add = (who, text) => /\w/.test(text ?? '') && out.set(`${who}|${text}`, [who, text]),
  // lines, and the questions between them. Claims, payments and the chairs have words of their own, below
  talk = l => {
    for (const q of l ?? [])
      if (Array.isArray(q)) add(...q);
      else for (const [, , back] of q.ask ?? []) if (back) add(...back);
  };
for (const m of STORY.missions)
  for (const q of [m, ...(m.either ?? [])]) {
    for (const part of ['talk', 'won', 'lost']) talk(q[part]);
    for (const l of Object.values(q.with?.says ?? {})) talk(l);
  }
for (const q of STORY.scenes) talk(q.talk);
for (const q of Object.values(STORY.claims)) talk(Object.values(q.says));
const { nothing, pay, took, over } = STORY.auditor;
talk([nothing[1], pay[1], took, over[1]]);
for (const t of [STORY.tin.before, STORY.tin.after]) add('sunny', t);
for (const [id, R] of Object.entries(STORY.rivals)) for (const t of Object.values(R.lines)) add(id, t);
for (const [f, q] of Object.entries(STORY.factions))
  for (const t of Object.values(q.ace.lines)) add(`${f}Ace`, t);
const { sunny, wren, priya } = STORY.helpers;
for (const t of [sunny.hello, sunny.plain, sunny.nine, sunny.counter, sunny.found]) add('sunny', t);
for (const c of Object.values(sunny.clauses)) add('sunny', c.say);
for (const t of [wren.hello, wren.after, ...Object.values(wren.asks).map(a => a.say)]) add('wren', t);
for (const t of [priya.idle, priya.busy, priya.done, ...Object.values(priya.things).map(a => a.say)])
  add('priya', t);
for (const q of STORY.lesson.steps) add(STORY.lesson.who, q.say);
console.log(JSON.stringify([...out.values()]));
