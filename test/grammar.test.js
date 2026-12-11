import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize } from '../js/lexicon.js';
import { analyzeSentence, str, describe, brackets, qtree, compare, nextStep, compareTags } from '../js/grammar.js';
import { Builder } from '../js/builder.js';

/** Analyse like the UI does. opts: { imper } forces the command reading on/off, { phrase } prefers a phrase. */
function analyze(sentence, opts = {}) {
  const words = tokenize(sentence);
  return analyzeSentence(words, guess(words), opts);
}

const maxKids = (n) => Math.max(n.kids.length, ...n.kids.map(maxKids));

// ---- acceptance table ----

test('watch the giraffe with binoculars, as a command: 2 readings rooted in TP with ∅ and an empty T', () => {
  const { parses } = analyze('watch the giraffe with binoculars', { imper: true });
  assert.equal(parses.length, 2);
  assert.deepEqual(parses.map((p) => p.label), ['TP', 'TP']);
  assert.ok(brackets(parses[0]).startsWith('[TP [NP ∅] [T′ [T −Pst] [VP'));
  assert.deepEqual(parses.map(describe).sort(), ['“with…” modifies giraffe (N′)', '“with…” modifies watch (VP)']);
});

test('watch the giraffe with binoculars, as a phrase: 2 readings rooted in VP', () => {
  const bs = analyze('watch the giraffe with binoculars', { phrase: true }).parses.map(brackets).sort();
  assert.deepEqual(bs, [
    '[VP [V watch] [NP [Det the] [N′ [N′ [N giraffe]] [PP [P with] [NP [N binoculars]]]]]]',
    '[VP [V′ [V watch] [NP [Det the] [N giraffe]]] [PP [P with] [NP [N binoculars]]]]',
  ]);
});

test('the tall girl saw a bird with a telescope: 2 readings, subject [NP the [N′ [AP tall] [N′ girl]]]', () => {
  const { parses } = analyze('the tall girl saw a bird with a telescope');
  assert.equal(parses.length, 2);
  for (const p of parses) assert.equal(brackets(p.kids[0]), '[NP [Det the] [N′ [AP [A tall]] [N′ [N girl]]]]');
});

test('she quickly read the old book: 1 reading, empty T, preverbal adverb is the VP specifier', () => {
  const { parses } = analyze('she quickly read the old book');
  assert.equal(parses.length, 1);
  assert.equal(brackets(parses[0]), '[TP [NP [N she]] [T′ [T +Pst] [VP [Adv quickly] [V′ [V read] [NP [Det the] [N′ [AP [A old]] [N′ [N book]]]]]]]]');
});

test('the giraffe: 1 reading rooted in NP; the the: none', () => {
  assert.equal(analyze('the giraffe').parses.length, 1);
  assert.equal(analyze('the giraffe').parses[0].label, 'NP');
  assert.equal(analyze('the the').parses.length, 0);
});

test('every parse is binary branching', () => {
  for (const s of ['watch the giraffe with binoculars', 'the tall girl saw a bird with a telescope', 'the cat and the dog will chase the ball', 'Which languages can Jerry speak', 'The friend who Leslie visited']) {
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
  assert.deepEqual(guess(tokenize('Should those guys leave')), ['T', 'Det', 'N', 'V']);      // modal in T
  assert.deepEqual(guess(tokenize('they have finished it')), ['N', 'V', 'V', 'N']);          // have is a verb
  assert.deepEqual(guess(tokenize('she did her homework')), ['N', 'V', 'N', 'N']);           // main verb do
  assert.deepEqual(guess(tokenize('they did not leave')), ['N', 'T', 'Adv', 'V']);           // do-support in T
});

// ---- builder ----

function build(sentence) {
  const r = analyze(sentence);
  const toks = r.layout.map((t) => (t.wi !== undefined ? { text: t.text, pos: r.tags[t.wi] } : { text: t.text, pos: t.pos }));
  return { b: new Builder(toks), parses: r.parses };
}
const sel = (b, ...is) => { b.selected = []; is.forEach((i) => b.toggle(b.forest[i].id)); };

test('builder: nothing selected is an error', () => {
  const { b } = build('the giraffe');
  assert.equal(b.apply('NP').ok, false);
  assert.equal(b.forest.length, 2);
});

test('builder: non-adjacent nodes cannot be joined', () => {
  const { b } = build('the tall giraffe');
  const [a, , c] = b.forest.map((n) => n.id);
  b.toggle(a);
  b.toggle(c);
  const r = b.apply('NP');
  assert.equal(r.ok, false);
  assert.match(r.error, /not neighbours/);
});

test('builder: a third selection drops the oldest, so three can never merge', () => {
  const { b } = build('the tall giraffe');
  const [a, m, c] = b.forest.map((n) => n.id);
  b.toggle(a); b.toggle(m); b.toggle(c);
  assert.deepEqual(b.selected, [m, c]);
  assert.equal(b.apply('N′').ok, true);
  assert.equal(b.forest[1].kids.length, 2);
});

test('builder: hand-built TP with an empty T equals a parse, and undo restores', () => {
  // the policeman −Pst watches the boy with the binoculars (slides II 9-11)
  const { b, parses } = build('The policeman watches the boy with the binoculars');
  assert.deepEqual(b.forest.map((n) => n.word), ['The', 'policeman', '−Pst', 'watches', 'the', 'boy', 'with', 'the', 'binoculars']);
  sel(b, 7, 8); b.apply('NP');          // the binoculars
  sel(b, 6, 7); b.apply('PP');
  sel(b, 4, 5); b.apply('NP');          // the boy
  sel(b, 3, 4); b.apply('V′');          // [V′ watches the boy]
  b.undo();
  assert.equal(b.forest[3].label, 'V');
  sel(b, 3, 4); b.apply('V′');
  sel(b, 3, 4); b.apply('VP');          // [VP [V′ …] PP]: the VP-adjunct reading
  sel(b, 2, 3); b.apply('T′');
  sel(b, 0, 1); b.apply('NP');
  sel(b, 0, 1); b.apply('TP');
  assert.equal(b.forest.length, 1);
  const match = parses.find((p) => str(p) === str(b.forest[0]));
  assert.ok(match);
  assert.equal(describe(match), '“with…” modifies watches (VP)');
});

test('compare: a phrase where the bar level belongs is flagged as a wrong label', () => {
  const { b, parses } = build('the very intelligent girl');
  sel(b, 1, 2); b.apply('AP');
  sel(b, 2); b.apply('N′');             // the AP [N′ girl]
  sel(b, 1, 2); b.apply('NP');          // should be N′
  sel(b, 0, 1); b.apply('NP');
  const c = compare(b.forest[0], parses);
  assert.deepEqual([...c.marks].map(([n, k]) => n.label + ':' + k), ['NP:label']);
});

test('nextStep: suggests the first merge, then flags a wrong node', () => {
  const { b, parses } = build('the giraffe with binoculars');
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
