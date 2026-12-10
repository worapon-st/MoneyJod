import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { store } from '../db';
import { useI18n } from '../i18n';
import { Divider, Icon, IconName, Screen, Section, Segmented, Txt } from '../components/ui';
import { Enter, PressScale } from '@/lib/motion';
import { colors } from '../theme';
import { confirmDialog, infoDialog } from '../utils/dialog';
import type { TabNav } from '../navigation';
import { useSync } from '../sync/sheets';

function Row({ icon, label, value, color = colors.text, onPress, right }: { icon: IconName; label: string; value?: string; color?: string; onPress?: () => void; right?: React.ReactNode }) {
  return (
    <PressScale scale={0.98} onPress={onPress} disabled={!onPress} className="flex-row items-center" style={{ gap: 12, minHeight: 64 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <Txt w="medium" size={15} color={color} style={{ flex: 1 }}>
        {label}
      </Txt>
      {right}
      {!!value && (
        <Txt size={13} color={colors.muted}>
          {value}
        </Txt>
      )}
      {onPress && <Icon name="chevron-right" size={20} color={colors.faint} />}
    </PressScale>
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
    <Screen
      title={t('settingsTitle')}
      hero={
        <Enter>
          <View className="flex-row items-center rounded-[28px] bg-primary p-4" style={{ gap: 14 }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="wallet-bifold-outline" size={26} color={colors.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt w="medium" size={20} color={colors.onInk}>
                MoneyJod
              </Txt>
              <Txt size={13} color={colors.onInkMuted}>
                {t('storageValue')}
              </Txt>
            </View>
          </View>
        </Enter>
      }>
      <Enter i={1}>
        <Section>
          <View>
            <Row icon="shape-outline" label={t('manageCategories')} onPress={() => nav.navigate('CategoryManager')} />
            <Divider />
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
            <Divider />
            <Row icon="currency-thb" label={t('currency')} value={t('currencyValue')} />
            <Divider />
            <Row icon="database-outline" label={t('storage')} value="SQLite" />
            <Divider />
            <Row
              icon="google-spreadsheet"
              label={t('sheet')}
              value={sync.url ? t('sheetOn') : t('sheetOff')}
              color={sync.url ? colors.income : colors.text}
              onPress={() => nav.navigate('SheetSync')}
            />
          </View>
        </Section>
      </Enter>
      <Enter i={2}>
        <Section>
          <View>
            {__DEV__ && (
              <>
                <Row icon="flask-outline" label={t('seedDemo')} color={colors.sky} onPress={() => store.seedDemo().then(() => infoDialog(t('done')))} />
                <Divider />
              </>
            )}
            <Row icon="delete-forever-outline" label={t('clearAll')} color={colors.expense} onPress={clearAll} />
          </View>
        </Section>
      </Enter>
      <Txt size={12} color={colors.muted} style={{ textAlign: 'center' }}>
        MoneyJod 2.1
      </Txt>
    </Screen>
  );
}
