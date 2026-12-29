import { describe, expect, it } from 'vitest';
import { accuracy, addAnswer, levelPoints, type Round, startRound } from './engine';
import { games } from './games';

const play = (round: Round, answers: string, maxLevel = 5) =>
  [...answers].reduce((now, answer) => addAnswer(now, answer === 'y', maxLevel), round);

describe('levels', () => {
  it('go up after 3 right in a row, and need 3 more after that', () => {
    const start = startRound(1, 5);
    expect(play(start, 'yy').level).toBe(1);
    expect(play(start, 'yyy').level).toBe(2);
    expect(play(start, 'yyyyy').level).toBe(2);
    expect(play(start, 'yyyyyy').level).toBe(3);
  });
  it('go down after 1 miss, which also ends the run', () => {
    expect(play(startRound(3, 5), 'n').level).toBe(2);
    expect(play(startRound(3, 5), 'yyn').level).toBe(2);
    expect(play(startRound(3, 5), 'yynyy').level).toBe(2);
    expect(play(startRound(3, 5), 'yynyyy').level).toBe(3);
  });
  it('stay between 1 and the top level, whatever was saved', () => {
    expect(play(startRound(1, 5), 'nnn').level).toBe(1);
    expect(play(startRound(5, 5), 'yyyyyy').level).toBe(5);
    expect([0, -2, 2.7, 99, Number.NaN].map((level) => startRound(level, 5).level)).toEqual([1, 1, 2, 5, 1]);
  });
});

describe('scores', () => {
  it('count right answers by the level they were played at', () => {
    const { results } = play(startRound(1, 5), 'yyyyn');
    expect(levelPoints(results)).toBe(10 + 10 + 10 + 20);
    expect(accuracy(results)).toBe(0.8);
    expect([levelPoints([]), accuracy([])]).toEqual([0, 0]);
  });
});

it('every game has its own ID', () => {
  expect(new Set(games.map((game) => game.id)).size).toBe(games.length);
});
