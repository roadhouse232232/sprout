// npm run validate       checks all content
// npm run register-ids   also adds new IDs to id-registry.json. It never removes any
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validateContent } from './validate.ts';

const content = new URL('../content/', import.meta.url);
const lessonsFolder = new URL('lessons/', content);
const registryFile = new URL('id-registry.json', content);
const readJson = async (file: URL) => JSON.parse(await readFile(file, 'utf8')) as unknown;

const paths = (await readdir(fileURLToPath(lessonsFolder), { recursive: true }))
  .filter((path) => path.endsWith('.json'))
  .sort();
const lessons = await Promise.all(
  paths.map(async (path) => ({ path, json: await readJson(new URL(path, lessonsFolder)) })),
);
const topics = await readJson(new URL('topics.json', content));
let registry = await readJson(registryFile);

if (process.argv.includes('--register')) {
  const known = registry as string[];
  const added = validateContent({ topics, lessons, registry }).ids.filter((id) => !known.includes(id));
  registry = [...known, ...new Set(added)];
  await writeFile(registryFile, `${JSON.stringify(registry, null, 2)}\n`);
  console.log(`Added ${added.length} new IDs`);
}

const { problems } = validateContent({ topics, lessons, registry });
for (const problem of problems) console.error(`✗ ${problem}`);
if (problems.length) {
  console.error(`\n${problems.length} content problem(s) found`);
  process.exit(1);
}
console.log(`✓ ${lessons.length} lesson(s) passed`);
