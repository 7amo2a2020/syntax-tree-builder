import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize, SILENT } from '../js/lexicon.js';
import { parse, str, describe, brackets, qtree, compare, nextStep, compareTags } from '../js/grammar.js';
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

const maxKids = (n) => Math.max(n.kids.length, ...n.kids.map(maxKids));

// ---- acceptance table ----

test('watch the giraffe with binoculars, silent subject on: 2 readings rooted in S', () => {
  const { parses } = analyze('watch the giraffe with binoculars', true);
  assert.equal(parses.length, 2);
  assert.deepEqual(parses.map((p) => p.label), ['S', 'S']);
  assert.deepEqual(parses.map(describe).sort(), ['“with…” modifies giraffe (N′)', '“with…” modifies watch (V′)']);
});

test('watch the giraffe with binoculars, silent subject off: 2 readings rooted in VP', () => {
  const bs = analyze('watch the giraffe with binoculars').parses.map(brackets).sort();
  assert.deepEqual(bs, [
    '[VP [V watch] [NP [Det the] [N′ [N′ [N giraffe]] [PP [P with] [NP [N binoculars]]]]]]',
    '[VP [V′ [V′ [V watch] [NP [Det the] [N giraffe]]] [PP [P with] [NP [N binoculars]]]]]',
  ]);
});

test('the tall girl saw a bird with a telescope: 2 readings, subject [NP the [N′ [AP tall] [N′ girl]]]', () => {
  const { parses } = analyze('the tall girl saw a bird with a telescope');
  assert.equal(parses.length, 2);
  for (const p of parses) assert.equal(brackets(p.kids[0]), '[NP [Det the] [N′ [AP [A tall]] [N′ [N girl]]]]');
});

test('she quickly read the old book: 1 reading, preverbal adverb is the VP specifier', () => {
  const { parses } = analyze('she quickly read the old book');
  assert.equal(parses.length, 1);
  assert.equal(brackets(parses[0]), '[S [NP [N she]] [VP [Adv quickly] [V′ [V read] [NP [Det the] [N′ [AP [A old]] [N′ [N book]]]]]]]');
});

test('the giraffe: 1 reading rooted in NP; the the: none', () => {
  assert.equal(analyze('the giraffe').parses.length, 1);
  assert.equal(analyze('the giraffe').parses[0].label, 'NP');
  assert.equal(analyze('the the').parses.length, 0);
});

test('every parse is binary branching', () => {
  for (const s of ['watch the giraffe with binoculars', 'the tall girl saw a bird with a telescope', 'the cat and the dog will chase the ball', 'the student of linguistics with the pink tablet on the sofa']) {
    for (const p of analyze(s).parses) assert.ok(maxKids(p) <= 2, s);
  }
});

test('coordination only joins like categories', () => {
  assert.ok(analyze('the cat and ran').parses.every((p) => p.label !== 'NP'));
});

test('LaTeX qtree export', () => {
  assert.equal(qtree(analyze('the giraffe').parses[0]), '\\Tree [.NP [.Det the ] [.N giraffe ] ]');
});

// ---- tagger ----

test('tagger: course categories and context rules', () => {
  assert.deepEqual(guess(tokenize('watch the giraffe with binoculars.')), ['V', 'Det', 'N', 'P', 'N']);
  assert.deepEqual(guess(['the', 'watch']), ['Det', 'N']);
  assert.deepEqual(guess(['saw', 'her', 'dog']), ['V', 'N', 'N']);       // possessive pronoun is N
  assert.deepEqual(guess(['i', 'saw', 'the', 'saw']), ['N', 'V', 'Det', 'N']);
  assert.deepEqual(guess(['blorpily', 'zapped', 'wug']), ['Adv', 'V', 'N']);
  assert.deepEqual(guess(tokenize('he ran very quickly')), ['N', 'V', 'Deg', 'Adv']);
});

// ---- builder ----

function build(sentence) {
  const words = tokenize(sentence);
  const tags = guess(words);
  return new Builder(words.map((w, i) => ({ text: w, pos: tags[i] })));
}
const ids = (b) => b.forest.map((n) => n.id);
const sel = (b, ...is) => { b.selected = []; is.forEach((i) => b.toggle(b.forest[i].id)); };

test('builder: nothing selected is an error', () => {
  const b = build('the giraffe');
  assert.equal(b.apply('NP').ok, false);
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
});

test('builder: a third selection drops the oldest, so three can never merge', () => {
  const b = build('the tall giraffe');
  const [a, m, c] = ids(b);
  b.toggle(a); b.toggle(m); b.toggle(c);
  assert.deepEqual(b.selected, [m, c]);
  assert.equal(b.apply('N′').ok, true);
  assert.equal(b.forest[1].kids.length, 2);
});

test('builder: hand-built X-bar tree equals a parse, and undo restores', () => {
  const b = build('watch the giraffe with binoculars');
  sel(b, 1, 2); b.apply('NP');          // V [NP the giraffe] P N
  sel(b, 3); b.apply('NP');             // V NP P [NP binoculars]
  b.undo();
  assert.equal(b.forest[3].label, 'N');
  sel(b, 3); b.apply('NP');
  sel(b, 2, 3); b.apply('PP');          // V NP PP
  sel(b, 0, 1); b.apply('V′');          // [V′ V NP] PP
  sel(b, 0, 1); b.apply('V′');          // [V′ V′ PP]
  sel(b, 0); b.apply('VP');
  assert.equal(b.forest.length, 1);
  const { parses } = analyze('watch the giraffe with binoculars');
  const match = parses.find((p) => str(p) === str(b.forest[0]));
  assert.ok(match);
  assert.equal(describe(match), '“with…” modifies watch (V′)');
});

test('compare: a phrase where the bar level belongs is flagged as a wrong label', () => {
  const b = build('the very intelligent girl');
  sel(b, 1, 2); b.apply('AP');
  sel(b, 2); b.apply('N′');             // the AP [N′ girl]
  sel(b, 1, 2); b.apply('NP');          // should be N′
  sel(b, 0, 1); b.apply('NP');
  const { parses } = analyze('the very intelligent girl');
  const c = compare(b.forest[0], parses);
  assert.deepEqual([...c.marks].map(([n, k]) => n.label + ':' + k), ['NP:label']);
});

test('nextStep: suggests the first merge, then flags a wrong node', () => {
  const b = build('the giraffe with binoculars');
  const { parses } = analyze('the giraffe with binoculars');
  const s1 = nextStep(b.forest, parses);
  assert.ok(s1.kind === 'join' || s1.kind === 'wrap');
  sel(b, 1, 2); b.apply('VP');          // giraffe + with: wrong
  const s2 = nextStep(b.forest, parses);
  assert.equal(s2.kind, 'undo');
  assert.equal(s2.node.label, 'VP');
});

test('compareTags: missing, wrong and right words', () => {
  assert.deepEqual(compareTags(['Det', '', 'V', 'N'], ['Det', 'A', 'N', 'N']), { missing: [1], wrong: [2], right: [0, 3] });
});
