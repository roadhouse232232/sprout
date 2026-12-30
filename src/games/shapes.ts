/** Shapes that are easy to tell apart, even when small. */
export const clearShapes = ['circle', 'square', 'triangle', 'diamond', 'star', 'plus', 'heart', 'moon', 'drop', 'arrow'] as const;

/** Shapes that look different at every angle, so a turn can always be seen. */
export const pointingShapes = ['arrow', 'drop', 'heart', 'moon'] as const;

/** Corner points of shapes that never match their own mirror image, however they are turned. */
export const mirrorShapes = {
  'letter L': [[30, 10], [54, 10], [54, 66], [80, 66], [80, 90], [30, 90]],
  'letter P': [[28, 10], [76, 10], [76, 62], [52, 62], [52, 90], [28, 90]],
  'letter F': [[24, 10], [80, 10], [80, 29], [46, 29], [46, 45], [68, 45], [68, 63], [46, 63], [46, 90], [24, 90]],
} as const;

export type MirrorShape = keyof typeof mirrorShapes;
export type ShapeName = (typeof clearShapes)[number] | 'hexagon' | 'octagon' | 'six-point star' | MirrorShape;

export interface Figure {
  shape: ShapeName;
  /** Degrees clockwise. */
  turn?: number;
  outline?: boolean;
  mirrored?: boolean;
}

/** What VoiceOver says for a figure. */
export const figureWords = ({ shape, turn, outline, mirrored }: Figure): string =>
  [outline && 'outlined', mirrored && 'mirrored', shape, turn && `turned ${turn} degrees`].filter(Boolean).join(' ');
