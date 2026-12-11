// The deck: one stack per tier to pick from, and the deal that brings its cards onto the table.
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import type { Tier } from '../../achievements';
import { PressScale } from '@/lib/motion';
import { colors } from '../../theme';
import { Hatch, Txt } from '../ui';
import { LOOK, Glint } from './TierFx';
import { useTierName } from './AchievementCard';

const SPRING = { damping: 16, stiffness: 180, mass: 0.8 };

/** A small stack of three cards; the picked one lifts and fans out. */
export function DeckStack({
  tier,
  total,
  unlocked,
  selected,
  onPress,
  clock,
  w,
}: {
  tier: Tier;
  total: number;
  unlocked: number;
  selected: boolean;
  onPress: () => void;
  clock: SharedValue<number>;
  w: number;
}) {
  const h = Math.round(w * 1.4);
  const r = Math.round(w * 0.12);
  const look = LOOK[tier];
  const tierName = useTierName();
  const lift = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    lift.set(withSpring(selected ? 1 : 0, SPRING));
  }, [selected, lift]);

  const top = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() * 10 }, { scale: 1 + lift.get() * 0.04 }] }));
  const mid = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() * 5 }, { rotate: `${-4 - lift.get() * 7}deg` }, { translateX: -lift.get() * 4 }] }));
  const low = useAnimatedStyle(() => ({ transform: [{ rotate: `${5 + lift.get() * 7}deg` }, { translateX: lift.get() * 4 }] }));

  const back = (
    <View style={{ width: w, height: h, borderRadius: r, overflow: 'hidden', backgroundColor: colors.ink, borderWidth: 1, borderColor: colors.inkLine }}>
      <View style={[StyleSheet.absoluteFill, { opacity: 0.5 }]}>
        <Hatch color={colors.inkLine} />
      </View>
      <View style={{ height: 4, backgroundColor: look.glow }} />
    </View>
  );
  const face = (
    <View style={{ width: w, height: h, borderRadius: r, overflow: 'hidden' }}>
      <LinearGradient colors={look.face} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { margin: 3, borderRadius: r - 2, borderWidth: 1, borderColor: look.edge }]} />
      <Glint w={w} h={h} clock={clock} offset={{ bronze: 0, silver: 0.25, gold: 0.5, platinum: 0.75 }[tier]} />
    </View>
  );

  return (
    <PressScale
      onPress={onPress}
      scale={0.95}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${tierName(tier)}, ${unlocked} / ${total}`}
      style={{ flex: 1, alignItems: 'center', gap: 10, paddingTop: 14, paddingBottom: 4, minHeight: 44 }}>
      <View style={{ width: w, height: h }}>
        <Animated.View style={[{ position: 'absolute' }, low]}>{back}</Animated.View>
        <Animated.View style={[{ position: 'absolute' }, mid]}>{back}</Animated.View>
        <Animated.View style={[{ position: 'absolute' }, top]}>{unlocked > 0 ? face : back}</Animated.View>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Txt w="medium" size={13} color={selected ? colors.text : colors.muted} numberOfLines={1}>
          {tierName(tier)}
        </Txt>
        <Txt size={12} color={colors.muted}>
          {unlocked}/{total}
        </Txt>
      </View>
      <View style={{ width: 18, height: 3, borderRadius: 2, backgroundColor: selected ? colors.ink : 'transparent' }} />
    </PressScale>
  );
}

/**
 * Deals one card onto the table: it flies down from the deck with a turn and settles.
 * Only the first rows wait their turn; cards further down arrive together.
 */
export type DealFrom = 'top' | 'left' | 'right';

export function DealIn({ i, from = 'top', children }: { i: number; from?: DealFrom; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) p.set(withDelay(Math.min(i, 11) * 45, withSpring(1, SPRING)));
  }, [i, p, reduced]);
  const turn = i % 3 === 0 ? -16 : i % 3 === 1 ? 10 : 18;
  const style = useAnimatedStyle(() => {
    const v = p.get();
    return {
      opacity: interpolate(v, [0, 0.25], [0, 1], 'clamp'),
      transform: [
        { translateX: from === 'top' ? 0 : (1 - v) * (from === 'right' ? 420 : -420) },
        { translateY: from === 'top' ? (1 - v) * -260 : 0 },
        { rotate: `${(1 - v) * (from === 'top' ? turn : from === 'right' ? 14 : -14)}deg` },
        { scale: 0.7 + v * 0.3 },
      ],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}
