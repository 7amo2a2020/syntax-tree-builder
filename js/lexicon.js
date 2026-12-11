// Lexicon, category colours and the part-of-speech guesser.

/** Category colours: phrase labels are pale, lexical tags a deeper tint of the same hue. */
export const COL = {
  TP: '#C9C3F2', 'T′': '#DCD7F7', T: '#B3A9EA', S: '#C9C3F2', NP: '#F6C6D8', 'N′': '#E9C9A7', VP: '#FAD9A1', 'V′': '#F5E2BF', PP: '#BFE3B4', 'P′': '#D8EFD1',
  AP: '#FFD9CC', 'A′': '#FBE6DD', AdvP: '#D6D3CA', CP: '#E6E0A8', 'C′': '#EFEBC4', ConjP: '#D3E3F7', SC: '#D9EFD0',
  Det: '#E2B8F5', N: '#F2A9C6', V: '#F8C77A', P: '#A6D79A', A: '#F7A58F', Adv: '#BDBAAE', Deg: '#CDB79E',
  Aux: '#E9C46A', Conj: '#A9C8EE', C: '#D4CC7A',
};

/** Phrase labels offered as buttons in the builder, most common first. */
export const LABELS = ['TP', 'T′', 'NP', 'VP', 'AP', 'PP', 'AdvP', 'N′', 'V′', 'A′', 'P′', 'CP', 'C′', 'C', 'ConjP', 'SC'];
/** Keyboard shortcut for each label, same order. */
export const LABEL_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '[', ']', ';', "'"];

/** Part-of-speech tags offered in each word's dropdown. */
export const POSL = ['N', 'V', 'A', 'Adv', 'P', 'Det', 'Deg', 'T', 'Aux', 'Conj', 'C'];

/** Silent subject token used for commands. */
export const SILENT = '∅';
/** Null elements the analysis inserts (Syntax II): empty T, +Q / +Rel in C, traces. */
export const NULLS = new Set(['∅', '+Pst', '−Pst', '+Q', '+Rel', 't']);
export const MODALS = new Set(['will', 'would', 'can', 'could', 'should', 'must', 'may', 'might', 'shall', "'ll", "'d", 'wo', 'ca']);
export const DO = new Set(['do', 'does', 'did']);
/** Non-modal auxiliaries: verbs (V) that take a VP complement and raise to T. */
export const AUXV = new Set(['have', 'has', 'had', "'ve", 'be', 'is', 'are', 'was', 'were', 'am', 'been', 'being', "'s", "'re", "'m"]);

// ---------------------------------------------------------------- word lists

/** Degree words: modify adjectives and adverbs (very tall), never a whole VP. */
export const DEGREE = new Set(['very', 'too', 'so', 'quite', 'rather', 'extremely', 'pretty', 'fairly', 'incredibly', 'really']);
/** Verbs that take two objects (gave him a book). */
export const DITRANS = new Set(['give', 'gives', 'gave', 'given', 'giving', 'send', 'sends', 'sent', 'sending', 'show', 'shows', 'showed', 'shown', 'showing', 'tell', 'tells', 'told', 'telling', 'offer', 'offers', 'offered', 'bring', 'brings', 'brought', 'buy', 'buys', 'bought', 'teach', 'teaches', 'taught', 'lend', 'lends', 'lent', 'hand', 'hands', 'handed', 'pass', 'passed', 'sell', 'sells', 'sold', 'owe', 'owes', 'owed', 'promise', 'promised', 'ask', 'asked', 'pay', 'paid', 'throw', 'threw', 'cook', 'cooked', 'make', 'made', 'write', 'wrote', 'read', 'find', 'found']);
/** Verbs that need an object and a location (put the book on the table). */
export const PUT = new Set(['put', 'puts', 'putting', 'place', 'places', 'placed', 'placing', 'set', 'sets', 'setting', 'lay', 'lays', 'laid', 'stuck', 'hung', 'keep', 'kept', 'leave', 'leaves', 'left', 'store', 'stored']);
/** Verbs that take a clause (I think the dog left / I think that the dog left). */
export const CLAUSAL = new Set(['think', 'thinks', 'thought', 'know', 'knows', 'knew', 'known', 'say', 'says', 'said', 'believe', 'believes', 'believed', 'hope', 'hopes', 'hoped', 'guess', 'guessed', 'feel', 'feels', 'felt', 'claim', 'claims', 'claimed', 'suspect', 'suspected', 'realise', 'realised', 'realize', 'realized', 'suppose', 'supposed', 'doubt', 'doubted', 'wonder', 'wondered', 'notice', 'noticed', 'hear', 'heard', 'see', 'saw', 'forget', 'forgot', 'remember', 'remembered', 'admit', 'admitted', 'announce', 'announced', 'tell', 'told', 'mean', 'meant', 'decide', 'decided', 'expect', 'expected', 'imagine', 'imagined', 'insist', 'insisted', 'learn', 'learned', 'agree', 'agreed', 'promise', 'promised', 'show', 'showed', 'prove', 'proved', 'fear', 'feared', 'assume', 'assumed', 'understand', 'understood', 'explain', 'explained', 'report', 'reported']);
/** Wh-words that can introduce a relative clause with a subject gap (the man who left). */
/** Subordinating conjunctions that introduce adverbial clauses (when she arrived, because it rained). */
export const SUBORD = new Set(['because', 'although', 'though', 'while', 'when', 'if', 'unless', 'since', 'until', 'before', 'after', 'whereas', 'once']);
/** Verbs that take an object and an infinitive (want him to leave). */
export const OBJCTRL = new Set(['want', 'wants', 'wanted', 'ask', 'asks', 'asked', 'tell', 'tells', 'told', 'expect', 'expects', 'expected', 'allow', 'allows', 'allowed', 'persuade', 'persuaded', 'force', 'forced', 'need', 'needs', 'needed', 'like', 'likes', 'liked', 'advise', 'advised', 'encourage', 'encouraged', 'invite', 'invited', 'order', 'ordered', 'teach', 'taught', 'remind', 'reminded', 'warn', 'warned', 'help', 'helped']);
/** Predeterminers: all the students, both my sisters, half the cake. */
export const PREDET = new Set(['all', 'both', 'half', 'such', 'what', 'quite']);
/** Verbs that take a small clause: elected [him president], kept [the door open], consider [her smart]. */
export const SCVERBS = new Set(['elect', 'elects', 'elected', 'consider', 'considers', 'considered', 'keep', 'keeps', 'kept', 'find', 'finds', 'found', 'make', 'makes', 'made', 'call', 'calls', 'called', 'name', 'names', 'named', 'paint', 'paints', 'painted', 'appoint', 'appointed', 'declare', 'declared', 'leave', 'leaves', 'left', 'get', 'gets', 'got', 'like', 'likes', 'liked', 'want', 'wants', 'wanted', 'prefer', 'preferred', 'believe', 'believed', 'think', 'thought', 'judge', 'judged', 'crown', 'crowned', 'drive', 'drove', 'turn', 'turned', 'push', 'pushed', 'set', 'hold', 'held']);
/** Verbs with a bare infinitive after the object: let [me] [go], made [him] [cry], saw [her] [dance]. */
export const BAREINF = new Set(['let', 'lets', 'make', 'makes', 'made', 'help', 'helps', 'helped', 'have', 'has', 'had', 'see', 'sees', 'saw', 'watch', 'watched', 'hear', 'heard', 'feel', 'felt', 'notice', 'noticed']);
/** Nouns that can head a bare NP adverbial: every evening, last week, this morning. */
export const TEMPORAL = new Set(['day', 'days', 'week', 'weeks', 'month', 'months', 'year', 'years', 'morning', 'mornings', 'evening', 'evenings', 'night', 'nights', 'time', 'times', 'weekend', 'weekends', 'summer', 'winter', 'spring', 'autumn', 'today', 'tomorrow', 'yesterday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'afternoon', 'hour', 'hours', 'minute', 'minutes', 'moment', 'while']);
const WH = new Set(['who', 'which', 'whom', 'that', 'whose']);

const NAMES = 'jerry leslie tom bill sue andy chris rita john mary sam bill sue tom anna peter paul lisa kim alex ali ahmed sara sarah mohamed muhammad omar hana max emma noah liam olivia sophia james david michael chris jane bob alice fatima layla yusuf leo mia ben lucy jack kate susan robert linda maria hans anne lena felix chomsky';

// Regular verbs (base form); inflections are generated.
const VERBS = 'select click choose highlight underline circle translate summarize summarise paraphrase identify replace combine merge split drag drop insert delete remove type label tag mark copy paste draw build complete describe explain compare analyze analyse parse wrap unwrap group sort match rewrite list name define classify determine decide join enter press tap scroll swipe zoom search fill submit upload download share save print rotate resize edit update review revise practise practice repeat learn memorize memorise pronounce spell conjugate decline form create design test try check use apply follow add watch look love like kick visit follow push open sleep walk laugh arrive smile chase paint play help call work cook dance jump talk walk climb kiss miss hug want need start stop wait listen answer ask carry cry try study enjoy order clean close fill finish wash wish touch reach turn learn return travel jog move live hate dress share smell taste shout scream whisper borrow change check collect count cover decide deliver destroy enter explain fix happen hope hurry invite join kill knock land lick mark marry mention notice pick plan plant pull rain remember rescue roll rush save scratch search ski sneeze stay steal stare stuff surprise thank tie trust use visit warn water wave wonder yell agree allow annoy appear arrange attack attend avoid bake bark believe boil bounce brush burn chew clap cough crash cross drop dry escape fail fear film float fold greet grab guess hammer hand heat hunt jail kneel last lift load lock mend nod obey own paste pat pause perform phone pray prefer press print promise protect punch race reply report rob rub scrub shave sign ski slip smash snow sniff solve spell spill spray squeeze stamp step stir suggest test text tickle trap trip type unlock vanish wander watch weigh whistle wink wipe wrap yawn zip accept admire admit adopt advise afford bathe beg behave blink block bomb book bow box breathe bump calculate camp chop claim coach compare complain confess connect consider contain continue copy correct crawl cure cycle damage dare deceive delay depend describe desert deserve develop disagree disappear discover dislike divide doubt drag drown earn educate employ empty encourage end entertain examine excite excuse exercise exist expand expect explode fancy fax fetch fit flash flood flow flower fool force form frighten gather gaze glow glue grate grease grin grip groan guarantee guard guide hang harm hate haunt head heap hook hop hover hum identify ignore imagine impress improve include increase inform inject injure instruct intend interest interfere interrupt introduce invent irritate itch jam jog joke judge juggle kneel label lean level license lighten like list man manage march match matter measure melt memorise milk mine mix moan moor mourn mug multiply murder nail name nest note number obtain occur offend offer open overflow pack paddle park part pass pedal peel peep permit pinch place plant please plug point poke polish pop possess post pour practise precede preach pretend prevent prick produce program provide pump puncture punish queue question raise realise receive recognise record reduce reflect refuse regret reign reject rejoice relax release rely remain remind remove repair repeat replace request retire rhyme rinse risk rock rot ruin rule sack sail satisfy scare scold scorch scrape screw seal settle shelter shiver shock shop signal sin sip skip slap slow smoke snatch snore soothe sound spare spark sparkle spoil spot sprout squash squeak squeal stain start step stitch strap strengthen strip stroke suck suffer suit supply support suppose surround suspect suspend switch tame tap tease telephone tempt terrify thaw tick time tip tour tow trace trade train transport treat tremble trot trouble tug tumble twist undress unfasten unite unpack untidy vanish wail wait warm wash waste wave whip whirl wobble wreck wriggle x-ray yawn zoom';

// Irregular verb forms.
const IRREG = 'see sees saw seen seeing eat eats ate eaten eating read reads reading hit hits hitting feed feeds fed feeding find finds found finding take takes took taken taking make makes made making write writes wrote written writing hear hears heard hearing run runs ran running sing sings sang sung singing give gives gave given giving put puts putting think thinks thought thinking know knows knew known knowing say says said saying go goes went gone going come comes came coming get gets got gotten getting sit sits sat sitting stand stands stood standing leave leaves left leaving bite bites bit bitten biting buy buys bought buying drink drinks drank drunk drinking fly flies flew flown flying swim swims swam swum swimming drive drives drove driven driving ride rides rode ridden riding speak speaks spoke spoken speaking break breaks broke broken breaking choose chooses chose chosen choosing forget forgets forgot forgotten forgetting begin begins began begun beginning tell tells told telling bring brings brought bringing teach teaches taught teaching catch catches caught catching fight fights fought fighting send sends sent sending spend spends spent spending build builds built building lose loses lost losing win wins won winning meet meets met meeting keep keeps kept keeping sleep sleeps slept feel feels felt feeling lend lends lent sell sells sold selling throw throws threw thrown throwing grow grows grew grown growing draw draws drew drawn drawing wear wears wore worn wearing tear tears tore torn steal steals stole stolen stealing fall falls fell fallen falling hold holds held holding understand understands understood lie lies lay lain lying lay lays laid laying set sets setting shut shuts shutting cut cuts cutting let lets letting hurt hurts hurting cost costs pay pays paid paying mean means meant meaning hide hides hid hidden hiding shake shakes shook shaken shaking wake wakes woke woken waking blow blows blew blown blowing freeze freezes froze frozen dig digs dug digging hang hangs hung stick sticks stuck sticking shoot shoots shot shooting feed fed bleed bled lead leads led leading light lights lit sweep swept weep wept creep crept seek sought ring rang rung sink sank sunk drink drank shine shone become becomes became becoming forgive forgave forgiven rise rose risen arise arose';

const NOUNS = 'node tree branch phrase word answer exercise slide bicycle muffler crowbar diploma theorem rabbit corner crosswalk tablet sofa physics linguistics health office coin magazine gym partner candy cellar ice-cream parent oklahoma environment giraffe binoculars telescope dog cat man woman girl boy child bird house park garden book table tree hill hat car bike friend teacher student mouse horse cow fish apple ball door window city street river bridge room kitchen morning camera elephant zebra lion monkey zoo picture letter song sandwich soup rain mat chair box cup key duck doctor sister brother mother father baby milk cake net postman president professor homework mountain game school office shop store water coffee tea bread food lunch dinner breakfast pizza phone computer paper pen pencil bag bed floor wall roof garden flower grass sky sun moon star night day week year time week money word story idea question answer problem class lesson language linguist sentence student family people police army bus train plane boat ship road town village country world forest beach sea lake island field farm farmer king queen prince princess knight dragon castle cookie chocolate banana orange egg cheese meat rice salad juice wine beer bottle glass plate knife fork spoon nurse lawyer judge artist singer writer poet player team club party concert film movie music guitar piano drum dress shirt shoe coat jacket cat kitten puppy rabbit snake frog bear wolf fox tiger sheep pig chicken goat bee spider ant butterfly whale shark dolphin box gift present toy doll window desk board map clock watch picture photo letter email message news report museum library hospital church restaurant hotel airport station market bank cinema theatre office factory university college classroom neighbour neighbor uncle aunt cousin grandmother grandfather daughter son husband wife girlfriend boyfriend guest boss manager worker driver pilot soldier thief cook baker chef scientist engineer secretary officer captain detective guard waiter waitress customer audience crowd group couple kid kids milk honey sugar salt butter oil soap towel blanket pillow mirror lamp candle umbrella ticket passport card note gift jar basket bucket rope stone rock sand mud ice snow wind storm cloud fire smoke truth lie joke secret plan rule law game match goal point score page chapter poem novel article magazine newspaper painting statue song voice noise sound';

const PLURAL_IRREG = 'children men women mice people feet teeth geese sheep fish deer';

const ADJ = 'correct wrong right incorrect main whole next intelligent elegant important brilliant patient independent confident excellent different arrogant pleasant famous delicious fond certain apparent obvious curious glad full sick pink big small tall short old young red blue green happy sad quick slow fast little large tiny beautiful ugly new good bad hungry angry brown black white yellow long funny clever lazy nice kind rich poor hot cold warm cool dark bright clean dirty easy hard difficult simple strong weak heavy light loud quiet soft wet dry full empty fresh sweet sour bitter brave shy proud tired sleepy sick ill busy free famous strange smart stupid silly crazy gentle friendly polite rude honest wise lucky careful careless dangerous safe expensive cheap pretty handsome lovely wonderful terrible awful excellent great huge enormous fat thin round square deep shallow wide narrow high low early late important interesting boring exciting scary afraid alone alive dead ready sure true false real fine cute naughty noisy calm wild hairy fluffy golden wooden purple pink grey gray orange silver modern ancient whole same different other next last first second third favourite favorite';

const ADV = 'quickly slowly quietly happily carefully often always never very really loudly suddenly silently today tomorrow yesterday now soon later then here there not n\'t also too quite rather extremely almost already still yet again sometimes usually rarely seldom badly well hard fast early late together away home everywhere somewhere outside inside upstairs downstairs abroad recently finally probably certainly maybe perhaps nearly just only even ever tonight forever twice once gently kindly sadly angrily easily nicely politely proudly bravely eagerly fairly incredibly pretty';

const PREP = 'with in on at by from to of under over near behind through for about into onto across beside without above below between during after before since until against along around among towards toward inside outside past like upon within';

// ---------------------------------------------------------------- build LEX

export const LEX = {};
const addOne = (tag, w) => {
  const a = (LEX[w] = LEX[w] || []);
  if (!a.includes(tag)) a.push(tag);
};
const add = (tag, words) => words.split(/\s+/).filter(Boolean).forEach((w) => addOne(tag, w));

const isVowel = (c) => 'aeiou'.includes(c);
function inflectVerb(b) {
  const out = [b];
  // 3rd person singular
  if (/(s|sh|ch|x|z|o)$/.test(b)) out.push(b + 'es');
  else if (/[^aeiou]y$/.test(b)) out.push(b.slice(0, -1) + 'ies');
  else out.push(b + 's');
  // past and -ing
  let stem = b;
  if (/e$/.test(b)) {
    out.push(b + 'd');
    out.push(/(ee|ye|oe)$/.test(b) ? b + 'ing' : b.slice(0, -1) + 'ing');
    return out;
  }
  if (/[^aeiou]y$/.test(b)) {
    out.push(b.slice(0, -1) + 'ied', b + 'ing');
    return out;
  }
  // double the final consonant of short CVC verbs (stop -> stopped)
  const n = b.length;
  if (n <= 4 && n >= 3 && !isVowel(b[n - 1]) && isVowel(b[n - 2]) && !isVowel(b[n - 3]) && !/[wxy]$/.test(b)) stem = b + b[n - 1];
  out.push(stem + 'ed', stem + 'ing');
  return out;
}
function pluralNoun(n) {
  if (/(s|sh|ch|x|z)$/.test(n)) return n + 'es';
  if (/[^aeiou]y$/.test(n)) return n.slice(0, -1) + 'ies';
  if (/(knife|wife|life)$/.test(n)) return n.slice(0, -2) + 'ves';
  return n + 's';
}

// Order matters: the first tag added is the default where context does not decide.
add('Det', 'the a an this that these those my your his its our their some every each no her any all both many few several much more most another either neither what which whose');
add('Pro', 'i you he she it we they him them me us her myself yourself himself herself itself ourselves themselves everyone everybody someone somebody something nothing nobody anything anyone');
add('P', PREP);
add('Aux', 'will would can could should must may might shall do does did is are was were am be been being has have had \'s \'re \'m \'ve \'ll \'d');
add('Conj', 'and or but nor');
add('Det', 'such');
add('N', 'stranger strangers');
add('Det', 'one two three four five six seven eight nine ten eleven twelve twenty hundred thousand half');
add('C', 'because although though while when if unless since until before after whereas once');
add('Adv', 'where when why how');
add('C', 'that whether if who whom which');
add('Poss', '\'s \'');
add('Adj', ADJ);
// comparatives and superlatives: tall -> taller, tallest; big -> bigger; happy -> happier
ADJ.split(/\s+/).filter(Boolean).forEach((a) => {
  if (a.length > 7 || /(ful|ous|ing|ed|ive)$/.test(a)) return;
  let stem = a;
  if (/e$/.test(a)) stem = a.slice(0, -1);
  else if (/[^aeiou]y$/.test(a)) stem = a.slice(0, -1) + 'i';
  else if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(a)) stem = a + a[a.length - 1];
  addOne('Adj', stem + 'er');
  addOne('Adj', stem + 'est');
});
add('Adj', 'better best worse worst more less fun able sorry glad asleep awake');
add('Adv', ADV);
add('Adv', 'so');
add('P', 'than up down off out');
add('Adv', 'up down off out away back please');
add('Pro', 'this that these those mine yours hers ours theirs');
add('N', 'english arabic german french spanish italian chinese japanese russian turkish evening morning night meeting building wedding painting feeling beginning ending ceiling king ring string thing nothing something everything anything spring');
VERBS.split(/\s+/).filter(Boolean).forEach((v) => inflectVerb(v).forEach((f) => addOne('V', f)));
add('V', IRREG);
add('V', 'do does did done doing have has had having');
add('N', NAMES);
NOUNS.split(/\s+/).filter(Boolean).forEach((n) => { addOne('N', n); addOne('N', pluralNoun(n)); });
add('N', PLURAL_IRREG);
// Words that are nouns in this list but also verbs or adjectives elsewhere keep both.
add('N', 'watch look saw duck paint run walk play love dance drink kick push visit smile laugh help call work dream cook rain fish hope plan need answer order check',);
add('N', 'today tomorrow yesterday');
add('Adj', 'left right much many few little');

const NAME_SET = new Set(NAMES.split(/\s+/));
export const isName = (w) => NAME_SET.has(w.toLowerCase());

/** Possible tags for a word, default first. Unknown words are guessed from their form. */
export function tagsFor(word) {
  const lw = word.toLowerCase();
  if (/'s$|s'$/.test(lw) && lw.length > 2) return ['N'];   // Mary's, the child's, the students'
  if (LEX[lw]) return LEX[lw];
  // inflected forms of known words
  const stems = [];
  // try the shortest change first: nodes → node (not nod), boxes → box, flies → fly
  if (/s$/.test(lw)) stems.push(lw.slice(0, -1));
  if (/(s|sh|ch|x|z|o)es$/.test(lw)) stems.push(lw.slice(0, -2));   // boxes → box, goes → go; nodes ≠ nod
  if (/ies$/.test(lw)) stems.push(lw.slice(0, -3) + 'y');
  for (const s of stems) if (LEX[s] && (LEX[s].includes('N') || LEX[s].includes('V'))) return LEX[s].filter((t) => t === 'N' || t === 'V');
  if (/(ed|ing|en)$/.test(lw)) {
    const base = lw.replace(/(ed|ing|en)$/, '');
    if (LEX[base] || LEX[base + 'e'] || /(ed|ing)$/.test(lw)) return ['V'];
  }
  if (/ly$/.test(lw)) return ['Adv'];
  if (/(ful|ous|ive|able|ible|al|ish|less|ic|y)$/.test(lw) && lw.length > 4) return ['Adj', 'N'];
  return ['N'];
}

const known = (w) => !!LEX[w.toLowerCase()];

/** Guess one tag per word, using context rules for words with several tags. */
function guessRaw(words) {
  const tags = [];
  const lw = words.map((w) => w.toLowerCase());
  const opts = words.map(tagsFor);
  const hasV = () => tags.includes('V');
  words.forEach((w, i) => {
    const o = opts[i];
    const next = opts[i + 1] || [];
    const prev = tags[i - 1];
    let t = o[0];
    const word = lw[i];

    const NOM = ['i', 'you', 'he', 'she', 'it', 'we', 'they', 'there'];
    const NUM = /^\d+$/.test(word) || ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'twenty', 'hundred', 'thousand'].includes(word);
    if (NUM) {
      // two dogs -> Det ; at nine -> N
      t = next.includes('N') || next.includes('Adj') ? 'Det' : 'N';
    } else if (word === 'please' && (i === 0 || i === words.length - 1)) {
      t = 'Adv';
    } else if ((word === 'what' || word === 'who' || word === 'whom') && i === 0) {
      // wh-question: What did you see? Who saw the dog?
      t = 'Pro';
    } else if (['where', 'when', 'why', 'how'].includes(word) && (next.includes('Aux') || i === 0 && next.includes('V'))) {
      t = 'Adv';
    } else if (o.includes('C') && o.includes('P') && word !== 'that') {
      // before/after/since/until: C when a clause follows (before she left), P before a noun phrase
      t = NOM.includes(lw[i + 1] || '') ? 'C' : 'P';
    } else if (word === 'there' && next.includes('Aux') && (i === 0 || tags[i - 1] === 'Conj')) {
      // existential there is the subject: [S [NP [Pro there]] [VP is …]]
      t = 'Pro';
    } else if (word === 'to') {
      // "to leave" is the infinitive marker, "to the park" a preposition
      t = next.includes('V') && !next.includes('Det') && !next.includes('Pro') && !isName(lw[i + 1] || '') && !(next[0] === 'N' && !next.includes('V')) ? 'Aux' : 'P';
    } else if (word === "'s") {
      // she's happy -> is ; john's dog -> possessive
      t = prev === 'Pro' ? 'Aux' : 'Poss';
    } else if (word === 'that') {
      // that dog -> Det ; I think that the dog left / the book that I read -> C
      const nx = lw[i + 1] || '';
      t = (next[0] === 'N' && !isName(nx)) || next[0] === 'Adj' ? 'Det' : 'C';
    } else if (word === 'which' || word === 'what' || word === 'whose') {
      t = prev === 'N' || prev === 'Pro' ? 'C' : 'Det';
      if (word === 'what') t = next.includes('N') || next.includes('Adj') ? 'Det' : 'Pro';
    } else if (o.length > 1) {
      if (o.includes('Det') && o.includes('Pro')) {
        t = (next.includes('N') || next.includes('Adj')) && !next.includes('V') ? 'Det' : (next[0] === 'N' || next[0] === 'Adj') ? 'Det' : 'Pro';
      } else if (o.includes('V') && o.includes('N')) {
        if (prev === 'Aux' || prev === 'Pro') t = 'V';
        else if (prev === 'Conj') t = tags[i - 2] === 'V' ? 'V' : tags[i - 2] === 'N' && hasV() ? 'N' : 'V';
        else if (prev === 'Det' || prev === 'Adj' || prev === 'Poss' || prev === 'P') t = 'N';
        else if (hasV()) t = 'N';
        else if (i === 0 && words.length > 1) t = 'V';
        else t = prev === undefined && words.length === 1 ? 'N' : 'V';
      } else if (o.includes('Adj') && o.includes('Adv')) {
        // fast, hard, early, late, pretty: Adv after a verb, Adj before a noun
        t = next.includes('N') || next.includes('Adj') ? 'Adj' : prev === 'V' || prev === 'Adv' || (prev === 'N' && hasV()) ? 'Adv' : o[0];
        if (word === 'pretty' && (next.includes('Adj') || next.includes('Adv'))) t = 'Adv';
      } else if (o.includes('Det') && o.includes('Adj')) {
        // too much / very many / so few: quantity adjective after a degree word, otherwise a determiner
        t = DEGREE.has(lw[i - 1] || '') ? 'Adj' : 'Det';
      } else if (o.includes('Adj') && o.includes('N')) {
        t = next.includes('N') && !next.includes('V') ? 'Adj' : prev === 'Det' || prev === 'Adj' ? 'N' : o[0];
      } else if (o.includes('Adj') && o.includes('V')) {
        // left: "the left door" Adj, "he left" V
        t = prev === 'Det' ? 'Adj' : 'V';
      } else if (o.includes('Adv') && o.includes('N')) {
        // today, tomorrow: Adv at the end of a clause
        t = prev === 'Det' || prev === 'P' || prev === 'Poss' ? 'N' : 'Adv';
      } else if (o.includes('Aux') && o.includes('Poss')) {
        t = prev === 'Pro' ? 'Aux' : 'Poss';
      } else if (o.includes('Adv') && o.includes('P')) {
        t = next.includes('Det') || next.includes('N') || next.includes('Pro') ? 'P' : 'Adv';
      } else if (o.includes('P') && o.includes('V')) {
        // like: "I like tea" V ; "like a bird" P
        t = prev === 'Pro' || prev === 'N' || prev === 'Aux' || prev === 'Adv' ? 'V' : 'P';
      }
    } else if (!known(word) && t === 'N' && (prev === 'Pro' || prev === 'Aux' || (prev === 'Adv' && ['Pro', 'N'].includes(tags[i - 2]))) && !/(ed|ing)$/.test(word)) {
      // unknown word right after a subject pronoun or an auxiliary is most likely a verb
      t = 'V';
    }
    tags.push(t);
  });
  // A clause needs a verb: if none was found, make the first unknown noun after a subject a verb.
  if (!tags.includes('V') && !tags.includes('Aux') && words.length > 1) {
    for (let i = 1; i < words.length; i++) {
      if (tags[i] === 'N' && !known(lw[i]) && (tags[i - 1] === 'N' || tags[i - 1] === 'Pro') && !/'s$|s'$/.test(lw[i - 1])) {
        tags[i] = 'V';
        break;
      }
    }
  }
  return tags;
}

const CLITIC_S = new Set(['he', 'she', 'it', 'that', 'there', 'what', 'who', 'where', 'here', 'how', 'let']);
const POSS_PRON = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their', 'whose']);
const BE = new Set(['is', 'are', 'was', 'were', 'am', 'be', 'been', 'being', "'s", "'re", "'m"]);
const WH_WORDS = new Set(['what', 'who', 'whom', 'which', 'whose', 'where', 'when', 'why', 'how']);
const DEG_WORDS = new Set([...DEGREE, 'almost', 'more', 'less', 'most', 'least', 'not', "n't", 'how']);

/** Map one internal tag to the course's tag set (Syntax I): pronouns and possessives → N, Adj → A. */
const INTRANS_P = new Set(['near', 'away', 'down', 'up', 'out', 'off', 'inside', 'outside', 'around', 'back', 'over', 'behind', 'below', 'above', 'along']);
function toCourseTag(t, w) {
  if (t === 'Pro' || t === 'Poss') return 'N';
  if (t === 'Adv' && INTRANS_P.has(w)) return 'P';          // (he got) [PP down] — Table 5.8
  if (t === 'Adj') return 'A';
  if (t === 'Det' && POSS_PRON.has(w)) return 'N';
  return t;
}

/** The course tags a word can take, default first. */
export function courseOptions(word) {
  const lw = word.toLowerCase();
  const o = tagsFor(word).map((t) => toCourseTag(t, lw));
  if (DEG_WORDS.has(lw)) o.push('Deg', 'Adv');
  if (BE.has(lw) || AUXV.has(lw)) o.push('V');
  if (MODALS.has(lw)) return ['T'];
  if (DO.has(lw)) o.push('T', 'V');
  return [...new Set(o.map((t) => (t === 'Aux' ? (lw === 'to' ? 'Aux' : AUXV.has(lw) ? 'V' : DO.has(lw) ? 'T' : 'T') : t)))];
}

/** Guess course tags: run the context rules, then apply the course conventions. */
export function guess(words) {
  const raw = guessRaw(words);
  const lw = words.map((w) => w.toLowerCase());
  const tags = raw.map((t, i) => toCourseTag(t, lw[i]));
  const modifiable = (i) => tags[i] === 'A' || tags[i] === 'Adv' || tags[i] === 'P';
  // right after a determiner a verb cannot follow: the [A correct] answer, the [N run]
  tags.forEach((t, i) => {
    if (t === 'V' && (tags[i - 1] === 'Det' || tags[i - 1] === 'A')) tags[i] = tags[i + 1] === 'N' || tags[i + 1] === 'A' ? 'A' : 'N';
  });
  // an unknown word after a degree word is an adjective: very [A intelligent]
  tags.forEach((t, i) => {
    if (i > 0 && DEG_WORDS.has(lw[i - 1]) && !['not', "n't", 'how', 'more', 'most'].includes(lw[i - 1]) && t === 'N' && !LEX[lw[i]]) tags[i] = 'A';
  });
  tags.forEach((t, i) => {
    // degree words specify A, Adv or P: [AP very tall], [AdvP very quickly], [PP almost in]
    if ((t === 'Adv' || t === 'Det') && DEG_WORDS.has(lw[i]) && lw[i] !== 'not' && lw[i] !== "n't" && modifiable(i + 1)) tags[i] = 'Deg';
  });
  // a capitalised unknown word inside the sentence is a name: Jerry, Leslie
  tags.forEach((t, i) => { if (i > 0 && /^[A-Z]/.test(words[i]) && !LEX[lw[i]]) tags[i] = 'N'; });
  // Syntax II: modals sit in T; do is T when it supports another verb or is fronted (do-support);
  // have / be are verbs, also as auxiliaries ([VP [V have] [VP finished …]]); only infinitival "to" stays Aux.
  tags.forEach((t, i) => {
    const w = lw[i];
    if (MODALS.has(w)) { tags[i] = 'T'; return; }
    if (DO.has(w)) {
      let j = i + 1;
      while (lw[j] === 'not' || lw[j] === "n't") j++;
      const next = tags[j];
      // fronted (Did you…? / What did you…?) or supporting a verb (did not leave) → T; otherwise the main verb (did her homework)
      const fronted = i === 0 || (WH_WORDS.has(lw[0]) && i <= 2 && tags.slice(1, i).every((x) => x === 'N' || x === 'A'));
      tags[i] = next === 'V' || next === 'Adv' || j > i + 0 && (lw[i + 1] === 'not' || lw[i + 1] === "n't") || (fronted && ['N', 'Det', 'A'].includes(next)) ? 'T' : 'V';
      return;
    }
    if (t === 'Aux' && w !== 'to') tags[i] = 'V';
  });
  // "not" before an adjective: [AP [Deg not] [A happy]]
  tags.forEach((t, i) => { if ((lw[i] === 'not' || lw[i] === "n't") && tags[i + 1] === 'A') tags[i] = 'Deg'; });
  return tags;
}

/** Split a sentence into words, dropping punctuation and separating clitics ('s, n't). */
export function tokenize(sentence) {
  const out = [];
  sentence
    .replace(/[’‘`]/g, "'")
    .trim()
    .replace(/[.,!?;:"“”()[\]{}]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .forEach((w) => {
      const lw = w.toLowerCase();
      if (lw === "can't" || lw === 'cannot') out.push(w.slice(0, 2) + 'n', "n't");
      else if (lw === "won't") out.push(w[0] + 'ill', "n't");
      else if (lw === "shan't") out.push(w.slice(0, 3) + 'll', "n't");
      else if (/n't$/.test(lw)) out.push(w.slice(0, -3), "n't");
      else if (/'(re|m|ve|ll|d)$/.test(lw) || (/'s$/.test(lw) && CLITIC_S.has(lw.slice(0, -2)))) {
        // she's = she is ; it's, that's, there's … ; John's stays one word (a possessive N)
        const k = lw.lastIndexOf("'");
        out.push(w.slice(0, k), w.slice(k));
      }
      else out.push(w);
    });
  return out.filter(Boolean);
}

/** How a word is shown on screen. */
export const display = (w) => (w === SILENT ? '∅ (you)' : w);
export const isNull = (w) => NULLS.has(w);

export const isWh = (w) => WH.has(String(w).toLowerCase());
