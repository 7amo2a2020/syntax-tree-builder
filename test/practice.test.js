import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize } from '../js/lexicon.js';
import { parse } from '../js/grammar.js';
import { LEVELS } from '../js/practice.js';

for (const lv of LEVELS) {
  test(`practice bank "${lv.id}": every sentence has an analysis and fits the 10-word limit`, () => {
    for (const s of lv.sentences) {
      const w = tokenize(s);
      assert.ok(w.length <= 10, s);
      let p = parse(guess(w), w);
      assert.ok(p.length >= 1, s);
    }
  });
}
