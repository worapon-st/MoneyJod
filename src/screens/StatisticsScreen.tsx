import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { store, CategoryTotal } from '../db';
import { usePeriod, useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { CategoryBreakdown, EmptyState, HeroScreen, PeriodPicker, SectionTitle, Segmented, StatTile, Txt } from '../components/ui';
import { AreaLine, Donut } from '../components/Charts';
import { colors, space } from '../theme';
import { compactTHB, formatPct, formatTHB } from '../utils/format';

function DonutSection({ title, items }: { title: string; items: CategoryTotal[] }) {
  const { t } = useI18n();
  if (!items.length) return null;
  const total = items.reduce((n, c) => n + c.amount, 0);
  return (
    <View>
      <SectionTitle>{title}</SectionTitle>
      <View style={{ alignItems: 'center', marginBottom: space.lg }}>
        <Donut
          items={items.map(c => ({ value: c.amount, color: c.color }))}
          center={
            <View style={{ alignItems: 'center' }}>
              <Txt size={12} color={colors.muted}>
                {t('total')}
              </Txt>
              <Txt w="bold" size={20}>
                {compactTHB(total)}
              </Txt>
            </View>
          }
        />
      </View>
      <CategoryBreakdown items={items} />
    </View>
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
    <HeroScreen
      title={t('statsTitle')}
      hero={
        <>
          <Segmented
            dark
            value={p.scope}
            onChange={p.setScope}
            options={[
              { value: 'month', label: t('month') },
              { value: 'year', label: t('year') },
            ]}
          />
          <PeriodPicker label={isYear ? String(i.year(p.year)) : i.monthYear(p.year, p.month)} onPrev={() => p.shift(-1)} onNext={() => p.shift(1)} />
          {st && !empty && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingRight: space.lg }} style={{ marginHorizontal: -space.lg, paddingLeft: space.lg }}>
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
              <StatTile icon="calendar-blank-outline" label={t('avgSpendPer', { u: unit })} value={formatTHB(st.avgExpense)} hint={t('avgIncome', { v: formatTHB(st.avgIncome) })} color={colors.purple} />
              <StatTile icon="crown-outline" label={t('topCategory')} value={top ? i.cat(top) : '—'} hint={top ? `${formatTHB(top.amount)} · ${formatPct(top.percent, 0)}` : undefined} color={top?.color} />
              <StatTile icon="fire" label={t('biggestSpend', { u: unit })} value={biggest} color={colors.warning} />
            </ScrollView>
          )}
        </>
      }>
      {empty && <EmptyState icon="chart-arc" text={t('emptyPeriod')} />}
      {st && !empty && (
        <>
          <View onLayout={e => setChartW(e.nativeEvent.layout.width)}>
            <SectionTitle>{t('cumulative')}</SectionTitle>
            <AreaLine
              width={chartW}
              values={st.balanceSeries.map(b => b.value)}
              labels={st.balanceSeries.map(b => (isYear ? i.monthShort(b.key) : `${b.key} ${i.monthShort(p.month)}`))}
            />
          </View>
          <DonutSection title={t('expenseByCat')} items={st.summary.expenseByCategory} />
          <DonutSection title={t('incomeByCat')} items={st.summary.incomeByCategory} />
        </>
      )}
    </HeroScreen>
  );
}
