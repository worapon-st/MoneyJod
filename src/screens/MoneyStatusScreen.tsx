import React from 'react';
import { View } from 'react-native';
import { store } from '../db';
import { usePeriod, useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { CategoryBreakdown, Divider, Icon, PeriodPicker, Screen, Section, Segmented, TotalsCard, Txt } from '../components/ui';
import { Legend, PairBarChart } from '../components/Charts';
import { Enter, PressScale } from '@/lib/motion';
import { colors } from '../theme';
import { formatTHB } from '../utils/format';

export default function MoneyStatusScreen() {
  const i = useI18n();
  const { t } = i;
  const p = usePeriod();
  const { data: s } = useStoreQuery(() => store.summary(p.scope, p.year, p.month), [p.scope, p.year, p.month]);
  const isYear = p.scope === 'year';

  const bars = (s?.series ?? []).map(pt => ({
    label: isYear ? i.monthShort(pt.key) : String(pt.key),
    income: pt.income,
    expense: pt.expense,
  }));

  return (
    <Screen
      title={t('statusTitle')}
      hero={
        <View style={{ gap: 12 }}>
          <Segmented
            value={p.scope}
            onChange={p.setScope}
            options={[
              { value: 'month', label: t('monthly') },
              { value: 'year', label: t('yearly') },
            ]}
          />
          <PeriodPicker label={isYear ? String(i.year(p.year)) : i.monthYear(p.year, p.month)} onPrev={() => p.shift(-1)} onNext={() => p.shift(1)} />
        </View>
      }>
      {s && (
        <>
          <Enter>
            <TotalsCard {...s.totals} />
          </Enter>

          <Enter i={1}>
            <Section title={isYear ? t('byMonth') : t('daily')} right={<Txt size={13} color={colors.muted}>{t('records', { n: s.count })}</Txt>}>
              <View>
                <PairBarChart data={bars} title={d => (isYear ? d.label : `${d.label} ${i.monthShort(p.month)}`)} />
                <Legend incomeLabel={t('income')} expenseLabel={t('expense')} />
              </View>
            </Section>
          </Enter>

          {isYear && (
            <Enter i={2}>
              <Section title={t('months')}>
                <View>
                  {s.series.map((m, idx) => (
                    <View key={m.key}>
                      {idx > 0 && <Divider />}
                      <PressScale
                        scale={0.98}
                        onPress={() => {
                          p.setMonth(m.key);
                          p.setScope('month');
                        }}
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

          <Enter i={3}>
            <Section title={t('expenseByCat')}>
              <CategoryBreakdown items={s.expenseByCategory} />
            </Section>
          </Enter>
          <Enter i={4}>
            <Section title={t('incomeByCat')}>
              <CategoryBreakdown items={s.incomeByCategory} />
            </Section>
          </Enter>
        </>
      )}
    </Screen>
  );
}
