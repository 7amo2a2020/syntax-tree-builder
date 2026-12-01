// Practice sentence bank, by level. Every sentence is checked by test/practice.test.js.

export const LEVELS = [
  {
    id: 'easy',
    name: 'Easy',
    blurb: 'Det, N, V, simple NPs and PPs',
    sentences: [
      'the dog barked', 'the cat chased the mouse', 'she read a book', 'john loves mary', 'birds fly',
      'the tall girl smiled', 'the old man slept', 'the children played in the park', 'sam drank the milk',
      'the cat sat on the mat', 'a big black dog bit the postman', 'he looked at the picture',
    ],
  },
  {
    id: 'medium',
    name: 'Medium',
    blurb: 'Auxiliaries, adverbs, AdjP, coordination, ditransitives',
    sentences: [
      'the dog in the garden is sleeping', 'she quickly read the old book', 'the very tall man left',
      'she gave him a book', 'they did not leave', 'my sister is a doctor', 'she was very happy',
      'the cat and the dog will chase the ball', 'she wants to leave', 'he ran very quickly',
      'the man put the book on the table', 'we can see the mountains',
    ],
  },
  {
    id: 'hard',
    name: 'Hard',
    blurb: 'Ambiguity, embedded and relative clauses, possessives',
    sentences: [
      'watch the giraffe with binoculars', 'i saw the man with the telescope', 'the tall girl saw a bird with a telescope',
      'i think that the dog left', 'the book that i read was good', 'the man who left was angry', "john's dog barked",
      'mary said that john left', 'the boy kicked the ball into the net', 'he sang and she danced',
      'the professor wrote a long letter to the president', 'the teacher gave the students homework',
    ],
  },
];

/** Points for a correct tree: fewer hints, more points. */
export const pointsFor = (hints) => Math.max(2, 10 - hints * 3);
