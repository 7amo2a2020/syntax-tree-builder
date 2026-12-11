// Practice sentence bank, by level. Every sentence is checked by test/practice.test.js.

export const LEVELS = [
  {
    id: 'syntax2',
    name: 'Syntax II',
    blurb: 'TP and T, CP, questions (Move), relative clauses',
    sentences: [
      'The student will read the book', 'the hikers found the shortcut', 'The fans hope that the team won',
      'The policeman watches the boy with the binoculars', 'Should those guys leave', 'Which languages can Jerry speak',
      'What will they talk about', 'the friend who Leslie visited', 'some people who live in Arizona',
      'Should the students have finished the project', 'Have the students finished the project',
      'The student of linguistics knows that the student of physics with the tattoo will read a paper in the garden',
      'Did you see the dog', 'Who saw the dog', 'I think that the dog left', 'the book that I read was good',
    ],
  },
  {
    id: 'slides',
    name: 'Syntax I',
    blurb: 'Phrases and X′: examples from the Syntax I slides',
    sentences: [
      'the student read the book', 'a map of Oklahoma', 'always protect the environment', 'quite fond of wine', 'almost in the house',
      'never overeat', 'maps of Oklahoma', "the child's bicycle", "Mary's house", 'the children will stop at the corner',
      'the student of linguistics with the pink tablet', 'the rabbit vanished', 'the professor proved the theorem',
      'the man became very angry', 'the dog dashed to the door', 'we handed the man a map', 'she gave a diploma to the student',
      'we bought a hat for Andy', 'Chris put the muffler on the car', 'I talked to a doctor about Sue',
    ],
  },
  {
    id: 'easy',
    name: 'Easy',
    blurb: 'Det, N, V, A, simple NPs and PPs',
    sentences: [
      'the dog barked', 'the cat chased the mouse', 'she read a book', 'John loves Mary', 'birds fly',
      'the tall girl smiled', 'the old man slept', 'the children played in the park', 'Sam drank the milk',
      'the cat sat on the mat', 'a big black dog bit the postman', 'he looked at the picture',
    ],
  },
  {
    id: 'medium',
    name: 'Medium',
    blurb: 'Specifiers, complements vs adjuncts, auxiliaries',
    sentences: [
      'the dog in the garden is sleeping', 'she quickly read the old book', 'the very intelligent girl left',
      'she gave him a book', 'they did not leave', 'my sister is a doctor', 'she was very happy',
      'the cat and the dog will chase the ball', 'she is fond of chocolate', 'he ran very quickly',
      'the man put the book on the table', 'Rita drank too much alcohol',
    ],
  },
  {
    id: 'hard',
    name: 'Hard',
    blurb: 'Ambiguity, recursion, clauses, possessives',
    sentences: [
      'watch the giraffe with binoculars', 'I saw the man with the telescope', 'the tall girl saw a bird with a telescope',
      'I think that the dog left', 'the book that I read was good', 'the man who left was angry', "John's dog barked",
      'the student of physics with the red hat smiled', 'the boy kicked the ball into the net', 'he sang and she danced',
      'we opened the door for Andy with a crowbar', 'the mouse in the box on the table squeaked',
    ],
  },
];

/** Points for a correct tree: fewer hints, more points. */
export const pointsFor = (hints) => Math.max(2, 10 - hints * 3);
