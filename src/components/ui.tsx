// MoneyJod UI kit: built on React Native Reusables (shadcn/ui for RN) + the motion layer.
// Look: light ground, white rounded cards, ink + lime accents, big light numbers.
import React, { memo, useEffect, useId, useState } from 'react';
import { ScrollView, StyleProp, StyleSheet, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import { Text } from '@/components/base/text';
import { Button as BaseButton } from '@/components/base/button';
import { Badge } from '@/components/base/badge';
import { Separator } from '@/components/base/separator';
import { cn } from '@/lib/utils';
import { PressScale, useCountUp } from '@/lib/motion';
import { colors, font, onAccent, radius, touch } from '../theme';
import { formatTHB } from '../utils/format';
import { useI18n } from '../i18n';
import type { CategoryTotal, Transaction } from '../db';

export type IconName = React.ComponentProps<typeof Icon>['name'];
export { Icon };

const SPRING = { damping: 20, stiffness: 260, mass: 0.7 };

// ---------- text ----------
type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
/** Reusables Text with the Prompt face. Weight picks the font file (never fontWeight, which breaks custom fonts on Android). */
export function Txt({
  w = 'regular',
  size = 14,
  color,
  style,
  className,
  ...rest
}: TextProps & { w?: Weight; size?: number; color?: string; style?: StyleProp<TextStyle>; className?: string }) {
  return (
    <Text
      {...rest}
      className={className}
      style={[{ fontFamily: font[w], fontSize: size, lineHeight: Math.round(size * 1.4), fontWeight: 'normal' }, color ? { color } : null, style]}
    />
  );
}

/** Amount with small decimals, e.g. ฿420 .50 — counts up when `animate`. */
export function Money({
  value,
  size = 40,
  color = colors.text,
  sign,
  animate,
}: {
  value: number;
  size?: number;
  color?: string;
  sign?: boolean;
  animate?: boolean;
}) {
  const counted = useCountUp(value);
  const text = formatTHB(animate ? counted : value, { sign });
  const m = /^(.*?)(\.\d{2})$/.exec(text);
  // Long amounts step the size down so they fit without an ellipsis (adjustsFontSizeToFit is native-only).
  const len = (m ? m[1] : text).length;
  const fit = len > 8 ? Math.round((size * 8) / len) : size;
  return (
    <Txt w="medium" size={fit} color={color} numberOfLines={1} adjustsFontSizeToFit style={{ letterSpacing: -fit * 0.02 }}>
      {m ? m[1] : text}
      {m && (
        <Txt size={Math.round(fit * 0.4)} color={color} style={{ letterSpacing: 0 }}>
          {m[2]}
        </Txt>
      )}
    </Txt>
  );
}

// ---------- screen ----------
/** Light screen with a big title row; `hero` sits under the title, `children` below. */
export function Screen({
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
    <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 4, gap: 20 }}>
      {(!!title || !!right) && (
        <View className="flex-row items-center justify-between" style={{ minHeight: 48 }}>
          <Txt w="medium" size={28} style={{ flexShrink: 1 }} numberOfLines={1}>
            {title}
          </Txt>
          {right}
        </View>
      )}
      {hero}
    </View>
  );
  return (
    <View className="flex-1 bg-background">
      {scroll ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {head}
          <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 16 }}>{children}</View>
        </ScrollView>
      ) : (
        <>
          {head}
          <View style={{ flex: 1, minHeight: 0, paddingTop: 16 }}>{children}</View>
        </>
      )}
      {footer}
    </View>
  );
}

// ---------- surfaces ----------
export function Card({ children, style, className }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; className?: string }) {
  return (
    <View className={cn('gap-4 rounded-[28px] bg-card p-5', className)} style={style}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between" style={{ minHeight: 32 }}>
      <Txt w="medium" size={19} style={{ flexShrink: 1 }} numberOfLines={1}>
        {children}
      </Txt>
      {right}
    </View>
  );
}

/** White card with a title row. */
export function Section({ title, right, children, className }: { title?: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      {!!title && <SectionTitle right={right}>{title}</SectionTitle>}
      {children}
    </Card>
  );
}

export function Divider() {
  return <Separator className="bg-border" />;
}

export function PillTag({ label, color = colors.text }: { label: string; color?: string }) {
  return (
    <Badge variant="secondary" className="self-center px-3 py-1">
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <Txt w="medium" size={12} numberOfLines={1}>
        {label}
      </Txt>
    </Badge>
  );
}

export function CategoryIcon({ icon, color, size = 44 }: { icon: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '24', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon as IconName} size={size * 0.5} color={color} />
    </View>
  );
}

/** Round icon button (48 px): ink, light or lime. */
export function IconButton({
  icon,
  onPress,
  tone = 'light',
  label,
  size = 48,
}: {
  icon: IconName;
  onPress?: () => void;
  tone?: 'ink' | 'light' | 'lime';
  label: string;
  size?: number;
}) {
  const bg = { ink: colors.ink, light: colors.sheet, lime: colors.lime }[tone];
  const fg = tone === 'ink' ? colors.onInk : tone === 'lime' ? onAccent : colors.text;
  return (
    <PressScale
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.44} color={fg} />
    </PressScale>
  );
}

// ---------- meters ----------
/** Diagonal stripes for the unspent part of a bar. */
export const Hatch = memo(function Hatch({ color = colors.faint }: { color?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <Pattern id={'h' + uid} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <Line x1="0" y1="0" x2="0" y2="9" stroke={color} strokeWidth="2" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#h${uid})`} />
    </Svg>
  );
});

/** Thick pill bar: ink fill grows in, the rest is hatched. */
/** Lives on the lime SpentCard, so its colours don't follow the theme. */
export function Meter({ pct, height = 52, fill = onAccent, track = '#FFFFFF' }: { pct: number; height?: number; fill?: string; track?: string }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(withTiming(Math.max(0, Math.min(100, pct)), { duration: 700 }));
  }, [pct, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.get()}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Hatch />
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: fill, minWidth: pct > 0 ? height : 0 }, anim]} />
    </View>
  );
}

/** Thin bar for lists. */
export function Bar({ pct, color = colors.text, height = 10 }: { pct: number; color?: string; height?: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(withTiming(Math.max(2, Math.min(100, pct)), { duration: 600 }));
  }, [pct, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.get()}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.track, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, anim]} />
    </View>
  );
}

/** Four blocks filling left to right. */
export function BlockMeter({ pct, blocks = 4 }: { pct: number; blocks?: number }) {
  const on = Math.round((Math.max(0, Math.min(100, pct)) / 100) * blocks);
  return (
    <View className="flex-row" style={{ gap: 6 }}>
      {Array.from({ length: blocks }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: i < on ? colors.text : colors.track }} />
      ))}
    </View>
  );
}

const spentPct = (income: number, expense: number) => (income > 0 ? (expense / income) * 100 : expense > 0 ? 100 : 0);

/** Balance, spent blocks and "spent of income" line. */
export function BalanceSummary({ income, expense, balance, stacked }: { income: number; expense: number; balance: number; stacked?: boolean }) {
  const { t } = useI18n();
  const amount = <Money value={balance} size={stacked ? 42 : 46} animate color={balance < 0 ? colors.expense : colors.text} />;
  return (
    <View style={{ gap: 16 }}>
      {stacked ? (
        <View>
          <Txt size={14} color={colors.muted}>
            {t('leftBalance')}
          </Txt>
          {amount}
        </View>
      ) : (
        <View className="flex-row items-end justify-between" style={{ gap: 12 }}>
          <View style={{ flexShrink: 1 }}>{amount}</View>
          <Txt size={15} color={colors.text} style={{ marginBottom: 10 }}>
            {t('leftBalance')}
          </Txt>
        </View>
      )}
      <BlockMeter pct={spentPct(income, expense)} />
      <Txt w="medium" size={15}>
        {formatTHB(expense)}{' '}
        <Txt size={15} color={colors.muted}>
          {income > 0 ? t('spentOf', { v: formatTHB(income) }) : t('noIncomeYet')}
        </Txt>
      </Txt>
    </View>
  );
}

/** Lime card: share of income spent, as a big number and a hatched meter. */
export function SpentCard({ income, expense, children }: { income: number; expense: number; children?: React.ReactNode }) {
  const { t } = useI18n();
  const pct = spentPct(income, expense);
  return (
    <View className="rounded-[32px] bg-accent p-5" style={{ gap: 16 }}>
      <View className="flex-row items-end justify-between" style={{ gap: 12 }}>
        <Txt w="medium" size={56} color={onAccent} style={{ letterSpacing: -1.5, lineHeight: 64 }}>
          {Math.round(pct)}%
        </Txt>
        <Txt size={15} color={onAccent} style={{ marginBottom: 12, flexShrink: 1, textAlign: 'right' }}>
          {t('spentOfIncome')}
        </Txt>
      </View>
      <Meter pct={pct} />
      {children}
    </View>
  );
}

/** White card: balance summary + income / expense split. */
export function TotalsCard({ income, expense, balance, onPress }: { income: number; expense: number; balance: number; onPress?: () => void }) {
  const { t } = useI18n();
  return (
    <PressScale scale={0.98} onPress={onPress} disabled={!onPress} className="gap-5 rounded-[28px] bg-card p-5">
      <BalanceSummary income={income} expense={expense} balance={balance} stacked />
      <View className="flex-row" style={{ gap: 10 }}>
        {(
          [
            [t('income'), income, colors.mint, 'arrow-bottom-left'],
            [t('expense'), expense, colors.text, 'arrow-top-right'],
          ] as const
        ).map(([label, v, c, icon]) => (
          <View key={label} className="flex-1 rounded-[20px] bg-background p-3.5" style={{ gap: 6 }}>
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={icon} size={14} color={c === colors.text ? colors.bg : onAccent} />
              </View>
              <Txt size={13} color={colors.muted}>
                {label}
              </Txt>
            </View>
            <Txt w="medium" size={17} numberOfLines={1} adjustsFontSizeToFit>
              {formatTHB(v)}
            </Txt>
          </View>
        ))}
      </View>
    </PressScale>
  );
}

// ---------- controls ----------
/** Big rounded tile with an arrow, for the quick menu. */
export function QuickTile({ icon, label, onPress, tone = 'white' }: { icon: IconName; label: string; onPress: () => void; tone?: 'ink' | 'mint' | 'lime' | 'white' }) {
  const bg = { ink: colors.ink, mint: colors.mint, lime: colors.lime, white: colors.sheet }[tone];
  const fg = tone === 'ink' ? colors.onInk : tone === 'white' ? colors.text : onAccent;
  const arrowBg = tone === 'ink' ? colors.inkSoft : tone === 'white' ? colors.ink : '#FFFFFF';
  const arrowFg = tone === 'white' || tone === 'ink' ? colors.onInk : onAccent;
  return (
    <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ flex: 1, height: 128, borderRadius: radius.card, backgroundColor: bg, padding: 16, justifyContent: 'space-between' }}>
      <View className="flex-row items-start justify-between">
        <Icon name={icon} size={26} color={fg} />
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: arrowBg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrow-top-right" size={20} color={arrowFg} />
        </View>
      </View>
      <Txt w="medium" size={16} color={fg} numberOfLines={1}>
        {label}
      </Txt>
    </PressScale>
  );
}

/** Segmented control with a sliding ink thumb. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; dark?: boolean }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex(o => o.value === value));
  const seg = w ? (w - 8) / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    x.set(withSpring(idx * seg, SPRING));
  }, [idx, seg, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} className="flex-row rounded-full bg-secondary p-1" accessibilityRole="tablist">
      {seg > 0 && <Animated.View style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: seg, borderRadius: radius.pill, backgroundColor: colors.ink }, thumb]} />}
      {options.map(o => {
        const on = o.value === value;
        return (
          <PressScale
            key={o.value}
            scale={0.97}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, minHeight: touch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill }}>
            <Txt w="medium" size={14} color={on ? colors.onInk : colors.muted} numberOfLines={1}>
              {o.label}
            </Txt>
          </PressScale>
        );
      })}
    </View>
  );
}

/** White pill: ‹ label ›. Next is dimmed past the current period (nothing to show in the future). */
export function PeriodPicker({ label, onPrev, onNext, canNext = true }: { label: string; onPrev: () => void; onNext: () => void; canNext?: boolean }) {
  const { lang } = useI18n();
  return (
    <View className="flex-row items-center rounded-full bg-card" style={{ padding: 4, gap: 8 }}>
      <PressScale onPress={onPrev} accessibilityRole="button" accessibilityLabel={lang === 'th' ? 'ก่อนหน้า' : 'Previous'} style={[pp.btn, { backgroundColor: colors.bg }]}>
        <Icon name="chevron-left" size={24} color={colors.text} />
      </PressScale>
      <Txt w="medium" size={16} style={{ flex: 1, textAlign: 'center' }} numberOfLines={1} accessibilityLiveRegion="polite">
        {label}
      </Txt>
      <PressScale
        onPress={onNext}
        disabled={!canNext}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canNext }}
        accessibilityLabel={lang === 'th' ? 'ถัดไป' : 'Next'}
        style={[pp.btn, { backgroundColor: colors.bg, opacity: canNext ? 1 : 0.35 }]}>
        <Icon name="chevron-right" size={24} color={colors.text} />
      </PressScale>
    </View>
  );
}
const pp = StyleSheet.create({ btn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' } });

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
  const base = ({ primary: 'lime', dark: 'default', outline: 'outline', danger: 'outline' } as const)[variant];
  const fg = { primary: onAccent, dark: colors.onInk, outline: colors.text, danger: colors.expense }[variant];
  return (
    <BaseButton variant={base} size="lg" disabled={disabled} onPress={onPress} className={cn('w-full', variant === 'danger' && 'border-destructive/40', variant === 'outline' && 'bg-card')}>
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Txt w="medium" size={16} color={fg}>
        {title}
      </Txt>
    </BaseButton>
  );
}

export function Chip({ label, on, onPress, color = colors.ink }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{ minHeight: touch, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: on ? color : colors.border, backgroundColor: on ? color : colors.sheet }}>
      <Txt w="medium" size={13} color={on ? colors.onInk : colors.text} numberOfLines={1}>
        {label}
      </Txt>
    </PressScale>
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
    <PressScale scale={0.98} onPress={() => onPress?.(tx)} onLongPress={() => onLongPress?.(tx)} className="flex-row items-center" style={{ gap: 12, minHeight: 68, paddingVertical: 8 }}>
      <CategoryIcon icon={tx.catIcon} color={tx.catColor} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt w="medium" size={15} numberOfLines={1}>
          {tx.note || cat(tx)}
        </Txt>
        <View className="flex-row items-center" style={{ gap: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tx.catColor }} />
          <Txt size={13} color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
            {cat(tx)}
          </Txt>
          {tx.attachment && <Icon name="paperclip" size={13} color={colors.muted} />}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Txt w="medium" size={16} color={income ? colors.income : colors.text}>
          {formatTHB(income ? tx.amount : -tx.amount, { sign: true })}
        </Txt>
        <Txt size={12} color={colors.muted}>
          {date(tx.date)}
        </Txt>
      </View>
    </PressScale>
  );
});

export function CategoryBreakdown({ items }: { items: CategoryTotal[] }) {
  const { cat, t } = useI18n();
  if (!items.length) return <Txt color={colors.muted}>{t('noRecords')}</Txt>;
  return (
    <View style={{ gap: 18 }}>
      {items.map(c => (
        <View key={c.categoryId} style={{ gap: 8 }}>
          <View className="flex-row items-center" style={{ gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color }} />
            <Txt w="medium" size={15} numberOfLines={1} style={{ flex: 1 }}>
              {cat(c)}
            </Txt>
            <Txt w="medium" size={14}>
              {formatTHB(c.amount)}
            </Txt>
            <Txt size={13} color={colors.muted} style={{ width: 40, textAlign: 'right' }}>
              {c.percent.toFixed(0)}%
            </Txt>
          </View>
          <Bar pct={c.percent} />
        </View>
      ))}
    </View>
  );
}

export function StatTile({ label, value, hint, color, icon }: { label: string; value: string; hint?: string; color?: string; icon: IconName }) {
  const c = color ?? colors.text;
  return (
    <View className="rounded-[24px] bg-card p-4" style={{ width: 164, gap: 4 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c + '22', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
        <Icon name={icon} size={18} color={c} />
      </View>
      <Txt size={12} color={colors.muted} numberOfLines={1}>
        {label}
      </Txt>
      <Txt w="medium" size={20} numberOfLines={1} adjustsFontSizeToFit>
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
    <View style={{ alignItems: 'center', padding: 24, gap: 10 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.limeSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={28} color={colors.text} />
      </View>
      <Txt color={colors.muted} style={{ textAlign: 'center' }}>
        {text}
      </Txt>
    </View>
  );
}

// Getters, not StyleSheet.create: these read the live palette, which changes with the theme.
export const st = {
  get input() {
    return {
      backgroundColor: colors.bg,
      borderRadius: radius.md,
      paddingHorizontal: 16,
      minHeight: 56,
      fontSize: 16,
      fontFamily: font.regular,
      color: colors.text,
    } satisfies TextStyle;
  },
  label: { marginBottom: 10 } satisfies ViewStyle,
};
