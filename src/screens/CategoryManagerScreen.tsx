import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { store, Category, TxType } from '../db';
import { useCategories } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Button, CategoryIcon, Divider, Icon, Segmented, Txt } from '../components/ui';
import { colors, space } from '../theme';
import { confirmDialog, infoDialog } from '../utils/dialog';
import type { RootScreenProps } from '../navigation';
import { track } from '../achievements/events';

export default function CategoryManagerScreen({ navigation }: RootScreenProps<'CategoryManager'>) {
  const { t, cat } = useI18n();
  const [type, setType] = useState<TxType>('EXPENSE');
  const { all } = useCategories();

  useEffect(() => navigation.setOptions({ title: t('categories') }), [navigation, t]);

  const list = all.filter(c => c.type === type && !c.archived);
  const archived = all.filter(c => c.type === type && c.archived);

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const ids = list.map(c => c.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    store.reorderCategories(ids);
    track('reorder');
  };

  const remove = (c: Category) =>
    confirmDialog(t('removeCategory', { n: cat(c) }), t('removeCategoryHint'), t('remove'), t('cancel'), async () => {
      if ((await store.removeCategory(c.id)) === 'archived') infoDialog(t('archived'), t('archivedMsg', { n: cat(c) }));
    });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.sheet }} contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
      <Segmented
        value={type}
        onChange={setType}
        options={[
          { value: 'EXPENSE', label: t('expense') },
          { value: 'INCOME', label: t('income') },
        ]}
      />
      <View>
        {list.map((c, i) => (
          <View key={c.id}>
            {i > 0 && <Divider />}
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
              <Pressable onPress={() => navigation.navigate('CategoryEdit', { id: c.id, type })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 }}>
                <CategoryIcon icon={c.icon} color={c.color} />
                <Txt w="medium" size={15} style={{ flex: 1 }} numberOfLines={1}>
                  {cat(c)}
                </Txt>
              </Pressable>
              <Pressable onPress={() => move(i, -1)} accessibilityLabel="Move up" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chevron-up" size={22} color={i === 0 ? colors.border : colors.muted} />
              </Pressable>
              <Pressable onPress={() => move(i, 1)} accessibilityLabel="Move down" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chevron-down" size={22} color={i === list.length - 1 ? colors.border : colors.muted} />
              </Pressable>
              <Pressable onPress={() => remove(c)} accessibilityLabel={t('remove')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="trash-can-outline" size={21} color={colors.expense} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
      <Button title={t('addCategory')} icon="plus" onPress={() => navigation.navigate('CategoryEdit', { type })} />

      {archived.length > 0 && (
        <View style={{ gap: space.sm }}>
          <Txt w="medium" color={colors.muted}>
            {t('archived')}
          </Txt>
          {archived.map(c => (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, opacity: 0.75 }}>
              <CategoryIcon icon={c.icon} color={c.color} />
              <Txt style={{ flex: 1 }}>{cat(c)}</Txt>
              <Pressable onPress={() => store.restoreCategory(c.id)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
                <Txt w="medium" color={colors.text} style={{ textDecorationLine: 'underline' }}>
                  {t('restore')}
                </Txt>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
