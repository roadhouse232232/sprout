import { useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { check, generate, type MakeNumberPuzzle, MAX_LEVEL, type Op, replay, solutionText, type Step } from './puzzle';
import './make-the-number.css';

const opWords: Record<Op, string> = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' };

function Play({ puzzle, right, onAnswer }: PlayProps<MakeNumberPuzzle, readonly Step[]>) {
  const { numbers, ops, target } = puzzle;
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const [first, setFirst] = useState<number>();
  const [op, setOp] = useState<Op>();
  const [note, setNote] = useState('');
  const { values, left } = replay(puzzle, steps)!;
  const isOver = right !== undefined;

  // Each result takes the place of the second number, so tiles never jump around.
  const places: (number | undefined)[] = [...numbers.keys()];
  steps.forEach(({ a, b }, i) => {
    places[places.indexOf(b)] = numbers.length + i;
    places[places.indexOf(a)] = undefined;
  });

  function tapNumber(tile: number) {
    if (isOver) return;
    setNote('');
    if (tile === first) {
      setFirst(undefined);
      return setOp(undefined);
    }
    if (first === undefined || !op) return setFirst(tile);
    const next = [...steps, { a: first, op, b: tile }];
    const end = replay(puzzle, next);
    if (!end) {
      return setNote(op === '÷' ? 'That doesn’t divide evenly' : 'That goes below zero');
    }
    setSteps(next);
    setOp(undefined);
    // The new number is ready to use again.
    setFirst(end.left.length > 1 ? end.values.length - 1 : undefined);
    if (end.left.length > 1) return;
    if (check(puzzle, next)) onAnswer(next);
    else setNote(`That makes ${end.values.at(-1)}, not ${target}`);
  }
  function undo() {
    setSteps(steps.slice(0, -1));
    setFirst(undefined);
    setOp(undefined);
    setNote('');
  }

  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right ? <Mark right>Right</Mark> : isOver ? <span>One way: {solutionText(puzzle)}</span> : note || 'Use every number once'}
      </div>
      <p className="make-target">
        <span>Make</span> <strong>{target}</strong>
      </p>
      <div className="make-tiles">
        {places.map((tile, place) =>
          tile === undefined ? (
            <span key={place} className="make-gap" />
          ) : (
            <button
              key={place}
              type="button"
              className="game-choice"
              aria-pressed={tile === first}
              data-state={right && left.includes(tile) ? 'answer' : undefined}
              onClick={() => tapNumber(tile)}
            >
              {values[tile]}
            </button>
          ),
        )}
      </div>
      <div className="make-ops">
        {ops.map((sign) => (
          <button
            key={sign}
            type="button"
            className="game-choice"
            aria-label={opWords[sign]}
            aria-pressed={sign === op}
            disabled={first === undefined || isOver}
            onClick={() => setOp(sign === op ? undefined : sign)}
          >
            {sign}
          </button>
        ))}
      </div>
      <div className="make-actions">
        <button type="button" className="button quiet" disabled={!steps.length || isOver} onClick={undo}>
          Undo
        </button>
        <button type="button" className="button quiet" disabled={isOver} onClick={() => onAnswer([])}>
          Skip
        </button>
      </div>
    </div>
  );
}

export const makeTheNumber: Game<MakeNumberPuzzle, readonly Step[]> = {
  id: 'make-the-number',
  title: 'Make the Number',
  area: 'Math',
  howTo: [
    'Tap a number, a sign, then another number to combine them.',
    'Keep going until one number is left. Use every number once, and end on the target.',
    'Undo as often as you like. Skip shows one way to do it, and counts as a miss.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  pauseMs: { wrong: 3500 },
  Play,
};
