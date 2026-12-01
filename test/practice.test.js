import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, tokenize } from '../js/lexicon.js';
import { analyze } from '../js/grammar.js';
import { LEVELS } from '../js/practice.js';

for (const lv of LEVELS) {
  test(`practice bank "${lv.id}": every sentence has an analysis and fits the 20-word limit`, () => {
    for (const s of lv.sentences) {
      const w = tokenize(s);
      assert.ok(w.length <= 20, s);
      assert.ok(analyze(w, guess(w)).parses.length >= 1, s);
    }
  });
}
