import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { store, Transaction, TxType } from '../db';
import { useCategories, useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Chip, EmptyState, Icon, Screen, TransactionRow, Txt } from '../components/ui';
import { PressScale } from '@/lib/motion';
import { colors, font, radius, space } from '../theme';
import { formatTHB, fromISODate, toISODate } from '../utils/format';
import type { TabNav } from '../navigation';
import { track } from '../achievements/events';

type Item = { kind: 'h'; date: string; net: number } | { kind: 't'; tx: Transaction };

export function useConfirmDelete() {
  const { t, cat } = useI18n();
  return useCallback(
    (tx: Transaction, after?: () => void) => {
      const go = () =>
        store.deleteTransaction(tx.id).then(() => {
          track('delete');
          after?.();
        });
      const msg = `${cat(tx)} · ${formatTHB(tx.amount)}`;
      if (Platform.OS === 'web') {
        if (window.confirm(`${t('deleteRecord')}\n${msg}`)) go();
        return;
      }
      Alert.alert(t('deleteRecord'), msg, [
        { text: t('cancel'), style: 'cancel' },
        { text: t('delete'), style: 'destructive', onPress: go },
      ]);
    },
    [t, cat],
  );
}

export default function HistoryScreen() {
  const nav = useNavigation<TabNav>();
  const i = useI18n();
  const { t } = i;
  const [search, setSearch] = useState('');
  const [type, setType] = useState<TxType | undefined>();
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [from, setFrom] = useState<string | undefined>();
  const [to, setTo] = useState<string | undefined>();
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const { all } = useCategories();
  const confirmDelete = useConfirmDelete();

  useEffect(() => {
    if (search.trim()) track('search');
    if (type && categoryId && (from || to)) track('filterPro');
  }, [search, type, categoryId, from, to]);

  const { data } = useStoreQuery(() => store.transactions({ search, type, categoryId, from, to }), [search, type, categoryId, from, to]);

  // Flatten to header + row items so FlashList can recycle both types.
  const { items, total, sticky } = useMemo(() => {
    const out: Item[] = [];
    let sum = 0;
    let header: Extract<Item, { kind: 'h' }> | null = null;
    for (const tx of data ?? []) {
      const signed = tx.type === 'INCOME' ? tx.amount : -tx.amount;
      sum += signed;
      if (!header || header.date !== tx.date) {
        header = { kind: 'h', date: tx.date, net: 0 };
        out.push(header);
      }
      header.net += signed;
      out.push({ kind: 't', tx });
    }
    const sticky = out.flatMap((it, idx) => (it.kind === 'h' ? [idx] : []));
    return { items: out, total: sum, sticky };
  }, [data]);

  const onPress = useCallback((tx: Transaction) => nav.navigate('RecordDetail', { id: tx.id }), [nav]);
  const onLongPress = useCallback((tx: Transaction) => confirmDelete(tx), [confirmDelete]);

  const cats = all.filter(c => !type || c.type === type);
  const filtered = !!(search || type || categoryId != null || from || to);
  const setT = (v?: TxType) => {
    setType(v);
    setCategoryId(undefined);
  };

  return (
    <Screen
      scroll={false}
      title={t('historyTitle')}
      hero={
        <View style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.sheet, borderRadius: radius.pill, paddingHorizontal: space.lg, minHeight: 52 }}>
            <Icon name="magnify" size={20} color={colors.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t('searchNotes')}
              placeholderTextColor={colors.muted}
              style={{ flex: 1, fontFamily: font.regular, fontSize: 15, color: colors.text }}
            />
            {!!search && (
              <PressScale onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel={t('cancel')} style={{ width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close-circle" size={18} color={colors.muted} />
              </PressScale>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            <Chip label={t('all')} on={!type} onPress={() => setT(undefined)} />
            <Chip label={t('income')} on={type === 'INCOME'} onPress={() => setT('INCOME')} color={colors.income} />
            <Chip label={t('expense')} on={type === 'EXPENSE'} onPress={() => setT('EXPENSE')} color={colors.expense} />
            <Chip label={from ? `${t('from')} ${i.date(from)}` : `${t('from')}…`} on={!!from} color={colors.sky} onPress={() => (from ? setFrom(undefined) : setPicking('from'))} />
            <Chip label={to ? `${t('to')} ${i.date(to)}` : `${t('to')}…`} on={!!to} color={colors.sky} onPress={() => (to ? setTo(undefined) : setPicking('to'))} />
          </ScrollView>
        </View>
      }>
      <View style={{ flex: 1, backgroundColor: colors.sheet, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: space.lg }}>
        <View style={{ paddingHorizontal: space.lg + 4, gap: space.sm }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {cats.map(c => (
              <Chip
                key={c.id}
                label={i.cat(c) + (c.archived ? ` (${t('archived')})` : '')}
                on={categoryId === c.id}
                color={c.color}
                onPress={() => setCategoryId(categoryId === c.id ? undefined : c.id)}
              />
            ))}
          </ScrollView>
          {filtered && (
            <Txt size={12} color={colors.muted}>
              {t('matchCount', { n: data?.length ?? 0, v: formatTHB(total, { sign: true }) })}
            </Txt>
          )}
        </View>
        <FlashList
          data={items}
          keyExtractor={it => (it.kind === 'h' ? 'h' + it.date : String(it.tx.id))}
          getItemType={it => it.kind}
          stickyHeaderIndices={sticky}
          contentContainerStyle={{ paddingBottom: space.xl }}
          renderItem={({ item }) =>
            item.kind === 'h' ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: space.md, paddingBottom: 6, paddingHorizontal: space.lg + 4, backgroundColor: colors.sheet }}>
                <Txt w="medium" size={13} color={colors.muted}>
                  {i.longDate(item.date)}
                </Txt>
                <Txt w="medium" size={13} color={item.net >= 0 ? colors.income : colors.text}>
                  {formatTHB(item.net, { sign: true })}
                </Txt>
              </View>
            ) : (
              <View style={{ paddingHorizontal: space.lg + 4 }}>
                <TransactionRow tx={item.tx} onPress={onPress} onLongPress={onLongPress} />
              </View>
            )
          }
          ListEmptyComponent={data ? <EmptyState icon="history" text={filtered ? t('noMatch') : t('noRecords')} /> : null}
        />
      </View>

      {picking && (
        <DateTimePicker
          value={fromISODate((picking === 'from' ? from : to) ?? toISODate(new Date()))}
          mode="date"
          onChange={(_, d) => {
            const which = picking;
            setPicking(null);
            if (d) (which === 'from' ? setFrom : setTo)(toISODate(d));
          }}
        />
      )}
    </Screen>
  );
}
