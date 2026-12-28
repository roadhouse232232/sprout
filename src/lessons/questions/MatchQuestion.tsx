import { useState } from 'react';
import type { QuestionOf } from '../schema';
import { Mark } from './Mark';
import type { QuestionProps } from './QuestionView';
import { shuffle, shuffleAway } from './shuffle';

/** Pick a match for the highlighted item. The next open item is then highlighted. */
export function MatchQuestion({ question, answer, onAnswer }: QuestionProps<QuestionOf<'match'>>) {
  const { pairs } = question;
  const [lefts] = useState(() => shuffle(pairs));
  const [rights] = useState(() => shuffleAway(lefts));
  // For each left item, by position, the ID of the chosen right item.
  const [chosen, setChosen] = useState<(string | undefined)[]>(() => pairs.map(() => undefined));
  const [active, setActive] = useState(0);
  const rightText = (id: string | undefined) => pairs.find((pair) => pair.id === id)?.right;

  if (answer) {
    return (
      <ul className="choices" aria-label="The right pairs">
        {pairs.map((pair, i) => {
          const given = answer.given[i];
          return (
            <li key={pair.id} className="choice" data-result={given === pair.id ? 'right' : 'wrong'}>
              <strong>{pair.left}</strong>
              <span>{pair.right}</span>
              {given === pair.id ? <Mark right>Right match</Mark> : <Mark>You chose: {rightText(given)}</Mark>}
            </li>
          );
        })}
      </ul>
    );
  }

  function choose(id: string) {
    const next = chosen.map((value, i) => (i === active ? id : value === id ? undefined : value));
    setChosen(next);
    const open = next.findIndex((value) => value === undefined);
    if (open >= 0) setActive(open);
  }
  const complete = chosen.every((id) => id !== undefined);

  return (
    <>
      <div className="choices" role="group" aria-label="Items to match">
        {lefts.map((pair, i) => (
          <button
            key={pair.id}
            type="button"
            className="choice"
            aria-pressed={i === active}
            aria-label={`${pair.left}, ${rightText(chosen[i]) ? `matched with ${rightText(chosen[i])}` : 'not matched yet'}`}
            onClick={() => setActive(i)}
          >
            <strong>{pair.left}</strong>
            <span className={chosen[i] ? undefined : 'hint'}>{rightText(chosen[i]) ?? 'Not matched yet'}</span>
          </button>
        ))}
      </div>
      <p className="hint">
        Pick a match for <strong>{lefts[active]!.left}</strong>
      </p>
      <div className="pool" role="group" aria-label={`Matches for ${lefts[active]!.left}`}>
        {rights.map((pair) => (
          <button
            key={pair.id}
            type="button"
            className="chip"
            data-used={chosen.includes(pair.id) || undefined}
            aria-pressed={chosen[active] === pair.id}
            onClick={() => choose(pair.id)}
          >
            {pair.right}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="button"
        disabled={!complete}
        onClick={() => {
          const given = pairs.map((pair) => chosen[lefts.indexOf(pair)]!);
          onAnswer({ given, right: pairs.every((pair, i) => pair.id === given[i]) });
        }}
      >
        Check matches
      </button>
    </>
  );
}
