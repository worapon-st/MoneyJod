import React, { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { store } from '../db';
import { useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Button, CategoryIcon, Dashed, EmptyState, PillTag, Txt, st } from '../components/ui';
import { colors, radius, space } from '../theme';
import { formatTHB } from '../utils/format';
import type { RootScreenProps } from '../navigation';
import { useConfirmDelete } from './HistoryScreen';

export default function RecordDetailScreen({ route, navigation }: RootScreenProps<'RecordDetail'>) {
  const { id } = route.params;
  const { t, cat, longDate } = useI18n();
  const confirmDelete = useConfirmDelete();
  const { data: tx, loading } = useStoreQuery(() => store.getTransaction(id), [id]);

  useEffect(() => navigation.setOptions({ title: t('record') }), [navigation, t]);

  if (!tx) return <View style={{ flex: 1, backgroundColor: colors.bg }}>{!loading && <EmptyState icon="file-question-outline" text={t('notFound')} />}</View>;
  const income = tx.type === 'INCOME';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
      <View style={[st.card, { alignItems: 'center', gap: space.sm, paddingVertical: space.xl }]}>
        <CategoryIcon icon={tx.catIcon} color={tx.catColor} size={64} />
        <PillTag label={cat(tx)} color={tx.catColor} />
        <Txt w="bold" size={34} color={income ? colors.income : colors.text}>
          {formatTHB(income ? tx.amount : -tx.amount, { sign: true })}
        </Txt>
        <View style={{ alignSelf: 'stretch', marginTop: space.md, gap: space.sm }}>
          <Dashed />
          {[
            [t(income ? 'income' : 'expense'), longDate(tx.date)],
            ...(tx.note ? [[t('note'), tx.note]] : []),
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.lg, paddingVertical: 6 }}>
              <Txt color={colors.muted}>{k}</Txt>
              <Txt w="semibold" style={{ flexShrink: 1, textAlign: 'right' }}>
                {v}
              </Txt>
            </View>
          ))}
        </View>
      </View>

      {tx.attachment && (
        <Pressable onPress={() => navigation.navigate('ImageViewer', { uri: tx.attachment! })}>
          <Image source={{ uri: tx.attachment }} style={{ width: '100%', height: 280, borderRadius: radius.card }} contentFit="cover" transition={150} />
        </Pressable>
      )}

      <Button title={t('edit')} icon="pencil-outline" variant="dark" onPress={() => navigation.navigate('RecordEdit', { id: tx.id })} />
      <Button title={t('delete')} icon="trash-can-outline" variant="danger" onPress={() => confirmDelete(tx, () => navigation.goBack())} />
    </ScrollView>
  );
}
