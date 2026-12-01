# Syntax tree builder

A practice tool for linguistics students: type a sentence, tag the words, and build its constituency tree bottom-up with **binary branching**. Check your tree, or reveal every correct reading (including both readings of ambiguous sentences like *watch the giraffe with binoculars*).

**Live site:** https://7amo2a2020.github.io/syntax-tree-builder/

## Features

- Part-of-speech guessing (N, V, Det, Adj, Adv, P, Pro, Aux, Conj) with manual override
- Bottom-up builder: wrap one node or join two neighbours; three-way branching is impossible
- Silent subject ∅ (you) for commands, so the root is S instead of VP
- **Check my tree** highlights wrong constituents (red dashed), wrong labels (amber) and names a missing node
- **Show answer** runs a CKY chart parser and lists every parse; the pink arrow marks the PP attachment
- Export as bracket notation, LaTeX (qtree / forest), SVG or PNG; share link with sentence and tags
- Keyboard operable, light and dark mode, works from 360px wide

## Run locally

It is a static site with no build step:

```
npx http-server .
```

## Tests

```
npm test
```

Covers the acceptance sentences (parse counts), the tagger, binary-branching enforcement in the builder and the check feedback.

## Structure

| File | Purpose |
|---|---|
| `js/lexicon.js` | Word list, colours, tagger |
| `js/grammar.js` | Grammar rules, CKY parser, bracket / LaTeX output, tree comparison |
| `js/builder.js` | Builder state, undo |
| `js/render.js` | SVG layout and drawing |
| `js/ui.js` | DOM wiring |
