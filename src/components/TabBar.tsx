import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors } from '../theme';
import { Icon, IconName, Txt } from './ui';
import { PressScale } from '@/lib/motion';
import { useI18n } from '../i18n';
import type { Dict } from '../i18n/th';
import { track } from '../achievements/events';
import { todayISO } from '../db/stats';

const TABS: Record<string, { icon: IconName; active: IconName; label: keyof Dict }> = {
  Home: { icon: 'home-outline', active: 'home', label: 'tabHome' },
  Statistics: { icon: 'chart-box-outline', active: 'chart-box', label: 'tabStats' },
  Achievements: { icon: 'cards-outline', active: 'cards', label: 'tabAchievements' },
  History: { icon: 'format-list-bulleted', active: 'format-list-bulleted', label: 'tabHistory' },
  Settings: { icon: 'cog-outline', active: 'cog', label: 'tabSettings' },
};

const PAD = 6;
const SPRING = { damping: 22, stiffness: 260, mass: 0.7 };

/** White bar, icon + label on every tab; an ink pill slides to the active one. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [w, setW] = useState(0);
  const n = state.routes.length;
  const seg = w ? (w - PAD * 2) / n : 0;
  const x = useSharedValue(0);
  // Jump into place on first layout (e.g. after a theme switch re-mounts the bar), slide after.
  const placed = useRef(false);
  useEffect(() => {
    if (!seg) return;
    if (placed.current) x.set(withSpring(state.index * seg, SPRING));
    else x.set(state.index * seg);
    placed.current = true;
  }, [state.index, seg, x]);
  const current = state.routes[state.index].name;
  useEffect(() => {
    track('tab', current);
    if (current === 'Statistics') track('statsDay', todayISO());
  }, [current]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View style={{ backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist" style={{ flexDirection: 'row', padding: PAD, borderRadius: 999, backgroundColor: colors.sheet }}>
        {seg > 0 && <Animated.View style={[{ position: 'absolute', top: PAD, bottom: PAD, left: PAD, width: seg, borderRadius: 999, backgroundColor: colors.ink }, thumb]} />}
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const cfg = TABS[route.name];
          const onPress = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };
          return (
            <PressScale
              key={route.key}
              scale={0.94}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityLabel={t(cfg.label)}
              accessibilityState={{ selected: focused }}
              style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
              <Icon name={focused ? cfg.active : cfg.icon} size={22} color={focused ? colors.lime : colors.muted} />
              <Txt w="medium" size={11} color={focused ? colors.onInk : colors.muted} numberOfLines={1} style={{ lineHeight: 14 }}>
                {t(cfg.label)}
              </Txt>
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
