import React from 'react';
import { Pressable, View } from 'react-native';
import { store } from '../db';
import { usePeriod, useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { CategoryBreakdown, Dashed, HeroScreen, Icon, PeriodPicker, SectionTitle, Segmented, TotalsCard, Txt } from '../components/ui';
import { Legend, PairBarChart } from '../components/Charts';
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
    <HeroScreen
      title={t('statusTitle')}
      hero={
        <>
          <Segmented
            dark
            value={p.scope}
            onChange={p.setScope}
            options={[
              { value: 'month', label: t('monthly') },
              { value: 'year', label: t('yearly') },
            ]}
          />
          <PeriodPicker label={isYear ? String(i.year(p.year)) : i.monthYear(p.year, p.month)} onPrev={() => p.shift(-1)} onNext={() => p.shift(1)} />
          {s && <TotalsCard {...s.totals} />}
        </>
      }>
      {s && (
        <>
          <View>
            <SectionTitle right={<Txt size={12} color={colors.muted}>{t('records', { n: s.count })}</Txt>}>
              {isYear ? t('byMonth') : t('daily')}
            </SectionTitle>
            <PairBarChart
              data={bars}
              title={d => (isYear ? d.label : `${d.label} ${i.monthShort(p.month)}`)}
            />
            <Legend incomeLabel={t('income')} expenseLabel={t('expense')} />
          </View>

          {isYear && (
            <View>
              <SectionTitle>{t('months')}</SectionTitle>
              {s.series.map((m, idx) => (
                <View key={m.key}>
                  {idx > 0 && <Dashed />}
                  <Pressable
                    onPress={() => {
                      p.setMonth(m.key);
                      p.setScope('month');
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 8 }}>
                    <Txt w="bold" style={{ width: 56 }}>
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
                    <Txt w="bold" color={m.income - m.expense < 0 ? colors.expense : colors.text}>
                      {formatTHB(m.income - m.expense)}
                    </Txt>
                    <Icon name="chevron-right" size={20} color={colors.faint} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <View>
            <SectionTitle>{t('expenseByCat')}</SectionTitle>
            <CategoryBreakdown items={s.expenseByCategory} />
          </View>
          <View>
            <SectionTitle>{t('incomeByCat')}</SectionTitle>
            <CategoryBreakdown items={s.incomeByCategory} />
          </View>
        </>
      )}
    </HeroScreen>
  );
}
