import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { FullScreen } from '../app/FullScreen';
import { Icon } from '../app/icons';
import { APP_NAME } from '../config';
import type { GameState } from '../db/db';
import { getGameState, saveRound } from '../db/games';
import { accuracy, addAnswer, type Game, ROUND_SECONDS, startRound } from './engine';
import { findGame } from './games';
import './game.css';

const RIGHT_PAUSE_MS = 650;
/** Longer, so there is time to see what was missed. */
const WRONG_PAUSE_MS = 1700;
const TICK_MS = 250;

const newSeed = () => Math.floor(Math.random() * 2 ** 32);

export function GamePage() {
  const { gameId } = useParams();
  const game = findGame(gameId);
  const [loaded, setLoaded] = useState<{ state?: GameState }>();
  useEffect(() => {
    if (!game) return;
    let current = true;
    document.title = `${game.title} · ${APP_NAME}`;
    getGameState(game.id)
      .catch(() => undefined)
      .then((state) => current && setLoaded({ state }));
    return () => {
      current = false;
    };
  }, [game]);
  if (!game) return <Navigate to="/play" replace />;
  if (!loaded) return null;
  return <GameRounds key={game.id} game={game} saved={loaded.state} />;
}

type Phase = 'how-to' | 'countdown' | 'playing' | 'paused' | 'results';

function GameRounds({ game, saved }: { game: Game<any, any>; saved: GameState | undefined }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>(saved ? 'countdown' : 'how-to');
  const [best, setBest] = useState(saved?.bestScore);
  const [firstLevel, setFirstLevel] = useState(saved?.level ?? 1);
  const [round, setRound] = useState(() => startRound(firstLevel, game.maxLevel));
  const [puzzle, setPuzzle] = useState<{ level: number; seed: number }>();
  const [right, setRight] = useState<boolean>();
  const [seconds, setSeconds] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  /** Time played so far. Countdowns and pauses don't count. */
  const playedMs = useRef(0);

  const isRunning = phase === 'countdown' || phase === 'playing';
  const score = game.score(round.results);

  // Leaving the app pauses the game. It never starts again by itself.
  useEffect(() => {
    if (!isRunning) return;
    const pauseIfHidden = () => document.visibilityState === 'hidden' && setPhase('paused');
    pauseIfHidden();
    document.addEventListener('visibilitychange', pauseIfHidden);
    return () => document.removeEventListener('visibilitychange', pauseIfHidden);
  }, [isRunning]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      // If iOS froze the app before it could pause, the frozen time doesn't count.
      playedMs.current += Math.min(now - last, 4 * TICK_MS);
      last = now;
      setSeconds(Math.min(ROUND_SECONDS, Math.floor(playedMs.current / 1000)));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [phase]);

  const isTimeUp = () => playedMs.current >= ROUND_SECONDS * 1000;

  function finish() {
    setPhase('results');
    saveRound({
      gameId: game.id,
      score,
      accuracy: accuracy(round.results),
      level: round.level,
      playedAt: Date.now(),
    }).catch(() => setSaveFailed(true));
  }
  // The puzzle being played when time runs out can always be finished.
  function goNext() {
    if (isTimeUp() && round.results.length) return finish();
    setRight(undefined);
    setPuzzle({ level: round.level, seed: newSeed() });
  }

  const latestGoNext = useRef(goNext);
  latestGoNext.current = goNext;
  useEffect(() => {
    if (phase !== 'playing' || right === undefined) return;
    const { right: rightMs = RIGHT_PAUSE_MS, wrong: wrongMs = WRONG_PAUSE_MS } = game.pauseMs ?? {};
    const timer = setTimeout(() => latestGoNext.current(), right ? rightMs : wrongMs);
    return () => clearTimeout(timer);
  }, [game, phase, right]);

  function onAnswer(answer: unknown) {
    if (!puzzle || right !== undefined) return;
    const isRight = game.check(game.generate(puzzle.level, puzzle.seed), answer);
    setRight(isRight);
    setRound(addAnswer(round, isRight, game.maxLevel));
  }

  function resume() {
    // The last answer was already in, so there is nothing left to play.
    if (isTimeUp() && right !== undefined) finish();
    else setPhase('countdown');
  }
  // After a pause there is always a new puzzle, so a pause can't help or hurt.
  function start() {
    setRight(undefined);
    setPuzzle({ level: round.level, seed: newSeed() });
    setPhase('playing');
  }
  function playAgain() {
    setBest(Math.max(best ?? 0, score));
    setFirstLevel(round.level);
    setRound(startRound(round.level, game.maxLevel));
    setRight(undefined);
    setSaveFailed(false);
    setSeconds(0);
    playedMs.current = 0;
    setPhase('countdown');
  }

  const close = () => navigate('/play', { replace: true });
  const frame = {
    done: phase === 'results' ? ROUND_SECONDS : seconds,
    total: ROUND_SECONDS,
    progressText: `${ROUND_SECONDS - seconds} seconds left`,
    onClose: close,
    closeLabel: 'Close game',
  };

  if (phase === 'how-to' || phase === 'paused') {
    const isPaused = phase === 'paused';
    return (
      <FullScreen
        {...frame}
        label={isPaused ? 'Paused' : 'How to play'}
        footer={
          <button type="button" className="button" onClick={isPaused ? resume : () => setPhase('countdown')}>
            {isPaused ? 'Resume' : 'Start'}
          </button>
        }
      >
        <p className="kind">{game.title}</p>
        <h2>{isPaused ? 'Paused' : 'How to play'}</h2>
        <ol className="how-to">
          {game.howTo.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="hint">
          {isPaused ? 'You’ll get a new puzzle when you resume.' : `A round lasts ${ROUND_SECONDS} seconds.`}
        </p>
      </FullScreen>
    );
  }

  if (phase === 'results') {
    const isBest = score > (best ?? 0);
    return (
      <FullScreen
        {...frame}
        label="Round finished"
        progressText="Finished"
        footer={
          <>
            {saveFailed && <p role="alert">This round couldn’t be saved on this phone.</p>}
            <button type="button" className="button quiet" onClick={playAgain}>
              Play again
            </button>
            <button type="button" className="button" onClick={close}>
              <Icon name="check" /> Finish
            </button>
          </>
        }
      >
        <p className="kind">{game.title}</p>
        <p className="game-score">
          <strong>{score}</strong> {score === 1 ? 'point' : 'points'}
        </p>
        <dl className="game-results">
          <div>
            <dt>Best score</dt>
            <dd>{isBest && best !== undefined ? `${score}, a new best` : Math.max(score, best ?? 0)}</dd>
          </div>
          <div>
            <dt>Accuracy</dt>
            <dd>{Math.round(100 * accuracy(round.results))}%</dd>
          </div>
          <div>
            <dt>Level</dt>
            <dd>{round.level === firstLevel ? round.level : `${round.level}, was ${firstLevel}`}</dd>
          </div>
        </dl>
      </FullScreen>
    );
  }

  return (
    <FullScreen
      {...frame}
      label={game.title}
      action={
        <button type="button" className="icon-button" aria-label="Pause" onClick={() => setPhase('paused')}>
          <Icon name="pause" />
        </button>
      }
      footer={
        <p className="game-status">
          <span>Level {round.level}</span>
          <span>{score} points</span>
        </p>
      }
    >
      {phase === 'countdown' ? (
        <Countdown onDone={start} />
      ) : (
        puzzle && <CurrentPuzzle key={puzzle.seed} game={game} {...puzzle} right={right} onAnswer={onAnswer} />
      )}
    </FullScreen>
  );
}

interface CurrentPuzzleProps {
  game: Game<any, any>;
  level: number;
  seed: number;
  right: boolean | undefined;
  onAnswer: (answer: unknown) => void;
}
function CurrentPuzzle({ game, level, seed, right, onAnswer }: CurrentPuzzleProps) {
  const [puzzle] = useState(() => game.generate(level, seed));
  return <game.Play puzzle={puzzle} right={right} onAnswer={onAnswer} />;
}

function Countdown({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(3);
  const latest = useRef(onDone);
  latest.current = onDone;
  useEffect(() => {
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : latest.current()), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <p className="countdown" role="status">
      {left}
    </p>
  );
}
