import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { store, CategoryTotal } from '../db';
import { usePeriod, useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { CategoryBreakdown, EmptyState, PeriodPicker, Screen, Section, Segmented, StatTile, Txt } from '../components/ui';
import { AreaLine, Donut } from '../components/Charts';
import { Enter } from '@/lib/motion';
import { colors } from '../theme';
import { compactTHB, formatPct, formatTHB } from '../utils/format';

function DonutSection({ title, items, i }: { title: string; items: CategoryTotal[]; i: number }) {
  const { t } = useI18n();
  if (!items.length) return null;
  const total = items.reduce((n, c) => n + c.amount, 0);
  return (
    <Enter i={i}>
      <Section title={title}>
        <View style={{ alignItems: 'center' }}>
          <Donut
            items={items.map(c => ({ value: c.amount, color: c.color }))}
            center={
              <View style={{ alignItems: 'center' }}>
                <Txt size={13} color={colors.muted}>
                  {t('total')}
                </Txt>
                <Txt w="medium" size={32} style={{ letterSpacing: -0.6 }}>
                  ฿{compactTHB(total)}
                </Txt>
              </View>
            }
          />
        </View>
        <CategoryBreakdown items={items} />
      </Section>
    </Enter>
  );
}

export default function StatisticsScreen() {
  const i = useI18n();
  const { t } = i;
  const p = usePeriod();
  const [chartW, setChartW] = useState(0);
  const { data: st } = useStoreQuery(() => store.stats(p.scope, p.year, p.month), [p.scope, p.year, p.month]);
  const isYear = p.scope === 'year';
  const unit = isYear ? t('month') : t('day');
  const empty = st && st.summary.count === 0;

  const biggest =
    st?.biggestExpenseKey == null ? '—' : isYear ? i.monthLong(st.biggestExpenseKey) : `${st.biggestExpenseKey} ${i.monthShort(p.month)}`;
  const top = st?.topExpenseCategory;

  return (
    <Screen
      title={t('statsTitle')}
      hero={
        <View style={{ gap: 12 }}>
          <Segmented
            value={p.scope}
            onChange={p.setScope}
            options={[
              { value: 'month', label: t('month') },
              { value: 'year', label: t('year') },
            ]}
          />
          <PeriodPicker label={isYear ? String(i.year(p.year)) : i.monthYear(p.year, p.month)} onPrev={() => p.shift(-1)} onNext={() => p.shift(1)} />
        </View>
      }>
      {empty && <EmptyState icon="chart-arc" text={t('emptyPeriod')} />}
      {st && !empty && (
        <>
          <Enter>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
              <StatTile
                icon="piggy-bank-outline"
                label={t('savingsRate')}
                value={formatPct(st.savingsRate)}
                hint={t('saved', { v: formatTHB(st.summary.totals.balance) })}
                color={st.savingsRate != null && st.savingsRate < 0 ? colors.expense : colors.income}
              />
              <StatTile
                icon="swap-vertical"
                label={t('spendVsPrev', { p: isYear ? t('prevYear') : t('prevMonth') })}
                value={st.expenseChangePct == null ? '—' : (st.expenseChangePct > 0 ? '+' : '') + formatPct(st.expenseChangePct)}
                hint={t('before', { v: formatTHB(st.previousTotals.expense) })}
                color={st.expenseChangePct != null && st.expenseChangePct > 0 ? colors.expense : colors.income}
              />
              <StatTile icon="calendar-blank-outline" label={t('avgSpendPer', { u: unit })} value={formatTHB(st.avgExpense)} hint={t('avgIncome', { v: formatTHB(st.avgIncome) })} color={colors.sky} />
              <StatTile icon="crown-outline" label={t('topCategory')} value={top ? i.cat(top) : '—'} hint={top ? `${formatTHB(top.amount)} · ${formatPct(top.percent, 0)}` : undefined} color={top?.color} />
              <StatTile icon="fire" label={t('biggestSpend', { u: unit })} value={biggest} color={colors.warning} />
            </ScrollView>
          </Enter>
          <Enter i={1}>
            <Section title={t('cumulative')}>
              <View onLayout={e => setChartW(e.nativeEvent.layout.width)}>
                <AreaLine
                  width={chartW}
                  values={st.balanceSeries.map(b => b.value)}
                  labels={st.balanceSeries.map(b => (isYear ? i.monthShort(b.key) : `${b.key} ${i.monthShort(p.month)}`))}
                />
              </View>
            </Section>
          </Enter>
          <DonutSection i={2} title={t('expenseByCat')} items={st.summary.expenseByCategory} />
          <DonutSection i={3} title={t('incomeByCat')} items={st.summary.incomeByCategory} />
        </>
      )}
    </Screen>
  );
}
