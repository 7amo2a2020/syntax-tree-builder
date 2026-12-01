# Syntax tree builder

A practice tool for linguistics students: type a sentence, tag the words, and build its constituency tree bottom-up with **binary branching**. Check your tree, or reveal every correct reading (including both readings of ambiguous sentences like *watch the giraffe with binoculars*).

**Live site:** https://7amo2a2020.github.io/syntax-tree-builder/

## Features

- **Free build** for any sentence (10 words max) and **Practice** mode with Easy / Medium / Hard sentences, points and a streak
- Part-of-speech guessing (N, V, Det, Adj, Adv, P, Pro, Aux, Conj, C, Poss) with a large generated lexicon and manual override
- Bottom-up builder: wrap one node or join two neighbours; three-way branching is impossible
- **Hint** shows the next correct step, or which node to undo
- **Check my tree** highlights wrong constituents (red dashed), wrong labels (amber) and names a missing node
- **Show answer** runs a CKY chart parser and lists every reading; the pink arrow marks the PP attachment
- Grammar follows introductory textbook conventions (Carnie, Tallerman, Radford): NPs with adjectives, degree words, predeterminers, numerals and possessives; PPs; auxiliaries, negation, passives and infinitival *to*; ditransitives, *put*, object control and bare infinitives (V′); small clauses (SC); *that*-clauses, relative and reduced relative clauses, adverbial clauses; yes/no, wh- and embedded questions (C′, CP); coordination; comparatives; commands with a silent subject
- You tag the words yourself: **Check tags** marks each word right or wrong without giving the answer away, **Show tags** reveals them, or tick "Fill in tags for me"
- The answer key re-tags ambiguous or unknown words automatically when the first guess gives no analysis
- Sentences up to 20 words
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

113 tests: parse counts and exact trees for 90+ sentences, the tagger and tokenizer, binary-branching enforcement, check feedback, hints, and that every practice sentence has an analysis.

## Structure

| File | Purpose |
|---|---|
| `js/lexicon.js` | Word list, colours, tagger |
| `js/grammar.js` | Grammar rules, CKY parser, bracket / LaTeX output, tree comparison |
| `js/builder.js` | Builder state, undo |
| `js/render.js` | SVG layout and drawing |
| `js/practice.js` | Practice sentence bank |
| `js/ui.js` | DOM wiring |
