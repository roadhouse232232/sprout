import { z } from 'zod';
import { diagramCard } from '../diagrams/schema.ts';

export const MAX_CARD_WORDS = 45;
export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const words = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .refine((text) => countWords(text) <= max, `must be ${max} words or fewer`);
const cardId = z.string().regex(/^c\d+$/, 'must look like "c1"');
const optionId = z.string().regex(/^[a-z]$/, 'must be one lowercase letter');

const card = z.discriminatedUnion('type', [
  z.strictObject({ id: cardId, type: z.literal('hook'), text: words(MAX_CARD_WORDS) }),
  z.strictObject({ id: cardId, type: z.literal('idea'), title: words(8), text: words(MAX_CARD_WORDS) }),
  z.strictObject({ id: cardId, type: z.literal('example'), title: words(8), text: words(MAX_CARD_WORDS) }),
  diagramCard,
  z.strictObject({ id: cardId, type: z.literal('question'), questionId: z.string() }),
  z.strictObject({
    id: cardId,
    type: z.literal('recap'),
    takeaway: words(MAX_CARD_WORDS),
    action: words(MAX_CARD_WORDS),
  }),
]);

const questionBase = {
  id: z.string(),
  prompt: words(35),
  explanation: words(MAX_CARD_WORDS),
  retired: z.boolean(),
};
const option = z.strictObject({ id: optionId, text: words(14) });

const question = z.discriminatedUnion('type', [
  z.strictObject({
    ...questionBase,
    type: z.literal('single'),
    options: z.array(option).min(3).max(5),
    answer: z.string(),
  }),
  z.strictObject({ ...questionBase, type: z.literal('truefalse'), answer: z.boolean() }),
  z.strictObject({
    ...questionBase,
    type: z.literal('order'),
    /** Written in the right order. The app mixes them up. */
    items: z.array(z.strictObject({ id: optionId, text: words(10) })).min(3).max(5),
  }),
  z.strictObject({
    ...questionBase,
    type: z.literal('match'),
    pairs: z.array(z.strictObject({ id: optionId, left: words(8), right: words(10) })).min(3).max(4),
  }),
]);

export const lessonSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z]+(-[a-z0-9]+)+-\d{3}$/, 'must look like "biz-anchoring-001"'),
  topic: z.string(),
  course: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(60),
  minutes: z.number().int().min(2).max(4),
  tags: z.array(z.string().regex(/^[a-z0-9 -]+$/)).min(1).max(6),
  cards: z.array(card).min(8).max(12),
  questions: z.array(question),
  sources: z
    .array(z.strictObject({ title: z.string().trim().min(1), url: z.url({ protocol: /^https$/ }) }))
    .min(2, 'needs at least two sources'),
});

export const topicsSchema = z
  .array(z.strictObject({ id: z.enum(['business', 'mind', 'world', 'books']), title: z.string().min(1) }))
  .length(4);

export type Lesson = z.infer<typeof lessonSchema>;
export type Card = Lesson['cards'][number];
export type Question = Lesson['questions'][number];
export type Topic = z.infer<typeof topicsSchema>[number];
export type QuestionOf<T extends Question['type']> = Extract<Question, { type: T }>;
