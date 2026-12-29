import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router';
import { GamePage } from '../games/GamePage';
import { PlayPage } from '../games/PlayPage';
import { LearnHome, SavedPage, TopicPage } from '../learn/LearnPages';
import { LessonPage } from '../lessons/LessonPlayer';
import { ReviewPage } from '../review/ReviewPage';
import { ReviewSession } from '../review/ReviewSession';
import { SettingsPage } from '../settings/SettingsPage';
import { TodayPage } from '../today/TodayPage';
import { tabs } from './tabs';

// The production build drops this branch, so the gallery never ships.
const Gallery = import.meta.env.DEV ? lazy(() => import('../dev/Gallery')) : null;

export function App() {
  return (
    <Routes>
      <Route path="/lesson/:lessonId" element={<LessonPage />} />
      <Route path="/review/session" element={<ReviewSession />} />
      <Route path="/play/:gameId" element={<GamePage />} />
      <Route element={<WithTabBar />}>
        <Route path="/today" element={<TodayPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/learn" element={<LearnHome />} />
        <Route path="/learn/topic/:topicId" element={<TopicPage />} />
        <Route path="/learn/saved" element={<SavedPage />} />
        <Route path="/play" element={<PlayPage />} />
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
