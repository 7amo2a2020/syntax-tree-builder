// Binary grammar, CKY chart parser and tree utilities.
// Node shape: { id?, label, kids: [node], word?, col? }. Lexical nodes have kids: [], a word and its column.

import { SILENT, DEGREE, DITRANS, PUT, CLAUSAL, isWh } from './lexicon.js';

const low = (w) => String(w || '').toLowerCase();
/** Leftmost word of a subtree. */
const firstWord = (n) => (n.kids.length ? firstWord(n.kids[0]) : n.word);
/** Word of a lexical node (or of the head V inside V′). */
const headWord = (n) => low(n.kids.length ? headWord(n.kids[0]) : n.word);
const notDegree = (adv) => !DEGREE.has(headWord(adv));
/** Adjuncts attach below auxiliaries: [VP will [VP [VP arrive] tomorrow]], not above. */
const notAuxVP = (vp) => !(vp.kids.length === 2 && vp.kids[0].label === 'Aux');

/** Binary rules [parent, left, right, condition?(left, right)]. */
export const BIN = [
  // Noun phrases
  ['NP', 'Det', 'N'], ['NP', 'Det', 'N′'], ['NP', 'NP', 'PP'],
  ['NP', 'PossP', 'N'], ['NP', 'PossP', 'N′'],            // [NP [PossP [NP John] [Poss 's]] [N dog]]
  ['NP', 'NP', 'CP', (l, r) => r.kids[0].label === 'C'],  // relative clause: the book [CP that I read]
  ['PossP', 'NP', 'Poss'],
  ['N′', 'Adj', 'N'], ['N′', 'Adj', 'N′'], ['N′', 'AdjP', 'N'], ['N′', 'AdjP', 'N′'],
  // Adjective and adverb phrases
  ['AdjP', 'Adv', 'Adj'],                                   // very tall, not happy
  ['AdvP', 'Adv', 'Adv', (l) => !notDegree(l)],             // very quickly
  // Verb phrases
  ['VP', 'V', 'NP', (l) => !PUT.has(headWord(l)) || headWord(l) === 'left' || headWord(l) === 'leave' || headWord(l) === 'kept' || headWord(l) === 'keep' || headWord(l) === 'set'],
  ['V′', 'V', 'NP', (l) => DITRANS.has(headWord(l)) || PUT.has(headWord(l))],
  ['VP', 'V′', 'NP', (l) => DITRANS.has(headWord(l))],     // gave [him] [a book]
  ['VP', 'V′', 'PP', (l) => PUT.has(headWord(l))],         // put [the book] [on the table]
  ['VP', 'VP', 'PP', (l) => notAuxVP(l) && !(l.kids.length === 2 && l.kids[0].label === 'V' && PUT.has(headWord(l)) && !['left', 'leave', 'kept', 'keep', 'set'].includes(headWord(l)))],
  ['VP', 'Adv', 'VP', (l) => notDegree(l)], ['VP', 'VP', 'Adv', (l, r) => notDegree(r) && notAuxVP(l)], ['VP', 'VP', 'AdvP', (l) => notAuxVP(l)],
  ['VP', 'V', 'Adj'], ['VP', 'V', 'AdjP'],
  ['VP', 'V', 'CP', (l, r) => low(r.kids[0].word) !== 'who' && low(r.kids[0].word) !== 'which' && r.kids[1].label === 'S'],
  ['VP', 'V', 'S', (l) => CLAUSAL.has(headWord(l))],      // I think [S the dog left]
  ['VP', 'V', 'VP', (l, r) => low(firstWord(r)) === 'to'], // want [VP to leave]
  // Auxiliaries, infinitival "to" and copular "be"
  ['VP', 'Aux', 'VP'], ['VP', 'Aux', 'Adj'], ['VP', 'Aux', 'AdjP'], ['VP', 'Aux', 'NP', (l) => low(l.word) !== 'to'], ['VP', 'Aux', 'PP', (l) => low(l.word) !== 'to'],
  // Clauses
  ['PP', 'P', 'NP'],
  ['S', 'NP', 'VP'],
  ['CP', 'C', 'S', (l) => !['who', 'whom'].includes(low(l.word))],
  ['CP', 'C', 'VP', (l) => isWh(l.word)],                  // the man [CP who [VP left]]
  // Coordination, binarised: [NP [NP the cat] [ConjP [Conj and] [NP the dog]]]
  ['ConjP', 'Conj', 'NP'], ['ConjP', 'Conj', 'VP'], ['ConjP', 'Conj', 'S'], ['ConjP', 'Conj', 'AdjP'], ['ConjP', 'Conj', 'Adj'],
  ['NP', 'NP', 'ConjP'], ['VP', 'VP', 'ConjP'], ['S', 'S', 'ConjP'],
];

/** Unary rules [parent, child]. */
export const UN = [['NP', 'N'], ['NP', 'Pro'], ['NP', 'N′'], ['VP', 'V']];

const CELL_CAP = 40;
const PARSE_CAP = 12;

/** Bracket string used to dedupe parses and compare trees. labels=false compares structure only. */
export function str(n, labels = true) {
  if (!n.kids.length) return labels ? '(' + n.label + ' ' + n.word + ')' : n.word;
  return '(' + (labels ? n.label + ' ' : '') + n.kids.map((k) => str(k, labels)).join(' ') + ')';
}

/** All distinct parses (max 12) of the tagged words, rooted in S, else VP, else NP. */
export function parse(tags, words) {
  const n = tags.length;
  if (!n) return [];
  const C = [];
  for (let i = 0; i <= n; i++) {
    C.push([]);
    for (let j = 0; j <= n; j++) C[i].push({});
  }
  const add = (cell, t) => {
    const a = cell[t.label] || (cell[t.label] = []);
    if (a.length < CELL_CAP) a.push(t);
  };
  const unary = (cell) => UN.forEach(([l, r]) => (cell[r] || []).slice().forEach((t) => add(cell, { label: l, kids: [t] })));

  for (let i = 0; i < n; i++) {
    add(C[i][i + 1], { label: tags[i], kids: [], word: words[i], col: i });
    unary(C[i][i + 1]);
  }
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len <= n; i++) {
      const j = i + len;
      const cell = C[i][j];
      for (let k = i + 1; k < j; k++) {
        for (const [A, B, D, cond] of BIN) {
          const L = C[i][k][B];
          const R = C[k][j][D];
          if (!L || !R) continue;
          for (const l of L) {
            for (const r of R) {
              // Coordination joins like with like: NP + ConjP(and NP), VP + ConjP(and VP) ...
              if (D === 'ConjP' && r.kids[1].label !== A) continue;
              if (cond && !cond(l, r)) continue;
              add(cell, { label: A, kids: [l, r] });
            }
          }
        }
      }
      unary(cell);
    }
  }
  const top = C[0][n];
  const res = top.S || top.VP || top.NP || [];
  const seen = new Set();
  return res
    .filter((t) => {
      const s = str(t);
      if (seen.has(s)) return false;
      seen.add(s);
      return true;
    })
    .slice(0, PARSE_CAP);
}

/** Which nodes the PP attaches to, e.g. "PP attaches to VP". Empty string if there is no PP. */
export function describe(t) {
  const out = [];
  (function walk(n) {
    n.kids.forEach((k) => {
      if (k.label === 'PP') out.push('PP attaches to ' + n.label);
      walk(k);
    });
  })(t);
  return out.join(', ');
}

/** Labelled bracket notation: [S [NP [Det the] [N giraffe]] ...] */
export function brackets(n) {
  if (!n.kids.length) return '[' + n.label + ' ' + n.word + ']';
  return '[' + n.label + ' ' + n.kids.map(brackets).join(' ') + ']';
}

const texLabel = (l) => l.replace('′', "$'$");
const texWord = (w) => (w === SILENT ? '$\\emptyset$' : w.replace(/([#$%&_{}])/g, '\\$1'));

/** LaTeX qtree code. */
export function qtree(n) {
  const walk = (m) => (m.kids.length ? '[.' + texLabel(m.label) + ' ' + m.kids.map(walk).join(' ') + ' ]' : '[.' + texLabel(m.label) + ' ' + texWord(m.word) + ' ]');
  return '\\Tree ' + walk(n);
}

/** LaTeX forest code. */
export function forest(n) {
  const walk = (m) => (m.kids.length ? '[' + texLabel(m.label) + ' ' + m.kids.map(walk).join(' ') + ']' : '[' + texLabel(m.label) + ' [' + texWord(m.word) + ']]');
  return '\\begin{forest}\n' + walk(n) + '\n\\end{forest}';
}

/** Annotate each node with its word span [s, e). Returns the node list in pre-order. */
function spans(root) {
  const list = [];
  (function walk(n) {
    list.push(n);
    if (!n.kids.length) {
      n._s = n.col;
      n._e = n.col + 1;
      return;
    }
    n.kids.forEach(walk);
    n._s = n.kids[0]._s;
    n._e = n.kids[n.kids.length - 1]._e;
  })(root);
  return list;
}

/**
 * Compare a user tree against the parses. Picks the closest parse and returns
 * { parse, marks: Map(node -> 'bad'|'label'), missing: [{label, s, e}], score }.
 *   'bad'   = these words are not a constituent in the closest analysis
 *   'label' = right words, wrong label
 */
export function compare(user, parses) {
  const uNodes = spans(user);
  let best = null;
  for (const p of parses) {
    const pNodes = spans(p);
    // span key -> labels in the parse (unary chains share a span)
    const bySpan = new Map();
    for (const n of pNodes) {
      const k = n._s + '-' + n._e;
      if (!bySpan.has(k)) bySpan.set(k, []);
      bySpan.get(k).push(n.label);
    }
    const left = new Map([...bySpan].map(([k, v]) => [k, v.slice()]));
    const marks = new Map();
    let score = 0;
    // First pass: exact label matches consume the parse's labels.
    const pending = [];
    for (const n of uNodes) {
      const k = n._s + '-' + n._e;
      const avail = left.get(k);
      const i = avail ? avail.indexOf(n.label) : -1;
      if (i >= 0) {
        avail.splice(i, 1);
        score++;
      } else pending.push(n);
    }
    for (const n of pending) {
      const k = n._s + '-' + n._e;
      marks.set(n, bySpan.has(k) ? 'label' : 'bad');
      if (bySpan.has(k)) score += 0.5;
    }
    const missing = [];
    for (const [k, labels] of left) {
      const [s, e] = k.split('-').map(Number);
      // Labels left over where the user put a wrongly labelled node are already reported as 'label'.
      const wrongHere = pending.filter((n) => n._s === s && n._e === e).length;
      labels.slice(wrongHere).forEach((label) => missing.push({ label, s, e }));
    }
    score -= missing.length * 0.5;
    if (!best || score > best.score) best = { parse: p, marks, missing, score };
  }
  return best;
}

/**
 * Suggest the next building step for a partly built forest.
 * Returns { kind: 'join'|'wrap', label, ids } for the next correct merge,
 * { kind: 'undo', node } if something built does not fit any analysis,
 * { kind: 'done' } if the forest already equals a parse, or null if there is no parse.
 */
export function nextStep(roots, parses) {
  if (!parses.length) return null;
  const key = (n) => n._s + '-' + n._e + ':' + n.label;
  const userNodes = roots.flatMap((r) => spans(r));
  const userKeys = new Set(userNodes.map(key));
  let best = null;
  for (const p of parses) {
    const pNodes = spans(p);
    const pKeys = new Set(pNodes.map(key));
    const wrong = userNodes.filter((n) => !pKeys.has(key(n)));
    const built = pNodes.filter((n) => userKeys.has(key(n))).length;
    const score = built - wrong.length * 2;
    if (!best || score > best.score) best = { p, pNodes, wrong, score };
  }
  if (best.wrong.length) {
    // the highest wrong node is the one to undo
    const node = best.wrong.reduce((a, b) => (b._e - b._s > a._e - a._s ? b : a));
    return { kind: 'undo', node };
  }
  const rootByKey = new Map(roots.map((r) => [key(r), r]));
  // post-order: children before parents, left to right
  const order = [];
  (function walk(n) { n.kids.forEach(walk); order.push(n); })(best.p);
  for (const n of order) {
    if (userKeys.has(key(n)) || !n.kids.length) continue;
    const kids = n.kids.map((k) => rootByKey.get(key(k)));
    if (kids.every(Boolean)) return { kind: kids.length === 2 ? 'join' : 'wrap', label: n.label, ids: kids.map((k) => k.id) };
  }
  return { kind: 'done' };
}
