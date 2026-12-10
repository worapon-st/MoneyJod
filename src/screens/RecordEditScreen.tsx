import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PickedImage, store, TxType } from '../db';
import { useCategories } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Button, CategoryIcon, Icon, Segmented, st, Txt } from '../components/ui';
import { PressScale } from '@/lib/motion';
import { colors, font, radius, space } from '../theme';
import { fromISODate, parseBahtToSatang, satangToInput, toISODate } from '../utils/format';
import type { RootScreenProps } from '../navigation';

export default function RecordEditScreen({ route, navigation }: RootScreenProps<'RecordEdit'>) {
  const editId = route.params?.id;
  const { t, cat, longDate } = useI18n();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<TxType>(route.params?.type ?? 'EXPENSE');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [date, setDate] = useState(toISODate(new Date()));
  const [note, setNote] = useState('');
  const [image, setImage] = useState<PickedImage | string | null>(null);
  const [showDate, setShowDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const { all, active } = useCategories();
  const cameraOnce = useRef(false);

  useEffect(() => {
    navigation.setOptions({ title: editId ? t('editRecord') : t('newRecord') });
  }, [editId, navigation, t]);

  useEffect(() => {
    if (!editId) return;
    store.getTransaction(editId).then(tx => {
      if (!tx) return;
      setType(tx.type);
      setAmount(satangToInput(tx.amount));
      setCategoryId(tx.categoryId);
      setDate(tx.date);
      setNote(tx.note);
      setImage(tx.attachment);
    });
  }, [editId]);

  const pick = async (source: 'camera' | 'gallery') => {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert(t('cameraDenied'));
    }
    const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const a = r.canceled ? null : r.assets[0];
    if (a) setImage({ uri: a.uri, width: a.width, height: a.height });
  };

  // "Receipt" quick action opens the camera right away.
  useEffect(() => {
    if (route.params?.camera && !cameraOnce.current) {
      cameraOnce.current = true;
      pick(Platform.OS === 'web' ? 'gallery' : 'camera');
    }
  });

  const chooseImage = () =>
    Platform.OS === 'web'
      ? pick('gallery')
      : Alert.alert(t('attachImage'), undefined, [
          { text: t('camera'), onPress: () => pick('camera') },
          { text: t('gallery'), onPress: () => pick('gallery') },
          { text: t('cancel'), style: 'cancel' },
        ]);

  const choices = [...active(type), ...all.filter(c => c.archived && c.id === categoryId && c.type === type)];
  const imageUri = typeof image === 'string' ? image : image?.uri;

  const save = async () => {
    const satang = parseBahtToSatang(amount);
    if (!(satang > 0)) return Alert.alert(t('amountError'));
    if (categoryId == null || !choices.some(c => c.id === categoryId)) return Alert.alert(t('categoryError'));
    setSaving(true);
    try {
      await store.saveTransaction(editId, { type, amount: satang, categoryId, note, date }, image);
      navigation.goBack();
    } catch (e: any) {
      Alert.alert(t('saveError'), String(e?.message ?? e));
    } finally {
      setSaving(false);
    }
  };

  const accent = type === 'INCOME' ? colors.income : colors.text;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.sheet }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xl }} keyboardShouldPersistTaps="handled">
        <Segmented
          value={type}
          onChange={v => {
            setType(v);
            setCategoryId(null);
          }}
          options={[
            { value: 'EXPENSE', label: t('expense') },
            { value: 'INCOME', label: t('income') },
          ]}
        />

        <View style={{ alignItems: 'center' }}>
          <Txt size={13} color={colors.muted}>
            {t('amount')} (฿)
          </Txt>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={colors.faint}
            autoFocus={!editId && !route.params?.camera}
            style={{ fontFamily: font.medium, fontSize: 52, letterSpacing: -1, color: accent, textAlign: 'center', minWidth: 200, paddingVertical: 4 }}
          />
        </View>

        <View>
          <Txt w="medium" size={15} style={st.label}>
            {t('category')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
            {choices.map(c => {
              const on = c.id === categoryId;
              return (
                <PressScale key={c.id} onPress={() => setCategoryId(c.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ width: '25%', alignItems: 'center', gap: 6 }}>
                  <View style={{ borderRadius: 30, borderWidth: 2.5, borderColor: on ? colors.ink : 'transparent', padding: 2 }}>
                    <CategoryIcon icon={c.icon} color={c.color} size={48} />
                  </View>
                  <Txt w={on ? 'medium' : 'regular'} size={12} numberOfLines={1} style={{ maxWidth: '92%' }}>
                    {cat(c)}
                  </Txt>
                </PressScale>
              );
            })}
          </View>
        </View>

        <View style={{ gap: space.md }}>
          <Pressable onPress={() => setShowDate(true)} style={[st.input, { flexDirection: 'row', alignItems: 'center', gap: space.sm }]}>
            <Icon name="calendar-month-outline" size={20} color={colors.muted} />
            <Txt size={16}>{longDate(date)}</Txt>
          </Pressable>
          {showDate && (
            <DateTimePicker
              value={fromISODate(date)}
              mode="date"
              onChange={(_, d) => {
                setShowDate(false);
                if (d) setDate(toISODate(d));
              }}
            />
          )}
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={`${t('note')} (${t('optional')})`}
            placeholderTextColor={colors.muted}
            style={[st.input, { minHeight: 52 }]}
            maxLength={120}
          />
        </View>

        <View>
          <Txt w="medium" size={15} style={st.label}>
            {t('image')}
          </Txt>
          {imageUri ? (
            <View style={{ gap: space.sm }}>
              <Pressable onPress={() => navigation.navigate('ImageViewer', { uri: imageUri })}>
                <Image source={{ uri: imageUri }} style={{ width: '100%', height: 200, borderRadius: radius.card }} contentFit="cover" transition={150} />
              </Pressable>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title={t('replace')} icon="image-edit-outline" variant="outline" onPress={chooseImage} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title={t('remove')} icon="trash-can-outline" variant="danger" onPress={() => setImage(null)} />
                </View>
              </View>
            </View>
          ) : (
            <Pressable onPress={chooseImage} style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.faint, borderRadius: radius.card, height: 96, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Icon name="camera-plus-outline" size={28} color={colors.muted} />
              <Txt size={13} color={colors.muted}>
                {t('attachImage')}
              </Txt>
            </Pressable>
          )}
        </View>
      </ScrollView>
      <View style={{ padding: space.lg, paddingBottom: Math.max(insets.bottom, space.lg), borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
        <Button title={saving ? t('saving') : t('save')} icon="check" onPress={save} disabled={saving} variant={type === 'INCOME' ? 'primary' : 'dark'} />
      </View>
    </KeyboardAvoidingView>
  );
}
