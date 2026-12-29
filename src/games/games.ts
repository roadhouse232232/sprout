import type { Area, Game } from './engine';
import { gridRecall } from './grid-recall/GridRecall';

export const areas: readonly Area[] = ['Memory', 'Focus', 'Math', 'Logic'];

// Each game has its own puzzle and answer types, which only that game needs to know.
export const games: readonly Game<any, any>[] = [gridRecall];

export const findGame = (id: string | undefined) => games.find((game) => game.id === id);
