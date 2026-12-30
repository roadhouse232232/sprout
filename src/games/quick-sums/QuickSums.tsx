import { useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { useFastTap } from '../useFastTap';
import { check, generate, MAX_LEVEL, type QuickSum } from './puzzle';
import './quick-sums.css';

function Play({ puzzle, right, onAnswer }: PlayProps<QuickSum, number>) {
  const [typed, setTyped] = useState('');
  const fastTap = useFastTap();

  function type(digit: string) {
    if (right !== undefined) return;
    const next = typed === '0' ? digit : typed + digit;
    setTyped(next);
    // It checks itself once the answer is long enough, so there is no extra tap.
    if (next.length >= String(puzzle.answer).length) onAnswer(Number(next));
  }
  const erase = () => right === undefined && setTyped(typed.slice(0, -1));

  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right === undefined ? 'Type the answer' : <Mark right={right}>{right ? 'Right' : `It’s ${puzzle.answer}`}</Mark>}
      </div>
      <p className="sum">
        <span className="sum-text">{puzzle.text} =</span>{' '}
        <span className="sum-answer" aria-label={typed || 'empty'}>
          {typed}
        </span>
      </p>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button key={digit} type="button" className="game-choice" {...fastTap(() => type(digit))}>
            {digit}
          </button>
        ))}
        <button type="button" className="game-choice key-zero" {...fastTap(() => type('0'))}>
          0
        </button>
        <button type="button" className="game-choice" aria-label="Delete" {...fastTap(erase)}>
          <svg viewBox="0 0 24 24" className="line-icon" aria-hidden="true" fill="none">
            <path d="M8 5h12v14H8l-5-7ZM11 9.5l5 5M16 9.5l-5 5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export const quickSums: Game<QuickSum, number> = {
  id: 'quick-sums',
  title: 'Quick Sums',
  area: 'Math',
  howTo: [
    'Work out the sum and type the answer.',
    'It checks itself as soon as the last digit is in. Before that, you can delete a digit.',
    'Answer as many as you can. In longer sums, multiply before you add or subtract.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  pauseMs: { right: 350 },
  Play,
};
