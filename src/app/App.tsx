import { lazy, Suspense, useEffect } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router';
import { APP_NAME } from '../config';
import { LearnHome, SavedPage, TopicPage } from '../learn/LearnPages';
import { LessonPage } from '../lessons/LessonPlayer';
import { ReviewPage } from '../review/ReviewPage';
import { ReviewSession } from '../review/ReviewSession';
import { SettingsPage } from '../settings/SettingsPage';
import { TodayPage } from '../today/TodayPage';
import { type Tab, tabs } from './tabs';

// The production build drops this branch, so the gallery never ships.
const Gallery = import.meta.env.DEV ? lazy(() => import('../dev/Gallery')) : null;

export function App() {
  return (
    <Routes>
      <Route path="/lesson/:lessonId" element={<LessonPage />} />
      <Route path="/review/session" element={<ReviewSession />} />
      <Route element={<WithTabBar />}>
        <Route path="/today" element={<TodayPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/learn" element={<LearnHome />} />
        <Route path="/learn/topic/:topicId" element={<TopicPage />} />
        <Route path="/learn/saved" element={<SavedPage />} />
        {tabs.map(
          (tab) => tab.empty && <Route key={tab.path} path={tab.path} element={<EmptyTab key={tab.path} tab={tab} empty={tab.empty} />} />,
        )}
        {Gallery && (
          <Route
            path="/gallery"
            element={
              <Suspense>
                <Gallery />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Route>
    </Routes>
  );
}

function WithTabBar() {
  return (
    <>
      <Outlet />
      <nav className="tab-bar" aria-label="Main">
        {tabs.map((tab) => (
          <NavLink key={tab.path} to={tab.path} replace className="tab">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {tab.icon}
            </svg>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

function EmptyTab({ tab, empty }: { tab: Tab; empty: NonNullable<Tab['empty']> }) {
  useEffect(() => {
    document.title = `${tab.label} · ${APP_NAME}`;
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <main className="screen">
      <h1>{tab.label}</h1>
      <section className="empty">
        <h2>{empty.title}</h2>
        <p>{empty.text}</p>
      </section>
    </main>
  );
}
