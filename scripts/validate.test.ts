import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { samples } from '../src/diagrams/samples.ts';
import { diagramCard, LIMITS } from '../src/diagrams/schema.ts';
import { questionSamples } from '../src/dev/questionSamples.ts';
import { lessonSchema, type Lesson } from '../src/lessons/schema.ts';
import { lessonIds, validateContent } from './validate.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../content/${path}`, import.meta.url), 'utf8'));
const topics = read('topics.json');
const path = 'business/biz-anchoring-001.json';
const good = (): any => read(`lessons/${path}`);

/** Breaks a copy of the real lesson, then returns what the validator says. */
function check(breakIt: (lesson: any) => void, options: { path?: string; registry?: string[] } = {}) {
  const lesson = good();
  breakIt(lesson);
  const registry = options.registry ?? lessonIds(good() as Lesson);
  return validateContent({ topics, registry, lessons: [{ path: options.path ?? path, json: lesson }] }).problems.join('\n');
}
const cardOf = (lesson: any, type: string) => lesson.cards.find((card: any) => card.type === type);

describe('validateContent', () => {
  it('accepts the real lesson', () => {
    expect(check(() => {})).toBe('');
  });

  it.each<[string, (lesson: any) => void, string]>([
    ['duplicate card ID', (l) => (l.cards[1].id = 'c1'), 'duplicate card ID "c1"'],
    ['duplicate question ID', (l) => l.questions.push({ ...l.questions[0], retired: true }), 'duplicate ID "biz-anchoring-001-q1"'],
    ['missing sources', (l) => delete l.sources, 'sources'],
    ['only one source', (l) => (l.sources.length = 1), 'at least two sources'],
    ['placeholder URL', (l) => (l.sources[0].url = 'https://www.example.com/x'), 'placeholder source'],
    ['insecure URL', (l) => (l.sources[0].url = 'http://cmu.edu'), 'sources.0.url'],
    ['answer that is not an option', (l) => (l.questions[0].answer = 'z'), 'not an option'],
    ['card asking an unknown question', (l) => (cardOf(l, 'question').questionId = 'biz-anchoring-001-q9'), 'missing or retired'],
    ['card asking a retired question', (l) => (l.questions[0].retired = true), 'missing or retired'],
    ['question no card asks', (l) => l.questions.push({ ...l.questions[0], id: 'biz-anchoring-001-q4' }), 'no card asks'],
    ['unknown template', (l) => (cardOf(l, 'diagram').template = 'sketch'), 'template'],
    ['custom drawing code', (l) => (cardOf(l, 'diagram').data.svg = '<svg/>'), 'data'],
    ['missing text alternative', (l) => delete cardOf(l, 'diagram').alt, 'alt'],
    ['too many words', (l) => (cardOf(l, 'idea').text = 'word '.repeat(46)), '45 words or fewer'],
    ['too many words with the title', (l) => (cardOf(l, 'idea').text = 'word '.repeat(45)), 'the limit is 45'],
    ['diagram text too long', (l) => (cardOf(l, 'diagram').data.items[0].label = 'x'.repeat(25)), '24 characters or fewer'],
    ['too few cards', (l) => l.cards.splice(1, 6), 'cards'],
    ['too few diagrams', (l) => (l.cards = l.cards.filter((c: any) => c.id !== 'c3')), 'at least 3 diagram'],
    ['no recap at the end', (l) => l.cards.pop(), 'must be a recap'],
    ['questions only at the end', (l) => l.cards.splice(-1, 0, ...l.cards.splice(4, 1)), 'question in the middle'],
    ['unknown topic', (l) => (l.topic = 'sports'), 'unknown topic'],
    ['misspelled field', (l) => (l.cards[0].txt = 'x'), 'txt'],
  ])('rejects a %s', (_, breakIt, message) => {
    expect(check(breakIt)).toContain(message);
  });

  it('rejects a file in the wrong place', () => {
    expect(check(() => {}, { path: 'mind/biz-anchoring-001.json' })).toContain('file should be at');
  });
  it('rejects a deleted lesson or question', () => {
    const registry = [...lessonIds(good()), 'biz-old-001', 'biz-anchoring-001-q9'];
    const problems = check(() => {}, { registry });
    expect(problems).toContain('"biz-old-001" was published before');
    expect(problems).toContain('"biz-anchoring-001-q9" was published before');
  });
  it('rejects an ID missing from the registry', () => {
    expect(check(() => {}, { registry: ['biz-anchoring-001'] })).toContain('Run: npm run register-ids');
  });
});

describe('order and match questions', () => {
  const id = 'biz-anchoring-001-q2';
  const order = { id, type: 'order', prompt: 'Sort', explanation: 'Why', retired: false, items: ['a', 'b', 'c'].map((x) => ({ id: x, text: `Item ${x}` })) };
  const match = { id, type: 'match', prompt: 'Pair', explanation: 'Why', retired: false, pairs: ['a', 'b', 'c'].map((x) => ({ id: x, left: `L ${x}`, right: `R ${x}` })) };
  const using = (question: any, change: (q: any) => void = () => {}) =>
    check((l) => {
      l.questions[1] = structuredClone(question);
      change(l.questions[1]);
    });
  it('accepts good ones', () => {
    expect(using(order)).toBe('');
    expect(using(match)).toBe('');
  });
  it('rejects repeated items, repeated matches, repeated IDs and too few items', () => {
    expect(using(order, (q) => (q.items[1].text = 'item A'))).toContain('repeats an option');
    expect(using(match, (q) => (q.pairs[1].right = 'R a'))).toContain('repeats an option');
    expect(using(match, (q) => (q.pairs[1].id = 'a'))).toContain('uses ID "a" twice');
    expect(using(order, (q) => (q.items.length = 2))).toContain('items');
  });
});

describe('gallery samples', () => {
  it('question samples fit the format', () => {
    const questions = questionSamples.map((question, i) => ({ ...question, id: `biz-x-001-q${i}` }));
    expect(lessonSchema.shape.questions.safeParse(questions).error).toBeUndefined();
  });
  it.each(Object.entries(samples))('%s samples fit the format', (_, pair) => {
    for (const card of pair) expect(diagramCard.safeParse(card).error).toBeUndefined();
  });
  it('really use the longest text allowed', () => {
    const steps = samples.steps[1];
    if (steps.template !== 'steps') throw new Error('wrong sample');
    expect(steps.data.items[0]!.title.length).toBe(LIMITS.title);
    expect(steps.data.items[0]!.text.length).toBe(LIMITS.note);
  });
});
