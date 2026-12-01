import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize, SILENT } from '../js/lexicon.js';
import { parse, str, describe, brackets, qtree, compare } from '../js/grammar.js';
import { Builder } from '../js/builder.js';

/** Tag a sentence the way the UI does and parse it. */
function analyze(sentence, silent) {
  const words = tokenize(sentence);
  let tags = guess(words);
  let ws = words;
  if (silent) {
    tags = ['NP', ...tags];
    ws = [SILENT, ...words];
  }
  return { words: ws, tags, parses: parse(tags, ws) };
}

const rootsOf = (ps) => ps.map((p) => p.label);
const maxKids = (n) => Math.max(n.kids.length, ...n.kids.map(maxKids));

// ---- acceptance table (spec section 5) ----

test('watch the giraffe with binoculars, silent subject on: 2 parses rooted in S', () => {
  const { parses } = analyze('watch the giraffe with binoculars', true);
  assert.equal(parses.length, 2);
  assert.deepEqual(rootsOf(parses), ['S', 'S']);
  assert.deepEqual(parses.map(describe).sort(), ['PP attaches to NP', 'PP attaches to VP']);
});

test('watch the giraffe with binoculars, silent subject off: 2 parses rooted in VP', () => {
  const { parses } = analyze('watch the giraffe with binoculars', false);
  assert.equal(parses.length, 2);
  assert.deepEqual(rootsOf(parses), ['VP', 'VP']);
  const bs = parses.map(brackets).sort();
  assert.ok(bs.includes('[VP [VP [V watch] [NP [Det the] [N giraffe]]] [PP [P with] [NP [N binoculars]]]]'));
  assert.ok(bs.includes('[VP [V watch] [NP [NP [Det the] [N giraffe]] [PP [P with] [NP [N binoculars]]]]]'));
});

test('the tall girl saw a bird with a telescope: 2 parses, subject is Det N′(Adj N)', () => {
  const { parses } = analyze('the tall girl saw a bird with a telescope');
  assert.equal(parses.length, 2);
  for (const p of parses) {
    assert.equal(p.label, 'S');
    assert.equal(brackets(p.kids[0]), '[NP [Det the] [N′ [Adj tall] [N girl]]]');
  }
});

test('she quickly read the old book: 1 parse with Pro→NP and Adv VP', () => {
  const { parses } = analyze('she quickly read the old book');
  assert.equal(parses.length, 1);
  const b = brackets(parses[0]);
  assert.ok(b.startsWith('[S [NP [Pro she]] [VP [Adv quickly] [VP'), b);
});

test('the giraffe: 1 parse rooted in NP', () => {
  const { parses } = analyze('the giraffe');
  assert.equal(parses.length, 1);
  assert.equal(parses[0].label, 'NP');
});

test('the the: no parse', () => {
  assert.equal(analyze('the the').parses.length, 0);
});

test('every parse is binary branching', () => {
  for (const s of ['watch the giraffe with binoculars', 'the tall girl saw a bird with a telescope', 'the cat and the dog will chase the ball']) {
    for (const p of analyze(s).parses) assert.ok(maxKids(p) <= 2, s);
  }
});

// ---- extensions ----

test('auxiliaries and coordination', () => {
  const { parses } = analyze('the cat and the dog will chase the ball');
  assert.equal(parses.length, 1);
  assert.equal(
    brackets(parses[0]),
    '[S [NP [NP [Det the] [N cat]] [ConjP [Conj and] [NP [Det the] [N dog]]]] [VP [Aux will] [VP [V chase] [NP [Det the] [N ball]]]]]'
  );
});

test('coordination only joins like categories', () => {
  // "the cat and ran": NP + ConjP(and VP) must not form an NP
  const { parses } = analyze('the cat and ran');
  assert.ok(parses.every((p) => !(p.label === 'NP')));
});

test('LaTeX qtree export', () => {
  const { parses } = analyze('the giraffe');
  assert.equal(qtree(parses[0]), '\\Tree [.NP [.Det the ] [.N giraffe ] ]');
});

// ---- tagger ----

test('tagger: default tags and context rules', () => {
  assert.deepEqual(guess(tokenize('watch the giraffe with binoculars.')), ['V', 'Det', 'N', 'P', 'N']);
  assert.deepEqual(guess(['the', 'watch']), ['Det', 'N']);           // V/N after Det → N
  assert.deepEqual(guess(['saw', 'her', 'dog']), ['V', 'Det', 'N']); // her before N → Det
  assert.deepEqual(guess(['saw', 'her']), ['V', 'Pro']);             // her at end → Pro
  assert.deepEqual(guess(['i', 'saw', 'the', 'saw']), ['Pro', 'V', 'Det', 'N']);
  assert.deepEqual(guess(['run', 'run']), ['V', 'N']);               // V already seen → N
  assert.deepEqual(guess(['blorpily', 'zapped', 'wug']), ['Adv', 'V', 'N']); // suffix guesses
});

// ---- builder ----

function build(sentence) {
  const words = tokenize(sentence);
  const tags = guess(words);
  return new Builder(words.map((w, i) => ({ text: w, pos: tags[i] })));
}
const ids = (b) => b.forest.map((n) => n.id);

test('builder: nothing selected is an error', () => {
  const b = build('the giraffe');
  const r = b.apply('NP');
  assert.equal(r.ok, false);
  assert.equal(b.forest.length, 2);
});

test('builder: non-adjacent nodes cannot be joined', () => {
  const b = build('the tall giraffe');
  const [a, , c] = ids(b);
  b.toggle(a);
  b.toggle(c);
  const r = b.apply('NP');
  assert.equal(r.ok, false);
  assert.match(r.error, /not neighbours/);
  assert.equal(b.forest.length, 3);
});

test('builder: a third selection drops the oldest, so three can never merge', () => {
  const b = build('the tall giraffe');
  const [a, m, c] = ids(b);
  b.toggle(a);
  b.toggle(m);
  b.toggle(c);
  assert.deepEqual(b.selected, [m, c]);
  assert.equal(b.apply('N′').ok, true);
  assert.equal(b.forest.length, 2);
  assert.equal(b.forest[1].kids.length, 2);
});

test('builder: hand-built tree equals a parse, and undo restores', () => {
  const b = build('watch the giraffe with binoculars');
  const sel = (...labels) => {
    b.selected = [];
    labels.forEach((i) => b.toggle(b.forest[i].id));
  };
  sel(1, 2); b.apply('NP');       // V [NP the giraffe] P N
  sel(3); b.apply('NP');          // V NP P [NP binoculars]
  assert.equal(b.forest.length, 4);
  b.undo();
  assert.equal(b.forest.length, 4); // unary wrap undone: V NP P N
  assert.equal(b.forest[3].label, 'N');
  sel(3); b.apply('NP');
  sel(2, 3); b.apply('PP');
  sel(0, 1); b.apply('VP');
  sel(0, 1); b.apply('VP');
  assert.equal(b.forest.length, 1);
  const parses = parse(guess(tokenize('watch the giraffe with binoculars')), tokenize('watch the giraffe with binoculars'));
  const match = parses.find((p) => str(p) === str(b.forest[0]));
  assert.ok(match);
  assert.equal(describe(match), 'PP attaches to VP');
});

test('compare: flags a wrong label and a missing node', () => {
  const b = build('the giraffe with binoculars');
  const sel = (...is) => { b.selected = []; is.forEach((i) => b.toggle(b.forest[i].id)); };
  sel(0, 1); b.apply('VP');   // wrong label: should be NP
  sel(1, 2); b.apply('PP');   // missing NP over "binoculars"
  sel(0, 1); b.apply('NP');
  const { parses } = analyze('the giraffe with binoculars');
  const c = compare(b.forest[0], parses);
  const labels = [...c.marks].map(([n, k]) => n.label + ':' + k);
  assert.deepEqual(labels, ['VP:label']);
  assert.deepEqual(c.missing.map((m) => m.label + '@' + m.s + '-' + m.e), ['NP@3-4']);
});

test('nextStep: suggests the first merge, then flags a wrong node', async () => {
  const { nextStep } = await import('../js/grammar.js');
  const b = build('the giraffe with binoculars');
  const { parses } = analyze('the giraffe with binoculars');
  const s1 = nextStep(b.forest, parses);
  assert.equal(s1.kind, 'join');
  assert.equal(s1.label, 'NP');
  assert.deepEqual(s1.ids, [b.forest[0].id, b.forest[1].id]);
  b.selected = []; b.toggle(b.forest[1].id); b.toggle(b.forest[2].id); b.apply('VP'); // giraffe+with: wrong
  const s2 = nextStep(b.forest, parses);
  assert.equal(s2.kind, 'undo');
  assert.equal(s2.node.label, 'VP');
});

test('compareTags: missing, wrong and right words', async () => {
  const { compareTags } = await import('../js/grammar.js');
  assert.deepEqual(compareTags(['Det', '', 'V', 'N'], ['Det', 'Adj', 'N', 'N']), { missing: [1], wrong: [2], right: [0, 3] });
});
