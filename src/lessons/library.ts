import topicList from '../../content/topics.json';
import type { Lesson, Question, Topic } from './schema';

// Lessons are part of the app's own files, so every one of them works offline.
// `npm run build` validates them first, so they are trusted here.
const files = import.meta.glob<Lesson>('../../content/lessons/*/*.json', {
  eager: true,
  import: 'default',
});

export const topics = topicList as Topic[];
export const lessons: readonly Lesson[] = Object.values(files);
export const findLesson = (id: string | undefined) => lessons.find((lesson) => lesson.id === id);

/** Every word of the search must appear in the title or tags. */
export function searchLessons(query: string, from: readonly Lesson[] = lessons): Lesson[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return from.filter((lesson) => {
    const text = [lesson.title, ...lesson.tags].join(' ').toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export function groupByCourse(list: readonly Lesson[]): [string, Lesson[]][] {
  const courses = new Map<string, Lesson[]>();
  for (const lesson of list) courses.set(lesson.course, [...(courses.get(lesson.course) ?? []), lesson]);
  return [...courses];
}

const activeQuestions = new Map(
  lessons.flatMap((lesson) =>
    lesson.questions
      .filter((question) => !question.retired)
      .map((question) => [question.id, { question, lesson }] as [string, { question: Question; lesson: Lesson }]),
  ),
);
/** Finds a question that is still in use. Retired questions return nothing. */
export const findQuestion = (id: string) => activeQuestions.get(id);
