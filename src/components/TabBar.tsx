import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Icon, IconName, Txt } from './ui';
import { useI18n } from '../i18n';
import type { Dict } from '../i18n/th';

const TABS: Record<string, { icon: IconName; active: IconName; label: keyof Dict }> = {
  Home: { icon: 'home-outline', active: 'home', label: 'tabHome' },
  Status: { icon: 'wallet-outline', active: 'wallet', label: 'tabStatus' },
  Statistics: { icon: 'chart-donut', active: 'chart-donut', label: 'tabStats' },
  History: { icon: 'history', active: 'history', label: 'tabHistory' },
  Settings: { icon: 'account-outline', active: 'account', label: 'tabSettings' },
};

/** White bar; the active tab pops up in a dark circle with a green ring. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const cfg = TABS[route.name];
        const onPress = () => {
          const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Pressable key={route.key} onPress={onPress} style={s.item} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
            {focused ? (
              <View style={s.activeRing}>
                <View style={s.activeCircle}>
                  <Icon name={cfg.active} size={24} color={colors.accent} />
                </View>
              </View>
            ) : (
              <View style={s.iconBox}>
                <Icon name={cfg.icon} size={24} color={colors.faint} />
              </View>
            )}
            <Txt w={focused ? 'bold' : 'regular'} size={11} color={focused ? colors.text : colors.muted} numberOfLines={1}>
              {t(cfg.label)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.sheet,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 6,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 2, minHeight: 52 },
  iconBox: { width: 44, height: 34, alignItems: 'center', justifyContent: 'center' },
  activeRing: {
    marginTop: -22,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.sheet,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.accent,
  },
  activeCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.hero, alignItems: 'center', justifyContent: 'center' },
});
