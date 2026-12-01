// Bottom-up, binary-only tree builder state: a forest of roots ordered left to right.

export class Builder {
  /** @param {{text:string,pos:string}[]} tokens */
  constructor(tokens) {
    this.tokens = tokens;
    this.reset();
  }

  reset() {
    this.uid = 0;
    this.forest = this.tokens.map((t, i) => ({ id: this.uid++, label: t.pos || '?', kids: [], word: t.text, col: i }));
    this.selected = [];
    this.hist = [];
  }

  /** Selected root nodes, in left-to-right order. */
  selection() {
    return this.forest.filter((n) => this.selected.includes(n.id));
  }

  /** Select or deselect a root. Selecting a third drops the oldest. */
  toggle(id) {
    if (!this.forest.some((n) => n.id === id)) return;
    const k = this.selected.indexOf(id);
    if (k >= 0) this.selected.splice(k, 1);
    else {
      this.selected.push(id);
      if (this.selected.length > 2) this.selected.shift();
    }
  }

  /**
   * Wrap one selected node, or join two adjacent selected nodes, under a new parent.
   * @returns {{ok:true,node:object}|{ok:false,error:string}}
   */
  apply(label) {
    const sel = this.selection();
    if (!sel.length) return { ok: false, error: 'Click one or two nodes first.' };
    if (sel.length > 2) return { ok: false, error: 'Binary branching: a node can have at most two children.' };
    const ix = sel.map((n) => this.forest.indexOf(n)).sort((a, b) => a - b);
    if (ix.length === 2 && ix[1] - ix[0] !== 1) {
      return { ok: false, error: 'Those two are not neighbours. Binary branching joins two adjacent nodes.' };
    }
    this.hist.push(JSON.stringify({ f: this.forest, u: this.uid }));
    const kids = ix.map((i) => this.forest[i]);
    const node = { id: this.uid++, label, kids };
    this.forest.splice(ix[0], kids.length, node);
    this.selected = [];
    return { ok: true, node };
  }

  /** @returns {boolean} false if there was nothing to undo */
  undo() {
    if (!this.hist.length) return false;
    const s = JSON.parse(this.hist.pop());
    this.forest = s.f;
    this.uid = s.u;
    this.selected = [];
    return true;
  }
}
