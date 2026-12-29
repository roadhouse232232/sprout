import { useLiveQuery } from 'dexie-react-hooks';
import { type MouseEvent, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { FullScreen } from '../app/FullScreen';
import { Icon } from '../app/icons';
import { APP_NAME } from '../config';
import { db } from '../db/db';
import { protectStorage } from '../db/backup';
import { finishLesson, savePlace, toggleSaved } from '../db/lessons';
import { partCount } from '../diagrams/Diagram';
import { CardView } from './CardView';
import { findLesson } from './library';
import { type Answer, QuestionView } from './questions/QuestionView';
import type { Card, Lesson } from './schema';

export function LessonPage() {
  const lesson = findLesson(useParams().lessonId);
  const [search] = useSearchParams();
  const requested = search.get('card');
  const [start, setStart] = useState<number>();

  useEffect(() => {
    if (!lesson) return;
    let current = true;
    const indexOf = (cardId: string | null | undefined) =>
      Math.max(0, lesson.cards.findIndex((card) => card.id === cardId));
    if (requested) {
      setStart(indexOf(requested));
      return;
    }
    db.lessonProgress
      .get(lesson.id)
      .then((progress) => (progress?.status === 'in-progress' ? indexOf(progress.lastCardId) : 0))
      .catch(() => 0)
      .then((index) => current && setStart(index));
    return () => {
      current = false;
    };
  }, [lesson, requested]);

  if (!lesson) return <Navigate to="/learn" replace />;
  if (start === undefined) return null;
  return <Player key={lesson.id} lesson={lesson} start={start} />;
}

const firstPart = (card: Card) => (card.type === 'diagram' && card.reveal ? 1 : Infinity);

function Player({ lesson, start }: { lesson: Lesson; start: number }) {
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [index, setIndex] = useState(start);
  const [shown, setShown] = useState(() => firstPart(lesson.cards[start]!));
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const card = lesson.cards[index]!;
  const question = card.type === 'question' ? lesson.questions.find((q) => q.id === card.questionId) : undefined;
  const isLast = index === lesson.cards.length - 1;
  const hasMoreParts = card.type === 'diagram' && shown < partCount(card);
  const saved = useLiveQuery(
    () => db.savedCards.get([lesson.id, card.id]).then(Boolean).catch(() => false),
    [lesson.id, card.id],
  );

  const attempt = (work: Promise<void>) => work.then(() => setSaveFailed(false), () => setSaveFailed(true));
  const close = () => navigate(from ?? `/learn/topic/${lesson.topic}`, { replace: true });

  function show(nextIndex: number, parts: number) {
    setIndex(nextIndex);
    setShown(parts);
    void attempt(savePlace(lesson.id, lesson.cards[nextIndex]!.id));
  }
  function goNext() {
    if (hasMoreParts) setShown(shown + 1);
    else if (!isLast) show(index + 1, firstPart(lesson.cards[index + 1]!));
  }
  function goBack() {
    if (index > 0) show(index - 1, Infinity);
  }
  async function finish() {
    await attempt(finishLesson(lesson.id, card.id));
    void protectStorage().catch(() => false);
    close();
  }

  useEffect(() => {
    document.title = `${lesson.title} · ${APP_NAME}`;
  }, [lesson]);

  // Questions need a deliberate button press, so taps beside the answers do nothing.
  const tapToMove = card.type !== 'question';
  function onStageClick(event: MouseEvent<HTMLDivElement>) {
    if (!tapToMove || (event.target as Element).closest('a, button, summary')) return;
    if (window.getSelection()?.toString()) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left + width / 3) goBack();
    else goNext();
  }

  return (
    <FullScreen
      label={`Card ${index + 1} of ${lesson.cards.length}`}
      topic={lesson.topic}
      done={index + 1}
      total={lesson.cards.length}
      onClose={close}
      closeLabel="Close lesson"
      onStageClick={onStageClick}
      action={
        card.type !== 'question' && (
          <button
            type="button"
            className="icon-button"
            aria-pressed={saved ?? false}
            aria-label="Save card"
            onClick={() => void attempt(toggleSaved(lesson.id, card.id))}
          >
            <Icon name="save" filled={saved} />
          </button>
        )
      }
      footer={
        <>
          {saveFailed && <p role="alert">Your progress couldn’t be saved on this phone.</p>}
          <button type="button" className="button quiet" onClick={goBack} disabled={index === 0}>
            <Icon name="back" /> Back
          </button>
          {isLast ? (
            <button type="button" className="button" onClick={() => void finish()}>
              <Icon name="check" /> Finish
            </button>
          ) : (
            <button type="button" className="button" onClick={goNext}>
              {question && !answers[question.id] ? 'Skip' : hasMoreParts ? 'Show more' : 'Next'} <Icon name="next" />
            </button>
          )}
        </>
      }
    >
      {card.type !== 'question' ? (
        <CardView card={card} shown={shown} />
      ) : (
        question && (
          <QuestionView
            question={question}
            answer={answers[question.id]}
            onAnswer={(answer) => setAnswers({ ...answers, [question.id]: answer })}
          />
        )
      )}
      {isLast && (
        <details className="sources">
          <summary>Sources</summary>
          <ul>
            {lesson.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </FullScreen>
  );
}
