// Lightweight charts: bars are plain Views, donut/area are a few SVG paths.
// Data sizes here are tiny (<= 31 points), so this beats a full chart lib on startup and memory.
import React, { memo, useEffect, useId, useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import { colors, space } from '../theme';
import { compactTHB, formatTHB } from '../utils/format';
import { Txt } from './ui';

/** One bar that eases to its new height when the data changes (no remount, no jump). */
function GrowBar({ pct, color, show }: { pct: number; color: string; show: boolean }) {
  const h = useSharedValue(0);
  useEffect(() => {
    h.set(withTiming(pct, { duration: 520 }));
  }, [pct, h]);
  const anim = useAnimatedStyle(() => ({ height: `${h.get()}%` }));
  return <Animated.View style={[{ flex: 1, maxWidth: 14, minHeight: show ? 2 : 0, backgroundColor: color, borderRadius: 6 }, anim]} />;
}

export interface BarDatum {
  label: string;
  income: number;
  expense: number;
}

/** Paired income/expense bars. Tap a column to see its values. */
export const PairBarChart = memo(function PairBarChart({
  data,
  height = 150,
  title,
}: {
  data: BarDatum[];
  height?: number;
  title?: (d: BarDatum) => string;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, ...data.map(d => Math.max(d.income, d.expense)));
  const thin = data.length > 14;
  const picked = sel != null ? data[sel] : null;
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.sm, minHeight: 20 }}>
        {picked ? (
          <>
            <Txt w="semibold" size={12}>
              {title ? title(picked) : picked.label}
            </Txt>
            <Txt size={12} color={colors.income}>
              +{formatTHB(picked.income)}{' '}
              <Txt size={12} color={colors.expense}>
                -{formatTHB(picked.expense)}
              </Txt>
            </Txt>
          </>
        ) : (
          <Txt size={11} color={colors.muted}>
            max {compactTHB(max)}
          </Txt>
        )}
      </View>
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: thin ? 2 : 6 }}>
        {data.map((d, i) => {
          const dim = sel != null && sel !== i;
          return (
            <Pressable
              key={i}
              onPress={() => setSel(sel === i ? null : i)}
              accessibilityRole="button"
              accessibilityLabel={(title ? title(d) : d.label) + ': +' + formatTHB(d.income) + ' -' + formatTHB(d.expense)}
              style={{ flex: 1, height: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: thin ? 1 : 2, opacity: dim ? 0.35 : 1 }}>
              <GrowBar pct={(d.income / max) * 100} show={!!d.income} color={colors.mint} />
              <GrowBar pct={(d.expense / max) * 100} show={!!d.expense} color={colors.text} />
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: 1, backgroundColor: colors.border }} />
      {thin ? (
        // Long series: a few evenly spaced labels instead of one per (narrow) column.
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
          {[0, 7, 14, 21, data.length - 1].filter(i => i < data.length).map(i => (
            <Txt key={i} size={10} color={colors.muted}>
              {data[i].label}
            </Txt>
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
          {data.map((d, i) => (
            <Txt key={i} size={10} color={colors.muted} style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>
              {d.label}
            </Txt>
          ))}
        </View>
      )}
    </View>
  );
});

export function Legend({ incomeLabel, expenseLabel }: { incomeLabel: string; expenseLabel: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.lg, marginTop: space.md }}>
      {[
        [incomeLabel, colors.mint],
        [expenseLabel, colors.text],
      ].map(([l, c]) => (
        <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
          <Txt size={12} color={colors.muted}>
            {l}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Half-ring gauge from category totals; `center` sits under the arc. */
export const Donut = memo(function Donut({
  items,
  size = 260,
  stroke = 44,
  center,
}: {
  items: { value: number; color: string }[];
  size?: number;
  stroke?: number;
  center?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const half = Math.PI * r;
  const c = 2 * Math.PI * r;
  const total = items.reduce((n, i) => n + i.value, 0) || 1;
  const lens = items.map(it => (it.value / total) * half);
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  const cx = size / 2;
  const h = size / 2 + stroke / 2;
  return (
    <View style={{ width: size, height: h, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg width={size} height={h} style={{ position: 'absolute', top: 0 }}>
        <Circle cx={cx} cy={cx} r={r} stroke={colors.track} strokeWidth={stroke} fill="none" strokeDasharray={`${half} ${c}`} transform={`rotate(180 ${cx} ${cx})`} />
        {items.map((it, i) => {
          const len = lens[i];
          const gap = items.length > 1 ? Math.min(4, len / 3) : 0;
          return (
            <Circle
              key={i}
              cx={cx}
              cy={cx}
              r={r}
              stroke={it.color}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
              strokeDashoffset={-starts[i]}
              transform={`rotate(180 ${cx} ${cx})`}
            />
          );
        })}
      </Svg>
      <View style={{ alignItems: 'center', paddingBottom: 4 }}>{center}</View>
    </View>
  );
});

/** Area line with a zero baseline (balance can go negative). */
export const AreaLine = memo(function AreaLine({
  values,
  labels,
  width,
  height = 150,
}: {
  values: number[];
  labels: string[];
  width: number;
  height?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (values.length === 0 || width <= 0) return <View style={{ height }} />;
  const pad = 6;
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const span = max - min || 1;
  const x = (i: number) => (values.length === 1 ? width / 2 : pad + (i * (width - pad * 2)) / (values.length - 1));
  const y = (v: number) => pad + ((max - v) / span) * (height - pad * 2);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const line = 'M' + pts.join(' L');
  const area = `${line} L${x(values.length - 1).toFixed(1)},${y(min)} L${x(0).toFixed(1)},${y(min)} Z`;
  const last = values[values.length - 1];
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt size={11} color={colors.muted}>
          {compactTHB(max)}
        </Txt>
        <Txt w="bold" size={13} color={last < 0 ? colors.expense : colors.income}>
          {formatTHB(last)}
        </Txt>
      </View>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={'area' + uid} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.lime} stopOpacity="0.7" />
            <Stop offset="1" stopColor={colors.lime} stopOpacity="0.05" />
          </LinearGradient>
        </Defs>
        <Line x1={0} x2={width} y1={y(0)} y2={y(0)} stroke={colors.border} strokeDasharray="4 4" />
        <Path d={area} fill={`url(#area${uid})`} />
        <Path d={line} stroke={colors.text} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        <Circle cx={x(values.length - 1)} cy={y(last)} r={4.5} fill={colors.text} stroke={colors.lime} strokeWidth={2} />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt size={10} color={colors.muted}>
          {labels[0]}
        </Txt>
        <Txt size={10} color={colors.muted}>
          {labels[labels.length - 1]}
        </Txt>
      </View>
    </View>
  );
});
