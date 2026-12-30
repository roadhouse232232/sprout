import { useEffect, useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { Choice } from '../Choice';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { useFastTap } from '../useFastTap';
import { CARD, check, type ColorClashPuzzle, generate, type Ink, inks, MAX_LEVEL } from './puzzle';
import './color-clash.css';

function Play({ puzzle, right, onAnswer }: PlayProps<ColorClashPuzzle, Ink>) {
  const { word, ink, choices, showMs, buttonInks } = puzzle;
  const [isHidden, setHidden] = useState(false);
  const [picked, setPicked] = useState<Ink>();
  const fastTap = useFastTap();

  useEffect(() => {
    if (!showMs) return;
    const timer = setTimeout(() => setHidden(true), showMs);
    return () => clearTimeout(timer);
  }, [showMs]);

  function pick(choice: Ink) {
    if (right !== undefined) return;
    setPicked(choice);
    onAnswer(choice);
  }

  const isWordShown = !isHidden || right !== undefined;
  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right === undefined ? 'What color is the ink?' : <Mark right={right}>{right ? 'Right' : `The ink was ${ink.toLowerCase()}`}</Mark>}
      </div>
      <div
        className="clash-card"
        style={{ background: CARD, color: inks[ink] }}
        role="img"
        aria-label={isWordShown ? `The word ${word}, in ${ink} ink` : 'The word is hidden'}
      >
        {isWordShown && word}
      </div>
      <div className="clash-choices">
        {choices.map((choice, i) => (
          <Choice
            key={choice}
            words={choice}
            right={right}
            isAnswer={choice === ink}
            isPicked={choice === picked}
            style={buttonInks && { background: CARD, color: inks[buttonInks[i]!] }}
            {...fastTap(() => pick(choice))}
          >
            {choice}
          </Choice>
        ))}
      </div>
    </div>
  );
}

export const colorClash: Game<ColorClashPuzzle, Ink> = {
  id: 'color-clash',
  title: 'Color Clash',
  area: 'Focus',
  howTo: [
    'A color word appears, often in ink of another color.',
    'Tap the color of the ink. Ignore what the word says.',
    'At higher levels the word disappears quickly, and the buttons try to mislead you too.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  pauseMs: { right: 350 },
  Play,
};
