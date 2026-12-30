import { type Figure, mirrorShapes, type MirrorShape, type ShapeName } from './shapes';

/** Corners evenly spaced around the middle. With `inner`, every second corner sits closer in, as in a star. */
function ring(count: number, radius: number, inner = radius): string {
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    const r = i % 2 ? inner : radius;
    return `${(50 + r * Math.cos(angle)).toFixed(1)} ${(50 + r * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
}
const corners = (name: MirrorShape) => `M${mirrorShapes[name].map((point) => point.join(' ')).join('L')}Z`;

const paths: Record<ShapeName, string> = {
  circle: 'M50 12a38 38 0 1 0 0 76 38 38 0 0 0 0-76Z',
  square: 'M17 17H83V83H17Z',
  triangle: 'M50 14 90 84H10Z',
  diamond: 'M50 6 82 50 50 94 18 50Z',
  star: ring(10, 44, 19),
  plus: 'M36 10H64V36H90V64H64V90H36V64H10V36H36Z',
  heart: 'M50 88C22 66 10 52 10 35 10 14 38 8 50 29 62 8 90 14 90 35 90 52 78 66 50 88Z',
  moon: 'M66 10A41 41 0 1 0 66 90 48 48 0 0 1 66 10Z',
  drop: 'M50 8C62 30 78 44 78 62A28 28 0 0 1 22 62C22 44 38 30 50 8Z',
  arrow: 'M50 8 86 48H64V92H36V48H14Z',
  hexagon: ring(6, 42),
  octagon: ring(8, 42),
  'six-point star': ring(12, 44, 23),
  'letter L': corners('letter L'),
  'letter P': corners('letter P'),
  'letter F': corners('letter F'),
};

/** Decoration only: whatever contains it must say what it is. */
export function ShapeIcon({ shape, turn = 0, outline, mirrored }: Figure) {
  return (
    <svg viewBox="0 0 100 100" className="shape" data-outline={outline || undefined} aria-hidden="true">
      <path d={paths[shape]} transform={`rotate(${turn} 50 50)${mirrored ? ' translate(100 0) scale(-1 1)' : ''}`} />
    </svg>
  );
}
