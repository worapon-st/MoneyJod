// Achievements as a card collection (a main tab): pick a deck (tier) or swipe left/right to change
// it, its cards are dealt onto the table, tap one to bring it up and flip it.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { loadAchievements, markAchievementsSeen, TIERS, type Achievement, type Tier } from '../achievements';
import { useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { haptic } from '../lib/haptics';
import { PressScale, useCountUp } from '@/lib/motion';
import { useSwipe } from '@/lib/useSwipe';
import { colors } from '../theme';
import { Txt } from '../components/ui';
import { CardBack, CardFace } from '../components/achievements/AchievementCard';
import { DealIn, DeckStack, type DealFrom } from '../components/achievements/Deck';
import { AchievementDetail } from '../components/achievements/Detail';

const GAP = 10;
const COLS = 3;
const PAD = 20;

/** Unlocked first (newest first), then locked by how close they are. */
const order = (x: Achievement, y: Achievement) =>
  Number(y.done) - Number(x.done) ||
  (y.unlockedAt ?? 0) - (x.unlockedAt ?? 0) ||
  (y.goal && y.value ? y.value / y.goal : 0) - (x.goal && x.value ? x.value / x.goal : 0);

export default function AchievementsScreen() {
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { data } = useStoreQuery(() => loadAchievements(), []);
  const [tier, setTier] = useState<Tier | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  // One clock drives every card's shine, so 40 cards cost one animation.
  const clock = useSharedValue(0);
  useEffect(() => {
    if (!reduced) clock.set(withRepeat(withTiming(1, { duration: 3600, easing: Easing.linear }), -1, false));
  }, [clock, reduced]);
  // Leaving the tab clears the "New" marks (the tab stays mounted, so this is on blur).
  useFocusEffect(useCallback(() => () => void markAchievementsSeen(), []));

  // Open on the deck with something new in it.
  const shown: Tier = tier ?? data?.list.find(a => a.fresh)?.tier ?? 'bronze';
  const cards = useMemo(() => (data?.list ?? []).filter(a => a.tier === shown).sort(order), [data, shown]);
  const points = useCountUp(data?.points ?? 0, 900);

  // Bring a deck: by tapping it (cards fall from the decks) or by swiping (they slide in from the side).
  const [dealFrom, setDealFrom] = useState<DealFrom>('top');
  const pick = (x: Tier, from: DealFrom) => {
    if (x === shown) return;
    haptic.tick();
    setDealFrom(from);
    setTier(x);
  };
  const drag = useSharedValue(0);
  const swipe = useSwipe({
    onSwipe: d => {
      drag.set(withSpring(0, { damping: 18, stiffness: 220 }));
      const next = TIERS.indexOf(shown) + d;
      if (next >= 0 && next < TIERS.length) pick(TIERS[next], d > 0 ? 'right' : 'left');
    },
    onDrag: dx => {
      if (dx === 0) return drag.set(withSpring(0, { damping: 18, stiffness: 220 }));
      const at = TIERS.indexOf(shown);
      const edge = (dx > 0 && at === 0) || (dx < 0 && at === TIERS.length - 1);
      drag.set(dx * (edge ? 0.12 : 0.35));
    },
  });
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateX: drag.get() }] }));

  const inner = Math.min(width, 560) - PAD * 2;
  const cardW = Math.floor((inner - GAP * (COLS - 1)) / COLS);
  const deckW = Math.min(64, Math.floor((inner - 3 * 12) / 4) - 8);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View {...swipe} style={{ width: inner, gap: 20, paddingTop: insets.top + 12 }}>
          <View style={{ minHeight: 48, justifyContent: 'center' }}>
            <Txt w="medium" size={28} numberOfLines={1}>
              {t('achievements')}
            </Txt>
          </View>
          {/* Score */}
          <View style={{ backgroundColor: colors.ink, borderRadius: 28, padding: 20, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View>
                <Txt size={13} color={colors.onInkMuted}>
                  {t('achScore')}
                </Txt>
                <Txt w="medium" size={40} color={colors.onInk} style={{ letterSpacing: -0.8 }}>
                  {points.toLocaleString()}
                  <Txt size={16} color={colors.onInkMuted}>
                    {' '}
                    / {(data?.maxPoints ?? 0).toLocaleString()} {t('achPts')}
                  </Txt>
                </Txt>
              </View>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.inkLine, overflow: 'hidden' }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.lime, width: `${data ? (data.points / data.maxPoints) * 100 : 0}%` }} />
            </View>
            <Txt size={13} color={colors.onInkMuted}>
              {t('achUnlockedCount', { n: data?.unlocked ?? 0, total: data?.list.length ?? 0 })}
            </Txt>
          </View>

          {/* Bring: one deck per tier */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {TIERS.map(x => {
              const all = data?.list.filter(a => a.tier === x) ?? [];
              return (
                <DeckStack
                  key={x}
                  tier={x}
                  w={deckW}
                  total={all.length}
                  unlocked={all.filter(a => a.done).length}
                  selected={x === shown}
                  clock={clock}
                  onPress={() => pick(x, 'top')}
                />
              );
            })}
          </View>

          {/* Show: the dealt cards. Keyed by tier so a new deck deals again. */}
          <Animated.View key={shown} style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }, dragStyle]}>
            {cards.map((a, i) => (
              <DealIn key={a.id} i={i} from={dealFrom}>
                <PressScale
                  scale={0.94}
                  onPress={() => setPicked(i)}
                  accessibilityRole="button"
                  accessibilityLabel={a.secret && !a.done ? t('achSecretName') : a[lang][0]}>
                  {a.done ? <CardFace a={a} w={cardW} clock={clock} offset={(i * 0.137) % 1} /> : <CardBack a={a} w={cardW} />}
                  {a.fresh && (
                    <View pointerEvents="none" style={{ position: 'absolute', top: -8, left: 0, right: 0, alignItems: 'center' }}>
                      <View style={{ backgroundColor: colors.lime, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1, borderWidth: 2, borderColor: colors.bg }}>
                        <Txt w="semibold" size={10} color={colors.ink}>
                          {t('achNew')}
                        </Txt>
                      </View>
                    </View>
                  )}
                </PressScale>
              </DealIn>
            ))}
          </Animated.View>
        </View>
      </ScrollView>

      <AchievementDetail list={cards} index={picked} onIndex={setPicked} onClose={() => setPicked(null)} clock={clock} />
    </View>
  );
}
