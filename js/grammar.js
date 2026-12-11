// Binary grammar, CKY chart parser and tree utilities.
// Node shape: { id?, label, kids: [node], word?, col? }. Lexical nodes have kids: [], a word and its column.

import { SILENT, DEGREE, DITRANS, PUT, CLAUSAL, SUBORD, OBJCTRL, PREDET, SCVERBS, BAREINF, TEMPORAL, isWh, courseOptions, LEX, AUXV, NULLS, MODALS, DO } from './lexicon.js';

// Conventions follow the course slides (Syntax I; O'Grady et al. 2017, Contemporary Linguistics, ch. 5):
//   XP → (Specifier) X′,  X′ → X (Complement),  X′ → X′ Adjunct.
//   The X′ level is left out when there is no specifier or no complement: [NP Det N], [VP V NP], [AP Deg A].
//   Names and pronouns are N; possessives are NPs in the specifier of NP; preverbal adverbs specify V; Deg specifies A, P, Adv.

const low = (w) => String(w || '').toLowerCase();
/** Leftmost word of a subtree. */
const firstWord = (n) => (n.kids.length ? firstWord(n.kids[0]) : n.word);
/** Head word: follow the leftmost lexical head down the tree. */
const headWord = (n) => {
  if (!n.kids.length) return low(n.word);
  const cat = n.label.replace(/(P|′)$/, '');               // NP → N, N′ → N, AdvP → Adv
  const head =
    n.kids.find((k) => k.label === cat + '′' && k !== n) ||   // the bar level
    n.kids.find((k) => k.label === cat) ||                    // the lexical head
    n.kids.find((k) => k.label === n.label);                  // a coordinated / adjoined copy
  return headWord(head || n.kids[0]);
};
const lastLeaf = (n) => (n.kids.length ? lastLeaf(n.kids[n.kids.length - 1]) : n);
const firstLeaf = (n) => (n.kids.length ? firstLeaf(n.kids[0]) : n);
/** Preposition heading a PP. */
const pHead = (pp) => headWord(pp);

/** Is this node an adjunction structure [X′/XP [X′ …] Adjunct]? */
export function isAdjunction(n) {
  if (n.kids.length !== 2 || !n.kids[0].label.endsWith('′')) return false;
  const cat = n.kids[0].label.slice(0, -1);
  return n.label === n.kids[0].label || n.label === cat + 'P';
}
/** X′ that contains another X′ (adjunction, or a verb's second complement). Only these may stand alone under XP. */
const recursiveBar = (n) => n.kids.length === 2 && (n.kids[0].label === n.label || n.kids[1].label === n.label);
/** X′ with two daughters (anything but the bare [X′ X] used under adjunction). */
const branchingBar = (n) => n.kids.length === 2;

const PRONOUNS = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'us', 'them', 'myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'themselves']);
const POSS = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their', 'whose']);
/** A possessor NP ends in 's / s' or is a possessive pronoun: [NP [NP [N Mary's]] [N house]]. */
const isPossessor = (np) => { const w = low(lastLeaf(np).word); return /'s$|s'$/.test(w) || POSS.has(w); };

/** Verbs whose PP is a complement (Table 5.5: dash/talk/refer PP_to …); after other verbs a PP is an adjunct. */
const PPCOMP = new Set(['live', 'lives', 'lived', 'dash', 'dashed', 'dashes', 'talk', 'talks', 'talked', 'refer', 'refers', 'referred', 'look', 'looks', 'looked', 'listen', 'listens', 'listened', 'belong', 'belongs', 'belonged', 'depend', 'depends', 'depended', 'rely', 'relies', 'relied', 'speak', 'speaks', 'spoke', 'point', 'points', 'pointed', 'go', 'goes', 'went', 'come', 'comes', 'came', 'wait', 'waits', 'waited', 'stare', 'stared', 'laugh', 'laughed', 'apply', 'applied', 'agree', 'agreed', 'object', 'objected']);
/** Second complement of NP–PP verbs (Table 5.5): put/place/stand NP PP_loc, give/hand/send NP PP_to, buy/cook/reserve NP PP_for. */
const PP2 = { to: DITRANS, for: new Set(['buy', 'buys', 'bought', 'cook', 'cooks', 'cooked', 'reserve', 'reserved', 'make', 'made', 'get', 'got', 'find', 'found', 'build', 'built', 'open', 'opened', 'fix', 'fixed']) };
/** Adjectives with a PP complement (Table 5.7: curious/glad/angry PP_about, apparent/obvious PP_to, fond/full/sick PP_of). */
const ACOMP = new Set(['curious', 'glad', 'angry', 'apparent', 'obvious', 'fond', 'full', 'sick', 'afraid', 'proud', 'aware', 'tired', 'jealous', 'kind', 'good', 'bad', 'interested', 'happy', 'sad', 'sure', 'certain', 'close', 'similar', 'different', 'famous', 'ready', 'responsible', 'nice', 'married', 'keen', 'capable', 'worried', 'excited', 'surprised', 'scared', 'ashamed']);
/** Prepositions that can stand without a complement (Table 5.8: near, away, down …). */
const INTRANS_P = new Set(['near', 'away', 'down', 'up', 'out', 'off', 'inside', 'outside', 'around', 'back', 'behind', 'below', 'above', 'underneath', 'downstairs', 'upstairs', 'abroad']);
const SPEC_ADV_BLOCK = new Set(['yesterday', 'today', 'tomorrow', 'tonight', 'now', 'soon', 'later', 'here', 'there', 'home', 'away', 'back', 'out', 'up', 'down', 'off', 'together', 'again', 'too', 'well', 'hard', 'fast', 'early', 'late']);
const notDegree = (n) => !DEGREE.has(headWord(n));
/** Complementizers heading an embedded clause (slide II 5: that, if, for, whether) and subordinators. */
const COMP_C = new Set(['that', 'if', 'for', 'whether']);
const CLAUSE_C = new Set([...COMP_C, ...SUBORD]);
/** Complex C after inversion: [C [T should] [C +Q]]. */
const isQHead = (c) => c.label === 'C' && c.kids.length === 2 && c.kids[0].label === 'T' && c.kids[1].word === '+Q';
/** Relative clause: [CP [NP who] [C′ [C +Rel] TP]] or [CP [C that] TP] containing a trace. */
const hasTrace = (n) => (!n.kids.length ? n.word === 't' && n.label === 'NP' : n.kids.some(hasTrace));
const isRelCP = (cp) => cp.label === 'CP' && cp.kids.length === 2 && (
  (cp.kids[1].label === 'C′' && cp.kids[1].kids[0].word === '+Rel') ||
  (cp.kids[0].label === 'C' && low(cp.kids[0].word) === 'that' && hasTrace(cp.kids[1])));
const PARTICIPLE = /(ed|en|wn|ne|ing)$/;
const IRREG_PART = new Set(['been', 'done', 'gone', 'seen', 'eaten', 'taken', 'given', 'made', 'found', 'told', 'said', 'read', 'put', 'set', 'cut', 'hit', 'let', 'kept', 'left', 'met', 'sent', 'spent', 'built', 'lost', 'won', 'bought', 'brought', 'taught', 'caught', 'thought', 'felt', 'held', 'sold', 'heard', 'sat', 'stood', 'slept', 'fed', 'led', 'paid', 'laid', 'hung', 'stuck', 'shot', 'dug', 'had', 'got', 'come', 'become', 'run', 'begun', 'sung', 'drunk', 'swum', 'born', 'understood', 'meant']);
/** have/be + VP: perfect (have finished), progressive/passive (is reading, was eaten), or a trace after verb raising. */
const auxComplement = (v, vp) => {
  const w = low(firstWord(vp));
  if (vp.kids[0] && vp.kids[0].label === 'Aux') return false;
  const f = firstLeaf(vp);
  const head = f.label === 'V' ? low(f.word) : headWordVP(vp);
  return PARTICIPLE.test(head) || IRREG_PART.has(head) || w === 'not' || w === "n't";
};
const headWordVP = (vp) => { let n = vp; while (n.kids.length) n = n.kids.find((k) => k.label === 'V' || k.label === 'V′' || k.label === 'VP') || n.kids[n.kids.length - 1]; return low(n.word); };
/** An infinitival VP: [VP [Aux to] [VP …]]. It cannot be the predicate of a main clause. */
const isInf = (vp) => vp.label === 'VP' && low(firstWord(vp)) === 'to' && vp.kids[0] && vp.kids[0].label === 'Aux';
/** Verbs that take an infinitive complement (want to leave, try to help). After other verbs a to-infinitive is a purpose adjunct. */
const INFCOMP = new Set(['want', 'wants', 'wanted', 'try', 'tries', 'tried', 'hope', 'hopes', 'hoped', 'decide', 'decides', 'decided', 'need', 'needs', 'needed', 'like', 'likes', 'liked', 'love', 'loves', 'loved', 'begin', 'begins', 'began', 'start', 'starts', 'started', 'plan', 'plans', 'planned', 'agree', 'agrees', 'agreed', 'refuse', 'refuses', 'refused', 'seem', 'seems', 'seemed', 'expect', 'expects', 'expected', 'learn', 'learns', 'learned', 'forget', 'forgets', 'forgot', 'promise', 'promises', 'promised', 'manage', 'manages', 'managed', 'fail', 'fails', 'failed', 'offer', 'offers', 'offered', 'prefer', 'prefers', 'preferred', 'hate', 'hates', 'hated', 'intend', 'intended', 'choose', 'chose', 'attempt', 'attempted', 'wish', 'wished', 'ask', 'asked', 'become', 'became', 'continue', 'continued', 'pretend', 'pretended', 'deserve', 'deserved', 'appear', 'appeared', 'tend', 'tended', 'happen', 'happened', 'used', 'have', 'has', 'had', 'ought', 'dare', 'dared', 'mean', 'meant', 'struggle', 'struggled', 'afford', 'arrange', 'arranged', 'claim', 'claimed', 'help', 'helped', 'prepare', 'prepared']);

/** Is this PP a complement of the noun? Only of-PPs: the student [of physics], a map [of Oklahoma]. */
const nComp = (pp) => pHead(pp) === 'of';
/** Is this PP a complement of the adjective? */
const aComp = (a, pp) => ['of', 'about', 'than'].includes(pHead(pp)) || (ACOMP.has(headWord(a)) && ['to', 'with', 'at', 'for', 'about', 'of'].includes(pHead(pp))) || (headWord(a) === 'interested' && pHead(pp) === 'in');

/** Binary rules [parent, left, right, condition?(left, right)]. */
export const BIN = [
  // ---------- NP ----------
  ['NP', 'Det', 'N'],                                                     // [NP a map]
  ['NP', 'Det', 'N′', (l, r) => branchingBar(r)],                          // [NP a [N′ map [PP of Oklahoma]]]
  ['NP', 'NP', 'N', (l) => isPossessor(l)],                               // [NP [NP the child's] [N bicycle]]
  ['NP', 'NP', 'N′', (l, r) => isPossessor(l) && branchingBar(r)],
  ['NP', 'N', 'PP', (l, r) => nComp(r)],                                  // [NP maps [PP of Oklahoma]]
  ['N′', 'N', 'PP', (l, r) => nComp(r)],
  ['N′', 'N′', 'PP', (l, r) => !nComp(r)],                                // adjunct: [N′ [N′ student of linguistics] [PP with the pink tablet]]
  ['NP', 'N′', 'PP', (l, r) => !nComp(r)],                                // no specifier: the adjunct's sister is N′ directly under NP
  ['N′', 'AP', 'N′', (l, r) => !(r.kids.length === 2 && r.kids[0].label === 'N′') && !PRONOUNS.has(headWord(r))], // adjunct: [N′ [AP tall] [N′ girl]]; AP attaches below post-nominal adjuncts
  ['NP', 'AP', 'N′', (l, r) => !(r.kids.length === 2 && r.kids[0].label === 'N′') && !PRONOUNS.has(headWord(r))], // [NP [AP old] [N′ men]]
  // relative clauses are sisters of N (Figures 5.28-5.30): [N′ [N friend] [CP who +Rel Leslie +Pst visited t]]
  ['N′', 'N', 'CP', (l, r) => isRelCP(r)], ['NP', 'N', 'CP', (l, r) => isRelCP(r)],
  ['N′', 'N′', 'CP', (l, r) => isRelCP(r) && branchingBar(l)],             // [N′ [N′ student of physics] [CP who …]]
  ['N′', 'N′', 'VP', (l, r) => /ing$/.test(low(firstWord(r))) && firstLeaf(r).label === 'V'],  // [N′ [N′ man] [VP reading a paper]]
  ['NP', 'N′', 'VP', (l, r) => /ing$/.test(low(firstWord(r))) && firstLeaf(r).label === 'V'],
  ['NP', 'Det', 'NP', (l, r) => PREDET.has(low(l.word)) && r.kids[0] && r.kids[0].label === 'Det'], // [NP all [NP the students]]
  // ---------- VP ----------
  ['VP', 'Adv', 'V', (l) => notDegree(l) && !SPEC_ADV_BLOCK.has(low(l.word))],                       // [VP never overeat]
  ['VP', 'Adv', 'V′', (l, r) => notDegree(l) && !SPEC_ADV_BLOCK.has(low(l.word)) && branchingBar(r)], // [VP always [V′ protect the environment]]
  ['VP', 'V', 'NP', (l) => !PUT.has(headWord(l)) || ['left', 'leave', 'kept', 'keep', 'set'].includes(headWord(l))],
  ['V′', 'V', 'NP'],
  ['VP', 'V', 'AP'], ['V′', 'V', 'AP'],                                   // became [AP very angry]
  ['VP', 'V', 'PP', (l) => PPCOMP.has(headWord(l))], ['V′', 'V', 'PP', (l) => PPCOMP.has(headWord(l))], // dashed [PP to the door]
  ['VP', 'V', 'CP', (l, r) => r.kids.length === 2 && r.kids[1].label === 'TP' && ((r.kids[0].label === 'C' && COMP_C.has(low(r.kids[0].word))) || (r.kids[0].label !== 'C' && CLAUSAL.has(headWord(l))))], // hope [CP that the team won], know [CP where …]
  ['V′', 'V', 'CP', (l, r) => r.kids.length === 2 && r.kids[0].label === 'C' && COMP_C.has(low(r.kids[0].word)) && r.kids[1].label === 'TP'],
  ['VP', 'V', 'TP', (l, r) => CLAUSAL.has(headWord(l)) && !['me', 'him', 'her', 'us', 'them'].includes(low(firstWord(r)))], // I think [TP she left] (no overt C)
  // non-modal auxiliaries are verbs with a VP complement (slide 22a): [VP [V have] [VP [V finished] …]]
  ['VP', 'V', 'VP', (l, r) => (AUXV.has(low(l.word)) || l.word === 't') && auxComplement(l, r)],
  ['VP', 'V', 'VP', (l, r) => INFCOMP.has(headWord(l)) && isInf(r)],    // want [VP to leave] (infinitive complement)
  ['V′', 'V', 'VP', (l, r) => INFCOMP.has(headWord(l)) && isInf(r)],
  ['VP', 'V', 'SC', (l, r) => SCVERBS.has(headWord(l)) && r.kids[1].label !== 'PP'],
  // second complements and adjuncts: [V′ [V′ V NP] PP]
  ...['V′', 'VP'].flatMap((P) => [
    // adjuncts (and second complements) take V′ as their sister: [VP [V′ watch the boy] [PP with the binoculars]] (slide II 11);
    // with a specifier they stack inside V′: [VP always [V′ [V′ …] PP]]
    [P, 'V′', 'PP', (l, r) => !(l.kids.length === 1 && PPCOMP.has(headWord(l))) && !(l.kids.length === 2 && l.kids[1].label === 'AP' && aComp(l.kids[1], r))],
    [P, 'V′', 'NP', (l, r) => (l.kids.length === 2 && l.kids[1].label === 'NP' && l.kids[0].label === 'V' && DITRANS.has(headWord(l))) || TEMPORAL.has(low(lastLeaf(r).word))],
    [P, 'V′', 'AdvP'],
    [P, 'V′', 'VP', (l, r) => isInf(r) && !(l.kids.length === 1 && INFCOMP.has(headWord(l)))],   // purpose: [VP [V′ select one node] [VP to wrap it]]
    [P, 'V′', 'VP', (l, r) => l.kids.length === 2 && l.kids[1].label === 'NP' && ((OBJCTRL.has(headWord(l)) && low(firstWord(r)) === 'to') || (BAREINF.has(headWord(l)) && firstLeaf(r).label === 'V' && low(firstWord(r)) !== 'to'))],
    [P, 'V′', 'CP', (l, r) => l.kids.length === 2 && l.kids[1].label === 'NP' && ['tell', 'tells', 'told', 'convince', 'convinced', 'persuade', 'persuaded', 'remind', 'reminded', 'warn', 'warned', 'promise', 'promised', 'show', 'showed', 'teach', 'taught'].includes(headWord(l)) && r.kids[0].label === 'C' && COMP_C.has(low(r.kids[0].word))],
  ]),
  // auxiliaries and infinitival to (not covered in Syntax I): [VP [Aux will] [VP …]]
  ['VP', 'Aux', 'VP'],
  // ---------- AP / AdvP ----------
  ['AP', 'Deg', 'A'],                                                     // [AP quite certain]
  ['AP', 'A', 'PP', (l, r) => aComp(l, r)],                               // [AP fond [PP of candy]]
  ['A′', 'A', 'PP', (l, r) => aComp(l, r)],
  ['AP', 'Deg', 'A′', (l, r) => branchingBar(r)],                          // [AP quite [A′ fond of wine]]
  ['AdvP', 'Deg', 'Adv'],                                                 // [AdvP very quickly]
  // ---------- PP ----------
  ['PP', 'P', 'NP'],                                                      // [PP in [NP the house]]
  ['PP', 'P', 'PP', (l) => ['down', 'up', 'out', 'from', 'off', 'over', 'back'].includes(low(l.word))], // down [PP into the cellar]
  ['P′', 'P', 'NP'],
  ['PP', 'Deg', 'P', (l, r) => INTRANS_P.has(low(r.word))],               // [PP almost in]
  ['PP', 'Deg', 'P′', (l, r) => branchingBar(r)],                          // [PP almost [P′ in the house]]
  // ---------- clauses (Syntax II) ----------
  ['TP', 'NP', 'T′'],                                                     // [TP [NP the hikers] [T′ [T +Pst] [VP found the shortcut]]]
  ['T′', 'T', 'VP', (l, r) => !isInf(r)],
  ['CP', 'C', 'TP', (l) => (!l.kids.length && CLAUSE_C.has(low(l.word))) || isQHead(l)],   // [CP [C that] TP], [CP [C [T should] [C +Q]] TP]
  ['C′', 'C', 'TP', (l) => isQHead(l) || ['+Q', '+Rel'].includes(l.word)],              // under a specifier
  ['C', 'T', 'C', (l, r) => r.word === '+Q'],                             // inversion: T moves next to +Q in C
  ['CP', 'NP', 'C′'], ['CP', 'AdvP', 'C′'], ['CP', 'PP', 'C′'],           // wh-movement to Spec-CP; relative wh-word
  // embedded wh-questions (no inversion): know [CP [AdvP where] [TP the station −Pst is]], know [CP [NP what] [TP you +Pst did t]]
  ['CP', 'AdvP', 'TP', (l) => WH_ADV.has(headWord(l))], ['CP', 'NP', 'TP', (l, r) => WH.has(low(firstWord(l))) && hasTrace(r)],
  // adverbial clauses (beyond the slides): [TP [TP we left] [CP [C when] [TP she arrived]]]
  ['TP', 'TP', 'CP', (l, r) => r.kids[0] && SUBORD.has(low(r.kids[0].word)) && !['if', 'whether'].includes(low(r.kids[0].word))],
  ['TP', 'CP', 'TP', (l) => l.kids[0] && l.kids[0].label === 'C' && SUBORD.has(low(l.kids[0].word))],
  ['TP', 'AdvP', 'TP', (l) => !['where', 'when', 'why', 'how'].includes(headWord(l))], // [TP yesterday [TP she left]]
  ['SC', 'NP', 'NP'], ['SC', 'NP', 'AP'], ['SC', 'NP', 'PP'],
  // coordination: constituents of the same type (coordination test): [NP [NP …] [ConjP [Conj and] [NP …]]]
  ['ConjP', 'Conj', 'NP'], ['ConjP', 'Conj', 'VP'], ['ConjP', 'Conj', 'TP'], ['ConjP', 'Conj', 'AP'], ['ConjP', 'Conj', 'PP'],
  ['NP', 'NP', 'ConjP'], ['VP', 'VP', 'ConjP'], ['TP', 'TP', 'ConjP'], ['AP', 'AP', 'ConjP'], ['PP', 'PP', 'ConjP'],
];

/** Unary rules [parent, child, condition?]. Order matters: bar levels before phrases. */
export const UN = [
  ['NP', 'N'],                                    // [NP [N Mary]], [NP [N she]]
  ['N′', 'N'],                                    // bare N′, only usable under an adjunct
  ['VP', 'V'],                                    // [VP [V vanished]]
  ['V′', 'V'],
  ['AP', 'A'],                                    // [AP [A tall]]
  ['AdvP', 'Adv'],
  ['PP', 'P', (c) => INTRANS_P.has(low(c.word))], // (he got) [PP down]
];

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
  const unary = (cell) =>
    UN.forEach(([l, r, cond]) =>
      (cell[r] || []).slice().forEach((t) => {
        if (cond) { let ok = false; try { ok = cond(t); } catch { ok = false; } if (!ok) return; }
        add(cell, { label: l, kids: [t] });
      })
    );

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
              if (cond) {
                let ok = false;
                try { ok = cond(l, r); } catch { ok = false; } // a malformed rule check never crashes the parser
                if (!ok) continue;
              }
              add(cell, { label: A, kids: [l, r] });
            }
          }
        }
      }
      unary(cell);
    }
  }
  const top = C[0][n];
  const res = top.CP || top.TP || top.VP || top.NP || top.AP || top.PP || [];
  const seen = new Set();
  const uniq = res.filter((t) => {
    const s = str(t);
    if (seen.has(s)) return false;
    seen.add(s);
    return true;
  });
  // Prefer readings where a verb's PP complement (Table 5.5) is attached to the verb, not inside its object NP.
  const good = uniq.filter((t) => !stealsComplement(t));
  // List the reading with the highest adjunct attachment first (the student … [with the pink tablet]).
  const adjDepth = (t) => { let sum = 0; (function w(n, d) { if (isAdjunction(n)) sum += d; n.kids.forEach((k) => w(k, d + 1)); })(t, 0); return sum; };
  const pool = good.length ? good : uniq;
  // An adjunct normally stays in its own clause: attaching above an embedded clause (knows [that … read a paper] [in the garden]) comes last.
  const hasClause = (n) => n.label === 'TP' || n.label === 'CP' || n.kids.some(hasClause);
  const crossings = (t) => { let c = 0; (function w(n) { if (isAdjunction(n) && hasClause(n.kids[0])) c++; n.kids.forEach(w); })(t); return c; };
  pool.sort((x, y) => crossings(x) - crossings(y) || adjDepth(x) - adjDepth(y));
  return pool.slice(0, PARSE_CAP);
}

// ---------------------------------------------------------------- null elements (Syntax II)

const WH = new Set(['what', 'who', 'whom', 'which', 'whose', 'where', 'when', 'why', 'how']);
const WH_ADV = new Set(['where', 'when', 'why', 'how']);
const SUBJ_PRON = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'there']);
const PAST_IRREG = new Set(['saw', 'ate', 'took', 'made', 'wrote', 'found', 'heard', 'ran', 'sang', 'gave', 'thought', 'knew', 'said', 'went', 'came', 'got', 'sat', 'stood', 'left', 'bit', 'bought', 'drank', 'flew', 'swam', 'drove', 'rode', 'spoke', 'broke', 'chose', 'forgot', 'began', 'told', 'brought', 'taught', 'caught', 'fought', 'sent', 'spent', 'built', 'lost', 'won', 'met', 'kept', 'slept', 'felt', 'lent', 'sold', 'threw', 'grew', 'drew', 'wore', 'tore', 'stole', 'fell', 'held', 'understood', 'lay', 'laid', 'paid', 'meant', 'hid', 'shook', 'woke', 'blew', 'froze', 'dug', 'hung', 'stuck', 'shot', 'fed', 'led', 'lit', 'became', 'forgave', 'rose', 'was', 'were', 'had', 'did', 'fled', 'sank', 'rang', 'shone', 'wept', 'swept', 'crept', 'sought']);
const SAME_PAST = new Set(['read', 'put', 'cut', 'hit', 'set', 'let', 'hurt', 'cost', 'shut', 'quit', 'spread', 'beat', 'cast', 'burst']);
const nul = (text, pos) => ({ text, pos, fixed: true });

/** +Pst / −Pst for a finite verb. Verbs like read/put are past unless the subject is 3sg present (she reads / she read). */
function tenseOf(words, i) {
  const w = words[i].toLowerCase();
  if (PAST_IRREG.has(w) || (/ed$/.test(w) && !/(eed|ied)$/.test(w)) || /ied$/.test(w)) return '+Pst';
  if (SAME_PAST.has(w)) {
    const raw = words[i - 1] || '';
    const subj = raw.toLowerCase();
    const name = /^[A-Z]/.test(raw) && i - 1 > 0 || (/^[A-Z]/.test(raw) && !SUBJ_PRON.has(subj));
    const sg3 = ['he', 'she', 'it'].includes(subj) || name || (/^[a-z]+$/.test(subj) && (!/s$/.test(subj) || /ss$/.test(subj)) && !SUBJ_PRON.has(subj) && subj !== 'i');
    return sg3 ? '+Pst' : '−Pst';     // a 3sg subject without -s on the verb: Chris put, she read → past
  }
  return '−Pst';
}

/**
 * Candidate token layouts for a tagged sentence: the words plus the null elements of Syntax II, in surface order.
 * Each token: { text, pos, fixed } for a null element or { text, pos, wi } for word number wi.
 *   - empty T (+Pst / −Pst) in every finite clause without a modal or do: [T′ [T +Pst] [VP found …]]
 *   - questions: +Q in C next to the fronted auxiliary, a trace t in T, and for wh-questions an NP trace at the gap
 *   - relative clauses: +Rel in C after the wh-word, and an NP trace at the gap
 */
function layouts(words, tags, imper) {
  const n = words.length;
  const lw = words.map((w) => w.toLowerCase());
  const tg = tags.slice();
  // ---- what goes where: inserts[i] = null tokens placed before word i (i = n: at the end)
  const base = () => Array.from({ length: n + 1 }, () => []);
  let plans = [{ ins: base(), tg, noT: new Set() }];
  const clone = (p) => ({ ins: p.ins.map((a) => a.slice()), tg: p.tg.slice(), noT: new Set(p.noT) });
  const isNPend = (i) => tg[i] === 'N';
  // positions where an object NP may be missing: after V or P, before the end or before a non-NP word
  const gapSpots = (from) => {
    const out = [];
    for (let g = from; g <= n; g++) {
      const prev = tg[g - 1];
      const next = tg[g];
      if ((prev === 'V' || prev === 'P') && (g === n || ['P', 'Adv', 'Conj', 'C', 'T'].includes(next) || next === 'V' && AUXV.has(lw[g]))) out.push(g);
    }
    return out;
  };

  // ---- questions
  let front = -1, whEnd = -1, subjWh = false;
  if (!imper) {
    if (WH.has(lw[0])) {
      whEnd = 0;
      if (lw[0] === 'which' || lw[0] === 'whose' || lw[0] === 'what' && tg[1] === 'N') { let k = 1; while (k < n && (tg[k] === 'A' || tg[k] === 'Deg')) k++; if (tg[k] === 'N') whEnd = k; }
      const nx = whEnd + 1;
      if (tg[nx] === 'T' || (tg[nx] === 'V' && AUXV.has(lw[nx]) && nx + 1 < n && ['N', 'Det', 'A'].includes(tg[nx + 1]))) front = nx;
      else if (tg[nx] === 'V' && !WH_ADV.has(lw[0])) subjWh = true;
    } else if ((tg[0] === 'T' || (tg[0] === 'V' && AUXV.has(lw[0]))) && n > 2 && ['N', 'Det', 'A', 'Deg'].includes(tg[1])) front = 0;
  }
  if (front >= 0) {
    const beHave = tg[front] === 'V';
    plans = [];
    for (let j = front + 2; j <= n; j++) {
      if (!isNPend(j - 1) || j === n && !beHave) continue;            // the T trace follows the subject NP
      const p = { ins: base(), tg: tg.slice(), noT: new Set() };
      p.tg[front] = 'T';                                              // the fronted auxiliary sits in T (inside C)
      p.ins[front + 1].push(nul('+Q', 'C'));
      p.ins[j].push(nul('t', 'T'));
      if (beHave) p.ins[j].push(nul('t', 'V'));                       // have/be also leave a trace in V (verb raising, slide 22c)
      if (whEnd >= 0 && !WH_ADV.has(lw[0])) {
        for (const g of gapSpots(j)) { const q = clone(p); q.ins[g].push(nul('t', 'NP')); plans.push(q); }
      } else plans.push(p);
    }
  } else if (subjWh) {
    const p = plans[0];
    p.ins[whEnd + 1].push(nul('+Q', 'C'), nul('t', 'NP'));          // Who +Q t +Pst saw the dog
  }

  // ---- embedded wh-questions: V what/where … → [CP wh TP], an NP trace for what/who
  for (let i = 1; i < n; i++) {
    if (!WH.has(lw[i]) || tg[i - 1] !== 'V' || !CLAUSAL.has(lw[i - 1])) continue;
    if (WH_ADV.has(lw[i])) continue;                                 // adverbial wh: no NP trace
    const next = [];
    for (const p of plans) for (const g of gapSpots(i + 2)) { const q = clone(p); q.ins[g].push(nul('t', 'NP')); next.push(q); }
    if (next.length) plans = next;
  }

  // ---- relative clauses: N who/which/whom … → [N′ N [CP [NP who] [C′ [C +Rel] TP]]]; N that … → [CP [C that] TP]
  for (let i = 1; i < n; i++) {
    const relWh = ['who', 'whom', 'which'].includes(lw[i]) && tg[i - 1] === 'N';
    const relThat = lw[i] === 'that' && tg[i] === 'C' && tg[i - 1] === 'N';
    if (!relWh && !relThat) continue;
    const next = [];
    for (const p of plans) {
      const q0 = clone(p);
      if (relWh) { q0.tg[i] = 'N'; q0.ins[i + 1].push(nul('+Rel', 'C')); }
      if (['V', 'T'].includes(q0.tg[i + 1])) { const q = clone(q0); q.ins[i + 1].push(nul('t', 'NP')); next.push(q); } // subject gap
      for (const g of gapSpots(i + 2)) { const q = clone(q0); q.ins[g].push(nul('t', 'NP')); next.push(q); }          // object gap
      if (relThat) next.push(p);                                       // or a complement clause without a gap
    }
    if (next.length) plans = next;
  }

  // ---- empty T in every finite clause without a modal / do / trace in T
  const out = [];
  for (const p of plans) {
    const t2 = p.tg;
    const hasT = (i) => p.ins[i].some((x) => x.pos === 'T');
    const cands = [];
    for (let i = 0; i < n; i++) {
      if (t2[i] !== 'V' || i === front) continue;
      if (/ing$/.test(lw[i]) && !AUXV.has(lw[i])) continue;           // participles are never finite
      // walk back over preverbal adverbs (VP specifiers): she [T +Pst] [VP never ate]
      let s0 = i;
      while (s0 > 0 && t2[s0 - 1] === 'Adv' && !['not', "n't"].includes(lw[s0 - 1])) s0--;
      const prev = t2[s0 - 1];
      const prevW = lw[s0 - 1] || '';
      if (hasT(s0) || hasT(i)) continue;
      if (prev === 'T' || prev === 'Aux' || ['not', "n't"].includes(prevW) && (t2[s0 - 2] === 'T')) continue;  // will read, to read, did not read
      if (prev === 'V' && AUXV.has(prevW)) continue;                  // have finished, is reading
      if (prev === 'Conj') continue;                                  // smiled and waved: one T for both VPs
      if (p.ins[s0].some((x) => x.text === 't' && x.pos === 'V')) continue;
      // bare infinitive after let / make / see + NP: let me go
      let k = s0 - 1; while (k >= 0 && ['N', 'Det', 'A', 'Deg'].includes(t2[k])) k--;
      if (k >= 0 && t2[k] === 'V' && BAREINF.has(lw[k]) && k < s0 - 1) continue;
      cands.push([s0, tenseOf(words, i)]);
      if (s0 !== i) cands.push([i, tenseOf(words, i)]);              // … met yesterday [T] is …
    }
    // try all candidate Ts first, then drop them one by one (the parser decides)
    const masks = [];
    for (let m = (1 << cands.length) - 1; m >= 0; m--) masks.push(m);
    masks.sort((a, b) => popcount(b) - popcount(a));
    for (const m of masks.slice(0, 64)) {
      const ins = p.ins.map((a) => a.slice());
      cands.forEach(([pos, tense], b) => { if (m & (1 << b)) ins[pos].push(nul(tense, 'T')); }); // after +Q/+Rel and traces: who +Rel t −Pst live
      const toks = [];
      if (imper) toks.push(nul(SILENT, 'NP'));
      for (let i = 0; i <= n; i++) {
        toks.push(...ins[i]);
        if (i < n) toks.push({ text: words[i], pos: p.tg[i], wi: i });
      }
      out.push({ toks, tags: p.tg });
    }
  }
  return out;
}
const popcount = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };

/** Parse every candidate layout; return the first that has an analysis. */
function parseLayouts(words, tags, imper) {
  const t0 = Date.now();
  for (const L of layouts(words, tags, imper)) {
    const p = parse(L.toks.map((t) => t.pos), L.toks.map((t) => t.text));
    if (p.length) return { parses: p, layout: L.toks, tags: L.tags };
    if (Date.now() - t0 > 2500) break;
  }
  return { parses: [], layout: null, tags };
}

/**
 * Parse with the guessed tags; if that finds nothing, try other plausible tags for one or two words
 * (ambiguous words, unknown words as N / V / A) and keep the closest tagging that works.
 * @returns {{tags:string[], parses:object[], changed:number[], layout:object[]}}
 */
export function analyze(words, guessed, imper = false) {
  const run = (tags) => parseLayouts(words, tags, imper);
  let r = run(guessed);
  if (r.parses.length) return { ...r, changed: [] };
  const opts = words.map((w, i) => {
    const lw = w.toLowerCase();
    let o = courseOptions(w).slice();
    if (!LEX[lw]) o = o.concat(/ly$/.test(lw) ? ['N', 'V', 'A', 'Adv'] : ['V', 'N', 'A']); // an unknown word is an adverb only if it ends in -ly
    if (/ing$/.test(lw)) o.push('N');           // gerund: running is fun
    if (LEX[lw] && o.every((t) => ['N', 'V'].includes(t)) && !PAST_IRREG.has(lw) && !/ed$/.test(lw)) o.push('V', 'N');  // a known noun/verb may switch between N and V (never a past form like ran), never to A or Adv
    return [...new Set(o)].filter((t) => t !== guessed[i]);
  });
  const idx = opts.map((o, i) => (o.length ? i : -1)).filter((i) => i >= 0)
    .sort((x, y) => Number(!!LEX[words[x].toLowerCase()]) - Number(!!LEX[words[y].toLowerCase()])); // unknown words first
  const t0 = Date.now();
  for (const i of idx) {
    for (const t of opts[i]) {
      const tg = guessed.slice();
      tg[i] = t;
      r = run(tg);
      if (r.parses.length) return { ...r, changed: [i] };
    }
  }
  let budget = 300;
  for (let a = 0; a < idx.length; a++) {
    for (let c = a + 1; c < idx.length; c++) {
      for (const ta of opts[idx[a]]) {
        for (const tc of opts[idx[c]]) {
          if (--budget < 0 || Date.now() - t0 > 3000) return { tags: guessed, parses: [], changed: [], layout: null };
          const tg = guessed.slice();
          tg[idx[a]] = ta;
          tg[idx[c]] = tc;
          r = run(tg);
          if (r.parses.length) return { ...r, changed: [idx[a], idx[c]] };
        }
      }
    }
  }
  return { tags: guessed, parses: [], changed: [], layout: null };
}

const LOC_P = new Set(['on', 'in', 'under', 'onto', 'into', 'behind', 'near', 'beside', 'above', 'below', 'over', 'at', 'inside']);
/** Prepositions a verb takes as an extra PP complement (Table 5.5). */
function pp2For(v) {
  const out = new Set();
  if (DITRANS.has(v)) out.add('to');
  if (PP2.for.has(v)) out.add('for');
  if (PUT.has(v)) LOC_P.forEach((p) => out.add(p));
  if (['talk', 'talks', 'talked', 'speak', 'speaks', 'spoke'].includes(v)) out.add('about');
  if (['open', 'opens', 'opened', 'fix', 'fixes', 'fixed'].includes(v)) { out.add('for'); out.add('with'); }
  return out;
}
/** Rightmost PP adjoined inside an NP / PP chain. */
function lastAdjunctPP(n) {
  if ((n.label === 'N′' || n.label === 'NP') && isAdjunction(n) && n.kids[1].label === 'PP') return n.kids[1];
  if (!n.kids.length) return null;
  return lastAdjunctPP(n.kids[n.kids.length - 1]);
}
/** Does this parse put a verb's PP complement inside the verb's NP/PP complement instead? */
function stealsComplement(t) {
  let bad = false;
  (function walk(n) {
    if (bad || !n.kids.length) return;
    if ((n.label === 'VP' || n.label === 'V′') && n.kids.length === 2 && n.kids[0].label === 'V' && ['NP', 'PP'].includes(n.kids[1].label)) {
      const pp = lastAdjunctPP(n.kids[1]);
      if (pp && pp2For(low(n.kids[0].word)).has(headWord(pp))) bad = true;
    }
    n.kids.forEach(walk);
  })(t);
  return bad;
}

/**
 * Analyze a whole sentence the way the UI does: guessed tags, re-tagging fallback, and the command reading
 * (silent subject ∅) whenever the first word can be a verb. A command reading wins when it needs no
 * more tag changes than the other reading: “Select one node to wrap it” = [S ∅ [VP select …]].
 * @returns {{tags:string[], parses:object[], changed:number[], imper:boolean}}
 */
export function analyzeSentence(words, guessed, opts = {}) {
  if (typeof opts.imper === 'boolean') return { ...analyze(words, guessed, opts.imper), imper: opts.imper };
  // a lowercase phrase without final punctuation is analysed as a phrase (slides I 18-19: "find a coin on the street" → VP)
  if (opts.phrase) {
    const r = analyze(words, guessed, false);
    if (r.parses.length && ['VP', 'NP', 'AP', 'PP', 'AdvP'].includes(r.parses[0].label) && !r.changed.length) return { ...r, imper: false };
  }
  const lw0 = (words[0] || '').toLowerCase();
  const vi = guessed[0] === 'Adv' && words.length > 1 ? 1 : 0;      // please close the door
  const w = (words[vi] || '').toLowerCase();
  const canBeVerb = guessed[vi] === 'V' || courseOptions(words[vi] || '').includes('V') || !LEX[w];
  const bareForm = !/(ing|ed)$/.test(w) && !/'s$/.test(w) && !AUXV.has(w) && !MODALS.has(w) && !DO.has(w);
  const plain = guessed[0] === 'V' && bareForm ? null : analyze(words, guessed, false);
  let cmd = null;
  if (canBeVerb && bareForm && words.length > 1 && !SUBJ_PRON.has(lw0) && !['this', 'that'].includes(lw0) && !WH.has(lw0)) {
    const g = guessed.slice();
    const forced = g[vi] !== 'V';
    g[vi] = 'V';
    const r = analyze(words, g, true);
    if (r.parses.length) cmd = { ...r, changed: forced ? [vi, ...r.changed.filter((i) => i !== vi)] : r.changed, imper: true };
  }
  // Forcing an unknown first word to V is not counted as a change: a sentence-initial unknown word followed by
  // its object is far more likely an imperative verb than an adjective or a noun.
  const cost = (r, forcedUnknown) => r.changed.length - (forcedUnknown ? 1 : 0);
  if (cmd && (!plain || !plain.parses.length || cost(cmd, !LEX[w] && cmd.changed[0] === vi) <= plain.changed.length)) return cmd;
  if (plain) return { ...plain, imper: false };
  return { tags: guessed, parses: [], changed: [], layout: null, imper: false };
}

/** Describe the adjunct PPs of a reading: “with…” modifies giraffe (N′). Complements are not listed. Empty string if none. */
export function describe(t) {
  const out = [];
  (function walk(n) {
    if (isAdjunction(n) && n.kids[1].label === 'PP') {
      out.push('“' + firstWord(n.kids[1]) + '…” modifies ' + headWord(n.kids[0]) + ' (' + n.label + ')');
    }
    n.kids.forEach(walk);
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

/**
 * Compare the user's tags with the answer key.
 * @returns {{missing:number[], wrong:number[], right:number[]}} word indexes
 */
export function compareTags(user, key) {
  const out = { missing: [], wrong: [], right: [] };
  user.forEach((t, i) => {
    if (!t) out.missing.push(i);
    else if (t === key[i]) out.right.push(i);
    else out.wrong.push(i);
  });
  return out;
}

/**
 * D-structure (before Move) of an S-structure with traces (slides II 17, 19): the wh-phrase goes back to its NP trace,
 * the auxiliary in C goes back to T (and have/be back to V), and C keeps only +Q / +Rel.
 * Returns { tree, words } with the leaves renumbered in their new order, or null if nothing moved.
 */
export function dStructure(tree) {
  const clone = (n) => ({ ...n, kids: n.kids.map(clone) });
  const t = clone(tree);
  let moved = false;
  const leaves = (n) => (n.kids.length ? n.kids.flatMap(leaves) : [n]);
  const findTrace = (n, label) => {
    if (!n.kids.length) return null;
    for (let i = 0; i < n.kids.length; i++) {
      const k = n.kids[i];
      if (!k.kids.length && k.word === 't' && k.label === label) return { parent: n, i };
      const f = findTrace(k, label);
      if (f) return f;
    }
    return null;
  };
  (function walk(n) {
    // inversion: [C [T x] [C +Q]] … [T t]  →  [C +Q] … [T x]
    n.kids.forEach((k, idx) => {
      if (isQHead(k)) {
        const sib = n.kids[idx + 1];
        const tt = sib && findTrace(sib, 'T');
        const aux = k.kids[0];
        n.kids[idx] = k.kids[1];
        if (tt) {
          const vt = AUXV.has(low(aux.kids.length ? firstWord(aux) : aux.word)) ? findTrace(sib, 'V') : null;
          if (vt) {
            // verb raising undone: have/be back in V, the tense feature in T (slide 22a)
            vt.parent.kids[vt.i] = { label: 'V', kids: [], word: aux.word };
            tt.parent.kids[tt.i] = { label: 'T', kids: [], word: /^(was|were|had|did)$/i.test(aux.word) ? '+Pst' : '−Pst' };
          } else tt.parent.kids[tt.i] = aux;
        }
        moved = true;
      }
    });
    // wh-movement: [CP [NP wh] [C′ … [NP t] …]]  →  [CP [C′ … [NP wh] …]]
    if (n.label === 'CP' && n.kids.length === 2 && n.kids[0].label === 'NP' && n.kids[1].label === 'C′') {
      const tr = findTrace(n.kids[1], 'NP');
      if (tr) { tr.parent.kids[tr.i] = n.kids[0]; n.kids = [n.kids[1]]; moved = true; }
    }
    n.kids.forEach(walk);
  })(t);
  if (!moved) return null;
  const ls = leaves(t);
  ls.forEach((l, i) => { l.col = i; });
  return { tree: t, words: ls.map((l) => l.word) };
}
