// The trees in the course slides (Syntax I, Dr. Lea Fricke; O'Grady et al. 2017, ch. 5) must come out exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize } from '../js/lexicon.js';
import { analyze, brackets } from '../js/grammar.js';

const trees = (s) => { const w = tokenize(s); return analyze(w, guess(w)).parses.map(brackets); };

const SLIDES = {
  // slide 9
  'The student read the book': '[TP [NP [Det The] [N student]] [T′ [T +Pst] [VP [V read] [NP [Det the] [N book]]]]]',
  // slide 29, Figure 5.4: head, specifier and complement
  'a map of Oklahoma': '[NP [Det a] [N′ [N map] [PP [P of] [NP [N Oklahoma]]]]]',
  'always protect the environment': '[VP [Adv always] [V′ [V protect] [NP [Det the] [N environment]]]]',
  'quite fond of wine': '[AP [Deg quite] [A′ [A fond] [PP [P of] [NP [N wine]]]]]',
  'almost in the house': '[PP [Deg almost] [P′ [P in] [NP [Det the] [N house]]]]',
  // slide 30, Figure 5.5: specifier and head only
  'a map': '[NP [Det a] [N map]]',
  'never overeat': '[VP [Adv never] [V overeat]]',
  'quite certain': '[AP [Deg quite] [A certain]]',
  // Figure 5.6: head and complement only
  'eat candy': '[VP [V eat] [NP [N candy]]]',
  'by car': '[PP [P by] [NP [N car]]]',
  'fond of candy': '[AP [A fond] [PP [P of] [NP [N candy]]]]',
  'maps of Oklahoma': '[NP [N maps] [PP [P of] [NP [N Oklahoma]]]]',
  // slide 31, Figure 5.7: names and pronouns are N
  'Mary': '[NP [N Mary]]', 'she': '[NP [N she]]', 'him': '[NP [N him]]',
  // slide 32, Figure 5.8: possessives are NPs in the specifier of NP
  "the child's bicycle": "[NP [NP [Det the] [N child's]] [N bicycle]]",
  "Mary's house": "[NP [NP [N Mary's]] [N house]]",
  'his car': '[NP [NP [N his]] [N car]]',
  // slides 33-36, Tables 5.5-5.8: complement options
  'The rabbit vanished': '[TP [NP [Det The] [N rabbit]] [T′ [T +Pst] [VP [V vanished]]]]',
  'The professor proved the theorem': '[TP [NP [Det The] [N professor]] [T′ [T +Pst] [VP [V proved] [NP [Det the] [N theorem]]]]]',
  'The man became very angry': '[TP [NP [Det The] [N man]] [T′ [T +Pst] [VP [V became] [AP [Deg very] [A angry]]]]]',
  'The dog dashed to the door': '[TP [NP [Det The] [N dog]] [T′ [T +Pst] [VP [V dashed] [PP [P to] [NP [Det the] [N door]]]]]]',
  'We handed the man a map': '[TP [NP [N We]] [T′ [T +Pst] [VP [V′ [V handed] [NP [Det the] [N man]]] [NP [Det a] [N map]]]]]',
  'She gave a diploma to the student': '[TP [NP [N She]] [T′ [T +Pst] [VP [V′ [V gave] [NP [Det a] [N diploma]]] [PP [P to] [NP [Det the] [N student]]]]]]',
  'We bought a hat for Andy': '[TP [NP [N We]] [T′ [T +Pst] [VP [V′ [V bought] [NP [Det a] [N hat]]] [PP [P for] [NP [N Andy]]]]]]',
  'Chris put the muffler on the car': '[TP [NP [N Chris]] [T′ [T +Pst] [VP [V′ [V put] [NP [Det the] [N muffler]]] [PP [P on] [NP [Det the] [N car]]]]]]',
  'I talked to a doctor about Sue': '[TP [NP [N I]] [T′ [T +Pst] [VP [V′ [V talked] [PP [P to] [NP [Det a] [N doctor]]]] [PP [P about] [NP [N Sue]]]]]]',
  'curious about China': '[AP [A curious] [PP [P about] [NP [N China]]]]',
  'down into the cellar': '[PP [P down] [PP [P into] [NP [Det the] [N cellar]]]]',
  'in the house': '[PP [P in] [NP [Det the] [N house]]]',
};

for (const [s, tree] of Object.entries(SLIDES)) {
  test(`slides: ${s}`, () => {
    const t = trees(s);
    assert.equal(t.length, 1, t.join('\n'));
    assert.equal(t[0], tree);
  });
}

test('slides 24-25: adjunction is recursive on N′, the of-PP is a complement', () => {
  const t = trees('the student of linguistics with the pink tablet');
  assert.ok(t.includes('[NP [Det the] [N′ [N′ [N student] [PP [P of] [NP [N linguistics]]]] [PP [P with] [NP [Det the] [N′ [AP [A pink]] [N′ [N tablet]]]]]]]'), t.join('\n'));
  const t2 = trees('the student of linguistics with the pink tablet on the sofa');
  assert.ok(t2.includes('[NP [Det the] [N′ [N′ [N′ [N student] [PP [P of] [NP [N linguistics]]]] [PP [P with] [NP [Det the] [N′ [AP [A pink]] [N′ [N tablet]]]]]] [PP [P on] [NP [Det the] [N sofa]]]]]'), t2.join('\n'));
});

test('slides I 14-16 (with Syntax II TP): the constituents of the test sentence', () => {
  const t = trees('The children will stop at the corner');
  assert.equal(t.length, 1);
  assert.equal(t[0], '[TP [NP [Det The] [N children]] [T′ [T will] [VP [V′ [V stop]] [PP [P at] [NP [Det the] [N corner]]]]]]');
});

test('slide 20: complements vs adjuncts', () => {
  // the student [of physics]: complement, sister of N
  assert.equal(trees('the student of physics')[0], '[NP [Det the] [N′ [N student] [PP [P of] [NP [N physics]]]]]');
  // the mouse [in the box]: adjunct, sister of N′
  assert.equal(trees('the mouse in the box')[0], '[NP [Det the] [N′ [N′ [N mouse]] [PP [P in] [NP [Det the] [N box]]]]]');
  // read a book [in the garden]: the VP reading has the PP as a V′ adjunct
  assert.ok(trees('read a book in the garden').includes('[VP [V′ [V read] [NP [Det a] [N book]]] [PP [P in] [NP [Det the] [N garden]]]]'));
});

test('slides 18-19: types of phrases', () => {
  const root = (s) => trees(s)[0].slice(1, trees(s)[0].indexOf(' '));
  assert.equal(root('find a coin on the street'), 'VP');
  assert.equal(root('at the office'), 'PP');
  assert.equal(root('eat a cake'), 'VP');
  assert.equal(root('the book on the table'), 'NP');
  assert.equal(root('along the river'), 'PP');
});

test('tagger uses the course categories', () => {
  assert.deepEqual(guess(tokenize('she is very happy')), ['N', 'V', 'Deg', 'A']);
  assert.deepEqual(guess(tokenize('the student will read the book')), ['Det', 'N', 'T', 'V', 'Det', 'N']);
  assert.deepEqual(guess(tokenize("the child's bicycle")), ['Det', 'N', 'N']);
  assert.deepEqual(guess(tokenize('his car')), ['N', 'N']);
  assert.deepEqual(guess(tokenize('he got down')), ['N', 'V', 'P']);
});
