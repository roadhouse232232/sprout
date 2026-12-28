import type { Question } from '../lessons/schema.ts';

const base = { explanation: 'This is why the answer is right.', retired: false };
const phrase = 'Understanding customers matters because expectations influence comparisons throughout every conversation';
const words = (count: number) => phrase.split(' ').slice(0, count).join(' ');

/** One of each new question type with ordinary text, then with the most text allowed. */
export const questionSamples: Question[] = [
  {
    ...base,
    id: 'sample-order',
    type: 'order',
    prompt: 'Put these space events in order, earliest first.',
    items: [
      { id: 'a', text: 'Sputnik 1 reaches orbit' },
      { id: 'b', text: 'First person in space' },
      { id: 'c', text: 'First Moon landing' },
      { id: 'd', text: 'First space station' },
    ],
  },
  {
    ...base,
    id: 'sample-match',
    type: 'match',
    prompt: 'Match each planet to its description.',
    pairs: [
      { id: 'a', left: 'Mercury', right: 'Closest to the Sun' },
      { id: 'b', left: 'Jupiter', right: 'Largest planet' },
      { id: 'c', left: 'Venus', right: 'Hottest surface' },
    ],
  },
  {
    ...base,
    id: 'longest-order',
    type: 'order',
    prompt: words(10),
    items: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, text: `${id.toUpperCase()} ${words(9)}` })),
  },
  {
    ...base,
    id: 'longest-match',
    type: 'match',
    prompt: words(10),
    pairs: ['a', 'b', 'c', 'd'].map((id) => ({ id, left: `${id.toUpperCase()} ${words(7)}`, right: `${id.toUpperCase()} ${words(9)}` })),
  },
];
