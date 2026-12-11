// Bottom sheet: springs up on open, slides down on close. Close by the backdrop, the ✕,
// Android back, or dragging the handle down. Built on RN Modal so it also covers the tab bar.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { Icon, Txt } from './ui';
import { PressScale } from '@/lib/motion';

const OPEN = { damping: 24, stiffness: 240, mass: 0.8 };
const CLOSE_MS = 220;

export function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  const p = useSharedValue(0); // 0 = hidden, 1 = open
  const drag = useSharedValue(0); // px pulled down by the finger
  const h = useSharedValue(900); // sheet height, measured
  // A drag past the threshold asks to close; the request is handled in an effect (keeps onClose out of the responder).
  const [dragClose, setDragClose] = useState(0);
  useEffect(() => {
    if (dragClose) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragClose]);

  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) {
      drag.set(0);
      p.set(withSpring(1, OPEN));
      return;
    }
    p.set(withTiming(0, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }));
    const id = setTimeout(() => {
      setMounted(false);
      drag.set(0);
    }, CLOSE_MS + 40);
    return () => clearTimeout(id);
  }, [open, p, drag]);

  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.set(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120 || g.vy > 1.1) setDragClose(n => n + 1);
        else drag.set(withSpring(0, OPEN));
      },
      onPanResponderTerminate: () => drag.set(withSpring(0, OPEN)),
    }),
  );

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.get()) * h.get() + drag.get() }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: p.get() * Math.max(0, 1 - drag.get() / (h.get() || 1)) }));

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,20,20,0.5)' }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View
          onLayout={e => h.set(e.nativeEvent.layout.height)}
          accessibilityViewIsModal
          style={[
            {
              maxHeight: '94%',
              backgroundColor: colors.bg,
              borderTopLeftRadius: radius.sheet,
              borderTopRightRadius: radius.sheet,
              paddingBottom: Math.max(insets.bottom, 12),
            },
            sheetStyle,
          ]}>
          {/* Grab area: handle + title row. Only this part drags, so the keypad never fights the gesture. */}
          <View {...pan.panHandlers} style={{ paddingTop: 8, paddingHorizontal: 16, paddingBottom: 4 }}>
            <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.faint, marginBottom: 6 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
              <Txt w="medium" size={18} style={{ flex: 1 }} numberOfLines={1}>
                {title}
              </Txt>
              <PressScale onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sheet, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chevron-down" size={24} color={colors.text} />
              </PressScale>
            </View>
          </View>
          <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>{children}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
