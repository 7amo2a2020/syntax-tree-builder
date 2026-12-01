import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize } from '../js/lexicon.js';
import { parse, brackets } from '../js/grammar.js';

const tree = (s) => { const w = tokenize(s); return parse(guess(w), w); };

// [sentence, number of readings]
const CASES = [
  ['the dog barked', 1], ['the dog chased the cat', 1], ['john loves mary', 1], ['she gave him a book', 1],
  ['the man put the book on the table', 1], ['i think that the dog left', 1], ['i think the dog left', 1],
  ['the very tall man left', 1], ['he ran very quickly', 1], ['the girl with the red hat smiled', 1],
  ['my sister is a doctor', 1], ['the students are happy', 1], ['they did not leave', 1], ['she wants to leave', 1],
  ['the book that i read was good', 1], ["john's dog barked", 1], ['the old man and the young woman laughed', 1],
  ['he sang and she danced', 1], ['we can see the mountains', 1], ['the cat sat on the mat', 1],
  ['she is reading a book', 1], ['the children played in the park', 1], ['a big black dog bit the postman', 1],
  ['i saw the man with the telescope', 2], ['the boy kicked the ball into the net', 2], ['they have eaten the cake', 1],
  ['the teacher gave the students homework', 1], ['mary said that john left', 1], ['the dog in the garden is sleeping', 1],
  ['he looked at the picture', 1], ['she was very happy', 1], ['the man who left was angry', 1],
  ['she bought a car yesterday', 1], ['the cat is on the mat', 1], ['he will arrive tomorrow', 1],
  ['the professor wrote a long letter to the president', 2], ['sam drank the milk', 1], ['birds fly', 1],
  ["she isn't happy", 1], ["i can't swim", 1], ['she will read the book in the park', 2],
];

for (const [s, n] of CASES) {
  test(`${s} → ${n} reading(s)`, () => {
    const p = tree(s);
    assert.equal(p.length, n, p.map(brackets).join('\n'));
  });
}

test('exact trees for key constructions', () => {
  const ex = {
    'she gave him a book': '[S [NP [Pro she]] [VP [V′ [V gave] [NP [Pro him]]] [NP [Det a] [N book]]]]',
    'i think that the dog left': '[S [NP [Pro i]] [VP [V think] [CP [C that] [S [NP [Det the] [N dog]] [VP [V left]]]]]]',
    'the very tall man left': '[S [NP [Det the] [N′ [AdjP [Adv very] [Adj tall]] [N man]]] [VP [V left]]]',
    "john's dog barked": "[S [NP [PossP [NP [N john]] [Poss 's]] [N dog]] [VP [V barked]]]",
    'the man who left was angry': '[S [NP [NP [Det the] [N man]] [CP [C who] [VP [V left]]]] [VP [Aux was] [Adj angry]]]',
    'she wants to leave': '[S [NP [Pro she]] [VP [V wants] [VP [Aux to] [VP [V leave]]]]]',
  };
  for (const [s, b] of Object.entries(ex)) assert.equal(brackets(tree(s)[0]), b, s);
});

test('tokenizer splits clitics', () => {
  assert.deepEqual(tokenize("John's dog can't swim."), ['John', "'s", 'dog', 'ca', "n't", 'swim'].map((w, i) => (i === 3 ? 'can' : w)));
  assert.deepEqual(tokenize("the students' books"), ['the', 'students', "'", 'books']);
});
