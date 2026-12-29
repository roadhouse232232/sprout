import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { Screen } from '../app/Screen';
import { db } from '../db/db';
import '../learn/learn.css';
import { areas, games } from './games';

export function PlayPage() {
  const saved = useLiveQuery(() => db.gameState.toArray().catch(() => []));
  return (
    <Screen title="Play">
      {areas.map((area) => {
        const inArea = games.filter((game) => game.area === area);
        if (!inArea.length) return null;
        return (
          <section key={area} className="group">
            <h2>{area}</h2>
            <ul className="rows">
              {inArea.map((game) => {
                const state = saved?.find((item) => item.gameId === game.id);
                return (
                  <li key={game.id}>
                    <Link to={`/play/${game.id}`} className="row-link">
                      <span className="row-title">{game.title}</span>
                      <span className="row-note">
                        {state ? `Level ${state.level} · Best score ${state.bestScore}` : 'Not played yet'}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Screen>
  );
}
