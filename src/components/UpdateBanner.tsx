import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Updates from 'expo-updates';
import { store } from '../db';
import { useI18n } from '../i18n';
import { Icon, Txt } from './ui';
import { PressScale } from '@/lib/motion';
import { haptic } from '@/lib/haptics';
import { colors, radius } from '../theme';
import { toISODate } from '../utils/format';

/** Date ('YYYY-MM-DD') of the OTA update now running; null when running the bundle built into the app. */
export function runningUpdateDate(): string | null {
  if (Updates.isEmbeddedLaunch || !Updates.createdAt) return null;
  return toISODate(Updates.createdAt);
}

/** Height the banner takes at the top, so other top toasts can sit under it instead of on it. */
export const UPDATE_BANNER_SPACE = 68;

// Tiny shared flag: is the banner on screen right now?
let shown = false;
const subs = new Set<() => void>();
function setShown(v: boolean) {
  if (v === shown) return;
  shown = v;
  subs.forEach(f => f());
}
export function useUpdateBannerShown() {
  return useSyncExternalStore(
    f => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => shown,
  );
}

const KEY_SEEN = 'lastUpdateId';

/** True for 4 s on the first launch of a newly applied OTA update (not on a fresh APK install). */
function useJustUpdated() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!Updates.isEnabled) return;
    const current = Updates.isEmbeddedLaunch ? 'embedded' : (Updates.updateId ?? 'embedded');
    let timer: ReturnType<typeof setTimeout> | undefined;
    store.getSetting(KEY_SEEN).then(seen => {
      if (seen === current) return;
      store.setSetting(KEY_SEEN, current);
      if (current === 'embedded') return;
      setOn(true);
      timer = setTimeout(() => setOn(false), 4000);
    });
    return () => clearTimeout(timer);
  }, []);
  return on;
}

/**
 * expo-updates downloads new versions in the background on launch. Once one is downloaded
 * (isUpdatePending), offer a restart instead of waiting for the next cold start.
 */
export function UpdateBanner() {
  const { isUpdatePending } = Updates.useUpdates();
  const [hidden, setHidden] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const visible = isUpdatePending && !hidden;
  const justUpdated = useJustUpdated();

  useEffect(() => {
    setShown(visible || justUpdated);
    return () => setShown(false);
  }, [visible, justUpdated]);

  if (!visible) {
    if (!justUpdated) return null;
    return (
      <Animated.View
        entering={FadeInUp.springify().damping(20)}
        exiting={FadeOutUp.duration(180)}
        pointerEvents="none"
        style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16 }}>
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            minHeight: 60,
            backgroundColor: colors.ink,
            borderRadius: radius.pill,
            paddingHorizontal: 18,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          }}>
          <Icon name="check-circle" size={20} color={colors.mint} />
          <Txt w="medium" size={14} color={colors.onInk} style={{ flex: 1 }} numberOfLines={2}>
            {t('updateDone')}
          </Txt>
        </View>
      </Animated.View>
    );
  }

  const restart = async () => {
    haptic.light();
    setRestarting(true);
    try {
      await Updates.reloadAsync();
    } catch {
      setRestarting(false); // stay on the banner; the update applies on the next cold start anyway
    }
  };

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(20)}
      exiting={FadeOutUp.duration(180)}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16 }}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 60,
          backgroundColor: colors.ink,
          borderRadius: radius.pill,
          paddingVertical: 8,
          paddingLeft: 16,
          paddingRight: 8,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}>
        <Icon name="rocket-launch-outline" size={20} color={colors.lime} />
        <Txt w="medium" size={14} color={colors.onInk} style={{ flex: 1 }} numberOfLines={2}>
          {t('updateReady')}
        </Txt>
        <PressScale
          onPress={restart}
          disabled={restarting}
          accessibilityRole="button"
          accessibilityLabel={t('updateRestart')}
          style={{ backgroundColor: colors.lime, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', opacity: restarting ? 0.6 : 1 }}>
          <Txt w="semibold" size={14} color={colors.ink}>
            {t('updateRestart')}
          </Txt>
        </PressScale>
        <PressScale
          onPress={() => {
            haptic.tick();
            setHidden(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('cancel')}
          style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={20} color={colors.onInkMuted} />
        </PressScale>
      </View>
    </Animated.View>
  );
}
