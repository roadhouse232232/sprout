import { type MouseEvent, type ReactNode, useEffect, useRef } from 'react';
import { Icon } from './icons';
import '../lessons/lessons.css';

interface Props {
  /** Read by VoiceOver when the screen appears, such as "Card 3 of 12". */
  label: string;
  topic?: string;
  /** Read by VoiceOver for the progress bar. The label is used if this is missing. */
  progressText?: string;
  done: number;
  total: number;
  onClose: () => void;
  closeLabel?: string;
  /** Extra button at the top right. */
  action?: ReactNode;
  footer: ReactNode;
  onStageClick?: (event: MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

/** The frame shared by lessons and review. Change `label` to start a new page of it. */
export function FullScreen(props: Props) {
  const { label, progressText = label, topic, done, total, onClose, closeLabel = 'Close', action, footer, onStageClick, children } = props;
  const stage = useRef<HTMLDivElement>(null);

  // Start at the top, and move VoiceOver to the new content.
  useEffect(() => {
    stage.current?.scrollTo(0, 0);
    stage.current?.focus({ preventScroll: true });
  }, [label]);

  return (
    <main className="player" data-topic={topic}>
      <header>
        <button type="button" className="icon-button" onClick={onClose} aria-label={closeLabel}>
          <Icon name="close" />
        </button>
        <div
          className="progress"
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={progressText}
        >
          <div style={{ width: `${(100 * done) / total}%` }} />
        </div>
        {action || <span className="icon-button" />}
      </header>
      <div ref={stage} className="stage" tabIndex={-1} role="group" aria-label={label} onClick={onStageClick}>
        <article key={label} className="card">
          {children}
        </article>
      </div>
      <footer>{footer}</footer>
    </main>
  );
}
