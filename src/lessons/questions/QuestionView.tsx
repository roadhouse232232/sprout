import type { ReactNode } from 'react';
import type { Question } from '../schema';
import { ChoiceQuestion } from './ChoiceQuestion';
import { MatchQuestion } from './MatchQuestion';
import { OrderQuestion } from './OrderQuestion';

export interface Answer {
  /** The chosen IDs, in the order each question type needs. */
  given: string[];
  right: boolean;
}

export interface QuestionProps<Q extends Question = Question> {
  question: Q;
  answer: Answer | undefined;
  onAnswer: (answer: Answer) => void;
}

function Body({ question, ...rest }: QuestionProps) {
  switch (question.type) {
    case 'single':
    case 'truefalse':
      return <ChoiceQuestion question={question} {...rest} />;
    case 'order':
      return <OrderQuestion question={question} {...rest} />;
    case 'match':
      return <MatchQuestion question={question} {...rest} />;
  }
}

export function QuestionView({ kind = 'Question', children, ...props }: QuestionProps & { kind?: string; children?: ReactNode }) {
  const { question, answer } = props;
  return (
    <>
      <p className="kind">{kind}</p>
      <h2 className="prompt">{question.prompt}</h2>
      <Body {...props} />
      <div role="status">
        {answer && (
          <p>
            <strong>{answer.right ? 'That’s right.' : 'Not quite.'}</strong> {question.explanation}
          </p>
        )}
      </div>
      {children}
    </>
  );
}
