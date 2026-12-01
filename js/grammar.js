// Binary grammar, CKY chart parser and tree utilities.
// Node shape: { id?, label, kids: [node], word?, col? }. Lexical nodes have kids: [], a word and its column.

import { SILENT } from './lexicon.js';

/** Binary rules [parent, left, right]. */
export const BIN = [
  ['NP', 'Det', 'N'], ['NP', 'Det', 'N′'], ['NP', 'NP', 'PP'],
  ['N′', 'Adj', 'N'], ['N′', 'Adj', 'N′'],
  ['VP', 'V', 'NP'], ['VP', 'VP', 'PP'], ['VP', 'Adv', 'VP'], ['VP', 'VP', 'Adv'], ['VP', 'V', 'Adj'],
  ['PP', 'P', 'NP'],
  ['S', 'NP', 'VP'],
  // Auxiliaries and copular "be": she will read, she is happy, it is a dog, it is in the box
  ['VP', 'Aux', 'VP'], ['VP', 'Aux', 'Adj'], ['VP', 'Aux', 'NP'], ['VP', 'Aux', 'PP'],
  // Coordination, binarised: [NP [NP the cat] [ConjP [Conj and] [NP the dog]]]
  ['ConjP', 'Conj', 'NP'], ['ConjP', 'Conj', 'VP'], ['ConjP', 'Conj', 'S'],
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
        for (const [A, B, D] of BIN) {
          const L = C[i][k][B];
          const R = C[k][j][D];
          if (!L || !R) continue;
          for (const l of L) {
            for (const r of R) {
              // Coordination joins like with like: NP + ConjP(and NP), VP + ConjP(and VP) ...
              if (D === 'ConjP' && r.kids[1].label !== A) continue;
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
