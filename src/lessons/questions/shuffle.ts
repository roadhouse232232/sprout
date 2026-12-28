export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Never returns the original order. Needs at least two different items. */
export function shuffleAway<T>(items: readonly T[]): T[] {
  const result = shuffle(items);
  if (items.length > 1 && result.every((item, i) => item === items[i])) result.push(result.shift()!);
  return result;
}
