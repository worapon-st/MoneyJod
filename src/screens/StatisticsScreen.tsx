// Stats = the old Status + Statistics in one place, for a month or a year.
// Order follows the questions people ask: how am I doing (overview) → when did it go (chart)
// → what stands out (4 highlights) → where did it go (categories) → which month (year only).
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CategoryTotal, store } from '../db';
import { usePeriod, useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { CategoryBreakdown, Divider, EmptyState, Icon, IconName, Money, PeriodPicker, Screen, Section, Segmented, Txt } from '../components/ui';
import { AreaLine, Donut, Legend, PairBarChart } from '../components/Charts';
import { Enter, PressScale } from '@/lib/motion';
import { haptic } from '@/lib/haptics';
import { colors } from '../theme';
import { compactTHB, formatPct, formatTHB } from '../utils/format';
import { track } from '../achievements/events';

function Highlight({ icon, label, value, hint, color = colors.ink }: { icon: IconName; label: string; value: string; hint?: string; color?: string }) {
  return (
    <View className="rounded-[24px] bg-card p-4" style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
        <Icon name={icon} size={18} color={color} />
      </View>
      <Txt size={12} color={colors.muted} numberOfLines={1}>
        {label}
      </Txt>
      <Txt w="medium" size={18} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      {!!hint && (
        <Txt size={11} color={colors.muted} numberOfLines={1}>
          {hint}
        </Txt>
      )}
    </View>
  );
}

function CategoryCard({ expense, income }: { expense: CategoryTotal[]; income: CategoryTotal[] }) {
  const { t } = useI18n();
  const [kind, setKind] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const items = kind === 'EXPENSE' ? expense : income;
  const total = items.reduce((n, c) => n + c.amount, 0);
  return (
    <Section>
      <Segmented
        value={kind}
        onChange={k => {
          haptic.tick();
          setKind(k);
        }}
        options={[
          { value: 'EXPENSE', label: t('expenseByCat') },
          { value: 'INCOME', label: t('incomeByCat') },
        ]}
      />
      {items.length > 0 && (
        <View style={{ alignItems: 'center' }}>
          <Donut
            size={240}
            stroke={40}
            items={items.map(c => ({ value: c.amount, color: c.color }))}
            center={
              <View style={{ alignItems: 'center' }}>
                <Txt size={12} color={colors.muted}>
                  {t('total')}
                </Txt>
                <Txt w="medium" size={28} style={{ letterSpacing: -0.6 }}>
                  ฿{compactTHB(total)}
                </Txt>
              </View>
            }
          />
        </View>
      )}
      <CategoryBreakdown items={items} />
    </Section>
  );
}

export default function StatisticsScreen() {
  const i = useI18n();
  const { t } = i;
  const p = usePeriod();
  const [chartW, setChartW] = useState(0);
  const { data: st } = useStoreQuery(() => store.stats(p.scope, p.year, p.month), [p.scope, p.year, p.month]);
  const isYear = p.scope === 'year';
  useEffect(() => {
    const now = new Date();
    if (p.scope === 'year') track('yearly');
    else if (now.getFullYear() * 12 + now.getMonth() + 1 - (p.year * 12 + p.month) >= 12) track('timeTravel');
  }, [p.scope, p.year, p.month]);
  const unit = isYear ? t('month') : t('day');
  const now = new Date();
  const canNext = isYear ? p.year < now.getFullYear() : p.year * 12 + p.month < now.getFullYear() * 12 + now.getMonth() + 1;

  const s = st?.summary;
  const totals = s?.totals ?? { income: 0, expense: 0, balance: 0 };
  const empty = s?.count === 0;
  const incomeShare = totals.income + totals.expense > 0 ? (totals.income / (totals.income + totals.expense)) * 100 : 50;

  const bars = (s?.series ?? []).map(pt => ({ label: isYear ? i.monthShort(pt.key) : String(pt.key), income: pt.income, expense: pt.expense }));
  const biggest = st?.biggestExpenseKey == null ? '—' : isYear ? i.monthLong(st.biggestExpenseKey) : `${st.biggestExpenseKey} ${i.monthShort(p.month)}`;
  const top = st?.topExpenseCategory;

  return (
    <Screen
      title={t('statsTitle')}
      hero={
        <View style={{ gap: 10 }}>
          <Segmented
            value={p.scope}
            onChange={v => {
              haptic.tick();
              p.setScope(v);
            }}
            options={[
              { value: 'month', label: t('monthly') },
              { value: 'year', label: t('yearly') },
            ]}
          />
          <PeriodPicker
            label={isYear ? String(i.year(p.year)) : i.monthYear(p.year, p.month)}
            onPrev={() => {
              haptic.tick();
              p.shift(-1);
            }}
            onNext={() => {
              haptic.tick();
              p.shift(1);
            }}
            canNext={canNext}
          />
        </View>
      }>
      {/* Overview: the one dark card on the page */}
      <Enter>
        <View className="rounded-[28px] bg-primary p-5" style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ flexShrink: 1 }}>
              <Txt size={13} color={colors.onInkMuted}>
                {t('net')}
              </Txt>
              <Money value={totals.balance} size={38} animate color={totals.balance < 0 ? '#FF8A8A' : colors.onInk} />
            </View>
            <View style={{ alignItems: 'flex-end', paddingTop: 4 }}>
              <Txt size={12} color={colors.onInkMuted}>
                {t('savingsRate')}
              </Txt>
              <Txt w="medium" size={18} color={st?.savingsRate != null && st.savingsRate < 0 ? '#FF8A8A' : colors.lime}>
                {formatPct(st?.savingsRate ?? null, 0)}
              </Txt>
            </View>
          </View>
          {/* income vs expense split */}
          <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 3 }}>
            <View style={{ flex: incomeShare, backgroundColor: colors.mint, borderRadius: 5 }} />
            <View style={{ flex: 100 - incomeShare, backgroundColor: colors.onInkMuted, borderRadius: 5 }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {(
              [
                [t('income'), totals.income, colors.mint],
                [t('expense'), totals.expense, colors.onInkMuted],
              ] as const
            ).map(([label, v, c]) => (
              <View key={label} style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
                  <Txt size={12} color={colors.onInkMuted}>
                    {label}
                  </Txt>
                </View>
                <Txt w="medium" size={16} color={colors.onInk} numberOfLines={1} adjustsFontSizeToFit>
                  {formatTHB(v)}
                </Txt>
              </View>
            ))}
          </View>
        </View>
      </Enter>

      {empty && <EmptyState icon="chart-box-outline" text={t('emptyPeriod')} />}

      {st && s && !empty && (
        <>
          <Enter i={1}>
            <Section title={isYear ? t('byMonth') : t('daily')} right={<Txt size={13} color={colors.muted}>{t('records', { n: s.count })}</Txt>}>
              <View>
                <PairBarChart key={p.scope} data={bars} title={d => (isYear ? d.label : `${d.label} ${i.monthShort(p.month)}`)} />
                <Legend incomeLabel={t('income')} expenseLabel={t('expense')} />
              </View>
            </Section>
          </Enter>

          <Enter i={2}>
            <Txt w="medium" size={19} style={{ marginTop: 4, marginBottom: 10 }}>
              {t('highlights')}
            </Txt>
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Highlight
                  icon="swap-vertical"
                  label={t('spendVsPrev', { p: isYear ? t('prevYear') : t('prevMonth') })}
                  value={st.expenseChangePct == null ? '—' : (st.expenseChangePct > 0 ? '+' : '') + formatPct(st.expenseChangePct)}
                  hint={t('before', { v: formatTHB(st.previousTotals.expense) })}
                  color={st.expenseChangePct != null && st.expenseChangePct > 0 ? colors.expense : colors.income}
                />
                <Highlight icon="calendar-blank-outline" label={t('avgSpendPer', { u: unit })} value={formatTHB(st.avgExpense)} hint={t('avgIncome', { v: formatTHB(st.avgIncome) })} color={colors.sky} />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Highlight icon="crown-outline" label={t('topCategory')} value={top ? i.cat(top) : '—'} hint={top ? `${formatTHB(top.amount)} · ${formatPct(top.percent, 0)}` : undefined} color={top?.color} />
                <Highlight icon="fire" label={t('biggestSpend', { u: unit })} value={biggest} color={colors.warning} />
              </View>
            </View>
          </Enter>

          <Enter i={3}>
            <Section title={t('cumulative')}>
              <View onLayout={e => setChartW(e.nativeEvent.layout.width)}>
                <AreaLine width={chartW} values={st.balanceSeries.map(b => b.value)} labels={st.balanceSeries.map(b => (isYear ? i.monthShort(b.key) : `${b.key} ${i.monthShort(p.month)}`))} />
              </View>
            </Section>
          </Enter>

          <Enter i={4}>
            <CategoryCard expense={s.expenseByCategory} income={s.incomeByCategory} />
          </Enter>

          {isYear && (
            <Enter i={5}>
              <Section title={t('months')}>
                <View>
                  {s.series.map((m, idx) => (
                    <View key={m.key}>
                      {idx > 0 && <Divider />}
                      <PressScale
                        scale={0.98}
                        onPress={() => {
                          haptic.tick();
                          p.setMonth(m.key);
                          p.setScope('month');
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`${i.monthLong(m.key)} ${formatTHB(m.income - m.expense)}`}
                        className="flex-row items-center"
                        style={{ minHeight: 60, gap: 8 }}>
                        <Txt w="medium" size={15} style={{ width: 56 }}>
                          {i.monthShort(m.key)}
                        </Txt>
                        <View style={{ flex: 1 }}>
                          <Txt size={12} color={colors.income}>
                            +{formatTHB(m.income)}
                          </Txt>
                          <Txt size={12} color={colors.muted}>
                            -{formatTHB(m.expense)}
                          </Txt>
                        </View>
                        <Txt w="medium" size={15} color={m.income - m.expense < 0 ? colors.expense : colors.text}>
                          {formatTHB(m.income - m.expense)}
                        </Txt>
                        <Icon name="chevron-right" size={20} color={colors.faint} />
                      </PressScale>
                    </View>
                  ))}
                </View>
              </Section>
            </Enter>
          )}
        </>
      )}
    </Screen>
  );
}
