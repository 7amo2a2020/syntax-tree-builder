// The trees in the Syntax II slides (Dr. Lea Fricke; O'Grady et al. 2017, ch. 5) must come out exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize } from '../js/lexicon.js';
import { analyzeSentence, brackets, describe } from '../js/grammar.js';

const run = (s) => { const w = tokenize(s); return analyzeSentence(w, guess(w)); };
const first = (s) => brackets(run(s).parses[0]);
const all = (s) => run(s).parses.map(brackets);

const SLIDES = {
  // slide 3: T is the head of the sentence; T hosts modals or the tense feature
  'The student will read the book': '[TP [NP [Det The] [N student]] [T′ [T will] [VP [V read] [NP [Det the] [N book]]]]]',
  'the hikers found the shortcut': '[TP [NP [Det the] [N hikers]] [T′ [T +Pst] [VP [V found] [NP [Det the] [N shortcut]]]]]',
  // slide 5: the complementizer heads the embedded clause
  'The fans hope that the team won': '[TP [NP [Det The] [N fans]] [T′ [T −Pst] [VP [V hope] [CP [C that] [TP [NP [Det the] [N team]] [T′ [T +Pst] [VP [V won]]]]]]]]',
  // slides 7-8: a complex sentence
  'The student of linguistics knows that the student of physics with the tattoo will read a paper in the garden':
    '[TP [NP [Det The] [N′ [N student] [PP [P of] [NP [N linguistics]]]]] [T′ [T −Pst] [VP [V knows] [CP [C that] [TP [NP [Det the] [N′ [N′ [N student] [PP [P of] [NP [N physics]]]] [PP [P with] [NP [Det the] [N tattoo]]]]] [T′ [T will] [VP [V′ [V read] [NP [Det a] [N paper]]] [PP [P in] [NP [Det the] [N garden]]]]]]]]]]',
  // slides 13-14: polar question, inversion leaves a trace in T
  'Should those guys leave': '[CP [C [T Should] [C +Q]] [TP [NP [Det those] [N guys]] [T′ [T t] [VP [V leave]]]]]',
  // slides 15-16: wh-question, inversion + wh-movement to Spec-CP
  'Which languages can Jerry speak': '[CP [NP [Det Which] [N languages]] [C′ [C [T can] [C +Q]] [TP [NP [N Jerry]] [T′ [T t] [VP [V speak] [NP t]]]]]]',
  // slide 17: surface structure of "what will they talk about"
  'What will they talk about': '[CP [NP [N What]] [C′ [C [T will] [C +Q]] [TP [NP [N they]] [T′ [T t] [VP [V talk] [PP [P about] [NP t]]]]]]]',
  // slide 19, Figure 5.29: relative clause, the wh-word moves to Spec-CP
  'the friend who Leslie visited': '[NP [Det the] [N′ [N friend] [CP [NP [N who]] [C′ [C +Rel] [TP [NP [N Leslie]] [T′ [T +Pst] [VP [V visited] [NP t]]]]]]]]',
  // slide 20, Figure 5.30: subject relative clause
  'some people who live in Arizona': '[NP [Det some] [N′ [N people] [CP [NP [N who]] [C′ [C +Rel] [TP [NP t] [T′ [T −Pst] [VP [V live] [PP [P in] [NP [N Arizona]]]]]]]]]]',
  // slide 22: verb raising in English, only auxiliaries raise
  'Should the students have finished the project': '[CP [C [T Should] [C +Q]] [TP [NP [Det the] [N students]] [T′ [T t] [VP [V have] [VP [V finished] [NP [Det the] [N project]]]]]]]',
  'Have the students finished the project': '[CP [C [T Have] [C +Q]] [TP [NP [Det the] [N students]] [T′ [T t] [VP [V t] [VP [V finished] [NP [Det the] [N project]]]]]]]',
  // slide 2: Merge, P + [NP Det N]
  'in the house': '[PP [P in] [NP [Det the] [N house]]]',
};

for (const [s, tree] of Object.entries(SLIDES)) {
  test(`Syntax II slides: ${s}`, () => assert.equal(first(s), tree));
}

test('slides 9-12: the policeman watches the boy with the binoculars has exactly the two readings on the slides', () => {
  const r = all('The policeman watches the boy with the binoculars');
  assert.deepEqual(r.sort(), [
    // reading 1: the policeman has the binoculars → VP-adjunct, sister of V′ (slide 11)
    '[TP [NP [Det The] [N policeman]] [T′ [T −Pst] [VP [V′ [V watches] [NP [Det the] [N boy]]] [PP [P with] [NP [Det the] [N binoculars]]]]]]',
    // reading 2: the boy has the binoculars → NP-adjunct; unary N′ because there is no complement (slide 12)
    '[TP [NP [Det The] [N policeman]] [T′ [T −Pst] [VP [V watches] [NP [Det the] [N′ [N′ [N boy]] [PP [P with] [NP [Det the] [N binoculars]]]]]]]]',
  ].sort());
  assert.deepEqual(run('The policeman watches the boy with the binoculars').parses.map(describe), ['“with…” modifies watches (VP)', '“with…” modifies boy (N′)']);
});

test('slide 18: restrictive relative clauses inside full sentences', () => {
  assert.equal(first('Some people who live in Arizona do not like the heat'),
    '[TP [NP [Det Some] [N′ [N people] [CP [NP [N who]] [C′ [C +Rel] [TP [NP t] [T′ [T −Pst] [VP [V live] [PP [P in] [NP [N Arizona]]]]]]]]]] [T′ [T do] [VP [Adv not] [V′ [V like] [NP [Det the] [N heat]]]]]]');
  assert.equal(first('the book that I read was good').startsWith('[TP [NP [Det the] [N′ [N book] [CP [C that] [TP [NP [N I]]'), true);
});

test('every finite clause has a T; questions have +Q in C and a trace in T', () => {
  for (const s of ['the dog barked', 'he sang and she danced', 'I think that she left', 'we left when she arrived']) {
    const p = run(s).parses[0];
    assert.ok(p && p.label === 'TP', s);
  }
  for (const s of ['Did you see the dog', 'Is she happy', 'What did you see', 'Who saw the dog']) {
    const b = first(s);
    assert.ok(b.startsWith('[CP'), s);
    assert.ok(b.includes('[C +Q]'), s);
  }
});

test('slide 17 and Figure 5.28: D-structure before Move', async () => {
  const { dStructure } = await import('../js/grammar.js');
  const d = (s) => brackets(dStructure(run(s).parses[0]).tree);
  assert.equal(d('What will they talk about'), '[CP [C′ [C +Q] [TP [NP [N they]] [T′ [T will] [VP [V talk] [PP [P about] [NP [N What]]]]]]]]');
  assert.equal(d('the friend who Leslie visited'), '[NP [Det the] [N′ [N friend] [CP [C′ [C +Rel] [TP [NP [N Leslie]] [T′ [T +Pst] [VP [V visited] [NP [N who]]]]]]]]]');
  assert.equal(d('Have the students finished the project'), '[CP [C +Q] [TP [NP [Det the] [N students]] [T′ [T −Pst] [VP [V Have] [VP [V finished] [NP [Det the] [N project]]]]]]]');
  assert.equal(dStructure(run('the dog barked').parses[0]), null);
});
