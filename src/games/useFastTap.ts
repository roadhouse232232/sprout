import { type PointerEvent, useRef } from 'react';

/**
 * Buttons that act the moment a finger lands, which keeps up with two thumbs.
 * The click that follows a touch is skipped, so one tap never counts twice.
 * Clicks without a touch still work, for VoiceOver and keyboards.
 */
export function useFastTap() {
  const touched = useRef(false);
  return (act: () => void) => ({
    onPointerDown: (event: PointerEvent) => {
      if (event.button) return;
      touched.current = true;
      act();
    },
    onClick: () => {
      if (!touched.current) act();
      touched.current = false;
    },
  });
}
