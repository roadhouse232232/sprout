import { type ReactNode, useEffect } from 'react';
import { Link } from 'react-router';
import { APP_NAME } from '../config';
import { Icon } from './icons';

interface Props {
  title: string;
  back?: { to: string; label: string };
  /** Extra link at the top right. */
  action?: ReactNode;
  children: ReactNode;
}

/** The frame for every screen with the tab bar. */
export function Screen({ title, back, action, children }: Props) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
    window.scrollTo(0, 0);
  }, [title]);
  return (
    <main className="screen">
      {back && (
        <Link to={back.to} replace className="back-link">
          <Icon name="back" /> {back.label}
        </Link>
      )}
      <div className="screen-title">
        <h1>{title}</h1>
        {action}
      </div>
      {children}
    </main>
  );
}
