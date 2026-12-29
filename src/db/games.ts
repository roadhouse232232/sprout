import { db, type GameRound, type GameState } from './db';

/** Undefined until the first finished round. */
export const getGameState = (gameId: string): Promise<GameState | undefined> => db.gameState.get(gameId);

/** Saves a finished round with the level and best score, or none of it. */
export function saveRound(round: Omit<GameRound, 'id'>): Promise<void> {
  return db.transaction('rw', db.gameState, db.gameRounds, async () => {
    const before = await db.gameState.get(round.gameId);
    await db.gameRounds.add(round);
    await db.gameState.put({
      gameId: round.gameId,
      level: round.level,
      bestScore: Math.max(before?.bestScore ?? 0, round.score),
    });
  });
}
