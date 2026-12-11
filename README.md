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
- Trees follow the course slides *Syntax I* (O'Grady et al. 2017, *Contemporary Linguistics*, ch. 5): X′-schema with specifiers, complements and adjuncts, X′ left out when there is no specifier or complement, names and pronouns as N, possessives as NPs in Spec of NP, Deg as the specifier of A and P; every slide example is a test
- Follows the *Syntax II* slides too: sentences are TP headed by T (a modal, do, or an empty +Pst / −Pst that the tool inserts), embedded clauses are CPs, polar and wh-questions show Move (+Q in C, inversion, traces t, wh-movement to Spec-CP), relative clauses have +Rel and a trace, have/be are verbs with VP complements; every Syntax II slide tree is a test
- D-structure button: the tree before Move for questions and relative clauses
- Beyond the slides: infinitival to, adverbial clauses, small clauses, coordination and commands with a silent subject
- Course notes panel: word categories, constituency tests, X′-schema, specifiers and complement tables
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

303 tests: every Syntax I and II slide tree exactly, parse counts and exact trees for 90+ sentences, the tagger and tokenizer, binary-branching enforcement, check feedback, hints, and that every practice sentence has an analysis.

## Structure

| File | Purpose |
|---|---|
| `js/lexicon.js` | Word list, colours, tagger |
| `js/grammar.js` | Grammar rules, CKY parser, bracket / LaTeX output, tree comparison |
| `js/builder.js` | Builder state, undo |
| `js/render.js` | SVG layout and drawing |
| `js/practice.js` | Practice sentence bank |
| `js/ui.js` | DOM wiring |
