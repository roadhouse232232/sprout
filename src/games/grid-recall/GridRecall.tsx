import { useEffect, useState } from 'react';
import { Icon } from '../../app/icons';
import { Mark } from '../../lessons/questions/Mark';
import type { Game, PlayProps } from '../engine';
import { levelPoints } from '../engine';
import { check, generate, type GridPuzzle, MAX_LEVEL } from './puzzle';
import './grid-recall.css';

/** A short blank moment, so a new pattern never blends into the last one. */
const BLANK_MS = 400;

type TileState = 'plain' | 'lit' | 'found' | 'wrong' | 'missed';
const stateWords: Record<TileState, string> = { plain: '', lit: ', lit', found: ', right', wrong: ', wrong', missed: ', missed' };

function Play({ puzzle, right, onAnswer }: PlayProps<GridPuzzle, readonly number[]>) {
  const { size, lit, showMs } = puzzle;
  const [step, setStep] = useState<'blank' | 'watch' | 'recall'>('blank');
  const [tapped, setTapped] = useState<readonly number[]>([]);

  useEffect(() => {
    const show = setTimeout(() => setStep('watch'), BLANK_MS);
    const hide = setTimeout(() => setStep('recall'), BLANK_MS + showMs);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [showMs]);

  function tap(tile: number) {
    if (step !== 'recall' || right !== undefined || tapped.includes(tile)) return;
    const next = [...tapped, tile];
    setTapped(next);
    if (next.length === lit.length || !lit.includes(tile)) onAnswer(next);
  }

  function stateOf(tile: number): TileState {
    const isLit = lit.includes(tile);
    if (step === 'watch') return isLit ? 'lit' : 'plain';
    if (tapped.includes(tile)) return isLit ? 'found' : 'wrong';
    return right === false && isLit ? 'missed' : 'plain';
  }

  return (
    <div className="grid-recall">
      <div className="game-prompt" role="status">
        {right !== undefined ? (
          <Mark right={right}>{right ? 'Right' : 'Not that one'}</Mark>
        ) : step === 'recall' ? (
          `Tap the ${lit.length} tiles`
        ) : (
          'Watch'
        )}
      </div>
      <div className="grid-tiles" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {Array.from({ length: size * size }, (_, tile) => {
          const state = stateOf(tile);
          return (
            <button
              key={tile}
              type="button"
              className="grid-tile"
              data-state={state}
              aria-label={`Row ${Math.floor(tile / size) + 1}, column ${(tile % size) + 1}${stateWords[state]}`}
              // Pointer events keep up with two thumbs. Clicks cover VoiceOver and keyboards.
              onPointerDown={() => tap(tile)}
              onClick={() => tap(tile)}
            >
              {state === 'found' && <Icon name="check" />}
              {state === 'wrong' && <Icon name="cross" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const gridRecall: Game<GridPuzzle, readonly number[]> = {
  id: 'grid-recall',
  title: 'Grid Recall',
  area: 'Memory',
  howTo: [
    'Some tiles light up for a moment. Remember where they are.',
    'When they go dark, tap the same tiles in any order.',
    'Three right in a row takes you up a level. A miss takes you down one.',
  ],
  maxLevel: MAX_LEVEL,
  generate,
  check,
  score: levelPoints,
  Play,
};
