// An achievement as a playing card: the face when unlocked (tier gradient + tier effects),
// the back when locked (ink, hatched, lock and progress).
import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { SharedValue } from 'react-native-reanimated';
import type { Achievement, Tier } from '../../achievements';
import { TIER_POINTS } from '../../achievements';
import { useI18n } from '../../i18n';
import { colors, font } from '../../theme';
import { Hatch, Icon, Txt } from '../ui';
import { LogoMark } from '../Logo';
import { FaceFx, Holo, LOOK } from './TierFx';

export const CARD_RATIO = 1.4;
export const cardRadius = (w: number) => Math.round(w * 0.11);

export function useTierName() {
  const { t } = useI18n();
  return (tier: Tier) => t(({ bronze: 'tierBronze', silver: 'tierSilver', gold: 'tierGold', platinum: 'tierPlatinum' } as const)[tier]);
}

export function useAchText(a: Achievement) {
  const { lang, t } = useI18n();
  const [name, how] = a[lang];
  if (a.secret && !a.done) return { name: t('achSecretName'), how: t('achSecretHow') };
  return { name, how };
}

type FaceProps = { a: Achievement; w: number; clock: SharedValue<number>; offset: number; big?: boolean };

export const CardFace = memo(function CardFace({ a, w, clock, offset, big }: FaceProps) {
  const h = Math.round(w * CARD_RATIO);
  const r = cardRadius(w);
  const look = LOOK[a.tier];
  const tierName = useTierName();
  const { name } = useAchText(a);
  const k = w / 110; // type scale against the grid card
  const disc = Math.round(w * 0.46);
  return (
    <View style={{ width: w, height: h, borderRadius: r, overflow: 'hidden', backgroundColor: look.face[1] }}>
      <LinearGradient colors={look.face} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      {a.tier === 'platinum' && <Holo w={w} h={h} clock={clock} offset={offset} />}
      <View style={[StyleSheet.absoluteFill, { margin: Math.max(4, w * 0.045), borderRadius: r - 3, borderWidth: big ? 2 : 1, borderColor: look.edge }]} />

      <View style={{ flex: 1, padding: w * 0.1, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt w="medium" size={Math.max(9, 9.5 * k)} color={look.muted} numberOfLines={1}>
            {tierName(a.tier)}
          </Txt>
          <Txt w="semibold" size={Math.max(9, 9.5 * k)} color={look.muted}>
            +{TIER_POINTS[a.tier]}
          </Txt>
        </View>
        <View style={{ alignSelf: 'center', width: disc, height: disc, borderRadius: disc / 2, backgroundColor: look.disc, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={a.icon} size={disc * 0.56} color={a.tier === 'platinum' ? colors.lime : look.ink} />
        </View>
        <Txt
          w="semibold"
          size={11.5 * k}
          color={look.ink}
          numberOfLines={2}
          style={{ textAlign: 'center', lineHeight: Math.round(11.5 * k * 1.25), minHeight: Math.round(11.5 * k * 1.25 * 2) }}>
          {name}
        </Txt>
      </View>

      <FaceFxOver tier={a.tier} w={w} h={h} clock={clock} offset={offset} scale={big ? 1.8 : 1} />
    </View>
  );
});

/** Glints and sparkles sit over the content. */
function FaceFxOver(props: { tier: Tier; w: number; h: number; clock: SharedValue<number>; offset: number; scale: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <FaceFx {...props} />
    </View>
  );
}

export const CardBack = memo(function CardBack({ a, w }: { a: Achievement; w: number; big?: boolean }) {
  const h = Math.round(w * CARD_RATIO);
  const r = cardRadius(w);
  const { name } = useAchText(a);
  const k = w / 110;
  const pct = a.goal && a.value ? Math.min(1, a.value / a.goal) : 0;
  return (
    <View style={{ width: w, height: h, borderRadius: r, overflow: 'hidden', backgroundColor: colors.ink }}>
      <View style={[StyleSheet.absoluteFill, { opacity: 0.5 }]}>
        <Hatch color={colors.inkLine} />
      </View>
      {/* Tier stripe, so a face-down card still says what it is worth. */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.max(4, w * 0.045), backgroundColor: LOOK[a.tier].glow }} />
      <View style={[StyleSheet.absoluteFill, { margin: Math.max(4, w * 0.045), borderRadius: r - 3, borderWidth: 1, borderColor: colors.inkLine }]} />

      <View style={{ flex: 1, padding: w * 0.1, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Icon name="lock" size={Math.max(12, 12 * k)} color={colors.onInkMuted} />
        </View>
        <View style={{ alignSelf: 'center', opacity: 0.9 }}>
          <LogoMark size={w * 0.34} />
        </View>
        <View style={{ gap: 6 * k }}>
          <Txt
            w="medium"
            size={11 * k}
            color={colors.onInk}
            numberOfLines={2}
            style={{ textAlign: 'center', lineHeight: Math.round(11 * k * 1.25), minHeight: Math.round(11 * k * 1.25 * 2), fontFamily: font.medium }}>
            {name}
          </Txt>
          <View style={{ height: Math.max(3, 3 * k), borderRadius: 4, backgroundColor: colors.inkLine, overflow: 'hidden', opacity: a.goal ? 1 : 0 }}>
            <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.lime }} />
          </View>
        </View>
      </View>
    </View>
  );
});
