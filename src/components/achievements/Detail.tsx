// Select: the picked card comes up off the table, flips face up and bursts in its tier's colours.
// Locked cards come up face down and give a small wobble instead.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { TIER_POINTS, type Achievement } from '../../achievements';
import { haptic } from '../../lib/haptics';
import { useSwipe } from '../../lib/useSwipe';
import { useI18n } from '../../i18n';
import { colors } from '../../theme';
import { toISODate } from '../../utils/format';
import { IconButton, Txt } from '../ui';
import { CardBack, CardFace, CARD_RATIO, cardRadius, useAchText, useTierName } from './AchievementCard';
import { Burst, Halo, LOOK, Rays } from './TierFx';

const SPRING = { damping: 15, stiffness: 160, mass: 0.9 };
const FLIP_MS = 650;

type From = 'deck' | 'left' | 'right';

function BigCard({ a, w, clock, from }: { a: Achievement; w: number; clock: SharedValue<number>; from: From }) {
  const reduced = useReducedMotion();
  const h = Math.round(w * CARD_RATIO);
  const enter = useSharedValue(reduced ? 1 : 0);
  const flip = useSharedValue(reduced && a.done ? 1 : 0);
  const wobble = useSharedValue(0);
  // Under reduced motion the card is simply shown face up, burst and all.
  const [burst, setBurst] = useState(reduced && a.done);

  useEffect(() => {
    if (reduced) return;
    enter.set(withSpring(1, SPRING));
    if (a.done) {
      flip.set(withDelay(220, withTiming(1, { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) })));
      const id = setTimeout(() => {
        setBurst(true);
        if (a.tier === 'bronze') haptic.tick();
        else if (a.tier === 'silver') haptic.light();
        else haptic.success();
        if (a.tier === 'platinum') setTimeout(haptic.light, 180);
      }, 220 + FLIP_MS * 0.55);
      return () => clearTimeout(id);
    }
    wobble.set(withDelay(300, withSequence(withTiming(-5, { duration: 70 }), withTiming(5, { duration: 90 }), withTiming(-3, { duration: 80 }), withSpring(0))));
    haptic.tick();
  }, [a.done, a.tier, enter, flip, wobble, reduced]);

  const lift = useAnimatedStyle(() => {
    const e = enter.get();
    const dx = from === 'left' ? -w * 1.4 : from === 'right' ? w * 1.4 : 0;
    const dy = from === 'deck' ? h * 0.9 : 0;
    return {
      opacity: interpolate(e, [0, 0.3], [0, 1], 'clamp'),
      transform: [
        { translateX: (1 - e) * dx },
        { translateY: (1 - e) * dy },
        { scale: 0.55 + e * 0.45 },
        { rotate: `${(1 - e) * (from === 'left' ? -12 : 12) + wobble.get()}deg` },
      ],
    };
  });
  // Two faces, back-to-back. Opacity switches at the edge too, for platforms that ignore backface.
  const backStyle = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${flip.get() * 180}deg` }],
  }));
  const faceStyle = useAnimatedStyle(() => ({
    opacity: flip.get() >= 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${flip.get() * 180 - 180}deg` }, { scale: 1 + Math.sin(flip.get() * Math.PI) * 0.08 }],
  }));

  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      {a.done && <Rays tier={a.tier} size={w * 2.2} clock={clock} />}
      <Animated.View style={[{ width: w, height: h }, lift]}>
        {a.done && <Halo tier={a.tier} w={w} h={h} r={cardRadius(w)} clock={clock} />}
        <Animated.View style={[StyleSheet.absoluteFill, { backfaceVisibility: 'hidden' }, backStyle]}>
          <CardBack a={a} w={w} big />
        </Animated.View>
        {a.done && (
          <Animated.View style={[StyleSheet.absoluteFill, { backfaceVisibility: 'hidden' }, faceStyle]}>
            <CardFace a={a} w={w} clock={clock} offset={0} big />
          </Animated.View>
        )}
      </Animated.View>
      {burst && <Burst tier={a.tier} size={w} />}
    </View>
  );
}

export function AchievementDetail({
  list,
  index,
  onIndex,
  onClose,
  clock,
}: {
  list: Achievement[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  clock: SharedValue<number>;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [from, setFrom] = useState<From>('deck');
  const shade = useSharedValue(0);
  const open = index !== null;
  useEffect(() => {
    shade.set(withTiming(open ? 1 : 0, { duration: 220 }));
  }, [open, shade]);
  const close = () => {
    setFrom('deck');
    onClose();
  };
  const shadeStyle = useAnimatedStyle(() => ({ opacity: shade.get() * 0.94 }));

  const a = open ? list[index] : null;
  const w = Math.round(Math.min(width * 0.62, (height - insets.top - insets.bottom) * 0.38, 280));
  const go = (d: -1 | 1) => {
    if (index === null) return;
    const next = (index + d + list.length) % list.length;
    setFrom(d > 0 ? 'right' : 'left');
    haptic.tick();
    onIndex(next);
  };
  // Swipe the card left for the next one, right for the previous one.
  const swipe = useSwipe({ onSwipe: go });

  return (
    <Modal visible={open} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.ink }, shadeStyle]} />
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={t('closeSheet')} />
      {a && (
        <View
          pointerEvents="box-none"
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24, gap: 28 }}>
          <View {...swipe}>
            <BigCard key={a.id} a={a} w={w} clock={clock} from={from} />
          </View>
          <Info key={`i${a.id}`} a={a} />
          <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <IconButton icon="chevron-left" label={t('achPrev')} onPress={() => go(-1)} />
            <Txt size={13} color={colors.onInkMuted} style={{ minWidth: 64, textAlign: 'center' }}>
              {index! + 1} / {list.length}
            </Txt>
            <IconButton icon="chevron-right" label={t('achNext')} onPress={() => go(1)} />
            <IconButton icon="close" label={t('closeSheet')} tone="lime" onPress={close} />
          </View>
        </View>
      )}
    </Modal>
  );
}

function Info({ a }: { a: Achievement }) {
  const { t, date } = useI18n();
  const { name, how } = useAchText(a);
  const tierName = useTierName();
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) p.set(withDelay(a.done ? 520 : 200, withTiming(1, { duration: 320 })));
  }, [p, a.done, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: p.get(), transform: [{ translateY: (1 - p.get()) * 10 }] }));

  const status = a.done
    ? t('achUnlockedOn', { v: date(toISODate(new Date(a.unlockedAt!))) })
    : a.goal
        ? t('achProgress', { v: Math.min(a.value ?? 0, a.goal).toLocaleString(), g: a.goal.toLocaleString() })
        : t('achLocked');
  return (
    <Animated.View pointerEvents="none" style={[{ alignItems: 'center', gap: 6, maxWidth: 340 }, style]}>
      <Txt w="medium" size={13} color={a.done ? LOOK[a.tier].glow : colors.onInkMuted}>
        {tierName(a.tier)} · +{TIER_POINTS[a.tier]} {t('achPts')}
      </Txt>
      <Txt w="semibold" size={24} color={colors.onInk} style={{ textAlign: 'center' }}>
        {name}
      </Txt>
      <Txt size={15} color={colors.onInkMuted} style={{ textAlign: 'center' }}>
        {how}
      </Txt>
      <View style={{ marginTop: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: a.done ? colors.lime : colors.inkSoft }}>
        <Txt w="medium" size={13} color={a.done ? colors.ink : colors.onInk}>
          {status}
        </Txt>
      </View>
    </Animated.View>
  );
}
