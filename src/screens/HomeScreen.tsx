// Home = glance + start. The keypad is NOT on the page (a stray thumb can't type an amount):
// it lives in a bottom sheet that springs up only from an explicit Expense / Income / Receipt tap.
// Closing the sheet keeps what was typed as a draft; a saved record gets a toast with Undo.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { store, Transaction, TxType } from '../db';
import { useStoreQuery } from '../hooks/useStore';
import { useI18n } from '../i18n';
import { Bar, CategoryIcon, EmptyState, Icon, IconButton, IconName, Money, Screen, Section, TransactionRow, Txt } from '../components/ui';
import { Legend, PairBarChart } from '../components/Charts';
import { Logo } from '../components/Logo';
import { EntryPad, type EntryValue, type SavedInfo } from '../components/EntryPad';
import { Sheet } from '../components/Sheet';
import { UPDATE_BANNER_SPACE, useUpdateBannerShown } from '../components/UpdateBanner';
import { Enter, PressScale } from '@/lib/motion';
import { haptic } from '@/lib/haptics';
import { colors, radius } from '../theme';
import { formatTHB } from '../utils/format';
import type { TabNav } from '../navigation';

function SavedToast({ info, onUndo }: { info: SavedInfo; onUndo: () => void }) {
  const { t, cat } = useI18n();
  const income = info.type === 'INCOME';
  return (
    <Animated.View
      entering={FadeInDown.springify().damping(20).stiffness(220)}
      exiting={FadeOutUp.duration(180)}
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingLeft: 10, borderRadius: radius.pill, backgroundColor: colors.ink }}>
      {info.category ? <CategoryIcon icon={info.category.icon} color={info.category.color} size={36} /> : null}
      <View style={{ flex: 1 }}>
        <Txt size={12} color={colors.onInkMuted} numberOfLines={1}>
          {t('savedToast')}
          {info.category ? ` · ${cat(info.category)}` : ''}
        </Txt>
        <Txt w="medium" size={15} color={income ? colors.mint : colors.onInk} numberOfLines={1}>
          {formatTHB(income ? info.amount : -info.amount, { sign: true })}
        </Txt>
      </View>
      <PressScale onPress={onUndo} accessibilityRole="button" accessibilityLabel={t('undo')} style={{ minHeight: 44, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: colors.inkSoft, justifyContent: 'center' }}>
        <Txt w="medium" size={14} color={colors.lime}>
          {t('undo')}
        </Txt>
      </PressScale>
    </Animated.View>
  );
}

/** Big start button: the only way into the keypad. */
function StartTile({ icon, label, tone, onPress }: { icon: IconName; label: string; tone: 'ink' | 'mint'; onPress: () => void }) {
  const ink = tone === 'ink';
  return (
    <PressScale
      scale={0.96}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ flex: 1, height: 108, borderRadius: radius.card, backgroundColor: ink ? colors.ink : colors.mint, padding: 16, justifyContent: 'space-between' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: ink ? colors.lime : colors.ink, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={ink ? colors.ink : colors.mint} />
      </View>
      <Txt w="semibold" size={16} color={ink ? colors.onInk : colors.ink} numberOfLines={1}>
        {label}
      </Txt>
    </PressScale>
  );
}

export default function HomeScreen() {
  const nav = useNavigation<TabNav>();
  const insets = useSafeAreaInsets();
  const bannerShown = useUpdateBannerShown();
  const i = useI18n();
  const { t } = i;
  const { data } = useStoreQuery(() => store.home(), []);

  // cfg outlives `open`, so the pad stays on screen while the sheet slides down.
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState<{ type: TxType; camera?: boolean; n: number }>({ type: 'EXPENSE', n: 0 });
  const [lastType, setLastType] = useState<TxType>('EXPENSE');
  const [draft, setDraft] = useState<EntryValue | null>(null);
  const [toast, setToast] = useState<SavedInfo | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const openSheet = (type: TxType, camera?: boolean) => {
    haptic.light();
    setLastType(type);
    setCfg(c => ({ type, camera, n: c.n + 1 }));
    setOpen(true);
  };
  const closeSheet = useCallback(() => setOpen(false), []);
  const onDraftChange = useCallback((v: EntryValue) => setDraft(v.amount || v.note || v.image || v.categoryId != null ? v : null), []);

  const onSaved = (info: SavedInfo) => {
    setDraft(null);
    setOpen(false);
    setToast(info);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4500);
  };
  const undo = () => {
    if (!toast) return;
    haptic.light();
    store.deleteTransaction(toast.id);
    setToast(null);
  };

  const totals = data?.totals ?? { income: 0, expense: 0, balance: 0 };
  const spentToday = data?.last7Days.find(d => d.date === data.today)?.expense ?? 0;
  const pct = totals.income > 0 ? (totals.expense / totals.income) * 100 : totals.expense > 0 ? 100 : 0;
  const openDetail = (tx: Transaction) => nav.navigate('RecordDetail', { id: tx.id });
  const draftType = draft?.type ?? lastType;

  return (
    <>
      <Screen title="" right={null} hero={<Logo size={34} />}>
        {/* Month at a glance → Stats */}
        <Enter>
          <PressScale
            scale={0.98}
            onPress={() => nav.navigate('Statistics')}
            accessibilityRole="button"
            accessibilityLabel={`${t('openStats')}: ${t('leftBalance')} ${formatTHB(totals.balance)}`}
            className="rounded-[28px] bg-card p-5"
            style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt size={13} color={colors.muted} style={{ flex: 1 }} numberOfLines={1}>
                {t('leftBalance')} · {data ? i.monthYear(data.year, data.month) : t('thisMonth')}
              </Txt>
              <Icon name="chevron-right" size={20} color={colors.muted} />
            </View>
            <Money value={totals.balance} size={44} animate color={totals.balance < 0 ? colors.expense : colors.text} />
            <View style={{ gap: 8 }}>
              <Bar pct={pct} height={8} color={pct > 90 ? colors.expense : colors.ink} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Txt size={12} color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {totals.income > 0 ? t('spentPct', { v: `${Math.round(pct)}%` }) : t('noIncomeYet')}
                </Txt>
                <Txt size={12} color={colors.muted}>
                  {t('spentToday')}{' '}
                  <Txt w="medium" size={12} color={colors.text}>
                    {formatTHB(spentToday)}
                  </Txt>
                </Txt>
              </View>
            </View>
          </PressScale>
        </Enter>

        {/* Start an entry */}
        <Enter i={1} style={{ gap: 10 }}>
          {draft && (
            <PressScale
              scale={0.98}
              onPress={() => openSheet(draftType)}
              accessibilityRole="button"
              accessibilityLabel={`${t('draftResume')} ${draft.amount ? '฿' + draft.amount : ''}. ${t('continueEntry')}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.limeSoft }}>
              <Icon name="pencil-outline" size={18} color={colors.ink} />
              <Txt size={14} style={{ flex: 1 }} numberOfLines={1}>
                {t('draftResume')}
                {draft.amount ? (
                  <Txt w="medium" size={14}>
                    {' '}฿{draft.amount}
                  </Txt>
                ) : null}
              </Txt>
              <Txt w="medium" size={14}>
                {t('continueEntry')}
              </Txt>
              <Icon name="chevron-up" size={20} color={colors.ink} />
            </PressScale>
          )}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StartTile icon="minus" label={t('newExpense')} tone="ink" onPress={() => openSheet('EXPENSE')} />
            <StartTile icon="plus" label={t('newIncome')} tone="mint" onPress={() => openSheet('INCOME')} />
            <PressScale
              scale={0.96}
              onPress={() => openSheet('EXPENSE', true)}
              accessibilityRole="button"
              accessibilityLabel={t('scanReceipt')}
              style={{ width: 76, height: 108, borderRadius: radius.card, backgroundColor: colors.sheet, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Icon name="camera-outline" size={26} color={colors.ink} />
              <Txt size={11} color={colors.muted} numberOfLines={1}>
                {t('receiptOptions')}
              </Txt>
            </PressScale>
          </View>
        </Enter>

        <Enter i={2}>
          <Section title={t('recent')} right={<IconButton icon="arrow-right" size={44} tone="light" label={t('seeAll')} onPress={() => nav.navigate('History')} />}>
            {data?.recent.length ? (
              <View>{data.recent.map(tx => <TransactionRow key={tx.id} tx={tx} onPress={openDetail} />)}</View>
            ) : data ? (
              <EmptyState icon="wallet-plus-outline" text={t('emptyHome')} />
            ) : null}
          </Section>
        </Enter>

        {data && (
          <Enter i={3}>
            <Section title={t('last7')}>
              <View>
                <PairBarChart data={data.last7Days.map(d => ({ label: i.weekday(d.date), income: d.income, expense: d.expense }))} title={d => d.label} height={120} />
                <Legend incomeLabel={t('income')} expenseLabel={t('expense')} />
              </View>
            </Section>
          </Enter>
        )}
      </Screen>

      <Sheet open={open} onClose={closeSheet} title={(draft?.type ?? cfg.type) === 'INCOME' ? t('newIncome') : t('newExpense')} closeLabel={t('closeSheet')}>
        <EntryPad key={cfg.n} initialType={cfg.type} openCamera={cfg.camera} draft={draft} onDraftChange={onDraftChange} onSaved={onSaved} />
      </Sheet>

      {toast && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 8 + (bannerShown ? UPDATE_BANNER_SPACE : 0) }}>
          <SavedToast key={toast.id} info={toast} onUndo={undo} />
        </View>
      )}
    </>
  );
}
