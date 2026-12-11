import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { store, TxType } from '../db';
import { useCategories } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Button, CategoryIcon, Icon, IconName, Txt, st } from '../components/ui';
import { colors, radius, space } from '../theme';
import { COLOR_CHOICES, ICON_CHOICES } from '../constants/choices';
import { infoDialog } from '../utils/dialog';
import type { RootScreenProps } from '../navigation';
import { track } from '../achievements/events';

export default function CategoryEditScreen({ route, navigation }: RootScreenProps<'CategoryEdit'>) {
  const { id, type } = route.params;
  const { t, cat } = useI18n();
  const { all, loading } = useCategories();
  const existing = all.find(c => c.id === id);

  useEffect(() => navigation.setOptions({ title: id ? t('editCategory') : t('newCategory') }), [id, navigation, t]);

  if (id && (loading || !existing)) return <View style={{ flex: 1, backgroundColor: colors.sheet }} />;
  return (
    <CategoryForm
      key={existing?.id ?? 'new'}
      id={id}
      type={type}
      initial={{
        name: existing ? cat(existing) : '',
        icon: existing?.icon ?? ICON_CHOICES[0],
        color: existing?.color ?? (type === 'INCOME' ? colors.income : colors.expense),
      }}
      onDone={() => navigation.goBack()}
    />
  );
}

function CategoryForm({
  id,
  type,
  initial,
  onDone,
}: {
  id?: number;
  type: TxType;
  initial: { name: string; icon: string; color: string };
  onDone: () => void;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initial.name);
  const [icon, setIcon] = useState(initial.icon);
  const [color, setColor] = useState(initial.color);

  const save = async () => {
    if (!name.trim()) return infoDialog(t('nameError'));
    // Keep built-in TH/EN names unless the user actually changed the name.
    if (id) {
      await store.updateCategory({ id, icon, color, name: name !== initial.name ? name : undefined });
      if (icon !== initial.icon || color !== initial.color) track('decorator');
    }
    else await store.addCategory({ name, type, icon, color });
    onDone();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.sheet }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <CategoryIcon icon={icon} color={color} size={80} />
          <Txt size={13} color={colors.muted}>
            {type === 'INCOME' ? t('incomeCategory') : t('expenseCategory')}
          </Txt>
        </View>

        <View>
          <Txt w="medium" size={15} style={st.label}>
            {t('name')}
          </Txt>
          <TextInput value={name} onChangeText={setName} placeholder={t('namePlaceholder')} placeholderTextColor={colors.muted} style={st.input} maxLength={30} />
        </View>

        <View>
          <Txt w="medium" size={15} style={st.label}>
            {t('color')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {COLOR_CHOICES.map(c => (
              <Pressable key={c} onPress={() => setColor(c)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
                {c === color && <Icon name="check" size={22} color="#fff" />}
              </Pressable>
            ))}
          </View>
        </View>

        <View>
          <Txt w="medium" size={15} style={st.label}>
            {t('icon')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {ICON_CHOICES.map(i => {
              const on = i === icon;
              return (
                <Pressable
                  key={i}
                  onPress={() => setIcon(i)}
                  style={{ width: 52, height: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color + '22' : colors.bg, borderWidth: 2, borderColor: on ? color : 'transparent' }}>
                  <Icon name={i as IconName} size={24} color={on ? color : colors.muted} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
      <View style={{ padding: space.lg, paddingBottom: Math.max(insets.bottom, space.lg), borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
        <Button title={t('save')} icon="check" onPress={save} />
      </View>
    </View>
  );
}
