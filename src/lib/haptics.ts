// Thin, fail-safe wrapper: haptics are a nicety, never a crash (web/simulators may not support them).
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const on = Platform.OS === 'ios' || Platform.OS === 'android';
const safe = (p: () => Promise<void>) => {
  if (on) p().catch(() => {});
};

export const haptic = {
  /** Key taps, chip picks, tab switches. */
  tick: () => safe(() => Haptics.selectionAsync()),
  /** Toggles and confirmations. */
  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
