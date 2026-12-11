// Per-tier looks and effects for achievement cards. Everything here is plain style + Reanimated
// (no className on animated views: NativeWind drops those styles on Android).
//
//   bronze    warm copper face, one glint sweep
//   silver    cool steel face, glint + twinkling sparkles
//   gold      gold face, double glint, more sparkles, pulsing halo
//   platinum  ink face with a sliding holographic sheen, sparkles, halo and light rays
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { Tier } from '../../achievements';
import { colors } from '../../theme';

export interface TierLook {
  face: [string, string, string];
  ink: string;
  muted: string;
  /** Icon disc behind the glyph. */
  disc: string;
  edge: string;
  glow: string;
  sparkle: string;
  /** Particle colours for the reveal burst. */
  burst: string[];
}

export const LOOK: Record<Tier, TierLook> = {
  bronze: {
    face: ['#F7CFA4', '#D08A50', '#8F5428'],
    ink: '#2B1608',
    muted: '#5C3417',
    disc: 'rgba(255,255,255,0.35)',
    edge: 'rgba(255,236,214,0.75)',
    glow: '#E09A5E',
    sparkle: '#FFF1E0',
    burst: ['#F7CFA4', '#D08A50', '#FFE3C4'],
  },
  silver: {
    face: ['#FFFFFF', '#D9DFE7', '#97A2B1'],
    ink: '#1C2430',
    muted: '#4A5566',
    disc: 'rgba(255,255,255,0.55)',
    edge: 'rgba(255,255,255,0.9)',
    glow: '#C9D3E0',
    sparkle: '#FFFFFF',
    burst: ['#FFFFFF', '#C9D3E0', colors.sky],
  },
  gold: {
    face: ['#FFF4B8', '#F4C63D', '#B07D0A'],
    ink: '#352500',
    muted: '#6B4E00',
    disc: 'rgba(255,255,255,0.4)',
    edge: 'rgba(255,248,214,0.9)',
    glow: '#FFD34D',
    sparkle: '#FFFBEA',
    burst: ['#FFE27A', '#F4C63D', '#FFFFFF', colors.lime],
  },
  platinum: {
    face: ['#3A3939', '#201F1F', '#111111'],
    ink: '#FFFFFF',
    muted: '#B9B9B4',
    disc: 'rgba(206,246,46,0.16)',
    edge: 'rgba(206,246,46,0.55)',
    glow: colors.lime,
    sparkle: '#FFFFFF',
    burst: [colors.lime, colors.mint, colors.sky, '#FF8FB1', '#FFD34D', '#FFFFFF'],
  },
};

// Sheen colours for platinum: lime, mint, sky, pink, amber. No violet.
const HOLO = ['rgba(206,246,46,0)', 'rgba(206,246,46,0.55)', 'rgba(48,228,141,0.5)', 'rgba(97,164,244,0.55)', 'rgba(255,143,177,0.5)', 'rgba(255,211,77,0.5)', 'rgba(206,246,46,0)'] as const;

/** 0..1 phase of a shared clock, shifted per card so cards don't shine in unison. */
const phaseOf = (clock: number, offset: number) => {
  'worklet';
  return (clock + offset) % 1;
};

/** A bright diagonal band that sweeps across the card once per cycle. */
export function Glint({ w, h, clock, offset, start = 0, strength = 0.55 }: { w: number; h: number; clock: SharedValue<number>; offset: number; start?: number; strength?: number }) {
  const band = w * 0.42;
  const style = useAnimatedStyle(() => {
    const p = phaseOf(clock.get(), offset);
    // Sweep during a short window of the cycle, rest off-card.
    const t = interpolate(p, [start, start + 0.28], [0, 1], 'clamp');
    return { transform: [{ translateX: interpolate(t, [0, 1], [-band * 1.6, w + band]) }, { rotate: '18deg' }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -h * 0.3, left: 0, width: band, height: h * 1.6 }, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0)', `rgba(255,255,255,${strength})`, 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

/** Platinum's holographic sheen, sliding slowly across the face. */
export function Holo({ w, h, clock, offset }: { w: number; h: number; clock: SharedValue<number>; offset: number }) {
  const style = useAnimatedStyle(() => {
    const p = phaseOf(clock.get(), offset);
    // Back and forth, so the loop has no jump.
    const t = p < 0.5 ? p * 2 : 2 - p * 2;
    return { transform: [{ translateX: interpolate(t, [0, 1], [-w * 2, 0]) }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: w * 3, height: h, opacity: 0.55 }, style]}>
      <LinearGradient colors={HOLO} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const STAR = 'M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z';

function Sparkle({ x, y, size, color, clock, offset }: { x: number; y: number; size: number; color: string; clock: SharedValue<number>; offset: number }) {
  const style = useAnimatedStyle(() => {
    const p = phaseOf(clock.get(), offset);
    // A quick twinkle in a short window of the cycle.
    const t = interpolate(p, [0, 0.08, 0.16], [0, 1, 0], 'clamp');
    return { opacity: t, transform: [{ scale: 0.3 + t * 0.7 }, { rotate: `${t * 45}deg` }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={STAR} fill={color} />
      </Svg>
    </Animated.View>
  );
}

// Fixed spots (fractions of the card) so sparkles land on the face, not on the text.
const SPOTS = [
  [0.82, 0.12],
  [0.16, 0.22],
  [0.74, 0.46],
  [0.24, 0.5],
  [0.9, 0.34],
  [0.1, 0.4],
  [0.58, 0.08],
];
const SPARKLES: Record<Tier, number> = { bronze: 0, silver: 3, gold: 5, platinum: 7 };

export function Sparkles({ tier, w, h, clock, offset, scale = 1 }: { tier: Tier; w: number; h: number; clock: SharedValue<number>; offset: number; scale?: number }) {
  const n = SPARKLES[tier];
  return (
    <>
      {SPOTS.slice(0, n).map(([fx, fy], i) => (
        <Sparkle
          key={i}
          x={fx * w}
          y={fy * h}
          size={(8 + (i % 3) * 3) * scale}
          color={LOOK[tier].sparkle}
          clock={clock}
          offset={offset + 0.37 + i * (1 / (n + 1))}
        />
      ))}
    </>
  );
}

/** Glints and sparkles over the face (platinum's Holo goes under the content, drawn by the card). */
export function FaceFx({ tier, w, h, clock, offset, scale = 1 }: { tier: Tier; w: number; h: number; clock: SharedValue<number>; offset: number; scale?: number }) {
  return (
    <>
      <Glint w={w} h={h} clock={clock} offset={offset} strength={tier === 'bronze' ? 0.4 : 0.6} />
      {(tier === 'gold' || tier === 'platinum') && <Glint w={w * 0.6} h={h} clock={clock} offset={offset} start={0.06} strength={0.9} />}
      <Sparkles tier={tier} w={w} h={h} clock={clock} offset={offset} scale={scale} />
    </>
  );
}

/** Soft glow behind gold and platinum cards, breathing with the clock. */
export function Halo({ tier, w, h, r, clock }: { tier: Tier; w: number; h: number; r: number; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const s = Math.sin(clock.get() * Math.PI * 2) * 0.5 + 0.5;
    return { opacity: 0.12 + s * 0.2, transform: [{ scale: 1 + s * 0.04 }] };
  });
  if (tier !== 'gold' && tier !== 'platinum') return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: -8, top: -8, width: w + 16, height: h + 16, borderRadius: r + 8, backgroundColor: LOOK[tier].glow }, style]}
    />
  );
}

/** Light rays turning slowly behind a platinum or gold card. */
export function Rays({ tier, size, clock }: { tier: Tier; size: number; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${clock.get() * 360}deg` }] }));
  if (tier !== 'gold' && tier !== 'platinum') return null;
  const n = tier === 'platinum' ? 16 : 12;
  const c = size / 2;
  const d = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const b = a + Math.PI / n / 1.6;
    return `M${c} ${c}L${c + Math.cos(a) * c} ${c + Math.sin(a) * c}L${c + Math.cos(b) * c} ${c + Math.sin(b) * c}Z`;
  }).join('');
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, opacity: tier === 'platinum' ? 0.11 : 0.13 }, style]}>
      <Svg width={size} height={size}>
        <Path d={d} fill={LOOK[tier].glow} />
      </Svg>
    </Animated.View>
  );
}

// ---------- the reveal burst (detail view) ----------
const BURST: Record<Tier, { rings: number; particles: number; reach: number }> = {
  bronze: { rings: 1, particles: 8, reach: 0.75 },
  silver: { rings: 1, particles: 14, reach: 0.9 },
  gold: { rings: 2, particles: 20, reach: 1.05 },
  platinum: { rings: 3, particles: 28, reach: 1.2 },
};

function Ring({ size, color, delay }: { size: number; color: string; delay: number }) {
  const t = useSharedValue(0);
  React.useEffect(() => {
    t.set(withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({ opacity: (1 - t.get()) * 0.8, transform: [{ scale: 0.4 + t.get() * 1.1 }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color }, style]}
    />
  );
}

function Particle({ angle, dist, size, color, delay }: { angle: number; dist: number; size: number; color: string; delay: number }) {
  const t = useSharedValue(0);
  React.useEffect(() => {
    t.set(withDelay(delay, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) })));
  }, [t, delay]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      opacity: interpolate(p, [0, 0.1, 0.7, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(angle) * dist * p },
        // A little gravity at the end.
        { translateY: Math.sin(angle) * dist * p + p * p * 40 },
        { rotate: `${p * 240}deg` },
        { scale: 1 - p * 0.4 },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={STAR} fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** One-off burst of rings and star particles when a card is revealed. Centred in its parent. */
export function Burst({ tier, size, delay = 0 }: { tier: Tier; size: number; delay?: number }) {
  const cfg = BURST[tier];
  const look = LOOK[tier];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      {Array.from({ length: cfg.rings }, (_, i) => (
        <Ring key={`r${i}`} size={size * (0.9 + i * 0.25)} color={look.burst[i % look.burst.length]} delay={delay + i * 140} />
      ))}
      {Array.from({ length: cfg.particles }, (_, i) => (
        <Particle
          key={`p${i}`}
          angle={(i / cfg.particles) * Math.PI * 2 + (i % 2) * 0.2}
          dist={size * cfg.reach * (0.55 + ((i * 37) % 10) / 22)}
          size={8 + ((i * 7) % 4) * 4}
          color={look.burst[i % look.burst.length]}
          delay={delay + (i % 4) * 40}
        />
      ))}
    </View>
  );
}
