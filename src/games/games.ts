import { balance } from './balance/Balance';
import { colorClash } from './color-clash/ColorClash';
import type { Area, Game } from './engine';
import { gridRecall } from './grid-recall/GridRecall';
import { lookBack } from './look-back/LookBack';
import { makeTheNumber } from './make-the-number/MakeTheNumber';
import { nextInLine } from './next-in-line/NextInLine';
import { oddOneOut } from './odd-one-out/OddOneOut';
import { quickSums } from './quick-sums/QuickSums';

export const areas: readonly Area[] = ['Memory', 'Focus', 'Math', 'Logic'];

// Each game has its own puzzle and answer types, which only that game needs to know.
export const games: readonly Game<any, any>[] = [
  gridRecall,
  lookBack,
  colorClash,
  oddOneOut,
  quickSums,
  makeTheNumber,
  nextInLine,
  balance,
];

export const findGame = (id: string | undefined) => games.find((game) => game.id === id);
