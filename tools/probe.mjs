// Dev helper: node tools/probe.mjs "sentence" ... prints tags and first parse.
import { guess, tokenize } from '../js/lexicon.js';
import { parse, brackets } from '../js/grammar.js';
for (const s of process.argv.slice(2)) { const w=tokenize(s); const t=guess(w); const p=parse(t,w); console.log((p.length||'X')+' | '+s+' | '+t.join(' ')+(p.length?'\n    '+brackets(p[0]):'')); }
