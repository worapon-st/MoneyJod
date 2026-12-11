// Small motion layer in the spirit of Animate UI: springy press, enter-once, count-up.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 };

/**
 * Pressable that dips to `scale` while held.
 * Built on React Native's own Pressable on purpose: NativeWind styles it natively. A Reanimated
 * animated Pressable registered with cssInterop lost ALL its styling on Android (className and
 * style), which collapsed every row, button and tab into a vertical stack. Web hid the bug.
 * `style` stays a plain style (never a function): NativeWind can't merge a style function with
 * a className, and drops the styles when it gets one.
 */
export function PressScale({
  scale = 0.96,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scale?: number; className?: string }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      {...rest}
      onPressIn={e => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[style, pressed && { transform: [{ scale }] }]}
    />
  );
}

/** Fades up once when mounted; `i` staggers siblings. */
export function Enter({ i = 0, children, className, style }: { i?: number; children: React.ReactNode; className?: string; style?: object }) {
  return (
    <Animated.View entering={FadeInDown.delay(i * 60).springify().damping(20).stiffness(180)} className={className} style={style}>
      {children}
    </Animated.View>
  );
}

/** A quick bump (scale) for feedback on a value change, and a sideways shake for "not yet". */
export function useFeedback() {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { scale: scale.get() }] }));
  return {
    style,
    bump: () => {
      if (reduced) return;
      scale.set(withSequence(withTiming(1.035, { duration: 70 }), withSpring(1, SPRING)));
    },
    shake: () => {
      if (reduced) return;
      x.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 70 }), withTiming(-5, { duration: 60 }), withSpring(0, SPRING)));
    },
  };
}

/** Counts from the last shown value to `value` over ~600 ms. */
export function useCountUp(value: number, ms = 600) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced) {
      from.current = value;
      return;
    }
    const start = from.current;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, reduced]);
  return reduced ? value : shown;
}
