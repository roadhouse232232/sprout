import { useLiveQuery } from 'dexie-react-hooks';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Icon } from '../app/icons';
import { APP_NAME } from '../config';
import { db } from '../db/db';
import { toggleSaved } from '../db/lessons';
import { CardView } from '../lessons/CardView';
import { findLesson, groupByCourse, lessons, searchLessons, topics } from '../lessons/library';
import type { Lesson } from '../lessons/schema';
import '../lessons/lessons.css';
import './learn.css';

function Screen({ title, back, children }: { title: string; back?: boolean; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
    window.scrollTo(0, 0);
  }, [title]);
  return (
    <main className="screen">
      {back && (
        <Link to="/learn" replace className="back-link">
          <Icon name="back" /> Learn
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </main>
  );
}

const statusText = { new: 'New', 'in-progress': 'In progress', done: 'Done' };

function LessonList({ list, from }: { list: readonly Lesson[]; from: string }) {
  const progress = useLiveQuery(() => db.lessonProgress.toArray().catch(() => []));
  return (
    <ul className="rows">
      {list.map((lesson) => {
        const status = progress?.find((item) => item.lessonId === lesson.id)?.status ?? 'new';
        return (
          <li key={lesson.id} data-topic={lesson.topic}>
            <Link to={`/lesson/${lesson.id}`} state={{ from }} className="row-link">
              <span className="row-title">{lesson.title}</span>
              <span className="row-note">
                {lesson.minutes} min ·{' '}
                <span className="status" data-status={status}>
                  {status === 'done' && <Icon name="check" />}
                  {statusText[status]}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function LearnHome() {
  const [query, setQuery] = useState('');
  const savedCount = useLiveQuery(() => db.savedCards.count().catch(() => 0));
  const found = searchLessons(query);
  return (
    <Screen title="Learn">
      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search lessons"
          aria-label="Search lessons by title or tag"
          autoComplete="off"
        />
      </label>
      {query.trim() ? (
        <section className="group">
          <h2 role="status">
            {found.length === 0 ? 'No lessons found' : found.length === 1 ? '1 lesson' : `${found.length} lessons`}
          </h2>
          {found.length ? <LessonList list={found} from="/learn" /> : <p>Try a shorter word, or a topic such as pricing.</p>}
        </section>
      ) : (
        <>
          <ul className="rows">
            {topics.map((topic) => {
              const count = lessons.filter((lesson) => lesson.topic === topic.id).length;
              return (
                <li key={topic.id} data-topic={topic.id}>
                  <Link to={`/learn/topic/${topic.id}`} className="row-link topic-link">
                    <span className="row-title">{topic.title}</span>
                    <span className="row-note">
                      {count === 0 ? 'No lessons yet' : count === 1 ? '1 lesson' : `${count} lessons`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link to="/learn/saved" className="row-link saved-link">
            <Icon name="save" />
            <span className="row-title">Saved cards</span>
            <span className="row-note">{savedCount ?? ''}</span>
          </Link>
        </>
      )}
    </Screen>
  );
}

export function TopicPage() {
  const { topicId } = useParams();
  const topic = topics.find((item) => item.id === topicId);
  if (!topic) return <Navigate to="/learn" replace />;
  const courses = groupByCourse(lessons.filter((lesson) => lesson.topic === topic.id));
  return (
    <Screen title={topic.title} back>
      {courses.length === 0 && (
        <section className="empty">
          <h2>No lessons yet</h2>
          <p>New lessons on this topic will appear here.</p>
        </section>
      )}
      {courses.map(([course, list]) => (
        <section key={course} className="group">
          <h2>{course}</h2>
          <LessonList list={list} from={`/learn/topic/${topic.id}`} />
        </section>
      ))}
    </Screen>
  );
}

export function SavedPage() {
  const saved = useLiveQuery(() => db.savedCards.orderBy('savedAt').reverse().toArray().catch(() => []));
  const items = (saved ?? []).flatMap(({ lessonId, cardId }) => {
    const lesson = findLesson(lessonId);
    const card = lesson?.cards.find((item) => item.id === cardId);
    return lesson && card && card.type !== 'question' ? [{ lesson, card }] : [];
  });
  return (
    <Screen title="Saved cards" back>
      {saved && items.length === 0 && (
        <section className="empty">
          <h2>Nothing saved yet</h2>
          <p>Tap the bookmark on any lesson card to keep it here.</p>
        </section>
      )}
      {items.map(({ lesson, card }) => (
        <article key={`${lesson.id} ${card.id}`} className="saved-card" data-topic={lesson.topic}>
          <CardView card={card} />
          <div className="saved-actions">
            <Link to={`/lesson/${lesson.id}?card=${card.id}`} state={{ from: '/learn/saved' }}>
              {lesson.title}
            </Link>
            <button type="button" className="button quiet" onClick={() => void toggleSaved(lesson.id, card.id)}>
              Remove
            </button>
          </div>
        </article>
      ))}
    </Screen>
  );
}
