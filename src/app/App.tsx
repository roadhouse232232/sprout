import { useEffect } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';
import { APP_NAME } from '../config';
import { type Tab, tabs } from './tabs';

export function App() {
  return (
    <>
      <Routes>
        {tabs.map((tab) => (
          <Route key={tab.path} path={tab.path} element={<EmptyTab key={tab.path} tab={tab} />} />
        ))}
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Routes>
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

function EmptyTab({ tab }: { tab: Tab }) {
  useEffect(() => {
    document.title = `${tab.label} · ${APP_NAME}`;
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <main className="screen">
      <h1>{tab.label}</h1>
      <section className="empty">
        <h2>{tab.empty.title}</h2>
        <p>{tab.empty.text}</p>
      </section>
    </main>
  );
}
