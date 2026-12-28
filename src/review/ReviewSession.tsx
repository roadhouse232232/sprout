import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Icon } from '../app/icons';
import { FullScreen } from '../app/FullScreen';
import { APP_NAME } from '../config';
import { addMissingReviewCards, changeRating, getReviewPlan, type SavedAnswer, saveAnswer } from '../db/review';
import { findQuestion } from '../lessons/library';
import { type Answer, QuestionView } from '../lessons/questions/QuestionView';

interface Turn {
  questionId: string;
  /** A missed question's second try. It never changes the schedule. */
  secondTry: boolean;
}

export function ReviewSession() {
  const [turns, setTurns] = useState<Turn[]>();
  useEffect(() => {
    let current = true;
    document.title = `Review · ${APP_NAME}`;
    addMissingReviewCards()
      .then(getReviewPlan)
      .then((plan) => plan.now.map((questionId) => ({ questionId, secondTry: false })))
      .catch(() => [])
      .then((found) => current && setTurns(found));
    return () => {
      current = false;
    };
  }, []);
  if (!turns) return null;
  if (!turns.length) return <Navigate to="/review" replace />;
  return <Session firstTurns={turns} />;
}

function Session({ firstTurns }: { firstTurns: Turn[] }) {
  const navigate = useNavigate();
  const [turns, setTurns] = useState(firstTurns);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<Answer>();
  const [guessed, setGuessed] = useState(false);
  const [rightCount, setRightCount] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  // Changes wait for the answer itself to be saved, however fast the taps are.
  const saving = useRef<Promise<SavedAnswer | undefined>>(Promise.resolve(undefined));
  const close = () => navigate('/review', { replace: true });

  const turn = turns[index];
  if (!turn) {
    return (
      <FullScreen
        label="Review finished"
        done={turns.length}
        total={turns.length}
        onClose={close}
        footer={
          <button type="button" className="button" onClick={close}>
            <Icon name="check" /> Finish
          </button>
        }
      >
        <p className="kind">Review finished</p>
        <p className="takeaway">
          {rightCount} of {firstTurns.length} right on the first try
        </p>
        <p className="reading">
          {rightCount === firstTurns.length
            ? 'You’ll see these again before they’re likely to fade.'
            : rightCount === 0
              ? 'They’ll come back soon for another try.'
              : 'The ones you missed will come back soonest.'}
        </p>
      </FullScreen>
    );
  }

  const { question, lesson } = findQuestion(turn.questionId)!;

  function onAnswer(given: Answer) {
    setAnswer(given);
    if (turn!.secondTry) return;
    if (given.right) setRightCount(rightCount + 1);
    else setTurns([...turns, { questionId: turn!.questionId, secondTry: true }]);
    saving.current = saveAnswer(turn!.questionId, given.right ? 'good' : 'again');
    saving.current.then(() => setSaveFailed(false), () => setSaveFailed(true));
  }
  function toggleGuessed() {
    const next = !guessed;
    setGuessed(next);
    const change = saving.current.then(async (saved) => {
      if (saved) await changeRating(saved, next ? 'hard' : 'good');
      return saved;
    });
    saving.current = change;
    change.catch(() => setSaveFailed(true));
  }
  function goNext() {
    setIndex(index + 1);
    setAnswer(undefined);
    setGuessed(false);
  }

  return (
    <FullScreen
      key={index}
      label={`Question ${index + 1} of ${turns.length}`}
      topic={lesson.topic}
      done={index}
      total={turns.length}
      onClose={close}
      closeLabel="Close review"
      footer={
        <>
          {saveFailed && <p role="alert">This answer couldn’t be saved on this phone.</p>}
          {answer?.right && !turn.secondTry && (
            <button type="button" className="button quiet" aria-pressed={guessed} onClick={toggleGuessed}>
              {guessed && <Icon name="check" />} I guessed
            </button>
          )}
          <button type="button" className="button" disabled={!answer} onClick={goNext}>
            Next <Icon name="next" />
          </button>
        </>
      }
    >
      <QuestionView
        question={question}
        answer={answer}
        onAnswer={onAnswer}
        kind={turn.secondTry ? 'One more try' : lesson.title}
      />
    </FullScreen>
  );
}
