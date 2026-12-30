import { useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { Choice } from '../Choice';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { ShapeIcon } from '../ShapeIcon';
import { figureWords } from '../shapes';
import { check, generate, MAX_LEVEL, type NextInLinePuzzle, type PatternFigure } from './puzzle';
import './next-in-line.css';

const words = (figure: PatternFigure) =>
  figureWords(figure) + (figure.dots ? `, ${figure.dots} ${figure.dots === 1 ? 'dot' : 'dots'}` : '');

const Drawing = ({ figure }: { figure: PatternFigure }) => (
  <span className="line-figure" aria-hidden="true">
    <ShapeIcon {...figure} />
    {figure.dots > 0 && (
      <span className="line-dots">
        {Array.from({ length: figure.dots }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    )}
  </span>
);

function Play({ puzzle, right, onAnswer }: PlayProps<NextInLinePuzzle, number>) {
  const { shown, choices, next } = puzzle;
  const [picked, setPicked] = useState<number>();
  function pick(place: number) {
    if (right !== undefined) return;
    setPicked(place);
    onAnswer(place);
  }
  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right === undefined ? 'What comes next?' : <Mark right={right}>{right ? 'Right' : 'Not that one'}</Mark>}
      </div>
      <ol className="line-shown">
        {shown.map((figure, i) => (
          <li key={i}>
            <span className="visually-hidden">{words(figure)}</span>
            <Drawing figure={figure} />
          </li>
        ))}
        <li className="line-next">
          {right === undefined ? (
            '?'
          ) : (
            <>
              <span className="visually-hidden">{words(next)}</span>
              <Drawing figure={next} />
            </>
          )}
        </li>
      </ol>
      <div className="line-choices">
        {choices.map((figure, place) => (
          <Choice
            key={place}
            words={words(figure)}
            right={right}
            isAnswer={check(puzzle, place)}
            isPicked={place === picked}
            onClick={() => pick(place)}
          >
            <Drawing figure={figure} />
          </Choice>
        ))}
      </div>
    </div>
  );
}

export const nextInLine: Game<NextInLinePuzzle, number> = {
  id: 'next-in-line',
  title: 'Next in Line',
  area: 'Logic',
  howTo: [
    'The shapes follow a pattern. Read them left to right, then the second row.',
    'Tap the one that comes next.',
    'More than one thing can change: the shape, its fill, its direction or the dots below it.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  pauseMs: { wrong: 2500 },
  Play,
};
