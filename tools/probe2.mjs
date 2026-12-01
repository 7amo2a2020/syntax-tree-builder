// Dev helper: broad coverage probe using the re-tagging analyzer.
import { guess, tokenize } from '../js/lexicon.js';
import { analyze, brackets } from '../js/grammar.js';
const S = process.argv.slice(2);
let fail = 0;
for (const s of S) {
  const w = tokenize(s); const g = guess(w);
  let r = analyze(w, g);
  if (!r.parses.length && g[0] === 'V') r = analyze(w, g, { tags: ['NP'], words: ['∅'] });
  if (!r.parses.length) fail++;
  console.log((r.parses.length || 'X') + (r.changed.length ? '*' : ' ') + '| ' + s + ' | ' + r.tags.join(' ') + (process.env.TREE && r.parses.length ? '\n    ' + brackets(r.parses[0]) : ''));
}
console.log('failed', fail, 'of', S.length);
