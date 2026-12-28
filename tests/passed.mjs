// Which parts of the test a change can have touched. While a part runs, the browser notes which code runs in it. If it
// passes, that code is remembered in tests/.passed.json, and `npm test -- --changed` leaves out every part whose code is
// still the same. Whatever can't be told for certain counts as touched, so a part may run for nothing, but is not left
// out for nothing.
import crypto from 'node:crypto';
import fs from 'node:fs';
import * as babel from 'prettier/plugins/babel';

const root = new URL('../', import.meta.url),
  file = new URL('.passed.json', import.meta.url),
  read = p => fs.readFileSync(new URL(p, root), 'utf8'),
  hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16),
  words = s => s.match(/[\w$]+/g) ?? [];

/* ---------- a file, cut into the things it declares ---------- */
const isCode = n => /^(ArrowFunction|Function)Expression$|^FunctionDeclaration$/.test(n?.type);
// everything under a part of the program, but not what is inside its functions unless `deep`
const walk = (n, f, deep, up, key) => {
  if (!n || typeof n.type !== 'string') return;
  f(n, up, key);
  if (!deep && (isCode(n) || /Method$/.test(n.type))) return;
  for (const k in n) {
    if (/^(loc|extra|errors|tokens|(leading|trailing|inner)?[cC]omments)$/.test(k)) continue;
    for (const q of Array.isArray(n[k]) ? n[k] : [n[k]])
      if (q && typeof q === 'object') walk(q, f, deep, n, k);
  }
};
// plain numbers, names and functions: making it changes nothing else
const quiet = n => {
  let ok = true;
  walk(n, q => {
    if (
      /^(Call|OptionalCall|New|TaggedTemplate|Assignment|Update|Await|Yield|Class|Import)/.test(q.type) &&
      q.type !== 'AssignmentPattern'
    )
      ok = false;
  });
  return ok;
};
const cuts = new Map();
// a list of { key, names, text, from, to, kind }. kind: code, quiet, link (an import or a handle for the tests), or loud
// for what does something as the file loads. part: a part of the test
const cut = (name, source) => {
  const id = name + hash(source);
  if (cuts.has(id)) return cuts.get(id);
  const ast = babel.parsers.babel.parse(source, {}),
    { body } = ast.program ?? ast,
    notes = ast.comments ?? [],
    at = n => [n.start ?? n.range[0], n.end ?? n.range[1]],
    out = [];
  // the text without notes and indents
  const bare = (from, to) => {
    let s = '',
      i = from;
    for (const c of notes) {
      const [a, b] = at(c);
      if (a < i || b > to) continue;
      s += source.slice(i, a);
      i = b;
    }
    return (s + source.slice(i, to)).replace(/\s*\n\s*/g, '\n');
  };
  const add = (n, names, kind, text) => {
    const [from, to] = at(n);
    // the names it uses, but not those of its own fields
    const needs = new Set();
    if (name === 'tests/run.mjs')
      walk(
        n,
        (q, up, k) =>
          q.type === 'Identifier' &&
          !(k === 'property' && !up.computed) &&
          !(k === 'key' && !up.computed && !up.shorthand) &&
          needs.add(q.name),
        true,
      );
    out.push({ needs, key: `${name}|${names.join()}`, names, kind, from, to, text: text ?? bare(from, to) });
  };
  for (let n of body) {
    if (n.type === 'ImportDeclaration') {
      add(n, [], 'loud', `import ${n.source.value}`);
      for (const s of n.specifiers) add(s, [s.local.name], 'link', bare(...at(s)) + n.source.value);
      continue;
    }
    if (/^Export/.test(n.type)) {
      if (!n.declaration || n.type !== 'ExportNamedDeclaration') {
        // only another name matters
        const other = (n.specifiers ?? []).filter(s => s.local?.name !== s.exported?.name);
        if (n.source || n.declaration || other.length) add(n, [], 'loud');
        else add(n, [], 'link', '');
        continue;
      }
      n = n.declaration;
    }
    if (n.type === 'FunctionDeclaration') add(n, [n.id.name], 'code');
    else if (n.type === 'VariableDeclaration')
      for (const d of n.declarations) {
        const names = [];
        walk(d.id, q => q.type === 'Identifier' && names.push(q.name), true);
        // the list of parts in tests/run.mjs: each stands alone
        if (name === 'tests/run.mjs' && names[0] === 'parts') {
          for (const p of d.init.properties) add(p, [p.key.name], 'part');
          continue;
        }
        add(d, names, isCode(d.init) ? 'code' : quiet(d.init) ? 'quiet' : 'loud');
      }
    else {
      const e = n.type === 'ExpressionStatement' && n.expression;
      if (e?.type === 'AssignmentExpression' && bare(...at(e.left)) === 'window.__g')
        for (const p of e.right.properties) add(p, [p.key?.name ?? ''], 'link');
      else add(n, [], 'loud');
    }
  }
  cuts.set(id, out);
  return out;
};

/* ---------- what is on disk now ---------- */
const list = d => fs.readdirSync(new URL(d, root)).map(f => d + f),
  sources = () => list('src/').filter(f => f.endsWith('.js')),
  digest = l => hash(l.map(f => f + hash(fs.readFileSync(new URL(f, root)))).join());
// what every part depends on: the page, the libraries, and all that happens as the game loads
const common = () =>
  hash(
    digest([
      'index.html',
      'styles.css',
      'package-lock.json',
      'tools/serve.mjs',
      'tools/no-mouse.mjs',
      'tests/passed.mjs',
      ...list('assets/').filter(f => fs.statSync(new URL(f, root)).isFile()),
    ]) +
      sources()
        .flatMap(f => cut(f, read(f)).filter(u => u.kind === 'loud'))
        .map(u => u.key + u.text)
        .join('\n'),
  );
const everything = () =>
  hash(
    common() +
      digest([...sources(), ...list('tools/'), ...list('tools/voice/')].filter(f => /\.m?js$/.test(f))),
  );
// a part of tests/run.mjs with all that it uses, and all that isn't only for some part
const script = name => {
  const units = cut('tests/run.mjs', read('tests/run.mjs')),
    entry = units.find(u => u.kind === 'part' && u.names[0] === name),
    used = new Set(units.filter(u => !u.names.length)),
    todo = [entry, ...used].flatMap(u => [...u.needs]);
  for (let w; (w = todo.pop());)
    for (const u of units)
      if (u.kind !== 'part' && !used.has(u) && u.names.includes(w)) {
        used.add(u);
        todo.push(...u.needs);
      }
  return [entry, ...units.filter(u => used.has(u))].map(u => u.text).join('\n');
};
// everything there is, by key, as it is now
const present = () => {
  const now = {};
  for (const f of sources()) for (const u of cut(f, read(f))) now[u.key] = hash((now[u.key] ?? '') + u.text);
  return now;
};

/* ---------- remembering, and asking ---------- */
const load = () => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
};
// taken before anything runs, because files may change meanwhile
const start = { common: common(), all: everything(), now: present() };
// `seen` is what the browser noted on each page, or null when it couldn't tell
const remember = (name, seen) => {
  const l = load(),
    text = script(name);
  l[name] = { script: hash(text) };
  // some look at the files themselves
  if (!seen || /\.\.\/(src|tools\/voice)\//.test(text)) l[name].all = start.all;
  else {
    l[name].common = start.common;
    l[name].uses = used(text, seen);
  }
  fs.writeFileSync(file, JSON.stringify(l));
};
const used = (text, seen) => {
  const files = [],
    said = new Set(words(text));
  for (const { url, source, functions } of seen) {
    const f = `src/${url.split('/src/')[1]}`,
      ran = new Uint8Array(source.length),
      units = cut(f, source);
    // from the outside in, as the browser gives them: inner ones have the last word
    for (const { ranges } of functions)
      for (const r of ranges) ran.fill(r.count ? 1 : 0, r.startOffset, r.endOffset);
    files.push([units, functions]);
    for (const u of units) if (u.kind === 'link') ran.fill(0, u.from, u.to);
    // the words of whatever ran
    for (let i = 0; i < source.length; i++) {
      if (!ran[i]) continue;
      const from = i;
      while (i < source.length && ran[i]) i++;
      for (const w of words(source.slice(from, i))) said.add(w);
    }
  }
  const out = {};
  for (const [units, functions] of files) {
    const called = functions
      .filter(f => f.ranges[0].count && f.ranges[0].startOffset > 0)
      .map(f => f.ranges[0].startOffset);
    for (const u of units)
      if (
        u.kind !== 'loud' &&
        ((u.kind !== 'code' && u.names.some(n => said.has(n))) || called.some(c => c >= u.from && c < u.to))
      )
        out[u.key] = start.now[u.key] ?? '';
  }
  return out;
};
const now = start.now;
// whether it would only do again what it did when it last passed
const same = name => {
  const l = load()[name];
  if (!l || l.script !== hash(script(name))) return false;
  if (l.all) return l.all === start.all;
  return l.common === start.common && Object.entries(l.uses).every(([k, h]) => now[k] === h);
};

export { cut, remember, same };
