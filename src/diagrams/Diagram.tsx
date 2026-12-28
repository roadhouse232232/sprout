import type { CSSProperties, ReactNode } from 'react';
import { icons } from './icons';
import type { DiagramCard } from './schema';
import './diagrams.css';

type DataOf<T extends DiagramCard['template']> = Extract<DiagramCard, { template: T }>['data'];
/** Hides a part that has not been revealed yet, without moving the others. */
type Part = (index: number) => { 'data-waiting': boolean | undefined };

/** How many taps a step-by-step reveal takes. */
export function partCount(card: DiagramCard): number {
  switch (card.template) {
    case 'steps':
    case 'cycle':
    case 'bars':
      return card.data.items.length;
    case 'pyramid':
      return card.data.levels.length;
    case 'timeline':
      return card.data.events.length;
    case 'scale':
      return card.data.markers.length;
    case 'parts':
      return card.data.parts.length;
    case 'matrix2x2':
      return 4;
    case 'compare':
      return 2;
    case 'spotlight':
      return 1;
  }
}

/**
 * Shapes are SVG and CSS; words are ordinary text, so they wrap and grow with the
 * iPhone text size. VoiceOver reads the card's `alt` as one description.
 */
export function Diagram({ card, shown = Infinity }: { card: DiagramCard; shown?: number }) {
  const part: Part = (index) => ({ 'data-waiting': index >= shown || undefined });
  return (
    <div className={`diagram d-${card.template}`} role="img" aria-label={card.alt}>
      {draw(card, part)}
    </div>
  );
}

function draw(card: DiagramCard, part: Part): ReactNode {
  switch (card.template) {
    case 'steps':
      return <Steps data={card.data} part={part} />;
    case 'cycle':
      return <Cycle data={card.data} part={part} />;
    case 'compare':
      return <Compare data={card.data} part={part} />;
    case 'matrix2x2':
      return <Matrix data={card.data} part={part} />;
    case 'pyramid':
      return <Pyramid data={card.data} part={part} />;
    case 'timeline':
      return <Timeline data={card.data} part={part} />;
    case 'scale':
      return <Scale data={card.data} part={part} />;
    case 'parts':
      return <Parts data={card.data} part={part} />;
    case 'bars':
      return <Bars data={card.data} part={part} />;
    case 'spotlight':
      return <Spotlight data={card.data} />;
  }
}

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

function Steps({ data, part }: { data: DataOf<'steps'>; part: Part }) {
  return data.items.map((item, i) => (
    <div key={i} className="step" {...part(i)}>
      <span className="badge">{i + 1}</span>
      <div>
        <strong>{item.title}</strong>
        <p>{item.text}</p>
      </div>
    </div>
  ));
}

function Cycle({ data, part }: { data: DataOf<'cycle'>; part: Part }) {
  const count = data.items.length;
  const point = (turn: number, radius = 74) => {
    const angle = turn * 2 * Math.PI - Math.PI / 2;
    return [100 + radius * Math.cos(angle), 100 + radius * Math.sin(angle)] as const;
  };
  const gap = 0.062;
  return (
    <>
      <svg viewBox="0 0 200 200" className="ring">
        {data.items.map((_, i) => {
          const [x, y] = point(i / count);
          const [x1, y1] = point(i / count + gap);
          const end = (i + 1) / count - gap;
          const [x2, y2] = point(end);
          const heading = end * 360;
          return (
            <g key={i} {...part(i)}>
              <path className="arc" d={`M${x1} ${y1}A74 74 0 0 1 ${x2} ${y2}`} />
              <path className="head" d="M-7-6 3 0-7 6Z" transform={`translate(${x2} ${y2}) rotate(${heading})`} />
              <circle className="dot" cx={x} cy={y} r="19" />
              <text x={x} y={y} dy=".36em">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      {data.items.map((item, i) => (
        <div key={i} className="legend" {...part(i)}>
          <span className="badge">{i + 1}</span>
          <p>{item}</p>
        </div>
      ))}
    </>
  );
}

function Compare({ data, part }: { data: DataOf<'compare'>; part: Part }) {
  return [data.left, data.right].map((side, i) => (
    <div key={i} className="side" {...part(i)}>
      <strong>{side.title}</strong>
      <p>{side.text}</p>
    </div>
  ));
}

function Matrix({ data, part }: { data: DataOf<'matrix2x2'>; part: Part }) {
  return (
    <>
      <div className="column">{data.columns[0]}</div>
      <div className="column">{data.columns[1]}</div>
      {data.cells.map((cell, i) => [
        i % 2 === 0 && (
          <div key={`row${i}`} className="row">
            {data.rows[i / 2]}
          </div>
        ),
        <div key={i} className="cell" {...part(i)}>
          {cell}
        </div>,
      ])}
    </>
  );
}

function Pyramid({ data, part }: { data: DataOf<'pyramid'>; part: Part }) {
  const last = data.levels.length - 1;
  return data.levels.map((level, i) => (
    // Reveals from the base up.
    <div key={i} className="level" style={vars({ '--width': `${46 + (54 * i) / last}%` })} {...part(last - i)}>
      {level}
    </div>
  ));
}

function Timeline({ data, part }: { data: DataOf<'timeline'>; part: Part }) {
  return data.events.map((event, i) => (
    <div key={i} className="event" {...part(i)}>
      <strong>{event.when}</strong>
      <p>{event.text}</p>
    </div>
  ));
}

function Scale({ data, part }: { data: DataOf<'scale'>; part: Part }) {
  return (
    <>
      <div className="track">
        {data.markers.map((marker, i) => (
          <span key={i} className="badge" style={vars({ '--at': marker.at })} {...part(i)}>
            {i + 1}
          </span>
        ))}
      </div>
      <div className="ends">
        <span>{data.min}</span>
        <span>{data.max}</span>
      </div>
      {data.markers.map((marker, i) => (
        <div key={i} className="legend" {...part(i)}>
          <span className="badge">{i + 1}</span>
          <p>{marker.label}</p>
        </div>
      ))}
    </>
  );
}

function Parts({ data, part }: { data: DataOf<'parts'>; part: Part }) {
  return (
    <>
      <strong className="whole">{data.whole}</strong>
      <div className="branches">
        {data.parts.map((item, i) => (
          <div key={i} className="branch" {...part(i)}>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function Bars({ data, part }: { data: DataOf<'bars'>; part: Part }) {
  const largest = Math.max(...data.items.map((item) => item.value));
  // A full bar means 100% for percentages, otherwise the largest value.
  const full = data.suffix === '%' ? Math.max(100, largest) : largest;
  return data.items.map((item, i) => (
    <div key={i} className="bar" {...part(i)}>
      <span>{item.label}</span>
      <strong>
        {data.prefix}
        {item.value.toLocaleString('en-US')}
        {data.suffix}
      </strong>
      <div className="rail">
        <div style={vars({ '--width': `${(100 * item.value) / full}%` })} />
      </div>
    </div>
  ));
}

function Spotlight({ data }: { data: DataOf<'spotlight'> }) {
  return (
    <>
      <svg viewBox="0 0 24 24">{icons[data.icon]}</svg>
      <strong>{data.phrase}</strong>
    </>
  );
}
