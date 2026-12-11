// The record form, built for one thumb: amount on a calculator keypad (no OS keyboard jumping in),
// categories one tap away, today as the default date, and one big Save that says what is still missing.
// Used by Home (new records, stays open for the next one) and RecordEdit (edit, then close).
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { PickedImage, store, TxType, Category } from '../db';
import { useCategories } from '../hooks/useStore';
import { track } from '../achievements/events';
import { useI18n } from '../i18n';
import { PressScale, useFeedback } from '@/lib/motion';
import { haptic } from '@/lib/haptics';
import { colors, font, radius } from '../theme';
import { fromISODate, parseBahtToSatang, toISODate } from '../utils/format';
import { CategoryIcon, Icon, Segmented, Txt, type IconName } from './ui';

export interface EntryValue {
  type: TxType;
  amount: string;
  categoryId: number | null;
  date: string;
  note: string;
  image: PickedImage | string | null;
}

export interface SavedInfo {
  id: number;
  type: TxType;
  amount: number;
  category?: Category;
}

const today = () => toISODate(new Date());
const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
};
export const blank = (type: TxType): EntryValue => ({ type, amount: '', categoryId: null, date: today(), note: '', image: null });

/** Applies one keypad press to the typed amount: max 9 whole digits, 2 decimals, one dot. */
export function pressKey(cur: string, k: string): string {
  if (k === 'back') return cur.slice(0, -1);
  if (k === '.') return cur.includes('.') ? cur : (cur || '0') + '.';
  const [whole, frac] = cur.split('.');
  if (frac !== undefined) return frac.length >= 2 ? cur : cur + k;
  if (whole === '0') return k;
  return whole.length >= 9 ? cur : cur + k;
}

/** "12345.5" -> "12,345.5" (keeps what was typed after the dot). */
function pretty(s: string) {
  if (!s) return '0';
  const [w, f] = s.split('.');
  const g = w.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return f !== undefined ? `${g}.${f}` : g;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

function Key({ k, onPress, onLongPress, label }: { k: string; onPress: () => void; onLongPress?: () => void; label?: string }) {
  return (
    <PressScale
      scale={0.92}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="keyboardkey"
      accessibilityLabel={label ?? k}
      style={kp.key}>
      {k === 'back' ? (
        <Icon name="backspace-outline" size={24} color={colors.ink} />
      ) : (
        <Txt w="medium" size={26} color={colors.ink} style={{ lineHeight: 32 }}>
          {k}
        </Txt>
      )}
    </PressScale>
  );
}

function Pill({ icon, label, onPress, active, flex, children, a11y }: { icon: IconName; label?: string; onPress?: () => void; active?: boolean; flex?: boolean; children?: React.ReactNode; a11y?: string }) {
  return (
    <PressScale
      scale={0.96}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      style={[kp.pill, flex && { flex: 1 }, active && { backgroundColor: colors.ink }]}>
      <Icon name={icon} size={18} color={active ? colors.lime : colors.muted} />
      {children ?? (
        <Txt w="medium" size={14} color={active ? colors.onInk : colors.text} numberOfLines={1}>
          {label}
        </Txt>
      )}
    </PressScale>
  );
}

/** Category strip: icon chips scroll sideways, the picked one rings in ink. */
function CategoryStrip({ items, value, onChange }: { items: Category[]; value: number | null; onChange: (id: number) => void }) {
  const { cat } = useI18n();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingHorizontal: 16 }} style={{ marginHorizontal: -16, flexGrow: 0 }}>
      {items.map(c => {
        const on = c.id === value;
        return (
          <PressScale
            key={c.id}
            scale={0.93}
            onPress={() => onChange(c.id)}
            accessibilityRole="radio"
            accessibilityLabel={cat(c)}
            accessibilityState={{ selected: on }}
            style={{ width: 72, alignItems: 'center', gap: 4, paddingVertical: 2 }}>
            <View style={{ borderRadius: 30, borderWidth: 2.5, borderColor: on ? colors.ink : 'transparent', padding: 2 }}>
              <CategoryIcon icon={c.icon} color={c.color} size={46} />
            </View>
            <Txt w={on ? 'medium' : 'regular'} size={12} color={on ? colors.ink : colors.muted} numberOfLines={1} style={{ maxWidth: 68 }}>
              {cat(c)}
            </Txt>
          </PressScale>
        );
      })}
    </ScrollView>
  );
}

export function EntryPad({
  editId,
  initialType = 'EXPENSE',
  openCamera,
  onSaved,
  draft,
  onDraftChange,
}: {
  editId?: number;
  initialType?: TxType;
  openCamera?: boolean;
  onSaved: (info: SavedInfo) => void;
  /** Unsaved values from a previous open (Home keeps them when the sheet closes). */
  draft?: EntryValue | null;
  onDraftChange?: (v: EntryValue) => void;
}) {
  const nav = useNavigation();
  const i = useI18n();
  const { t } = i;
  const { all, active } = useCategories();
  const [v, setV] = useState<EntryValue>(() => {
    if (!draft) return blank(initialType);
    return draft.type === initialType ? draft : { ...draft, type: initialType, categoryId: null };
  });
  useEffect(() => {
    onDraftChange?.(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  const [showDate, setShowDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const amountFx = useFeedback();
  const saveFx = useFeedback();
  const cameraOnce = useRef(false);
  const set = (p: Partial<EntryValue>) => setV(o => ({ ...o, ...p }));

  // Edit: load the record once.
  useEffect(() => {
    if (!editId) return;
    store.getTransaction(editId).then(tx => {
      if (!tx) return;
      const whole = Math.floor(tx.amount / 100);
      const frac = tx.amount % 100;
      setV({
        type: tx.type,
        amount: frac ? `${whole}.${String(frac).padStart(2, '0')}` : String(whole),
        categoryId: tx.categoryId,
        date: tx.date,
        note: tx.note,
        image: tx.attachment,
      });
    });
  }, [editId]);

  const choices = [...active(v.type), ...all.filter(c => c.archived && c.id === v.categoryId && c.type === v.type)];
  const satang = parseBahtToSatang(v.amount);
  const hasAmount = satang > 0;
  const hasCat = v.categoryId != null && choices.some(c => c.id === v.categoryId);
  const ready = hasAmount && hasCat && !saving;
  const income = v.type === 'INCOME';
  const imageUri = typeof v.image === 'string' ? v.image : v.image?.uri;

  // Save button warms up from grey to lime as the form fills (goal-gradient: show how close you are).
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(withTiming(ready ? 1 : 0, { duration: 220 }));
  }, [ready, fill]);
  const saveBg = useAnimatedStyle(() => ({ opacity: fill.get() }));

  const key = (k: string) => {
    const next = pressKey(v.amount, k);
    if (next === v.amount) return haptic.error();
    haptic.tick();
    set({ amount: next });
    amountFx.bump();
  };

  const pick = async (source: 'camera' | 'gallery') => {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert(t('cameraDenied'));
    }
    const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const a = r.canceled ? null : r.assets[0];
    if (a) set({ image: { uri: a.uri, width: a.width, height: a.height } });
  };

  useEffect(() => {
    if (openCamera && !cameraOnce.current) {
      cameraOnce.current = true;
      pick(Platform.OS === 'web' ? 'gallery' : 'camera');
    }
  });

  const receipt = () => {
    if (Platform.OS === 'web') {
      if (imageUri && window.confirm(`${t('remove')}?`)) return set({ image: null });
      return pick('gallery');
    }
    if (!imageUri) {
      return Alert.alert(t('attachImage'), undefined, [
        { text: t('camera'), onPress: () => pick('camera') },
        { text: t('gallery'), onPress: () => pick('gallery') },
        { text: t('cancel'), style: 'cancel' },
      ]);
    }
    Alert.alert(t('receiptOptions'), undefined, [
      { text: t('view'), onPress: () => nav.navigate('ImageViewer', { uri: imageUri }) },
      { text: t('replace'), onPress: () => pick('camera') },
      { text: t('remove'), style: 'destructive', onPress: () => set({ image: null }) },
      { text: t('cancel'), style: 'cancel' },
    ]);
  };

  const save = async () => {
    if (!ready) {
      // Tell, do not just grey out: shake the part that is missing.
      haptic.error();
      if (!hasAmount) amountFx.shake();
      saveFx.shake();
      return;
    }
    setSaving(true);
    try {
      const id = await store.saveTransaction(editId, { type: v.type, amount: satang, categoryId: v.categoryId!, note: v.note, date: v.date }, v.image);
      haptic.success();
      if (editId) track('edit');
      onSaved({ id, type: v.type, amount: satang, category: choices.find(c => c.id === v.categoryId) });
      if (!editId) setV(blank(v.type));
    } catch (e: any) {
      Alert.alert(t('saveError'), String(e?.message ?? e));
    } finally {
      setSaving(false);
    }
  };

  const dateLabel = v.date === today() ? t('today') : v.date === yesterday() ? t('yesterday') : i.date(v.date);
  const saveLabel = saving ? t('saving') : !hasAmount ? t('enterAmount') : !hasCat ? t('pickCategory') : t('save');

  return (
    <Animated.View layout={LinearTransition.springify().damping(22)} style={{ gap: 12 }}>
      <Segmented
        value={v.type}
        onChange={type => {
          haptic.light();
          setV(o => ({ ...o, type, categoryId: null }));
        }}
        options={[
          { value: 'EXPENSE', label: t('expense') },
          { value: 'INCOME', label: t('income') },
        ]}
      />

      {/* Amount */}
      <Animated.View style={[{ alignItems: 'center', justifyContent: 'center', minHeight: 64 }, amountFx.style]} accessibilityLiveRegion="polite" accessibilityLabel={`${t('amount')} ${pretty(v.amount)} ฿`}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Txt w="medium" size={24} color={v.amount ? (income ? colors.income : colors.ink) : colors.faint} style={{ marginTop: 8, marginRight: 4 }}>
            {income ? '+' : ''}฿
          </Txt>
          <Txt
            w="medium"
            size={v.amount.length > 9 ? 42 : 52}
            numberOfLines={1}
            adjustsFontSizeToFit
            color={v.amount ? (income ? colors.income : colors.ink) : colors.faint}
            style={{ letterSpacing: -1.5, fontVariant: ['tabular-nums'] }}>
            {pretty(v.amount)}
          </Txt>
        </View>
      </Animated.View>

      <CategoryStrip
        items={choices}
        value={v.categoryId}
        onChange={id => {
          haptic.tick();
          set({ categoryId: id });
        }}
      />

      {/* Date · note · receipt */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pill icon="calendar-blank-outline" label={dateLabel} active={v.date !== today()} onPress={() => setShowDate(true)} a11y={`${t('date')}: ${i.longDate(v.date)}`} />
        <View style={[kp.pill, { flex: 1, paddingRight: 4 }]}>
          <Icon name="pencil-outline" size={18} color={colors.muted} />
          <TextInput
            value={v.note}
            onChangeText={note => set({ note })}
            placeholder={t('addNote')}
            placeholderTextColor={colors.muted}
            maxLength={120}
            returnKeyType="done"
            accessibilityLabel={t('note')}
            style={{ flex: 1, minWidth: 0, fontFamily: font.regular, fontSize: 14, color: colors.text, paddingVertical: 0, height: 44 }}
          />
        </View>
        <PressScale scale={0.94} onPress={receipt} accessibilityRole="button" accessibilityLabel={t('attachImage')} style={[kp.pill, { width: 44, paddingHorizontal: 0, justifyContent: 'center', overflow: 'hidden' }]}>
          {imageUri ? <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Icon name="camera-outline" size={20} color={colors.ink} />}
        </PressScale>
      </View>
      {showDate && (
        <DateTimePicker
          value={fromISODate(v.date)}
          mode="date"
          maximumDate={new Date(2100, 0, 1)}
          onChange={(_, d) => {
            setShowDate(false);
            if (d) set({ date: toISODate(d) });
          }}
        />
      )}

      {/* Keypad: calculator order, big targets in the thumb zone */}
      <View style={{ gap: 6 }}>
        {[0, 3, 6, 9].map(r => (
          <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
            {KEYS.slice(r, r + 3).map(k => (
          <Key
            key={k}
            k={k}
            label={k === 'back' ? t('backspace') : undefined}
            onPress={() => key(k)}
            onLongPress={
              k === 'back'
                ? () => {
                    haptic.light();
                    set({ amount: '' });
                  }
                : undefined
            }
          />
            ))}
          </View>
        ))}
      </View>

      <Animated.View style={saveFx.style}>
        <PressScale
          scale={0.97}
          onPress={save}
          accessibilityRole="button"
          accessibilityLabel={saveLabel}
          accessibilityState={{ disabled: !ready }}
          style={{ height: 54, borderRadius: radius.pill, backgroundColor: colors.track, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: income ? colors.mint : colors.lime }, saveBg]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={ready ? 'check' : 'arrow-up'} size={20} color={ready ? colors.ink : colors.muted} />
            <Txt w="semibold" size={16} color={ready ? colors.ink : colors.muted}>
              {saveLabel}
            </Txt>
          </View>
        </PressScale>
      </Animated.View>
    </Animated.View>
  );
}

const kp = StyleSheet.create({
  key: { flex: 1, height: 50, borderRadius: 16, backgroundColor: colors.sheet, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.sheet },
});

