import { useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { Choice } from '../Choice';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { ShapeIcon } from '../ShapeIcon';
import { figureWords } from '../shapes';
import { check, generate, MAX_LEVEL, type OddOneOutPuzzle } from './puzzle';
import './odd-one-out.css';

const prompts: Record<OddOneOutPuzzle['kind'], string> = {
  shape: 'Find the different shape',
  similar: 'Find the different shape',
  turn: 'Find the one that points another way',
  mirror: 'Find the mirror image',
};

function Play({ puzzle, right, onAnswer }: PlayProps<OddOneOutPuzzle, number>) {
  const { kind, size, figures, odd } = puzzle;
  const [picked, setPicked] = useState<number>();
  function pick(place: number) {
    if (right !== undefined) return;
    setPicked(place);
    onAnswer(place);
  }
  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right === undefined ? prompts[kind] : <Mark right={right}>{right ? 'Right' : 'Not that one'}</Mark>}
      </div>
      <div className="odd-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {figures.map((figure, place) => (
          <Choice
            key={place}
            words={`Row ${Math.floor(place / size) + 1}, column ${(place % size) + 1}, ${figureWords(figure)}`}
            right={right}
            isAnswer={place === odd}
            isPicked={place === picked}
            onClick={() => pick(place)}
          >
            <ShapeIcon {...figure} />
          </Choice>
        ))}
      </div>
    </div>
  );
}

export const oddOneOut: Game<OddOneOutPuzzle, number> = {
  id: 'odd-one-out',
  title: 'Odd One Out',
  area: 'Focus',
  howTo: [
    'All the shapes match except one. Tap the one that differs.',
    'It may be another shape, or point another way.',
    'In mirror puzzles the shapes are also turned. Turning doesn’t count, so look for the one that is flipped.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  Play,
};
