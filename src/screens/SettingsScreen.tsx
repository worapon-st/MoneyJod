import React from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { store } from '../db';
import { useI18n } from '../i18n';
import { CategoryIcon, Dashed, HeroScreen, Icon, IconName, Segmented, Txt, st } from '../components/ui';
import { colors, space } from '../theme';
import { confirmDialog, infoDialog } from '../utils/dialog';
import type { TabNav } from '../navigation';
import { useSync } from '../sync/sheets';

function Row({ icon, label, value, color = colors.text, onPress, right }: { icon: IconName; label: string; value?: string; color?: string; onPress?: () => void; right?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60 }}>
      <CategoryIcon icon={icon} color={color === colors.text ? colors.accentDark : color} size={38} />
      <Txt w="semibold" size={15} color={color} style={{ flex: 1 }}>
        {label}
      </Txt>
      {right}
      {!!value && (
        <Txt size={13} color={colors.muted}>
          {value}
        </Txt>
      )}
      {onPress && <Icon name="chevron-right" size={20} color={colors.faint} />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const nav = useNavigation<TabNav>();
  const { t, lang, setLang } = useI18n();
  const sync = useSync();

  const clearAll = () =>
    confirmDialog(t('clearAll'), t('clearAllConfirm'), t('clearAllYes'), t('cancel'), () =>
      store.clearAll().then(() => infoDialog(t('done'), t('cleared'))),
    );

  return (
    <HeroScreen
      title={t('settingsTitle')}
      hero={
        <View style={[st.card, { flexDirection: 'row', alignItems: 'center', gap: space.md }]}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.hero, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="wallet-bifold-outline" size={26} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt w="bold" size={18}>
              MoneyJod
            </Txt>
            <Txt size={12} color={colors.muted}>
              {t('storageValue')}
            </Txt>
          </View>
        </View>
      }>
      <View>
        <Row icon="shape-outline" label={t('manageCategories')} onPress={() => nav.navigate('CategoryManager')} />
        <Dashed />
        <Row
          icon="translate"
          label={t('language')}
          right={
            <View style={{ width: 132 }}>
              <Segmented
                value={lang}
                onChange={setLang}
                options={[
                  { value: 'th', label: 'ไทย' },
                  { value: 'en', label: 'EN' },
                ]}
              />
            </View>
          }
        />
        <Dashed />
        <Row icon="currency-thb" label={t('currency')} value={t('currencyValue')} />
        <Dashed />
        <Row icon="database-outline" label={t('storage')} value="SQLite" />
        <Dashed />
        <Row
          icon="google-spreadsheet"
          label={t('sheet')}
          value={sync.url ? t('sheetOn') : t('sheetOff')}
          color={sync.url ? colors.income : colors.text}
          onPress={() => nav.navigate('SheetSync')}
        />
      </View>
      <View>
        {__DEV__ && (
          <>
            <Row icon="flask-outline" label={t('seedDemo')} color={colors.purple} onPress={() => store.seedDemo().then(() => infoDialog(t('done')))} />
            <Dashed />
          </>
        )}
        <Row icon="delete-forever-outline" label={t('clearAll')} color={colors.expense} onPress={clearAll} />
      </View>
      <Txt size={12} color={colors.faint} style={{ textAlign: 'center' }}>
        MoneyJod 2.0
      </Txt>
    </HeroScreen>
  );
}
