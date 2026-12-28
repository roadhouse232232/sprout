import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { APP_NAME } from '../config';
import { addMissingReviewCards, getReviewPlan } from '../db/review';
import { type Day, dayToUtc, localDay } from './day';
import './review.css';

/** Today's date, updated when the app comes back to the front on a new day. */
function useToday(): Day {
  const [today, setToday] = useState(() => localDay());
  useEffect(() => {
    const update = () => setToday(localDay());
    document.addEventListener('visibilitychange', update);
    const timer = setInterval(update, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', update);
      clearInterval(timer);
    };
  }, []);
  return today;
}

const dayName = (day: Day, i: number) =>
  i === 0 ? 'Tomorrow' : dayToUtc(day).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
const questions = (count: number) => (count === 1 ? '1 question' : `${count} questions`);

export function ReviewPage() {
  const today = useToday();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    document.title = `Review · ${APP_NAME}`;
    window.scrollTo(0, 0);
    addMissingReviewCards().catch(() => setFailed(true));
  }, []);
  const plan = useLiveQuery(() => getReviewPlan().catch(() => void setFailed(true)), [today]);

  return (
    <main className="screen">
      <h1>Review</h1>
      {failed && <p role="alert">Your review questions couldn’t be opened on this phone.</p>}
      {plan && plan.total === 0 && (
        <section className="empty">
          <h2>Nothing to review yet</h2>
          <p>Finish a lesson and its questions will come back here over time.</p>
        </section>
      )}
      {plan && plan.total > 0 && (
        <>
          <section className="due">
            {plan.now.length > 0 ? (
              <>
                <p className="due-count">
                  <strong>{plan.now.length}</strong> due today
                </p>
                <Link to="/review/session" className="button">
                  Start review
                </Link>
              </>
            ) : (
              <>
                <h2>Done for today</h2>
                <p>{plan.waiting ? 'You’ve reached today’s limit.' : 'Nothing else is due.'}</p>
              </>
            )}
            {plan.waiting > 0 && <p className="hint">{plan.waiting} more {plan.waiting === 1 ? 'question' : 'questions'} can wait until tomorrow.</p>}
          </section>
          <section className="group">
            <h2>Next 7 days</h2>
            <ul className="rows coming">
              {plan.coming.map(({ day, count }, i) => (
                <li key={day}>
                  <span>{dayName(day, i)}</span>
                  <span className={count ? 'coming-count' : 'hint'}>{count ? questions(count) : 'None'}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
