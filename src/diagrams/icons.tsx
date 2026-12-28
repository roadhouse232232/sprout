import type { ReactNode } from 'react';
import type { IconName } from './schema';

/** Original line drawings on a 24 by 24 grid. */
export const icons: Record<IconName, ReactNode> = {
  idea: <path d="M9 17c0-2-3-3.5-3-7.5a6 6 0 0 1 12 0c0 4-3 5.5-3 7.5ZM9.5 20.5h5" />,
  tag: (
    <>
      <path d="M4 4h7.5L20 12.5 12.5 20 4 11.5Z" />
      <circle cx="8" cy="8" r="1.2" />
    </>
  ),
  scales: <path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 7h5ZM19 7l-2.5 7h5Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r=".8" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12C5 7.5 8.2 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.7 6.5-9.5 6.5S5 16.5 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  question: <path d="M8 9a4 4 0 1 1 6 3.5c-1.3.8-2 1.5-2 3M12 19.5v.1" />,
  chart: <path d="M4 4v16h16M8.5 16v-4M13 16V8M17.5 16v-6" />,
  people: (
    <>
      <circle cx="8.5" cy="8" r="3" />
      <circle cx="16.5" cy="9.5" r="2.3" />
      <path d="M3 19c0-3.5 2.3-5.5 5.5-5.5S14 15.5 14 19M16 14.5c3 0 5 1.5 5 4.5" />
    </>
  ),
  book: <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Zm0 0v13" />,
  key: (
    <>
      <circle cx="8" cy="15.5" r="4" />
      <path d="m11 12.5 8-8M16 7.5l2.5 2.5" />
    </>
  ),
  warning: <path d="M12 4 2.5 20h19ZM12 10v4.5M12 17.2v.1" />,
};
