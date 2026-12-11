// MoneyJod mark: a lime note card with a folded corner (จด = jot down) carrying a centred ink ฿.
// Same geometry as assets/logo/build.mjs, which writes the app icon sources.
import React from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { colors, onAccent } from '../theme';
import { Txt } from './ui';

const CARD = 'M362 212H636L812 388V662A150 150 0 0 1 662 812H362A150 150 0 0 1 212 662V362A150 150 0 0 1 362 212Z';
const FLAP = 'M636 212V340A48 48 0 0 0 684 388H812Z';
const BAHT = ['M450 300V724', 'M450 380H540a66 66 0 0 1 0 132H450', 'M450 512H556a76 76 0 0 1 0 152H450'];

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="212 212 600 600" aria-hidden>
      <Path d={CARD} fill={colors.lime} />
      <Path d={FLAP} fill="#A3C61C" />
      <G transform="translate(-28 0)" fill="none" stroke={onAccent} strokeWidth={64} strokeLinecap="round" strokeLinejoin="round">
        {BAHT.map(d => (
          <Path key={d} d={d} />
        ))}
      </G>
    </Svg>
  );
}

/** Mark + wordmark. */
export function Logo({ size = 40, dark }: { size?: number; dark?: boolean }) {
  return (
    <View accessibilityRole="image" accessibilityLabel="MoneyJod" style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }}>
      <LogoMark size={size} />
      <Txt w="semibold" size={size * 0.55} color={dark ? colors.onInk : colors.text} style={{ letterSpacing: -0.3 }}>
        Money
        <Txt w="semibold" size={size * 0.55} color={dark ? colors.lime : colors.text}>
          Jod
        </Txt>
      </Txt>
    </View>
  );
}
