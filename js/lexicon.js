// Lexicon, category colours and the part-of-speech guesser.

/** Category colours: phrase labels are pale, lexical tags a deeper tint of the same hue. */
export const COL = {
  S: '#C9C3F2', NP: '#F6C6D8', 'N′': '#E9C9A7', VP: '#FAD9A1', PP: '#BFE3B4',
  AdjP: '#FFD9CC', AdvP: '#D6D3CA', ConjP: '#D3E3F7',
  Det: '#E2B8F5', N: '#F2A9C6', V: '#F8C77A', P: '#A6D79A', Adj: '#F7A58F',
  Adv: '#BDBAAE', Pro: '#F7A0C0', Aux: '#E9C46A', Conj: '#A9C8EE',
};

/** Phrase labels offered as buttons in the builder. */
export const LABELS = ['S', 'NP', 'VP', 'PP', 'N′', 'AdjP', 'AdvP', 'ConjP'];

/** Part-of-speech tags offered in each word's dropdown. */
export const POSL = ['N', 'V', 'Det', 'Adj', 'Adv', 'P', 'Pro', 'Aux', 'Conj'];

/** Silent subject token used for commands. */
export const SILENT = '∅';

export const LEX = {};
const add = (tag, words) => words.split(' ').forEach((w) => (LEX[w] = LEX[w] || []).push(tag));

add('Det', 'the a an this that these those my your his our their some every each no her');
add('Pro', 'i you he she it we they him them me us her');
add('P', 'with in on at by from to of under over near behind through for about into onto across beside without above below between');
add('Adj', 'big small tall short old young red blue green happy sad quick slow fast little large tiny beautiful ugly new good bad hungry angry brown black white yellow long funny clever lazy');
add('Adv', 'quickly slowly quietly happily carefully often always never very really loudly suddenly silently today');
add('V', 'watch see saw look read eat ate chase chased chases love loves like likes hit hits kick kicked feed find found take took make made write wrote paint painted visit visited follow followed hear heard push pushed open opened watched sees eats reads watches sleep sleeps slept run runs ran walk walked sing sang laugh laughed arrive arrived smile smiled');
add('N', 'giraffe giraffes binoculars telescope dog cat man woman girl boy child children bird house park garden book table tree hill hat car bike friend teacher student mouse horse cow fish apple ball door window city street river bridge room kitchen morning camera elephant zebra lion monkey zoo picture letter song sandwich soup rain mat chair box cup key watch look saw duck paint run walk');
add('Aux', 'will would can could should must may might shall do does did is are was were am be been has have had');
add('Conj', 'and or but');

/** Possible tags for a word, default first. Unknown words are guessed from their suffix. */
export function tagsFor(word) {
  const lw = word.toLowerCase();
  if (LEX[lw]) return LEX[lw];
  if (/ly$/.test(lw)) return ['Adv'];
  if (/(ed|ing)$/.test(lw)) return ['V'];
  return ['N'];
}

/** Guess one tag per word, using the context rules for words with several tags. */
export function guess(words) {
  const tags = [];
  words.forEach((w, i) => {
    const opts = tagsFor(w);
    let t = opts[0];
    if (opts.length > 1) {
      if (opts.includes('Det') && opts.includes('Pro')) {
        const next = LEX[(words[i + 1] || '').toLowerCase()];
        t = next && (next[0] === 'N' || next[0] === 'Adj') ? 'Det' : 'Pro';
      } else if (opts.includes('V') && opts.includes('N')) {
        const prev = tags[i - 1];
        t = prev === 'Det' || prev === 'Adj' || tags.includes('V') ? 'N' : 'V';
      }
    }
    tags.push(t);
  });
  return tags;
}

/** Split a sentence into words, dropping punctuation. */
export function tokenize(sentence) {
  return sentence.trim().replace(/[.,!?;:"“”]+/g, ' ').split(/\s+/).filter(Boolean);
}

/** How a word is shown on screen. */
export const display = (w) => (w === SILENT ? '∅ (you)' : w);
