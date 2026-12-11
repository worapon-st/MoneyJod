// Horizontal swipe on a View, from the plain responder props (no PanResponder). It only claims
// the touch once the move is clearly sideways, so vertical scrolling and taps still work.
import { useRef } from 'react';
import type { GestureResponderEvent, ViewProps } from 'react-native';

export function useSwipe({ onSwipe, onDrag, threshold = 50 }: { onSwipe: (dir: 1 | -1) => void; onDrag?: (dx: number) => void; threshold?: number }) {
  const start = useRef({ x: 0, y: 0 });
  const dx = (e: GestureResponderEvent) => e.nativeEvent.pageX - start.current.x;
  const end = (e: GestureResponderEvent) => {
    const d = dx(e);
    onDrag?.(0);
    // Swipe left (finger moves left) = next.
    if (d < -threshold) onSwipe(1);
    else if (d > threshold) onSwipe(-1);
  };
  const props: ViewProps = {
    // Runs on every press (touch and mouse) before any child claims it; never claims itself.
    onStartShouldSetResponderCapture: e => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      return false;
    },
    onMoveShouldSetResponderCapture: e => {
      const x = Math.abs(dx(e));
      const y = Math.abs(e.nativeEvent.pageY - start.current.y);
      return x > 14 && x > y * 1.5;
    },
    onResponderMove: e => onDrag?.(dx(e)),
    onResponderRelease: end,
    onResponderTerminationRequest: () => false,
    onResponderTerminate: () => onDrag?.(0),
  };
  return props;
}
