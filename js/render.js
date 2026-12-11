// SVG layout and drawing. Pure: returns markup, never touches the DOM.

import { COL, display, isNull } from './lexicon.js';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PP_STROKE = '#D4537E';
const SEL_STROKE = '#185FA5';
const MARK = { bad: '#C0392B', label: '#B86E00' };

/** Words covered by a node, for screen-reader labels. */
function wordsOf(n) {
  return n.kids.length ? n.kids.map(wordsOf).join(' ') : display(n.word);
}

/**
 * @param {object} o
 * @param {string[]} o.words        words of the sentence (raw text)
 * @param {object[]} o.roots        root nodes, left to right
 * @param {string}   o.markerId     unique id for the arrowhead marker
 * @param {(parent, kid) => boolean} [o.highlight]  edges to draw in pink
 * @param {number[]} [o.selected]   selected node ids (enables interactive roots)
 * @param {Map}      [o.marks]      node -> 'bad' | 'label' feedback outlines
 * @param {boolean}  [o.interactive] roots are focusable buttons
 * @param {string}   [o.lineColor]  stroke for normal edges (CSS value)
 * @returns {{markup:string, width:number, height:number, colW:number}}
 */
export function renderTree(o) {
  const { words, roots, markerId, highlight, selected = [], marks, interactive = false, lineColor = 'var(--line)', hinted = [] } = o;
  const ws = words.map(display);
  const n = ws.length;
  const ww = ws.map((w) => Math.max(46, w.length * 8.6 + 24));
  const cw = Math.max(72, Math.max(...ww) + 14);
  const W = Math.max(680, n * cw + 40);
  const x0 = (W - n * cw) / 2 + cw / 2;
  let maxD = 0;

  const pos = (nd, d) => {
    nd.d = d;
    if (d > maxD) maxD = d;
    if (!nd.kids.length) nd.x = x0 + nd.col * cw;
    else {
      nd.kids.forEach((k) => pos(k, d + 1));
      nd.x = (nd.kids[0].x + nd.kids[nd.kids.length - 1].x) / 2;
    }
  };
  roots.forEach((r) => pos(r, 0));

  const Y = (d) => 34 + d * 66;
  const wy = Y(maxD + 1);
  const H = wy + 46;
  let lines = '';
  let pills = '';
  let wordsSvg = '';

  const edge = (x1, y1, x2, y2, pink) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (pink ? PP_STROKE : lineColor) +
    ';stroke-width:' + (pink ? 2.4 : 1.3) + '" marker-end="url(#' + markerId + ')"/>';

  const draw = (nd) => {
    const y = Y(nd.d);
    const pw = Math.max(36, nd.label.length * 10 + 20);
    const isSel = selected.includes(nd.id);
    if (nd.kids.length) {
      nd.kids.forEach((k) => {
        lines += edge(nd.x, y + 15, k.x, Y(k.d) - 16, highlight && highlight(nd, k));
        draw(k);
      });
    } else {
      lines += edge(nd.x, y + 15, nd.x, wy - 17, false);
      const w = ww[nd.col];
      wordsSvg +=
        (isNull(nd.word)
          // null elements (empty T, +Q, +Rel, traces, ∅) are not pronounced: dashed outline, italic
          ? '<rect x="' + (nd.x - w / 2) + '" y="' + (wy - 13) + '" width="' + w + '" height="26" rx="5" fill="none" stroke="#5fb9c1" stroke-width="1" stroke-dasharray="4 3"/>' +
            '<text x="' + nd.x + '" y="' + wy + '" text-anchor="middle" dominant-baseline="central" font-size="14" font-style="italic" style="fill:var(--line)">' + esc(display(nd.word)) + '</text>'
          : '<rect x="' + (nd.x - w / 2) + '" y="' + (wy - 13) + '" width="' + w + '" height="26" rx="5" fill="#B1EBF0" stroke="#5fb9c1" stroke-width="0.8"/>' +
            '<text x="' + nd.x + '" y="' + wy + '" text-anchor="middle" dominant-baseline="central" font-size="14" fill="#0b3c40">' + esc(display(nd.word)) + '</text>');
    }
    const mark = marks && marks.get(nd);
    const isRoot = interactive && roots.includes(nd);
    const attrs = isRoot
      ? ' class="node' + (hinted.includes(nd.id) ? ' hinted' : '') + '" data-id="' + nd.id + '" tabindex="0" role="button" aria-pressed="' + isSel + '" aria-label="' + esc(nd.label + ' over “' + wordsOf(nd) + '”' + (isSel ? ', selected' : '')) + '"'
      : '';
    let stroke = 'rgba(0,0,0,.28)';
    let sw = 0.8;
    let dash = '';
    if (isSel) { stroke = SEL_STROKE; sw = 3; }
    else if (mark) { stroke = MARK[mark]; sw = 2.6; dash = ' stroke-dasharray="5 3"'; }
    pills +=
      '<g' + attrs + '>' +
      (isRoot ? '<rect class="ring" x="' + (nd.x - pw / 2 - 5) + '" y="' + (y - 19) + '" width="' + (pw + 10) + '" height="38" rx="11" fill="none"/>' : '') +
      '<rect x="' + (nd.x - pw / 2) + '" y="' + (y - 14) + '" width="' + pw + '" height="28" rx="8" fill="' + (COL[nd.label] || '#ddd') + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + dash + '/>' +
      '<text x="' + nd.x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="500" fill="#2a2238">' + esc(nd.label) + '</text></g>';
  };
  roots.forEach(draw);

  const defs =
    '<defs><marker id="' + markerId + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
    '<path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>';
  return { markup: (defs + lines + wordsSvg + pills).replace(/var\(--line\)/g, lineColor === 'var(--line)' ? 'var(--line)' : lineColor), width: W, height: H, colW: cw };
}

/** Standalone SVG document (concrete colours, white background) for download. */
export function standaloneSvg(o) {
  const r = renderTree({ ...o, selected: [], interactive: false, marks: null, lineColor: '#5f5e5a' });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r.width + ' ' + r.height + '" width="' + r.width + '" height="' + r.height +
    '" font-family="system-ui, -apple-system, Segoe UI, sans-serif"><rect width="100%" height="100%" fill="#ffffff"/>' + r.markup + '</svg>'
  );
}
