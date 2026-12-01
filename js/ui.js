// DOM wiring.

import { COL, LABELS, POSL, SILENT, guess, tokenize, display } from './lexicon.js';
import { parse, str, describe, brackets, qtree, forest as forestTex, compare } from './grammar.js';
import { Builder } from './builder.js';
import { renderTree, standaloneSvg, esc } from './render.js';

const $ = (id) => document.getElementById(id);
const MAX_WORDS = 10;
const STORE_KEY = 'syntax-tree-builder:last';
const SAMPLE = 'watch the giraffe with binoculars';

let base = [];        // [{text, pos}] the user's words
let imper = false;    // silent subject on?
let tokens = [];      // base plus the optional leading ∅
let b = new Builder([]);
let parses = null;
let ai = 0;           // answer index
let marks = null;     // feedback outlines from the last check

// ---------- messages ----------
function say(msg, kind = '') {
  const s = $('status');
  s.textContent = msg;
  s.className = 'status' + (kind ? ' ' + kind : '');
}

function hint() {
  const s = b.selection();
  if (b.forest.length === 1 && b.forest[0].kids.length) say('One tree! Press “Check my tree”.');
  else if (!s.length) say('Click one node to wrap it (e.g. N → NP), or two neighbours to join them.');
  else if (s.length === 1) say('Selected ' + s[0].label + '. Pick a label to wrap it, or click a neighbour to join two.');
  else say('Selected ' + s[0].label + ' + ' + s[1].label + '. Pick the label of their parent.');
}

// ---------- drawing ----------
const words = () => tokens.map((t) => t.text);

function redraw(focusId) {
  const svg = $('svg');
  const active = document.activeElement;
  const hadFocus = active && active.closest && active.closest('#svg .node');
  if (focusId === undefined && hadFocus) focusId = +hadFocus.dataset.id;
  const r = renderTree({ words: words(), roots: b.forest, markerId: 'ar1', selected: b.selected, marks, interactive: true });
  svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
  svg.style.setProperty('--minw', Math.round(tokens.length * r.colW * 0.85) + 'px');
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
      const ctl = t.fixed
        ? '<span class="fixed">NP</span>'
        : '<select data-i="' + (i - (imper ? 1 : 0)) + '" aria-label="Part of speech for “' + w + '”">' +
          POSL.map((p) => '<option' + (p === t.pos ? ' selected' : '') + '>' + p + '</option>').join('') + '</select>';
      return '<div class="chip"><i class="dot" style="background:' + COL[t.pos] + '" aria-hidden="true"></i><span>' + w + '</span>' + ctl + '</div>';
    })
    .join('');
}

function drawLabels() {
  $('labels').innerHTML = LABELS.map(
    (l, i) => '<button class="lab" type="button" style="background:' + COL[l] + '" data-l="' + l + '" aria-keyshortcuts="' + (i + 1) + '">' + l + '<kbd aria-hidden="true">' + (i + 1) + '</kbd></button>'
  ).join('');
}

// ---------- state ----------
function mkTokens() {
  tokens = imper ? [{ text: SILENT, pos: 'NP', fixed: true }].concat(base) : base.slice();
}

function fresh() {
  mkTokens();
  b = new Builder(tokens);
  parses = null;
  marks = null;
  $('ans').hidden = true;
  drawTokens();
  redraw();
  hint();
  save();
}

function load(sentence, tags, imp) {
  const ws = tokenize(sentence);
  $('inpMsg').textContent = '';
  if (!ws.length) { $('inpMsg').textContent = 'Type a sentence first.'; return false; }
  if (ws.length > MAX_WORDS) { $('inpMsg').textContent = 'Please use ' + MAX_WORDS + ' words or fewer (you have ' + ws.length + ').'; return false; }
  const guessed = guess(ws);
  const tg = tags && tags.length === ws.length && tags.every((t) => POSL.includes(t)) ? tags : guessed;
  base = ws.map((w, i) => ({ text: w, pos: tg[i] }));
  imper = typeof imp === 'boolean' ? imp : tg[0] === 'V';
  $('imp').checked = imper;
  $('inp').value = ws.join(' ');
  fresh();
  return true;
}

const getParses = () => parses || (parses = parse(tokens.map((t) => t.pos), words()));

// ---------- actions ----------
function apply(label) {
  const res = b.apply(label);
  if (!res.ok) { say(res.error, 'err'); return; }
  marks = null;
  redraw(res.node.id);
  if (b.forest.length === 1) say('One tree! Press “Check my tree”.');
  else say('Added ' + label + '. ' + b.forest.length + ' pieces left.');
}

function toggle(id) {
  b.toggle(id);
  marks = null;
  redraw(id);
  hint();
}

const spanText = (s, e) => tokens.slice(s, e).map((t) => display(t.text)).join(' ');

function check() {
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
    marks = null;
    redraw();
    const d = describe(exact);
    say('Correct!' + (d ? ' Reading: ' + d + '.' : '') + (p.length > 1 ? ' This sentence has ' + p.length + ' readings.' : ''), 'ok');
    return;
  }
  const c = compare(mine, p);
  marks = c.marks;
  redraw();
  const kinds = new Set(c.marks.values());
  const parts = [];
  if (p.some((t) => str(t, false) === str(mine, false)) && !c.missing.length) {
    parts.push('The bracketing is right, but some labels are off (amber outline).');
  } else {
    parts.push('Not matching an analysis yet.');
    if (kinds.has('bad')) parts.push('Red dashed outline: those words do not form a constituent in the closest analysis.');
    if (kinds.has('label')) parts.push('Amber outline: right words, wrong label.');
    if (c.missing.length) {
      const m = c.missing[0];
      parts.push('Missing: ' + m.label + ' over “' + spanText(m.s, m.e) + '”.');
    }
    parts.push('Press “Show answer” to compare.');
  }
  say(parts.join(' '), 'err');
}

function showAns() {
  const p = getParses();
  const sec = $('ans');
  sec.hidden = false;
  if (!p.length) {
    $('ansSvg').innerHTML = '';
    $('ansSvg').setAttribute('aria-label', 'No tree');
    $('ansT').textContent = 'No analysis found';
    $('ansN').textContent =
      'These tags do not form a sentence in this grammar (it covers simple clauses with NP, VP, PP, adjectives, adverbs, auxiliaries and coordination). Check the tags above, or the sentence may need embedded or relative clauses.';
    $('prev').hidden = $('next').hidden = true;
    sec.querySelector('.menu').hidden = true;
    return;
  }
  sec.querySelector('.menu').hidden = false;
  $('prev').hidden = $('next').hidden = p.length < 2;
  ai = ((ai % p.length) + p.length) % p.length;
  const t = p[ai];
  const d = describe(t);
  $('ansT').textContent = 'Answer ' + (ai + 1) + ' of ' + p.length + (d ? ' · ' + d : '');
  $('ansN').textContent = p.length > 1
    ? 'This sentence is ambiguous.' + (d ? ' The pink arrow marks the PP attachment;' : '') + ' use ‹ › to see the other reading' + (p.length > 2 ? 's.' : '.')
    : '';
  const r = renderTree({ words: words(), roots: [t], markerId: 'ar2', highlight: (_, k) => k.label === 'PP' });
  const svg = $('ansSvg');
  svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
  svg.style.setProperty('--minw', Math.round(tokens.length * r.colW * 0.85) + 'px');
  svg.setAttribute('aria-label', 'Correct tree: ' + brackets(t));
  svg.innerHTML = r.markup;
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
    if ((kind !== 'brackets') && roots.length > 1) { note('Join the pieces into one tree before exporting LaTeX.', true); return; }
    const fn = { brackets, qtree, forest: forestTex }[kind];
    const text = roots.map(fn).join(' ');
    const name = { brackets: 'Bracket notation', qtree: 'LaTeX qtree code', forest: 'LaTeX forest code' }[kind];
    note((await copyText(text)) ? name + ' copied.' : 'Could not copy: ' + text);
    return;
  }
  const svgText = standaloneSvg({ words: words(), roots, markerId: 'ax', highlight: src === 'answer' ? (_, k) => k.label === 'PP' : null });
  const m = svgText.match(/width="([\d.]+)" height="([\d.]+)"/);
  const base0 = 'syntax-tree-' + base.slice(0, 4).map((t) => t.text.toLowerCase().replace(/[^a-z0-9]/g, '')).join('-');
  if (kind === 'svg') {
    download(new Blob([svgText], { type: 'image/svg+xml' }), base0 + '.svg');
    note('SVG downloaded.');
  } else {
    try {
      await svgToPng(svgText, +m[1], +m[2], base0 + '.png');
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

function restore() {
  const q = new URLSearchParams(location.search);
  if (q.get('s')) {
    const t = (q.get('t') || '').split(',').filter(Boolean);
    const imp = q.has('imp') ? q.get('imp') === '1' : undefined;
    if (load(q.get('s'), t, imp)) return;
  }
  try {
    const st = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (st && st.s && load(st.s, st.t, st.imp)) return;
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
  imper = $('imp').checked;
  fresh();
  say('Tree reset.');
});
$('tokens').addEventListener('change', (e) => {
  if (e.target.tagName !== 'SELECT') return;
  const i = +e.target.dataset.i;
  base[i].pos = e.target.value;
  fresh();
  say('Tag changed. Tree reset.');
  const sel = $('tokens').querySelector('select[data-i="' + i + '"]');
  if (sel) sel.focus();
});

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
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggle(+g.dataset.id);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const nodes = [...svgEl.querySelectorAll('.node')].sort((a, c) => a.getBBox().x - c.getBBox().x);
    const i = nodes.indexOf(g) + (e.key === 'ArrowRight' ? 1 : -1);
    if (nodes[i]) nodes[i].focus();
  } else if (/^[1-9]$/.test(e.key) && LABELS[+e.key - 1]) {
    e.preventDefault();
    apply(LABELS[+e.key - 1]);
  }
});

$('undo').addEventListener('click', () => {
  if (!b.undo()) { say('Nothing to undo.', 'err'); return; }
  marks = null;
  redraw();
  hint();
});
$('reset').addEventListener('click', () => {
  b.reset();
  marks = null;
  redraw();
  hint();
});
$('check').addEventListener('click', check);
$('show').addEventListener('click', () => {
  ai = 0;
  showAns();
  $('ans').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('hide').addEventListener('click', () => {
  $('ans').hidden = true;
  $('show').focus();
});
$('prev').addEventListener('click', () => { ai--; showAns(); });
$('next').addEventListener('click', () => { ai++; showAns(); });
document.querySelectorAll('.menu-body').forEach((m) =>
  m.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-x]');
    if (btn) doExport(btn.dataset.x, m.dataset.src);
  })
);

restore();
