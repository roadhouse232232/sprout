import type { ReactNode } from 'react';

export interface Tab {
  path: string;
  label: string;
  /** Shown until the tab's own phase is built. */
  empty: { title: string; text: string };
  icon: ReactNode;
}

export const tabs: readonly Tab[] = [
  {
    path: '/today',
    label: 'Today',
    empty: { title: 'Nothing planned yet', text: 'Your suggested session will appear here.' },
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
      </>
    ),
  },
  {
    path: '/learn',
    label: 'Learn',
    empty: { title: 'No lessons yet', text: 'Lessons will be listed here by topic and course.' },
    icon: (
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Zm0 0V19.5" />
    ),
  },
  {
    path: '/review',
    label: 'Review',
    empty: { title: 'Nothing to review', text: 'Questions from finished lessons will come back here.' },
    icon: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15" />,
  },
  {
    path: '/play',
    label: 'Play',
    empty: { title: 'No games yet', text: 'Memory, focus, math and logic games will be here.' },
    icon: (
      <>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
        <circle cx="16.8" cy="7.3" r="3.3" />
        <path d="m7.3 13.5 3.5 6.5h-7Z" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
      </>
    ),
  },
];
