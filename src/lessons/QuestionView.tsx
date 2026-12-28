import { useState } from 'react';
import { Icon } from '../app/icons';
import type { Question } from './schema';

interface Choice {
  key: string;
  text: string;
  right: boolean;
}

function choicesFor(question: Question): Choice[] {
  if (question.type === 'truefalse') {
    return [true, false].map((value) => ({
      key: String(value),
      text: value ? 'True' : 'False',
      right: value === question.answer,
    }));
  }
  const choices = question.options.map(({ id, text }) => ({ key: id, text, right: id === question.answer }));
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j]!, choices[i]!];
  }
  return choices;
}

export function QuestionView({
  question,
  picked,
  onPick,
}: {
  question: Question;
  picked: string | undefined;
  onPick: (key: string) => void;
}) {
  const [choices] = useState(() => choicesFor(question));
  const answered = picked !== undefined;
  const wasRight = choices.some((choice) => choice.key === picked && choice.right);

  return (
    <>
      <p className="kind">Question</p>
      <h2 className="prompt">{question.prompt}</h2>
      <div className="choices">
        {choices.map((choice) => {
          const result = !answered ? undefined : choice.right ? 'right' : choice.key === picked ? 'wrong' : 'other';
          return (
            <button
              key={choice.key}
              type="button"
              className="choice"
              data-result={result}
              aria-disabled={answered}
              onClick={() => !answered && onPick(choice.key)}
            >
              <span>{choice.text}</span>
              {result === 'right' && (
                <span className="mark">
                  <Icon name="check" /> Right answer
                </span>
              )}
              {result === 'wrong' && (
                <span className="mark">
                  <Icon name="cross" /> Your answer
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div role="status">
        {answered && (
          <div className="feedback">
            <strong>{wasRight ? 'That’s right.' : 'Not quite.'}</strong> {question.explanation}
          </div>
        )}
      </div>
    </>
  );
}
