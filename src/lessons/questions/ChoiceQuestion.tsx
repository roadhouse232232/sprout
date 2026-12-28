import { useState } from 'react';
import type { QuestionOf } from '../schema';
import { Mark } from './Mark';
import { shuffle } from './shuffle';
import type { QuestionProps } from './QuestionView';

type ChoiceType = QuestionOf<'single'> | QuestionOf<'truefalse'>;

function choicesFor(question: ChoiceType) {
  if (question.type === 'truefalse') {
    return [true, false].map((value) => ({
      key: String(value),
      text: value ? 'True' : 'False',
      right: value === question.answer,
    }));
  }
  return shuffle(question.options).map(({ id, text }) => ({ key: id, text, right: id === question.answer }));
}

export function ChoiceQuestion({ question, answer, onAnswer }: QuestionProps<ChoiceType>) {
  const [choices] = useState(() => choicesFor(question));
  const picked = answer?.given[0];
  return (
    <div className="choices">
      {choices.map(({ key, text, right }) => {
        const result = !answer ? undefined : right ? 'right' : key === picked ? 'wrong' : 'other';
        return (
          <button
            key={key}
            type="button"
            className="choice"
            data-result={result}
            aria-disabled={!!answer}
            onClick={() => !answer && onAnswer({ given: [key], right })}
          >
            <span>{text}</span>
            {result === 'right' && <Mark right>Right answer</Mark>}
            {result === 'wrong' && <Mark>Your answer</Mark>}
          </button>
        );
      })}
    </div>
  );
}
