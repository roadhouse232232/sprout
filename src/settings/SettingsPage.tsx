import { useLiveQuery } from 'dexie-react-hooks';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '../app/ConfirmDialog';
import { Screen } from '../app/Screen';
import { APP_NAME } from '../config';
import { getBackupStatus, protectStorage, readAllData, recordBackup, resetApp, restoreBackup } from '../db/backup';
import { type Backup, type BackupData, BackupError, type BackupProblem, readBackup, writeBackup } from '../db/backupFile';
import { localDay } from '../review/day';
import { shareFile } from './shareFile';
import './settings.css';

const problems: Record<BackupProblem, string> = {
  'not-a-backup': `That isn’t a ${APP_NAME} backup file.`,
  damaged: 'That backup file is damaged, so it can’t be used.',
  newer: `That backup came from a newer version of ${APP_NAME}. Update the app, then try again.`,
};

const formatDate = (time: number) =>
  new Date(time).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const contents = (data: BackupData) => [
  { label: 'Lessons finished', count: data.lessonProgress.filter((item) => item.status === 'done').length },
  { label: 'Lessons in progress', count: data.lessonProgress.filter((item) => item.status !== 'done').length },
  { label: 'Saved cards', count: data.savedCards.length },
  { label: 'Questions in review', count: data.reviewCards.length },
  { label: 'Review answers', count: data.reviewLog.length },
  { label: 'Game rounds', count: data.gameRounds.length },
];

interface Notice {
  text: string;
  failed?: boolean;
}
type NoticeProps = { notice: Notice | undefined };
const NoticeText = ({ notice }: NoticeProps) => (
  <div role="status">{notice && <p className={notice.failed ? 'failed' : 'worked'}>{notice.text}</p>}</div>
);

export function SettingsPage() {
  const data = useLiveQuery(() => readAllData().catch(() => undefined));
  return (
    <Screen title="Settings" back={{ to: '/today', label: 'Today' }}>
      <BackupSection data={data} />
      <RestoreSection current={data} />
      <StorageSection />
      <ResetSection />
      <p className="version">
        {APP_NAME} version {__APP_VERSION__}
      </p>
    </Screen>
  );
}

function BackupSection({ data }: { data: BackupData | undefined }) {
  const status = useLiveQuery(() => getBackupStatus().catch(() => undefined));
  const [ready, setReady] = useState<{ file: File; createdAt: number }>();
  const [notice, setNotice] = useState<Notice>();

  // The file is made before the tap, because iOS only shares straight after one.
  useEffect(() => {
    if (!data) return;
    let current = true;
    const createdAt = Date.now();
    writeBackup({ createdAt, data })
      .then((text) => {
        const name = `sprout-backup-${localDay(new Date(createdAt))}.json`;
        if (current) setReady({ createdAt, file: new File([text], name, { type: 'application/json' }) });
      })
      .catch(() => current && setNotice({ text: 'A backup couldn’t be made from the data on this phone.', failed: true }));
    return () => {
      current = false;
    };
  }, [data]);

  async function backUp() {
    if (!ready) return;
    setNotice(undefined);
    try {
      if ((await shareFile(ready.file)) === 'cancelled') return;
      await recordBackup(ready.createdAt);
      setNotice({ text: 'Backup made. Check that you can see the file where you saved it.' });
    } catch {
      setNotice({ text: 'The backup couldn’t be shared. Please try again.', failed: true });
    }
  }

  return (
    <section className="setting">
      <h2>Backup</h2>
      <p>
        Your progress is only on this phone, and deleting the {APP_NAME} icon can erase it. Save a backup file to Files or
        iCloud Drive to keep it safe.
      </p>
      {status && (
        <p className="hint">{status.lastBackupAt ? `Last backup: ${formatDate(status.lastBackupAt)}` : 'No backup yet'}</p>
      )}
      <button type="button" className="button" disabled={!ready} onClick={() => void backUp()}>
        Back up now
      </button>
      <NoticeText notice={notice} />
    </section>
  );
}

function RestoreSection({ current }: { current: BackupData | undefined }) {
  const input = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup>();
  const [notice, setNotice] = useState<Notice>();

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNotice(undefined);
    try {
      setBackup(await readBackup(await file.text()));
    } catch (error) {
      const reason = error instanceof BackupError ? problems[error.problem] : 'That file couldn’t be opened.';
      setNotice({ text: `${reason} Nothing was changed.`, failed: true });
    }
    // Lets the same file be chosen again.
    if (input.current) input.current.value = '';
  }

  async function restore(chosen: Backup) {
    setBackup(undefined);
    try {
      await restoreBackup(chosen);
      setNotice({ text: 'Your backup is restored.' });
    } catch {
      setNotice({ text: 'The backup couldn’t be restored. Nothing was changed.', failed: true });
    }
  }

  const now = current && contents(current);
  return (
    <section className="setting">
      <h2>Restore</h2>
      <p>Bring back progress from a backup file. You’ll see what’s in it before anything changes.</p>
      <button type="button" className="button quiet" onClick={() => input.current?.click()}>
        Choose a backup file
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        hidden
        onChange={(event) => void choose(event)}
      />
      <NoticeText notice={notice} />
      {backup && (
        <ConfirmDialog
          title="Replace your progress?"
          confirm="Replace"
          onCancel={() => setBackup(undefined)}
          onConfirm={() => void restore(backup)}
        >
          <p>Everything on this phone will be replaced by the backup from {formatDate(backup.createdAt)}.</p>
          <table className="contents">
            <thead>
              <tr>
                <td />
                <th scope="col">Now</th>
                <th scope="col">Backup</th>
              </tr>
            </thead>
            <tbody>
              {contents(backup.data).map(({ label, count }, i) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{now?.[i]?.count ?? '–'}</td>
                  <td>{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ConfirmDialog>
      )}
    </section>
  );
}

function StorageSection() {
  const [isProtected, setProtected] = useState<boolean>();
  useEffect(() => {
    protectStorage()
      .catch(() => false)
      .then(setProtected);
  }, []);
  return (
    <section className="setting">
      <h2>Storage</h2>
      <p role="status">
        {isProtected === undefined
          ? 'Checking…'
          : isProtected
            ? 'Protected. Your phone won’t clear your progress to free up space. A backup is still the only copy if you delete the icon or lose the phone.'
            : 'Not protected. Your phone could clear your progress if it runs low on space, so keep a recent backup.'}
      </p>
    </section>
  );
}

function ResetSection() {
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  async function reset() {
    setAsking(false);
    try {
      await resetApp();
      setNotice({ text: `${APP_NAME} is reset.` });
    } catch {
      setNotice({ text: `${APP_NAME} couldn’t be reset. Nothing was changed.`, failed: true });
    }
  }
  return (
    <section className="setting">
      <h2>Reset</h2>
      <p>Erase all progress and start again. Your lessons stay in the app.</p>
      <button type="button" className="button quiet danger-text" onClick={() => setAsking(true)}>
        Reset {APP_NAME}
      </button>
      <NoticeText notice={notice} />
      {asking && (
        <ConfirmDialog
          title="Erase all progress?"
          confirm="Erase"
          onCancel={() => setAsking(false)}
          onConfirm={() => void reset()}
        >
          <p>
            This erases your finished lessons, saved cards, review history and game scores from this phone. Only a backup file can bring
            them back.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
