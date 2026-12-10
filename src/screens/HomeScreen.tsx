import React from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { store, Transaction } from '../db';
import { useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Card, CategoryIcon, EmptyState, HeroScreen, Icon, QuickAction, SectionTitle, TotalsCard, TransactionRow, Txt } from '../components/ui';
import { Legend, PairBarChart } from '../components/Charts';
import { colors, space } from '../theme';
import { formatTHB } from '../utils/format';
import type { TabNav } from '../navigation';

export default function HomeScreen() {
  const nav = useNavigation<TabNav>();
  const i = useI18n();
  const { t } = i;
  const { data } = useStoreQuery(() => store.home(), []);
  const openDetail = (tx: Transaction) => nav.navigate('RecordDetail', { id: tx.id });

  return (
    <HeroScreen
      title={t('homeTitle')}
      right={
        <Txt w="medium" color={colors.heroMuted}>
          {data ? i.monthYear(data.year, data.month) : ''}
        </Txt>
      }
      hero={
        <>
          {data && <TotalsCard {...data.totals} onPress={() => nav.navigate('Status')} />}
          {data && (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
              <CategoryIcon icon="calendar-today" color={colors.purple} size={36} />
              <View style={{ flex: 1 }}>
                <Txt w="semibold">{t('avgDaily')}</Txt>
                <Txt size={12} color={colors.muted}>
                  {t('projected', { v: formatTHB(data.projectedExpense) })}
                </Txt>
              </View>
              <Txt w="bold" size={16}>
                ≈ {formatTHB(data.avgDailyExpense)}
              </Txt>
            </Card>
          )}
          <View style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="star-four-points-outline" size={16} color={colors.heroMuted} />
              <Txt w="medium" color={colors.heroMuted}>
                {t('quickMenu')}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row' }}>
              <QuickAction icon="arrow-top-right" label={t('addExpense')} onPress={() => nav.navigate('RecordEdit', { type: 'EXPENSE' })} />
              <QuickAction icon="arrow-bottom-left" label={t('addIncome')} onPress={() => nav.navigate('RecordEdit', { type: 'INCOME' })} />
              <QuickAction icon="camera-outline" label={t('scanReceipt')} onPress={() => nav.navigate('RecordEdit', { type: 'EXPENSE', camera: true })} />
              <QuickAction icon="history" label={t('history')} onPress={() => nav.navigate('History')} />
            </View>
          </View>
        </>
      }>
      <View>
        <SectionTitle
          right={
            <Pressable onPress={() => nav.navigate('History')} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt w="medium" size={13} color={colors.muted}>
                {t('seeAll')}
              </Txt>
              <Icon name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          }>
          {t('recent')}
        </SectionTitle>
        {data?.recent.length ? (
          data.recent.map(tx => <TransactionRow key={tx.id} tx={tx} onPress={openDetail} />)
        ) : data ? (
          <EmptyState icon="wallet-plus-outline" text={t('emptyHome')} />
        ) : null}
      </View>

      {data && (
        <View>
          <SectionTitle>{t('last7')}</SectionTitle>
          <PairBarChart
            data={data.last7Days.map(d => ({ label: i.weekday(d.date), income: d.income, expense: d.expense }))}
            title={d => d.label}
            height={120}
          />
          <Legend incomeLabel={t('income')} expenseLabel={t('expense')} />
        </View>
      )}
    </HeroScreen>
  );
}
