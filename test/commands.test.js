// Regression: "Select one node to wrap it" was analysed with Select as an adverb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize, LEX } from '../js/lexicon.js';
import { analyzeSentence, brackets } from '../js/grammar.js';
import { LEVELS } from '../js/practice.js';

const run = (s) => { const w = tokenize(s); return { w, ...analyzeSentence(w, guess(w)) }; };

test('Select one node to wrap it: a command, Select is V, to wrap it is a purpose adjunct', () => {
  const r = run('Select one node to wrap it');
  assert.equal(r.imper, true);
  assert.equal(r.tags[0], 'V');
  assert.equal(brackets(r.parses[0]), '[TP [NP ∅] [T′ [T −Pst] [VP [V′ [V Select] [NP [Det one] [N node]]] [VP [Aux to] [VP [V wrap] [NP [N it]]]]]]]');
});

// Instruction verbs, known and invented, at the start of a command are always verbs.
const VERBS = ['select', 'choose', 'underline', 'circle', 'highlight', 'translate', 'identify', 'label', 'drag', 'combine',
  'replace', 'compare', 'describe', 'draw', 'build', 'complete', 'rewrite', 'summarize', 'open', 'close', 'take', 'give',
  'blick', 'frobnicate', 'zorp', 'glimble', 'snarf'];   // the last five are made up
const OBJECTS = ['the correct answer', 'one word', 'the subject of the sentence', 'two nodes to make a phrase', 'the book on the table'];

for (const v of VERBS) {
  for (const o of OBJECTS) {
    const s = v[0].toUpperCase() + v.slice(1) + ' ' + o;
    test(`command: ${s}`, () => {
      const r = run(s);
      assert.ok(r.parses.length >= 1, 'no analysis');
      assert.equal(r.tags[0], 'V', 'first word must be a verb, got ' + r.tags[0]);
      assert.equal(r.imper, true, 'should be read as a command with a silent subject');
      assert.ok(brackets(r.parses[0]).startsWith('[TP [NP ∅] [T′ [T −Pst] [VP'), brackets(r.parses[0]));
    });
  }
}

/** Every node of every tree. */
const nodes = (t) => [t, ...t.kids.flatMap(nodes)];
const SENTENCES = [
  ...LEVELS.flatMap((l) => l.sentences),
  'Select one node to wrap it', 'one node to wrap it', 'she came to help us', 'I want to leave', 'she wants him to leave',
  'the man went to the shop to buy some bread', 'Rita drank too much alcohol', 'please close the door', 'watch the giraffe with binoculars',
  'they worked hard to pass the exam', 'he saved money to buy a car', 'press the button to start', 'use a pencil to draw the tree',
];

test('an infinitive is never the predicate of a main clause', () => {
  for (const s of SENTENCES) {
    for (const p of run(s).parses) {
      for (const n of nodes(p)) {
        if ((n.label === 'T′' || n.label === 'TP') && n.kids.length === 2 && n.kids[1].label === 'VP') {
          assert.notEqual(n.kids[1].kids[0] && n.kids[1].kids[0].word && n.kids[1].kids[0].word.toLowerCase(), 'to', s + ': ' + brackets(p));
        }
      }
    }
  }
});

test('an unknown word is tagged Adv only if it ends in -ly', () => {
  for (const s of SENTENCES.concat(VERBS.map((v) => v + ' the book'))) {
    const r = run(s);
    r.w.forEach((w, i) => {
      if (!LEX[w.toLowerCase()] && r.tags[i] === 'Adv') assert.match(w, /ly$/i, s);
    });
  }
});

test('purpose infinitives attach to V′, infinitive complements are sisters of V', () => {
  assert.equal(brackets(run('she came to help us').parses[0]), '[TP [NP [N she]] [T′ [T +Pst] [VP [V′ [V came]] [VP [Aux to] [VP [V help] [NP [N us]]]]]]]');
  assert.equal(brackets(run('I want to leave').parses[0]), '[TP [NP [N I]] [T′ [T −Pst] [VP [V want] [VP [Aux to] [VP [V leave]]]]]]');
});
