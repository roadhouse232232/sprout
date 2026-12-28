import { useState } from 'react';
import type { QuestionOf } from '../schema';
import { Mark } from './Mark';
import type { QuestionProps } from './QuestionView';
import { shuffleAway } from './shuffle';

/** Tap the items in order. Tapping a numbered item takes it out again. */
export function OrderQuestion({ question, answer, onAnswer }: QuestionProps<QuestionOf<'order'>>) {
  const { items } = question;
  const [mixed] = useState(() => shuffleAway(items));
  const [placed, setPlaced] = useState<string[]>([]);

  if (answer) {
    return (
      <ol className="choices" aria-label="The right order">
        {items.map((item, i) => {
          const given = answer.given.indexOf(item.id);
          return (
            <li key={item.id} className="choice" data-result={given === i ? 'right' : 'wrong'}>
              <span className="numbered">
                <span className="badge">{i + 1}</span>
                <span>{item.text}</span>
              </span>
              {given === i ? <Mark right>Right place</Mark> : <Mark>You put this at {given + 1}</Mark>}
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <>
      <p className="hint">Tap them in order, first to last. Tap again to undo.</p>
      <div className="choices">
        {mixed.map((item) => {
          const position = placed.indexOf(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className="choice"
              aria-pressed={position >= 0}
              aria-label={position >= 0 ? `${item.text}, number ${position + 1}` : item.text}
              onClick={() =>
                setPlaced(position >= 0 ? placed.filter((id) => id !== item.id) : [...placed, item.id])
              }
            >
              <span className="numbered">
                <span className={position >= 0 ? 'badge' : 'badge empty-badge'}>{position >= 0 && position + 1}</span>
                <span>{item.text}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="button"
        disabled={placed.length < items.length}
        onClick={() => onAnswer({ given: placed, right: items.every((item, i) => item.id === placed[i]) })}
      >
        Check order
      </button>
    </>
  );
}
