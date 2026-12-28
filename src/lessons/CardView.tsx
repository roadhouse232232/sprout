import { Diagram } from '../diagrams/Diagram';
import type { Card } from './schema';

type ReadingCard = Exclude<Card, { type: 'question' }>;

/** Shows any card except a question, which needs the player around it. */
export function CardView({ card, shown }: { card: ReadingCard; shown?: number }) {
  switch (card.type) {
    case 'hook':
      return <p className="hook">{card.text}</p>;
    case 'idea':
    case 'example':
      return (
        <>
          {card.type === 'example' && <p className="kind">Example</p>}
          <h2>{card.title}</h2>
          <p className="reading">{card.text}</p>
        </>
      );
    case 'diagram':
      return (
        <>
          {card.title && <h2>{card.title}</h2>}
          <Diagram card={card} shown={shown} />
        </>
      );
    case 'recap':
      return (
        <>
          <p className="kind">Remember</p>
          <p className="takeaway">{card.takeaway}</p>
          <div className="action">
            <p className="kind">Try it</p>
            <p className="reading">{card.action}</p>
          </div>
        </>
      );
  }
}
