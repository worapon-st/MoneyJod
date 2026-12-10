import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { store, Transaction } from '../db';
import { useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { BalanceSummary, EmptyState, IconButton, QuickTile, Screen, Section, SpentCard, TransactionRow, Txt } from '../components/ui';
import { Legend, PairBarChart } from '../components/Charts';
import { Enter, PressScale } from '@/lib/motion';
import { colors } from '../theme';
import { formatTHB } from '../utils/format';
import type { TabNav } from '../navigation';

export default function HomeScreen() {
  const nav = useNavigation<TabNav>();
  const i = useI18n();
  const { t } = i;
  const { data } = useStoreQuery(() => store.home(), []);
  const openDetail = (tx: Transaction) => nav.navigate('RecordDetail', { id: tx.id });

  return (
    <Screen
      title={data ? i.monthYear(data.year, data.month) : t('homeTitle')}
      right={<IconButton icon="plus" tone="ink" label={t('addExpense')} onPress={() => nav.navigate('RecordEdit', { type: 'EXPENSE' })} />}
      hero={
        data && (
          <Enter>
            <PressScale scale={0.98} onPress={() => nav.navigate('Status')} accessibilityRole="button" accessibilityLabel={t('balanceThisMonth')}>
              <BalanceSummary {...data.totals} />
            </PressScale>
          </Enter>
        )
      }>
      {data && (
        <Enter i={1}>
          <SpentCard income={data.totals.income} expense={data.totals.expense}>
            <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
              <View style={{ flexShrink: 1 }}>
                <Txt size={13} color={colors.ink}>
                  {t('avgDaily')}
                </Txt>
                <Txt w="medium" size={17} color={colors.ink}>
                  ≈ {formatTHB(data.avgDailyExpense)}
                </Txt>
              </View>
              <Txt size={13} color={colors.ink} style={{ textAlign: 'right', flexShrink: 1 }}>
                {t('projected', { v: formatTHB(data.projectedExpense) })}
              </Txt>
            </View>
          </SpentCard>
        </Enter>
      )}

      <Enter i={2} style={{ gap: 10 }}>
        <View className="flex-row" style={{ gap: 10 }}>
          <QuickTile tone="ink" icon="arrow-top-right" label={t('addExpense')} onPress={() => nav.navigate('RecordEdit', { type: 'EXPENSE' })} />
          <QuickTile tone="mint" icon="arrow-bottom-left" label={t('addIncome')} onPress={() => nav.navigate('RecordEdit', { type: 'INCOME' })} />
        </View>
        <View className="flex-row" style={{ gap: 10 }}>
          <QuickTile icon="camera-outline" label={t('scanReceipt')} onPress={() => nav.navigate('RecordEdit', { type: 'EXPENSE', camera: true })} />
          <QuickTile icon="history" label={t('history')} onPress={() => nav.navigate('History')} />
        </View>
      </Enter>

      <Enter i={3}>
        <Section title={t('recent')} right={<IconButton icon="arrow-right" size={40} tone="light" label={t('seeAll')} onPress={() => nav.navigate('History')} />}>
          {data?.recent.length ? (
            <View>{data.recent.map(tx => <TransactionRow key={tx.id} tx={tx} onPress={openDetail} />)}</View>
          ) : data ? (
            <EmptyState icon="wallet-plus-outline" text={t('emptyHome')} />
          ) : null}
        </Section>
      </Enter>

      {data && (
        <Enter i={4}>
          <Section title={t('last7')}>
            <View>
              <PairBarChart
                data={data.last7Days.map(d => ({ label: i.weekday(d.date), income: d.income, expense: d.expense }))}
                title={d => d.label}
                height={130}
              />
              <Legend incomeLabel={t('income')} expenseLabel={t('expense')} />
            </View>
          </Section>
        </Enter>
      )}
    </Screen>
  );
}
