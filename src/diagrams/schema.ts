import { z } from 'zod';

/** Longest text, in characters, that each template can show well on a 375px screen. */
export const LIMITS = {
  title: 24,
  note: 60,
  label: 20,
  short: 12,
  cell: 32,
  phrase: 44,
  alt: 220,
} as const;

export const ICONS = [
  'idea', 'tag', 'scales', 'clock', 'target', 'eye', 'question', 'chart', 'people', 'book', 'key', 'warning',
] as const;

const text = (max: number) =>
  z.string().trim().min(1).max(max, `must be ${max} characters or fewer`);
const titleAndNote = z.strictObject({ title: text(LIMITS.title), text: text(LIMITS.note) });

const base = {
  id: z.string(),
  type: z.literal('diagram'),
  /** Optional line above the diagram. */
  title: z.string().trim().min(1).max(60).optional(),
  /** What VoiceOver reads instead of the picture. */
  alt: text(LIMITS.alt),
  /** Show one part at a time. */
  reveal: z.boolean().optional(),
};

const MIN_MARKER_GAP = 12;

export const diagramCard = z.discriminatedUnion('template', [
  z.strictObject({
    ...base,
    template: z.literal('steps'),
    data: z.strictObject({ items: z.array(titleAndNote).min(2).max(5) }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('cycle'),
    data: z.strictObject({ items: z.array(text(LIMITS.note)).min(3).max(5) }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('compare'),
    data: z.strictObject({ left: titleAndNote, right: titleAndNote }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('matrix2x2'),
    data: z.strictObject({
      columns: z.tuple([text(LIMITS.label), text(LIMITS.label)]),
      rows: z.tuple([text(LIMITS.label), text(LIMITS.label)]),
      /** Top left, top right, bottom left, bottom right. */
      cells: z.tuple([text(LIMITS.cell), text(LIMITS.cell), text(LIMITS.cell), text(LIMITS.cell)]),
    }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('pyramid'),
    /** From the top of the pyramid down. */
    data: z.strictObject({ levels: z.array(text(LIMITS.title)).min(3).max(5) }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('timeline'),
    data: z.strictObject({
      events: z
        .array(z.strictObject({ when: text(LIMITS.short), text: text(LIMITS.note) }))
        .min(2)
        .max(5),
    }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('scale'),
    data: z.strictObject({
      min: text(LIMITS.label),
      max: text(LIMITS.label),
      markers: z
        .array(z.strictObject({ at: z.number().min(0).max(100), label: text(LIMITS.title) }))
        .min(1)
        .max(4)
        .refine(
          (markers) =>
            markers.every((m, i) => i === 0 || m.at - markers[i - 1]!.at >= MIN_MARKER_GAP),
          `markers must go from low to high, at least ${MIN_MARKER_GAP} apart`,
        ),
    }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('parts'),
    data: z.strictObject({
      whole: text(LIMITS.title),
      parts: z.array(titleAndNote).min(2).max(4),
    }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('bars'),
    data: z.strictObject({
      prefix: z.string().max(3).optional(),
      suffix: z.string().max(8).optional(),
      items: z
        .array(z.strictObject({ label: text(LIMITS.title), value: z.number().min(0) }))
        .min(2)
        .max(5)
        .refine((items) => items.some((item) => item.value > 0), 'needs a value above zero'),
    }),
  }),
  z.strictObject({
    ...base,
    template: z.literal('spotlight'),
    data: z.strictObject({ icon: z.enum(ICONS), phrase: text(LIMITS.phrase) }),
  }),
]);

export type DiagramCard = z.infer<typeof diagramCard>;
export type IconName = (typeof ICONS)[number];
