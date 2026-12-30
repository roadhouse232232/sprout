import { useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { Choice } from '../Choice';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { ShapeIcon } from '../ShapeIcon';
import type { ShapeName } from '../shapes';
import { type BalancePuzzle, check, generate, MAX_LEVEL, type Scale } from './puzzle';
import './balance.css';

/** Such as "2 times circle and star". */
const sideWords = (side: readonly ShapeName[]) =>
  [...new Set(side)]
    .map((item) => {
      const count = side.filter((other) => other === item).length;
      return count > 1 ? `${count} times ${item}` : item;
    })
    .join(' and ');

function scaleWords({ left, right, heavier }: Scale): string {
  if (heavier === 'level') return `${sideWords(left)} weighs the same as ${sideWords(right)}`;
  const [heavy, light] = heavier === 'left' ? [left, right] : [right, left];
  return `${sideWords(heavy)} is heavier than ${sideWords(light)}`;
}

const Pan = ({ side }: { side: readonly ShapeName[] }) => (
  <span className="pan">
    <span className="pan-items">
      {side.map((shape, i) => (
        <ShapeIcon key={i} shape={shape} />
      ))}
    </span>
  </span>
);

function Play({ puzzle, right, onAnswer }: PlayProps<BalancePuzzle, ShapeName>) {
  const { ask, items, scales, answer } = puzzle;
  const [picked, setPicked] = useState<ShapeName>();
  function pick(item: ShapeName) {
    if (right !== undefined) return;
    setPicked(item);
    onAnswer(item);
  }
  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right === undefined ? (
          <span>
            Which is the <strong className="balance-ask">{ask}</strong>?
          </span>
        ) : (
          <Mark right={right}>{right ? 'Right' : 'Not that one'}</Mark>
        )}
      </div>
      <ul className="scales">
        {scales.map((scale, i) => (
          <li key={i} className="scale" data-heavier={scale.heavier} role="img" aria-label={scaleWords(scale)}>
            <Pan side={scale.left} />
            <Pan side={scale.right} />
            <svg viewBox="0 0 120 34" className="scale-beam" aria-hidden="true">
              <path d="M60 12 74 32H46Z" />
              <path className="beam" d="M8 9H112" />
            </svg>
          </li>
        ))}
      </ul>
      <div className="balance-choices">
        {items.map((item) => (
          <Choice key={item} words={item} right={right} isAnswer={item === answer} isPicked={item === picked} onClick={() => pick(item)}>
            <ShapeIcon shape={item} />
          </Choice>
        ))}
      </div>
    </div>
  );
}

export const balance: Game<BalancePuzzle, ShapeName> = {
  id: 'balance',
  title: 'Balance',
  area: 'Logic',
  howTo: [
    'Each scale compares two sides. The lower side is heavier, and a level scale means both weigh the same.',
    'The same shape always weighs the same.',
    'Put the clues together, then tap the heaviest or the lightest shape. Check which one it asks for.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  pauseMs: { wrong: 3000 },
  Play,
};
