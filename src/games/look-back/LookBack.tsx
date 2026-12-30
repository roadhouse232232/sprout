import { useEffect, useState } from 'react';
import { Mark } from '../../lessons/questions/Mark';
import { type Game, levelPoints, type PlayProps } from '../engine';
import { ShapeIcon } from '../ShapeIcon';
import { useFastTap } from '../useFastTap';
import { answers, check, generate, type LookBackPuzzle, MAX_LEVEL } from './puzzle';
import './look-back.css';

/** A short gap, so two of the same symbol in a row still look like two. */
const GAP_MS = 220;
const REMEMBER_MS = 1100;

const stepsBack = (back: number) => (back === 1 ? 'the one before' : `${back} back`);

function Play({ puzzle, right, onAnswer }: PlayProps<LookBackPuzzle, readonly boolean[]>) {
  const { back, symbols } = puzzle;
  const [step, setStep] = useState(0);
  const [isShown, setShown] = useState(false);
  const [given, setGiven] = useState<readonly boolean[]>([]);
  const fastTap = useFastTap();
  const isQuestion = step >= back;

  useEffect(() => {
    const show = setTimeout(() => setShown(true), GAP_MS);
    const next = isQuestion ? undefined : setTimeout(() => goTo(step + 1), GAP_MS + REMEMBER_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(next);
    };
  }, [step, isQuestion]);

  function goTo(next: number) {
    setShown(false);
    setStep(next);
  }
  function answer(isSame: boolean) {
    if (!isQuestion || !isShown || right !== undefined) return;
    const next = [...given, isSame];
    setGiven(next);
    if (isSame !== answers(puzzle)[step - back] || step === symbols.length - 1) onAnswer(next);
    else goTo(step + 1);
  }

  const missed = right === false;
  return (
    <div className="game-board">
      <div className="game-prompt" role="status">
        {right !== undefined ? (
          <Mark right={right}>{right ? 'Right' : `It was ${given.at(-1) ? 'different' : 'the same'}`}</Mark>
        ) : isQuestion ? (
          `Same as ${stepsBack(back)}?`
        ) : (
          'Remember'
        )}
      </div>
      {missed ? (
        // The symbols from the one to compare with up to now.
        <ol className="look-trail">
          {symbols.slice(step - back, step + 1).map((shape, i) => (
            <li key={i} data-compare={i === 0 || i === back || undefined} aria-label={shape}>
              <ShapeIcon shape={shape} />
            </li>
          ))}
        </ol>
      ) : (
        <div className="look-symbol" role="img" aria-label={isShown ? symbols[step] : ''} data-shown={isShown}>
          {isShown && <ShapeIcon shape={symbols[step]!} />}
        </div>
      )}
      <p className="hint look-count">
        Symbol {step + 1} of {symbols.length}
      </p>
      <div className="look-buttons">
        {[true, false].map((isSame) => (
          <button key={String(isSame)} type="button" className="button" disabled={!isQuestion} {...fastTap(() => answer(isSame))}>
            {isSame ? 'Same' : 'Different'}
          </button>
        ))}
      </div>
    </div>
  );
}

export const lookBack: Game<LookBackPuzzle, readonly boolean[]> = {
  id: 'look-back',
  title: 'Look Back',
  area: 'Memory',
  howTo: [
    'Symbols appear one at a time.',
    'Say whether each one is the same as an earlier one. The question tells you how far back to look.',
    'Get the whole run right to score. Higher levels look further back.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  pauseMs: { wrong: 2200 },
  Play,
};
