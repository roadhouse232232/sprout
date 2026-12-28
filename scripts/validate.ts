import { countWords, type Lesson, lessonSchema, MAX_CARD_WORDS, topicsSchema } from '../src/lessons/schema.ts';

export interface ContentFiles {
  topics: unknown;
  /** Every lesson or question ID ever published. */
  registry: unknown;
  /** Paths are relative to content/lessons. */
  lessons: { path: string; json: unknown }[];
}

const PLACEHOLDER_HOST = /(^|\.)(example\.(com|org|net)|localhost|test|invalid)$/;

function duplicates(values: string[]): string[] {
  return [...new Set(values.filter((value, i) => values.indexOf(value) !== i))];
}

export function lessonIds(lesson: Lesson): string[] {
  return [lesson.id, ...lesson.questions.map((question) => question.id)];
}

function checkLesson(lesson: Lesson, path: string, topicIds: string[]): string[] {
  const problems: string[] = [];
  const { cards, questions } = lesson;

  if (!topicIds.includes(lesson.topic)) problems.push(`unknown topic "${lesson.topic}"`);
  if (path !== `${lesson.topic}/${lesson.id}.json`) {
    problems.push(`file should be at ${lesson.topic}/${lesson.id}.json`);
  }

  for (const id of duplicates(cards.map((card) => card.id))) problems.push(`duplicate card ID "${id}"`);
  if (cards[0]?.type !== 'hook') problems.push('the first card must be a hook');
  if (cards.findIndex((card) => card.type === 'recap') !== cards.length - 1) {
    problems.push('the last card, and only the last card, must be a recap');
  }
  if (cards.filter((card) => card.type === 'diagram').length < 3) {
    problems.push('needs at least 3 diagram cards');
  }

  for (const card of cards) {
    const shown =
      card.type === 'idea' || card.type === 'example' ? `${card.title} ${card.text}`
      : card.type === 'recap' ? `${card.takeaway} ${card.action}`
      : '';
    if (countWords(shown) > MAX_CARD_WORDS) {
      problems.push(`card ${card.id} has ${countWords(shown)} words, the limit is ${MAX_CARD_WORDS}`);
    }
  }

  const active = questions.filter((question) => !question.retired);
  if (active.length < 3 || active.length > 5) {
    problems.push(`needs 3 to 5 active questions, has ${active.length}`);
  }
  const asked = cards.flatMap((card) => (card.type === 'question' ? [card.questionId] : []));
  for (const id of duplicates(asked)) problems.push(`question "${id}" is asked twice`);
  for (const id of asked) {
    if (!active.some((question) => question.id === id)) {
      problems.push(`a card refers to "${id}", which is missing or retired`);
    }
  }
  for (const question of active) {
    if (!asked.includes(question.id)) problems.push(`no card asks "${question.id}"`);
  }
  const middle = cards.findIndex((card) => card.type === 'question');
  if (!cards.slice(middle + 1).some((card) => card.type !== 'question' && card.type !== 'recap')) {
    problems.push('needs a question in the middle, with more to learn after it');
  }

  for (const question of questions) {
    if (!new RegExp(`^${lesson.id}-q\\d+$`).test(question.id)) {
      problems.push(`question ID "${question.id}" must look like "${lesson.id}-q1"`);
    }
    const parts =
      question.type === 'single' ? question.options.map(({ id, text }) => ({ id, texts: [text] }))
      : question.type === 'order' ? question.items.map(({ id, text }) => ({ id, texts: [text] }))
      : question.type === 'match' ? question.pairs.map(({ id, left, right }) => ({ id, texts: [left, right] }))
      : [];
    const ids = parts.map((part) => part.id);
    if (question.type === 'single' && !ids.includes(question.answer)) {
      problems.push(`"${question.id}" has an answer that is not an option`);
    }
    for (const id of duplicates(ids)) problems.push(`"${question.id}" uses ID "${id}" twice`);
    // Two identical texts would make a right answer look wrong.
    for (const column of [0, 1]) {
      const texts = parts.flatMap((part) => part.texts[column]?.trim().toLowerCase() ?? []);
      if (duplicates(texts).length) problems.push(`"${question.id}" repeats an option`);
    }
  }

  for (const source of lesson.sources) {
    if (PLACEHOLDER_HOST.test(new URL(source.url).hostname) || /^source title$/i.test(source.title)) {
      problems.push(`placeholder source: ${source.title} (${source.url})`);
    }
  }
  if (duplicates(lesson.sources.map((source) => source.url)).length) problems.push('a source is listed twice');
  return problems;
}

/** Returns every problem found. An empty list means the content is good. */
export function validateContent(files: ContentFiles): { problems: string[]; ids: string[] } {
  const problems: string[] = [];
  const ids: string[] = [];

  const topics = topicsSchema.safeParse(files.topics);
  if (!topics.success) problems.push('topics.json: must list the four topics, each with an id and title');
  const topicIds = topics.success ? topics.data.map((topic) => topic.id as string) : [];

  for (const { path, json } of files.lessons) {
    const parsed = lessonSchema.safeParse(json);
    if (!parsed.success) {
      problems.push(...parsed.error.issues.map((issue) => `${path}: ${issue.path.join('.') || 'file'}: ${issue.message}`));
      continue;
    }
    ids.push(...lessonIds(parsed.data));
    problems.push(...checkLesson(parsed.data, path, topicIds).map((problem) => `${path}: ${problem}`));
  }
  for (const id of duplicates(ids)) problems.push(`duplicate ID "${id}"`);

  if (!Array.isArray(files.registry) || files.registry.some((id) => typeof id !== 'string')) {
    problems.push('id-registry.json: must be a list of IDs');
  } else {
    const registry = files.registry as string[];
    for (const id of duplicates(registry)) problems.push(`id-registry.json: "${id}" is listed twice`);
    for (const id of registry) {
      if (!ids.includes(id)) problems.push(`"${id}" was published before and is now missing. Restore it; retire questions instead of deleting them`);
    }
    for (const id of new Set(ids)) {
      if (!registry.includes(id)) problems.push(`"${id}" is not in id-registry.json. Run: npm run register-ids`);
    }
  }
  return { problems, ids };
}
