import { expect, it } from 'vitest';
import { groupByCourse, lessons, searchLessons } from './library';

it('finds lessons by title and tag, needing every word', () => {
  const ids = (query: string) => searchLessons(query).map((lesson) => lesson.id);
  expect(ids('FIRST number')).toContain('biz-anchoring-001');
  expect(ids('negotiation')).toContain('biz-anchoring-001');
  expect(ids('number zebra')).toEqual([]);
  expect(ids('   ')).toEqual([]);
});

it('groups lessons by course', () => {
  const [first] = lessons;
  const other = { ...first!, course: 'Other' };
  expect(groupByCourse([first!, other, first!]).map(([course, list]) => [course, list.length])).toEqual([
    [first!.course, 2],
    ['Other', 1],
  ]);
});
