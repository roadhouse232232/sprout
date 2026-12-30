import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '../app/icons';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** What VoiceOver says for the button. */
  words: string;
  /** Undefined until the puzzle is answered. */
  right: boolean | undefined;
  isAnswer: boolean;
  isPicked: boolean;
}

/** An answer button. Once the puzzle is answered it shows the right answer and any wrong pick. */
export function Choice({ words, right, isAnswer, isPicked, className = '', children, ...rest }: Props) {
  const state = right === undefined ? undefined : isAnswer ? 'answer' : isPicked ? 'wrong' : undefined;
  return (
    <button
      type="button"
      {...rest}
      className={`game-choice ${className}`}
      data-state={state}
      aria-label={state ? `${words}, ${state === 'answer' ? 'right answer' : 'wrong'}` : words}
    >
      {children}
      {state && (
        <span className="choice-badge">
          <Icon name={state === 'answer' ? 'check' : 'cross'} />
        </span>
      )}
    </button>
  );
}
