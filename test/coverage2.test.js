import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize, SILENT } from '../js/lexicon.js';
import { analyze, brackets } from '../js/grammar.js';

/** Analyze like the UI: guessed tags, re-tagging fallback, silent subject for commands. */
function run(s) {
  const w = tokenize(s);
  const g = guess(w);
  const first = g.find((t) => t !== 'Adv');
  const imper = first === 'V' && g.indexOf('V') <= 1 && !/(ing|ed)$/.test(w[g.indexOf('V')]);
  return analyze(w, g, imper ? { tags: ['NP'], words: [SILENT] } : undefined);
}

// Each sentence must get an analysis; where given, the exact first tree is checked too.
const CASES = [
  ['Rita drank too much alcohol', '[S [NP [N Rita]] [VP [V drank] [NP [N′ [AdjP [Adv too] [Adj much]] [N alcohol]]]]]'],
  ['he drank so many beers'],
  ['there is a cat in the box'],
  ['the weather is nice today', '[S [NP [Det the] [N weather]] [VP [VP [Aux is] [Adj nice]] [Adv today]]]'],
  ['he is taller than me', '[S [NP [Pro he]] [VP [Aux is] [AdjP [Adj taller] [PP [P than] [NP [Pro me]]]]]]'],
  ['she is afraid of dogs'],
  ['did you see the dog', '[CP [C′ [Aux did] [S [NP [Pro you]] [VP [V see] [NP [Det the] [N dog]]]]]]'],
  ['what did you see', '[CP [NP [Pro what]] [C′ [Aux did] [S [NP [Pro you]] [VP [V see]]]]]'],
  ['where did she go'], ['why are you late'], ['is she happy', '[CP [C′ [Aux is] [SC [NP [Pro she]] [Adj happy]]]]'],
  ['can you help me'], ['which book did you read'], ['who saw the dog'],
  ['we left when she arrived', '[S [S [NP [Pro we]] [VP [V left]]] [CP [C when] [S [NP [Pro she]] [VP [V arrived]]]]]'],
  ['because it rained we stayed home'], ['although it was raining we went out'], ['if you study you will pass'],
  ['yesterday she left'], ['all the students laughed'], ['two big dogs barked'], ['the train arrives at nine'],
  ['she wants him to leave', '[S [NP [Pro she]] [VP [V′ [V wants] [NP [Pro him]]] [VP [Aux to] [VP [V leave]]]]]'],
  ['she asked me to help her'], ['let me go'], ['please close the door'], ['i saw her dance'],
  ['they elected him president', '[S [NP [Pro they]] [VP [V elected] [SC [NP [Pro him]] [NP [N president]]]]]'],
  ['she kept the door open'], ['the cake was eaten by the dog'], ['the meeting was cancelled'],
  ['running is fun'], ['the man reading a newspaper is my father'], ['my brother plays the guitar every evening'],
  ['this is the house that jack built'], ['do you know where the station is'], ['i know what you did'],
  ['the man whom i met yesterday is a lawyer'], ['i have never seen such a beautiful sunset'],
  ['the dog barked loudly at the stranger'], ['he was born in cairo'], ["the girl's mother is a nurse"],
  ['she has been working here since january'], ['we visited our grandparents last summer'],
  ['the old castle on the hill is haunted'], ["he can't find his keys"], ['i think she is right'],
];

for (const [s, tree] of CASES) {
  test(`analysis found: ${s}`, () => {
    const r = run(s);
    assert.ok(r.parses.length >= 1, 'no analysis');
    if (tree) assert.equal(brackets(r.parses[0]), tree);
  });
}

test('one reading where there is no real ambiguity', () => {
  for (const s of ['the cat is on the mat', 'he will arrive tomorrow', 'she is happy in the garden', 'the man whom i met yesterday is a lawyer', 'do you know where the station is', 'i wonder if she left', 'we left when she arrived', 'he is taller than me']) {
    assert.equal(run(s).parses.length, 1, s);
  }
});

test('re-tagging reports what it changed', () => {
  const r = run('running is fun');
  assert.ok(r.parses.length);
  assert.equal(r.tags[0], 'N');
  assert.deepEqual(r.changed, [0]);
});

test('never throws, even for sentences outside the grammar', () => {
  for (const s of ['the more you read the more you learn', 'what did you say that she thought', 'did did did', 'and and the', 'who what where when why how', 'is is is is is']) {
    assert.doesNotThrow(() => run(s), s);
  }
});
