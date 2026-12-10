import React, { memo, useId } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Pattern, RadialGradient, Rect, Stop, Circle } from 'react-native-svg';
import { colors, font, radius, shadow, space, touch } from '../theme';
import { formatTHB } from '../utils/format';
import { useI18n } from '../i18n';
import type { CategoryTotal, Transaction } from '../db';

export type IconName = React.ComponentProps<typeof Icon>['name'];
export { Icon };

// ---------- text ----------
type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
export function Txt({
  w = 'regular',
  size = 14,
  color = colors.text,
  style,
  ...rest
}: TextProps & { w?: Weight; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[{ fontFamily: font[w], fontSize: size, color }, style]} />;
}

// ---------- hero background ----------
/** Dark header backdrop: fine grid + soft green glow, drawn once with SVG. */
export const HeroBackdrop = memo(function HeroBackdrop({ height = 320 }: { height?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height }} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={'grid' + uid} width="28" height="28" patternUnits="userSpaceOnUse">
            <Line x1="0" y1="0" x2="28" y2="0" stroke={colors.heroLine} strokeWidth="1" />
            <Line x1="0" y1="0" x2="0" y2="28" stroke={colors.heroLine} strokeWidth="1" />
          </Pattern>
          <RadialGradient id={'glow' + uid} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.accent} stopOpacity="0.35" />
            <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#grid${uid})`} opacity={0.55} />
        <Circle cx="85%" cy="12%" r="120" fill={`url(#glow${uid})`} />
        <Circle cx="8%" cy="70%" r="70" fill={`url(#glow${uid})`} opacity={0.6} />
      </Svg>
    </View>
  );
});

/**
 * Dark hero header + white sheet that overlaps it. `hero` renders on dark,
 * `children` inside the white sheet.
 */
export function HeroScreen({
  title,
  right,
  hero,
  children,
  scroll = true,
  footer,
}: {
  title: string;
  right?: React.ReactNode;
  hero?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const head = (
    <View style={{ paddingTop: insets.top + space.md, paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.lg }}>
      <View style={st.titleRow}>
        <Txt w="bold" size={26} color={colors.heroText}>
          {title}
        </Txt>
        {right}
      </View>
      {hero}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.hero }}>
      <HeroBackdrop />
      {scroll ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
          {head}
          <View style={[st.sheet, { paddingBottom: space.xxl * 2 }]}>{children}</View>
        </ScrollView>
      ) : (
        <>
          {head}
          <View style={[st.sheet, { flex: 1, flexGrow: 1, minHeight: 0, padding: 0, paddingTop: space.md }]}>{children}</View>
        </>
      )}
      {footer}
    </View>
  );
}

// ---------- surfaces ----------
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[st.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={st.sectionRow}>
      <Txt w="bold" size={18}>
        {children}
      </Txt>
      {right}
    </View>
  );
}

export function Dashed() {
  return <View style={st.dashed} />;
}

export function PillTag({ label, color = colors.purple, bg }: { label: string; color?: string; bg?: string }) {
  return (
    <View style={[st.pill, { backgroundColor: bg ?? color + '1A' }]}>
      <Txt w="semibold" size={11} color={color} numberOfLines={1}>
        {label}
      </Txt>
    </View>
  );
}

export function CategoryIcon({ icon, color, size = 42 }: { icon: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '1F', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon as IconName} size={size * 0.52} color={color} />
    </View>
  );
}

// ---------- hero widgets ----------
/** Round neon-green action button with label underneath (on dark). */
export function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.quick} android_ripple={{ color: '#ffffff22', borderless: true, radius: 40 }}>
      <View style={st.quickCircle}>
        <Icon name={icon} size={28} color={colors.hero} />
      </View>
      <Txt w="medium" size={13} color={colors.heroText} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  dark,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  dark?: boolean;
}) {
  return (
    <View style={[st.segment, dark ? { backgroundColor: colors.heroSoft } : { backgroundColor: colors.bg }]}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[st.segmentItem, on && { backgroundColor: colors.accent }]}>
            <Txt w={on ? 'bold' : 'medium'} size={14} color={on ? colors.hero : dark ? colors.heroMuted : colors.muted}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PeriodPicker({ label, onPrev, onNext }: { label: string; onPrev: () => void; onNext: () => void }) {
  return (
    <View style={st.period}>
      <Pressable onPress={onPrev} hitSlop={8} style={st.periodBtn}>
        <Icon name="chevron-left" size={24} color={colors.heroText} />
      </Pressable>
      <Txt w="semibold" size={17} color={colors.heroText}>
        {label}
      </Txt>
      <Pressable onPress={onNext} hitSlop={8} style={st.periodBtn}>
        <Icon name="chevron-right" size={24} color={colors.heroText} />
      </Pressable>
    </View>
  );
}

/** White summary card on dark: Balance / Income / Expense rows (account-row style). */
export function TotalsCard({ income, expense, balance, onPress }: { income: number; expense: number; balance: number; onPress?: () => void }) {
  const { t } = useI18n();
  const rows: [string, number, string, IconName, string][] = [
    [t('balance'), balance, balance < 0 ? colors.expense : colors.text, 'wallet-outline', colors.accentDark],
    [t('income'), income, colors.income, 'arrow-bottom-left', colors.income],
    [t('expense'), expense, colors.expense, 'arrow-top-right', colors.expense],
  ];
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[st.card, { paddingVertical: space.sm }]}>
      {rows.map(([label, v, c, icon, ic], i) => (
        <View key={label}>
          {i > 0 && <Dashed />}
          <View style={st.totalRow}>
            <CategoryIcon icon={icon} color={ic} size={36} />
            <Txt w="semibold" size={15} style={{ flex: 1 }}>
              {label}
            </Txt>
            <Txt w="bold" size={i === 0 ? 19 : 16} color={c}>
              {formatTHB(v)}
            </Txt>
          </View>
        </View>
      ))}
    </Pressable>
  );
}

// ---------- rows ----------
export const TransactionRow = memo(function TransactionRow({
  tx,
  onPress,
  onLongPress,
}: {
  tx: Transaction;
  onPress?: (tx: Transaction) => void;
  onLongPress?: (tx: Transaction) => void;
}) {
  const { cat, date } = useI18n();
  const income = tx.type === 'INCOME';
  return (
    <Pressable
      onPress={() => onPress?.(tx)}
      onLongPress={() => onLongPress?.(tx)}
      android_ripple={{ color: colors.bg }}
      style={st.txRow}>
      <CategoryIcon icon={tx.catIcon} color={tx.catColor} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt w="semibold" size={15} numberOfLines={1}>
          {tx.note || cat(tx)}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <PillTag label={cat(tx)} color={tx.catColor} />
          {tx.attachment && <Icon name="paperclip" size={13} color={colors.muted} />}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Txt w="bold" size={15} color={income ? colors.income : colors.text}>
          {formatTHB(income ? tx.amount : -tx.amount, { sign: true })}
        </Txt>
        <Txt size={11} color={colors.muted}>
          {date(tx.date)}
        </Txt>
      </View>
    </Pressable>
  );
});

export function CategoryBreakdown({ items }: { items: CategoryTotal[] }) {
  const { cat, t } = useI18n();
  if (!items.length) return <Txt color={colors.muted}>{t('noRecords')}</Txt>;
  return (
    <View style={{ gap: space.md }}>
      {items.map(c => (
        <View key={c.categoryId} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <CategoryIcon icon={c.icon} color={c.color} size={36} />
          <View style={{ flex: 1, gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
              <Txt w="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
                {cat(c)}
              </Txt>
              <Txt w="semibold">{formatTHB(c.amount)}</Txt>
            </View>
            <View style={st.barTrack}>
              <View style={[st.barFill, { width: `${Math.max(2, c.percent)}%`, backgroundColor: c.color }]} />
            </View>
          </View>
          <Txt size={12} color={colors.muted} style={{ width: 44, textAlign: 'right' }}>
            {c.percent.toFixed(0)}%
          </Txt>
        </View>
      ))}
    </View>
  );
}

export function StatTile({ label, value, hint, color, icon }: { label: string; value: string; hint?: string; color?: string; icon: IconName }) {
  return (
    <View style={[st.card, st.statTile]}>
      <View style={[st.statIcon, { backgroundColor: (color ?? colors.accentDark) + '1A' }]}>
        <Icon name={icon} size={18} color={color ?? colors.accentDark} />
      </View>
      <Txt size={12} color={colors.muted} numberOfLines={1}>
        {label}
      </Txt>
      <Txt w="bold" size={19} color={color ?? colors.text} numberOfLines={1} adjustsFontSizeToFit>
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

export function EmptyState({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: space.sm }}>
      <View style={[st.quickCircle, { backgroundColor: colors.accentSoft }]}>
        <Icon name={icon} size={28} color={colors.accentDark} />
      </View>
      <Txt color={colors.muted} style={{ textAlign: 'center' }}>
        {text}
      </Txt>
    </View>
  );
}

export function Button({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'dark' | 'outline' | 'danger';
  disabled?: boolean;
}) {
  const bg = { primary: colors.accent, dark: colors.hero, outline: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: colors.hero, dark: '#fff', outline: colors.text, danger: colors.expense }[variant];
  const border = variant === 'outline' ? colors.border : variant === 'danger' ? colors.expense : bg;
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[st.button, { backgroundColor: bg, borderColor: border }, disabled && { opacity: 0.5 }]}>
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Txt w="bold" size={16} color={fg}>
        {title}
      </Txt>
    </Pressable>
  );
}

export function Chip({ label, on, onPress, color = colors.hero }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on ? { backgroundColor: color, borderColor: color } : null]}>
      <Txt w="semibold" size={13} color={on ? '#fff' : colors.text} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

export const st = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: touch },
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.sheet,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space.lg,
    paddingTop: space.xl,
    gap: space.xl,
  },
  card: { backgroundColor: colors.sheet, borderRadius: radius.card, padding: space.lg, ...shadow },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  dashed: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.border, marginVertical: 2 },
  pill: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: radius.pill, maxWidth: 160 },
  quick: { alignItems: 'center', gap: space.sm, flex: 1 },
  quickCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  period: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  periodBtn: { width: touch, height: touch, borderRadius: touch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.heroSoft },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingVertical: space.sm },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: colors.bg, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  statTile: { width: 156, padding: space.md, gap: 4 },
  statIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  button: { minHeight: 52, borderRadius: radius.pill, borderWidth: 1.5, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  chip: { paddingHorizontal: 14, minHeight: 36, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.sheet },
  input: { backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: space.md, minHeight: 52, fontSize: 16, fontFamily: font.regular, color: colors.text },
  label: { marginBottom: 8 },
});
