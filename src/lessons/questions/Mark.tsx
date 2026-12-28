import type { ReactNode } from 'react';
import { Icon } from '../../app/icons';

/** Right or wrong, always as an icon and words as well as a color. */
export function Mark({ right, children }: { right?: boolean; children: ReactNode }) {
  return (
    <span className="mark" data-right={right ?? false}>
      <Icon name={right ? 'check' : 'cross'} />
      <span>{children}</span>
    </span>
  );
}
