// DOM wiring.

import { COL, LABELS, LABEL_KEYS, POSL, SILENT, guess, tokenize, display } from './lexicon.js';
import { parse, analyze, analyzeSentence, isAdjunction, dStructure, str, describe, brackets, qtree, forest as forestTex, compare, nextStep, compareTags } from './grammar.js';
import { Builder } from './builder.js';
import { renderTree, standaloneSvg, esc } from './render.js';
import { LEVELS, pointsFor } from './practice.js';

const $ = (id) => document.getElementById(id);
const MAX_WORDS = 20;
const STORE_KEY = 'syntax-tree-builder:last';
const SCORE_KEY = 'syntax-tree-builder:score';
const SAMPLE = 'watch the giraffe with binoculars';

const NULL_NAMES = {
  '∅': 'silent subject (you)', '+Pst': 'empty T: past tense', '−Pst': 'empty T: present (non-past) tense',
  '+Q': 'question feature in C; it attracts the auxiliary', '+Rel': 'relative feature in C', t: 'trace: the position an element moved from',
};
const NAMES = {
  TP: 'tense phrase: the sentence, headed by T', 'T′': 'T-bar: T + VP', NP: 'noun phrase', VP: 'verb phrase', AP: 'adjective phrase', PP: 'prepositional phrase', AdvP: 'adverb phrase',
  'N′': 'N-bar: N + complement, or N′ + adjunct', 'V′': 'V-bar: V + complement, or V′ + adjunct',
  'A′': 'A-bar: A + complement', 'P′': 'P-bar: P + complement',
  CP: 'clause introduced by a subordinating conjunction', ConjP: 'conjunction + conjunct (coordination)',
  'C′': 'C-bar: C + TP, below a specifier (wh-phrase, relative pronoun)', SC: 'small clause (elected [him president])',
  N: 'noun (also names and pronouns)', V: 'verb', A: 'adjective', Adv: 'adverb', P: 'preposition', Det: 'determiner (a, the, this, some)',
  Deg: 'degree word (very, quite, almost, too)', Conj: 'coordinating conjunction (and, or, but)',
  C: 'complementizer (that, if, for, whether, because) or the null +Q / +Rel; as a label: C hosting the moved T', T: 'tense: a modal (will, can, should), do, or the empty +Pst / −Pst', Aux: 'infinitival to',
};

let base = [];        // [{text, pos}] the user's words
let imper = false;    // silent subject on?
let tokens = [];      // base plus the optional leading ∅
let b = new Builder([]);
let parses = null;
let ai = 0;           // answer index
let marks = null;     // feedback outlines from the last check
let hinted = [];      // node ids outlined by the last hint
let showD = false;    // answer panel shows the D-structure (before Move)
let key = [];         // answer-key tags for the user's words
let layout = null;    // answer-key token layout: words plus null elements (empty T, +Q, +Rel, traces, ∅)
let keyParses = [];   // the answer trees
let tagMarks = {};    // word index -> 'ok' | 'bad' after "Check tags"
let autoTag = false;  // fill in tags automatically?
const AUTO_KEY = 'syntax-tree-builder:autotag';
const tagsComplete = () => base.every((t) => t.pos);
const tagsRight = () => base.every((t, i) => t.pos === key[i]);
const left = () => base.filter((t) => !t.pos).length;

// practice state
let mode = 'free';
let level = 'syntax2';
let round = null;     // { sentence, hints, revealed, solved }
let score = { pts: 0, streak: 0, solved: 0 };

// ---------- messages ----------
function say(msg, kind = '') {
  const s = $('status');
  s.textContent = msg;
  s.className = 'status' + (kind ? ' ' + kind : '');
}

function hint() {
  const s = b.selection();
  if (!tagsComplete()) say('First tag the words in step 2 (' + left() + ' left). Then build the tree here.');
  else if (b.forest.length === 1 && b.forest[0].kids.length) say('One tree! Press “Check my tree”.');
  else if (!s.length) say('Select one node to wrap it (e.g. N → NP), or two neighbours to join them.');
  else if (s.length === 1) say('Selected ' + s[0].label + '. Pick a label to wrap it, or select a neighbour to join the two.');
  else say('Selected ' + s[0].label + ' + ' + s[1].label + '. Pick the label of their parent.');
}

// ---------- drawing ----------
const words = () => tokens.map((t) => t.text);

function sizeSvg(svg, r) {
  svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
  svg.style.setProperty('--minw', Math.round(tokens.length * r.colW * 0.85) + 'px');
}

function redraw(focusId) {
  const svg = $('svg');
  const active = document.activeElement;
  const hadFocus = active && active.closest && active.closest('#svg .node');
  if (focusId === undefined && hadFocus) focusId = +hadFocus.dataset.id;
  const r = renderTree({ words: words(), roots: b.forest, markerId: 'ar1', selected: b.selected, marks, hinted, interactive: tagsComplete() });
  $('labels').classList.toggle('labels-off', !tagsComplete());
  sizeSvg(svg, r);
  svg.innerHTML = r.markup;
  if (focusId !== undefined) {
    const el = svg.querySelector('[data-id="' + focusId + '"]');
    if (el) el.focus();
  }
}

function drawTokens() {
  $('tokens').innerHTML = tokens
    .map((t, i) => {
      const w = esc(display(t.text));
      const bi = t.wi;
      const mk = t.fixed ? '' : tagMarks[bi] || '';
      const ctl = t.fixed
        ? '<span class="fixed" title="' + esc(NULL_NAMES[t.text] || 'null element') + '">' + esc(t.pos) + '</span>'
        : '<select data-i="' + bi + '" aria-label="Part of speech for “' + w + '”' + (mk === 'ok' ? ', correct' : mk === 'bad' ? ', not correct' : '') + '" title="' + esc(NAMES[t.pos] || 'choose a part of speech') + '">' +
          '<option value=""' + (t.pos ? '' : ' selected') + '>?</option>' +
          POSL.map((p) => '<option value="' + p + '"' + (p === t.pos ? ' selected' : '') + '>' + p + '</option>').join('') + '</select>';
      const markTxt = mk === 'ok' ? '✓' : mk === 'bad' ? '✗' : '';
      const cls = 'chip' + (t.fixed ? ' null' : '') + (!t.pos ? ' empty' : '') + (mk ? ' ' + mk : '');
      return '<div class="' + cls + '"><i class="dot" style="background:' + (COL[t.pos] || 'transparent') + '" aria-hidden="true"></i><span>' + w + '</span>' + ctl + (markTxt ? '<span class="mark" aria-hidden="true">' + markTxt + '</span>' : '') + '</div>';
    })
    .join('');
}

function drawLabels() {
  $('labels').innerHTML = LABELS.map(
    (l, i) => '<button class="lab" type="button" style="background:' + COL[l] + '" data-l="' + l + '" title="' + esc(NAMES[l]) + '" aria-keyshortcuts="' + LABEL_KEYS[i] + '">' + l + '<kbd aria-hidden="true">' + LABEL_KEYS[i] + '</kbd></button>'
  ).join('');
  const item = (l) => '<div><b style="background:' + COL[l] + '">' + esc(l) + '</b><span>' + esc(NAMES[l]) + '</span></div>';
  $('legend').innerHTML = LABELS.map(item).join('') + POSL.map(item).join('');
}

// ---------- state ----------
function mkTokens() {
  // words in surface order, with the null elements of the answer key (empty T, +Q, +Rel, traces, ∅) in place
  const L = layout || (imper ? [{ text: SILENT, pos: 'NP', fixed: true }] : []).concat(base.map((_, i) => ({ wi: i })));
  tokens = L.map((t) => (t.wi !== undefined ? { text: base[t.wi].text, pos: base[t.wi].pos, wi: t.wi } : { text: t.text, pos: t.pos, fixed: true }));
}

function fresh() {
  mkTokens();
  b = new Builder(tokens);
  parses = null;
  marks = null;
  hinted = [];
  $('ans').hidden = true;
  drawTokens();
  redraw();
  hint();
  if (mode === 'free') save();
}

function load(sentence, tags, imp) {
  const ws = tokenize(sentence);
  $('inpMsg').textContent = '';
  if (!ws.length) { $('inpMsg').textContent = 'Type a sentence first.'; return false; }
  if (ws.length > MAX_WORDS) { $('inpMsg').textContent = 'Please use ' + MAX_WORDS + ' words or fewer (you have ' + ws.length + ').'; return false; }
  const guessed = guess(ws);
  // one shared analysis (also used by the tests): re-tagging and the command reading with a silent subject ∅
  // lowercase input without final punctuation counts as a phrase (VP, NP …) rather than a command
  const phrase = !/^\s*[A-Z]/.test(sentence) && !/[.!?]\s*$/.test(sentence);
  let r = analyzeSentence(ws, guessed, { phrase });
  if (typeof imp === 'boolean' && imp !== r.imper) {
    // the user (or a share link) asked for / against the silent subject explicitly
    const forced = analyzeSentence(ws, r.tags, { imper: imp });
    if (forced.parses.length || !r.parses.length) r = forced;
  }
  imper = r.imper;
  key = r.tags;
  layout = r.layout;
  keyParses = r.parses;
  const given = autoTag && tags && tags.length === ws.length && tags.every((t) => POSL.includes(t)) ? tags : null;
  base = ws.map((w, i) => ({ text: w, pos: autoTag ? (given ? given[i] : key[i]) : '' }));
  tagMarks = {};
  setTagMsg('');
  $('imp').checked = imper;
  if (mode === 'free') $('inp').value = ws.join(' ');
  fresh();
  if (!r.parses.length) {
    say('Heads-up: the grammar finds no analysis for this sentence, so there is no answer key to check against. It may use a structure the tool does not cover (see “How it works”).', 'err');
  }
  return true;
}

// the answer always comes from the answer-key tags, not from the user's tags
const getParses = () => keyParses;
const clearFeedback = () => { marks = null; hinted = []; };

// ---------- actions ----------
function needTags() {
  if (tagsComplete()) return false;
  say('Tag every word in step 2 first (' + left() + ' left).', 'err');
  return true;
}

function apply(label) {
  if (needTags()) return;
  const res = b.apply(label);
  if (!res.ok) { say(res.error, 'err'); return; }
  clearFeedback();
  redraw(res.node.id);
  if (b.forest.length === 1) say('One tree! Press “Check my tree”.');
  else say('Added ' + label + '. ' + b.forest.length + ' pieces left.');
}

function toggle(id) {
  if (needTags()) return;
  b.toggle(id);
  clearFeedback();
  redraw(id);
  hint();
}

const spanText = (s, e) => tokens.slice(s, e).map((t) => display(t.text)).join(' ');
const nodeText = (n) => spanText(n._s, n._e);

function setTagMsg(msg, kind = '') {
  const el = $('tagMsg');
  el.textContent = msg;
  el.className = 'tag-msg' + (kind ? ' ' + kind : '');
}

function checkTags() {
  const c = compareTags(base.map((t) => t.pos), key);
  if (c.missing.length) {
    setTagMsg('Choose a tag for every word first (' + c.missing.length + ' left: ' + c.missing.map((i) => '“' + base[i].text + '”').join(', ') + ').', 'err');
    return;
  }
  tagMarks = {};
  c.right.forEach((i) => (tagMarks[i] = 'ok'));
  c.wrong.forEach((i) => (tagMarks[i] = 'bad'));
  drawTokens();
  if (!c.wrong.length) setTagMsg('All ' + base.length + ' tags are correct! Now build the tree in step 3.', 'ok');
  else setTagMsg(c.right.length + ' of ' + base.length + ' correct. Look again at ' + c.wrong.map((i) => '“' + base[i].text + '”').join(', ') + '.', 'err');
}

function showTags() {
  base.forEach((t, i) => (t.pos = key[i]));
  if (round) round.hints += 2;
  tagMarks = {};
  base.forEach((_, i) => (tagMarks[i] = 'ok'));
  fresh();
  setTagMsg('Tags filled in from the answer key. Now build the tree in step 3.', 'ok');
}

function giveHint() {
  if (round) round.hints++;
  const c = compareTags(base.map((t) => t.pos), key);
  if (c.missing.length || c.wrong.length) {
    // tags come first: point at the first word that is untagged or wrong, without giving the tag away
    const i = Math.min(...c.missing.concat(c.wrong));
    tagMarks[i] = c.missing.includes(i) ? '' : 'bad';
    drawTokens();
    const sel = $('tokens').querySelector('select[data-i="' + i + '"]');
    if (sel) sel.focus();
    say(c.missing.includes(i) ? 'Hint: start by tagging “' + base[i].text + '” in step 2.' : 'Hint: look again at the tag of “' + base[i].text + '”.', 'tip');
    return;
  }
  const p = getParses();
  const step = nextStep(b.forest, p);
  if (!step) { say('No hint available: the grammar finds no analysis for these tags. Check the tags.', 'err'); return; }
  if (step.kind === 'done') { say('Your tree is complete. Press “Check my tree”.', 'tip'); return; }
  if (step.kind === 'undo') {
    marks = new Map([[step.node, 'bad']]);
    hinted = [];
    redraw();
    say('Hint: the ' + step.node.label + ' over “' + nodeText(step.node) + '” does not fit any analysis. Undo it and try another grouping.', 'tip');
    return;
  }
  marks = null;
  b.selected = step.ids.slice();
  hinted = step.ids.slice();
  redraw(step.ids[0]);
  const sel = b.selection();
  if (step.kind === 'join') say('Hint: join ' + sel[0].label + ' + ' + sel[1].label + ' into ' + step.label + '. They are selected; press ' + step.label + '.', 'tip');
  else say('Hint: wrap ' + sel[0].label + ' in ' + step.label + '. It is selected; press ' + step.label + '.', 'tip');
}

function check() {
  if (needTags()) return;
  if (!tagsRight()) {
    say('Some tags differ from the answer key, so the tree cannot match yet. Press “Check tags” in step 2 to see which words to fix.', 'err');
    return;
  }
  if (b.forest.length !== 1) {
    say(b.forest.length + ' separate pieces left. Join them into one tree first.', 'err');
    return;
  }
  const p = getParses();
  const mine = b.forest[0];
  if (!p.length) {
    say('The grammar finds no analysis for these tags, so there is nothing to compare with. Check the tags.', 'err');
    return;
  }
  const exact = p.find((t) => str(t) === str(mine));
  if (exact) {
    clearFeedback();
    redraw();
    const d = describe(exact);
    let msg = 'Correct!' + (d ? ' Reading: ' + d + '.' : '') + (p.length > 1 ? ' This sentence has ' + p.length + ' readings; see them all with “Show answer”.' : '');
    if (round && !round.solved) msg += ' ' + scoreRound();
    say(msg, 'ok');
    return;
  }
  const c = compare(mine, p);
  marks = c.marks;
  hinted = [];
  redraw();
  const kinds = new Set(c.marks.values());
  const parts = [];
  if (p.some((t) => str(t, false) === str(mine, false)) && !c.missing.length) {
    parts.push('The bracketing is right, but some labels are off (amber outline).');
  } else {
    parts.push('Not quite yet.');
    if (kinds.has('bad')) parts.push('Red dashed: those words do not form a constituent in the closest analysis.');
    if (kinds.has('label')) parts.push('Amber: right words, wrong label.');
    if (c.missing.length) {
      const m = c.missing[0];
      parts.push('Missing: ' + m.label + ' over “' + spanText(m.s, m.e) + '”.');
    }
    parts.push('Undo, try Hint, or Show answer.');
  }
  if (round && !round.solved) { score.streak = 0; saveScore(); drawScore(); }
  say(parts.join(' '), 'err');
}

function showAns() {
  const p = getParses();
  const sec = $('ans');
  sec.hidden = false;
  if (round && !round.solved && !round.revealed) {
    round.revealed = true;
    score.streak = 0;
    saveScore();
    drawScore();
  }
  const menu = sec.querySelector('.menu');
  if (!p.length) {
    $('ansSvg').innerHTML = '';
    $('ansSvg').setAttribute('aria-label', 'No tree');
    $('ansT').textContent = 'No analysis found';
    $('ansB').textContent = '';
    $('ansN').textContent =
      'These tags do not form a sentence in this grammar. Check the tags above; the sentence may also use a structure the tool does not cover yet (questions, passives, multiple embedded clauses).';
    $('prev').hidden = $('next').hidden = true;
    menu.hidden = true;
    return;
  }
  menu.hidden = false;
  $('prev').hidden = $('next').hidden = p.length < 2;
  ai = ((ai % p.length) + p.length) % p.length;
  const t = p[ai];
  const d = describe(t);
  $('ansT').textContent = (p.length > 1 ? 'Reading ' + (ai + 1) + ' of ' + p.length : 'Answer') + (d ? ' · ' + d : '');
  $('ansN').textContent = p.length > 1
    ? 'This sentence is ambiguous.' + (d ? ' The pink arrow marks the adjunct PP.' : '') + ' Use ‹ › to compare the readings.'
    : '';
  // D-structure (slides II 17-19): the tree before Move, for questions and relative clauses
  const ds = dStructure(t);
  $('dsBtn').hidden = !ds;
  if (!ds) showD = false;
  $('dsBtn').setAttribute('aria-pressed', String(showD));
  $('dsBtn').textContent = showD ? 'S-structure' : 'D-structure';
  const shown = showD ? ds.tree : t;
  if (showD) {
    $('ansT').textContent += ' · D-structure (before Move)';
    $('ansN').textContent = 'D-structure: the result of Merge. The wh-phrase is still in its original position and the auxiliary is still in T. Press S-structure to see the result of Move (inversion, wh-movement) with traces t.';
  } else if (ds) {
    $('ansN').textContent = ($('ansN').textContent ? $('ansN').textContent + ' ' : '') + 'Elements moved here (Move leaves a trace t). Press D-structure to see the tree before Move.';
  }
  const r = renderTree({ words: showD ? ds.words : words(), roots: [shown], markerId: 'ar2', highlight: (p, k) => k.label === 'PP' && isAdjunction(p) && p.kids[1] === k });
  const svg = $('ansSvg');
  sizeSvg(svg, r);
  svg.setAttribute('aria-label', (showD ? 'D-structure: ' : 'Correct tree: ') + brackets(shown));
  svg.innerHTML = r.markup;
  $('ansB').textContent = brackets(shown);
}

// ---------- practice ----------
function loadScore() {
  try { score = { ...score, ...JSON.parse(localStorage.getItem(SCORE_KEY) || '{}') }; } catch { /* ignore */ }
}
function saveScore() {
  try { localStorage.setItem(SCORE_KEY, JSON.stringify({ ...score, level })); } catch { /* ignore */ }
}
function drawScore() {
  $('pts').textContent = score.pts;
  $('streak').textContent = score.streak;
  $('solved').textContent = score.solved;
}
function scoreRound() {
  round.solved = true;
  if (round.revealed) return 'No points this time because the answer was shown. Press “New sentence”.';
  const pts = pointsFor(round.hints);
  score.pts += pts;
  score.streak += 1;
  score.solved += 1;
  saveScore();
  drawScore();
  return '+' + pts + ' points' + (round.hints ? ' (' + round.hints + ' hint' + (round.hints > 1 ? 's' : '') + ')' : '') + '. Streak ' + score.streak + '.';
}

function drawLevels() {
  $('practiceBar').querySelector('.levels').innerHTML = LEVELS.map(
    (l) => '<button type="button" class="level" role="radio" aria-checked="' + (l.id === level) + '" data-level="' + l.id + '"><b>' + l.name + '</b><span>' + esc(l.blurb) + '</span></button>'
  ).join('');
}

function newRound() {
  const lv = LEVELS.find((l) => l.id === level) || LEVELS[0];
  const pool = lv.sentences.filter((s) => !round || s !== round.sentence);
  const sentence = pool[Math.floor(Math.random() * pool.length)];
  round = { sentence, hints: 0, revealed: false, solved: false };
  $('pSentence').textContent = sentence;
  $('pMsg').textContent = 'Level: ' + lv.name + '. Build the tree, then press “Check my tree”.';
  load(sentence);
}

function setMode(m) {
  mode = m;
  document.querySelectorAll('.mode').forEach((el) => el.setAttribute('aria-checked', String(el.dataset.mode === m)));
  $('practiceBar').hidden = m !== 'practice';
  $('freeBar').hidden = m === 'practice';
  if (m === 'practice') {
    drawLevels();
    drawScore();
    round = null;
    newRound();
  } else {
    round = null;
    restore(true);
  }
}

// ---------- export ----------
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function svgToPng(svgText, w, h, name) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const c = document.createElement('canvas');
      c.width = w * scale;
      c.height = h * scale;
      const ctx = c.getContext('2d');
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      c.toBlob((blob) => (blob ? (download(blob, name), resolve()) : reject(new Error('PNG failed'))), 'image/png');
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  });
}

function shareUrl() {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  u.searchParams.set('s', base.map((t) => t.text).join(' '));
  u.searchParams.set('t', base.map((t) => t.pos).join(','));
  u.searchParams.set('imp', imper ? '1' : '0');
  return u.toString();
}

async function doExport(kind, src) {
  const note = (m, isErr) => (src === 'answer' ? ($('ansN').textContent = m) : say(m, isErr ? 'err' : ''));
  if (kind === 'link') {
    note((await copyText(shareUrl())) ? 'Share link copied. Anyone opening it gets this sentence and these tags.' : 'Could not copy. Link: ' + shareUrl());
    return;
  }
  const roots = src === 'answer' ? [getParses()[ai]].filter(Boolean) : b.forest;
  if (!roots.length) { note('Nothing to export.', true); return; }
  if (kind === 'brackets' || kind === 'qtree' || kind === 'forest') {
    if (kind !== 'brackets' && roots.length > 1) { note('Join the pieces into one tree before exporting LaTeX.', true); return; }
    const fn = { brackets, qtree, forest: forestTex }[kind];
    const text = roots.map(fn).join(' ');
    const name = { brackets: 'Bracket notation', qtree: 'LaTeX qtree code', forest: 'LaTeX forest code' }[kind];
    note((await copyText(text)) ? name + ' copied.' : 'Could not copy automatically. Here it is: ' + text);
    return;
  }
  const svgText = standaloneSvg({ words: words(), roots, markerId: 'ax', highlight: src === 'answer' ? (p, k) => k.label === 'PP' && isAdjunction(p) && p.kids[1] === k : null });
  const m = svgText.match(/width="([\d.]+)" height="([\d.]+)"/);
  const fname = 'syntax-tree-' + base.slice(0, 4).map((t) => t.text.toLowerCase().replace(/[^a-z0-9]/g, '')).join('-');
  if (kind === 'svg') {
    download(new Blob([svgText], { type: 'image/svg+xml' }), fname + '.svg');
    note('SVG downloaded.');
  } else {
    try {
      await svgToPng(svgText, +m[1], +m[2], fname + '.png');
      note('PNG downloaded.');
    } catch {
      note('PNG export failed in this browser. Try Download SVG.', true);
    }
  }
}

// ---------- persistence ----------
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ s: base.map((t) => t.text).join(' '), t: base.map((t) => t.pos), imp: imper }));
  } catch { /* storage unavailable */ }
}

function restore(skipUrl) {
  const q = new URLSearchParams(location.search);
  if (!skipUrl && q.get('s')) {
    const t = (q.get('t') || '').split(',').filter(Boolean);
    const imp = q.has('imp') ? q.get('imp') === '1' : undefined;
    if (load(q.get('s'), t, imp)) return;
  }
  try {
    const st = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (st && st.s && load(st.s, st.t)) return; // re-analyze; a stale saved ∅ setting must not override the analysis
  } catch { /* ignore */ }
  load(SAMPLE);
}

// ---------- events ----------
$('sentenceForm').addEventListener('submit', (e) => {
  e.preventDefault();
  load($('inp').value);
});
document.querySelectorAll('[data-s]').forEach((btn) => btn.addEventListener('click', () => load(btn.dataset.s)));
$('imp').addEventListener('change', () => {
  // re-analyse with / without the silent subject, keeping the tags the user already chose
  const saved = base.map((t) => t.pos);
  load(base.map((t) => t.text).join(' '), null, $('imp').checked);
  base.forEach((t, i) => (t.pos = saved[i]));
  fresh();
  say('Tree reset.');
});
$('tokens').addEventListener('change', (e) => {
  if (e.target.tagName !== 'SELECT') return;
  const i = +e.target.dataset.i;
  base[i].pos = e.target.value;
  delete tagMarks[i];
  setTagMsg('');
  fresh();
  if (tagsComplete()) say('All words tagged. Press “Check tags”, or start building.');
  const sel = $('tokens').querySelector('select[data-i="' + i + '"]');
  if (sel) sel.focus();
});

document.querySelectorAll('.mode').forEach((el) => el.addEventListener('click', () => { if (el.dataset.mode !== mode) setMode(el.dataset.mode); }));
$('practiceBar').addEventListener('click', (e) => {
  const lv = e.target.closest('[data-level]');
  if (!lv) return;
  level = lv.dataset.level;
  saveScore();
  drawLevels();
  newRound();
});
$('newP').addEventListener('click', newRound);

drawLabels();
$('labels').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-l]');
  if (btn) apply(btn.dataset.l);
});

const svgEl = $('svg');
svgEl.addEventListener('click', (e) => {
  const g = e.target.closest('[data-id]');
  if (g) toggle(+g.dataset.id);
});
svgEl.addEventListener('keydown', (e) => {
  const g = e.target.closest && e.target.closest('[data-id]');
  if (!g) return;
  const li = LABEL_KEYS.indexOf(e.key);
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggle(+g.dataset.id);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const nodes = [...svgEl.querySelectorAll('.node')].sort((a, c) => a.getBBox().x - c.getBBox().x);
    const i = nodes.indexOf(g) + (e.key === 'ArrowRight' ? 1 : -1);
    if (nodes[i]) nodes[i].focus();
  } else if (li >= 0) {
    e.preventDefault();
    apply(LABELS[li]);
  }
});

$('undo').addEventListener('click', () => {
  if (!b.undo()) { say('Nothing to undo.', 'err'); return; }
  clearFeedback();
  redraw();
  hint();
});
$('reset').addEventListener('click', () => {
  b.reset();
  clearFeedback();
  redraw();
  hint();
});
$('hint').addEventListener('click', giveHint);
$('check').addEventListener('click', check);
$('show').addEventListener('click', () => {
  ai = 0;
  showD = false;
  showAns();
  $('ans').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('hide').addEventListener('click', () => {
  $('ans').hidden = true;
  $('show').focus();
});
$('prev').addEventListener('click', () => { ai--; showAns(); });
$('dsBtn').addEventListener('click', () => { showD = !showD; showAns(); });
$('next').addEventListener('click', () => { ai++; showAns(); });
document.querySelectorAll('.menu-body').forEach((m) =>
  m.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-x]');
    if (btn) doExport(btn.dataset.x, m.dataset.src);
  })
);

$('checkTags').addEventListener('click', checkTags);
$('showTags').addEventListener('click', showTags);
$('autoTag').addEventListener('change', () => {
  autoTag = $('autoTag').checked;
  try { localStorage.setItem(AUTO_KEY, autoTag ? '1' : '0'); } catch { /* ignore */ }
  if (autoTag) { base.forEach((t, i) => { if (!t.pos) t.pos = key[i]; }); tagMarks = {}; setTagMsg(''); fresh(); }
});
try { autoTag = localStorage.getItem(AUTO_KEY) === '1'; } catch { /* ignore */ }
$('autoTag').checked = autoTag;

loadScore();
if (LEVELS.some((l) => l.id === score.level)) level = score.level;
restore();
