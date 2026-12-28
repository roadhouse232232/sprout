import { type DiagramCard, LIMITS } from './schema.ts';

const filler =
  'Understanding customers matters because expectations influence comparisons throughout every conversation we have';
/** Ordinary words cut to exactly the longest length allowed. */
const fill = (length: number) => filler.slice(0, length).replace(/\s$/, 's');

const t = fill(LIMITS.title);
const n = fill(LIMITS.note);
const l = fill(LIMITS.label);
const c = fill(LIMITS.cell);
const both = { title: t, text: n };
const base = { id: 'c1', type: 'diagram', alt: 'Sample diagram' } as const;

/** Every template with short text, then with the most text it accepts. */
export const samples: Record<DiagramCard['template'], [DiagramCard, DiagramCard]> = {
  steps: [
    { ...base, template: 'steps', data: { items: [{ title: 'Ask', text: 'Find the need' }, { title: 'Offer', text: 'Show one fit' }] } },
    { ...base, template: 'steps', data: { items: [both, both, both, both, both] } },
  ],
  cycle: [
    { ...base, template: 'cycle', data: { items: ['Plan', 'Try', 'Learn'] } },
    { ...base, template: 'cycle', data: { items: [n, n, n, n, n] } },
  ],
  compare: [
    { ...base, template: 'compare', data: { left: { title: 'Before', text: 'One guess' }, right: { title: 'After', text: 'Two tests' } } },
    { ...base, template: 'compare', data: { left: both, right: both } },
  ],
  matrix2x2: [
    { ...base, template: 'matrix2x2', data: { columns: ['Not urgent', 'Urgent'], rows: ['Important', 'Not important'], cells: ['Plan it', 'Do it', 'Drop it', 'Hand it off'] } },
    { ...base, template: 'matrix2x2', data: { columns: [l, l], rows: [l, l], cells: [c, c, c, c] } },
  ],
  pyramid: [
    { ...base, template: 'pyramid', data: { levels: ['Wisdom', 'Knowledge', 'Facts'] } },
    { ...base, template: 'pyramid', data: { levels: [t, t, t, t, t] } },
  ],
  timeline: [
    { ...base, template: 'timeline', data: { events: [{ when: '1969', text: 'Moon landing' }, { when: '1971', text: 'First space station' }] } },
    { ...base, template: 'timeline', data: { events: Array.from({ length: 5 }, () => ({ when: 'About 300 BC', text: n })) } },
  ],
  scale: [
    { ...base, template: 'scale', data: { min: 'Cold', max: 'Hot', markers: [{ at: 30, label: 'Spring' }, { at: 80, label: 'Summer' }] } },
    { ...base, template: 'scale', data: { min: l, max: l, markers: [0, 12, 24, 100].map((at) => ({ at, label: t })) } },
  ],
  parts: [
    { ...base, template: 'parts', data: { whole: 'A story', parts: [{ title: 'Start', text: 'A problem' }, { title: 'End', text: 'A change' }] } },
    { ...base, template: 'parts', data: { whole: t, parts: [both, both, both, both] } },
  ],
  bars: [
    { ...base, template: 'bars', data: { suffix: '%', items: [{ label: 'Tea', value: 40 }, { label: 'Coffee', value: 60 }] } },
    { ...base, template: 'bars', data: { prefix: 'US$', suffix: ' million', items: [1234567, 900000, 450000, 1000, 0].map((value) => ({ label: t, value })) } },
  ],
  spotlight: [
    { ...base, template: 'spotlight', data: { icon: 'idea', phrase: 'Start small' } },
    { ...base, template: 'spotlight', data: { icon: 'scales', phrase: fill(LIMITS.phrase) } },
  ],
};
