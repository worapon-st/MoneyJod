import React, { useEffect } from 'react';
import { View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors } from '../theme';
import { Icon, IconName } from './ui';
import { PressScale } from '@/lib/motion';
import { useI18n } from '../i18n';
import type { Dict } from '../i18n/th';

const TABS: Record<string, { icon: IconName; active: IconName; label: keyof Dict }> = {
  Home: { icon: 'home-outline', active: 'home', label: 'tabHome' },
  Status: { icon: 'wallet-outline', active: 'wallet', label: 'tabStatus' },
  Statistics: { icon: 'chart-donut', active: 'chart-donut', label: 'tabStats' },
  History: { icon: 'history', active: 'history', label: 'tabHistory' },
  Settings: { icon: 'account-outline', active: 'account', label: 'tabSettings' },
};

const SIZE = 52;

function TabDot({ focused, icon }: { focused: boolean; icon: IconName }) {
  const p = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    p.set(withSpring(focused ? 1 : 0, { damping: 16, stiffness: 240 }));
  }, [focused, p]);
  const anim = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.get(), [0, 1], ['#A3A39F', colors.sheet]),
    transform: [{ scale: 0.9 + p.get() * 0.1 }],
  }));
  return (
    <Animated.View style={[{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' }, anim]}>
      <Icon name={icon} size={24} color={focused ? colors.ink : colors.sheet} />
    </Animated.View>
  );
}

/** Floating grey pill of round buttons; the active one turns white. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  return (
    <View style={{ backgroundColor: colors.bg, alignItems: 'center', paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}>
      <View style={{ flexDirection: 'row', gap: 6, padding: 6, borderRadius: 999, backgroundColor: '#D6D6D2' }}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const cfg = TABS[route.name];
          const onPress = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <PressScale key={route.key} scale={0.9} onPress={onPress} accessibilityRole="tab" accessibilityLabel={t(cfg.label)} accessibilityState={{ selected: focused }}>
              <TabDot focused={focused} icon={focused ? cfg.active : cfg.icon} />
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
