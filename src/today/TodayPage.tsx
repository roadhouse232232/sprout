import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { Icon } from '../app/icons';
import { Screen } from '../app/Screen';
import { getBackupStatus } from '../db/backup';
import { needsBackup } from '../db/backupFile';
import { applyUpdate, isUpdateReady, onUpdateChange } from '../offline/register';
import './today.css';

export function TodayPage() {
  const updateReady = useSyncExternalStore(onUpdateChange, isUpdateReady);
  const status = useLiveQuery(() => getBackupStatus().catch(() => undefined));
  return (
    <Screen
      title="Today"
      action={
        <Link to="/settings" className="icon-button" aria-label="Settings">
          <Icon name="settings" />
        </Link>
      }
    >
      <div role="status">
        {updateReady && (
          <div className="update">
            <p>
              <strong>Update available</strong>
              <br />
              Your progress stays as it is.
            </p>
            <button type="button" className="button" onClick={applyUpdate}>
              Update
            </button>
          </div>
        )}
      </div>
      {status && needsBackup({ ...status, now: Date.now() }) && (
        <p className="reminder">
          {status.lastBackupAt ? 'You have new progress since your last backup.' : 'Your progress isn’t backed up yet.'}{' '}
          <Link to="/settings">Back up</Link>
        </p>
      )}
      <section className="empty">
        <h2>Nothing planned yet</h2>
        <p>Your suggested session will appear here.</p>
      </section>
    </Screen>
  );
}
