import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { Button, Card, Divider, Icon, Txt, st } from '../components/ui';
import { colors, space } from '../theme';
import { confirmDialog, infoDialog } from '../utils/dialog';
import { isSheetUrl, setSheetUrl, syncNow, testUrl, useSync } from '../sync/sheets';
import type { RootScreenProps } from '../navigation';

function when(ts: number, lang: string) {
  return new Date(ts).toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function SheetSyncScreen({ navigation }: RootScreenProps<'SheetSync'>) {
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const sync = useSync();
  const [draft, setDraft] = useState('');
  const [testing, setTesting] = useState(false);

  useEffect(() => navigation.setOptions({ title: t('sheet') }), [navigation, t]);

  const connect = async () => {
    const url = draft.trim();
    if (!isSheetUrl(url)) return infoDialog(t('sheetBadUrl'));
    setTesting(true);
    try {
      await testUrl(url);
    } catch (e: any) {
      setTesting(false);
      return infoDialog(e?.message === 'notScript' ? t('sheetNotScript') : String(e?.message ?? e));
    }
    setTesting(false);
    setDraft('');
    infoDialog(t('done'), t('sheetConnected'));
    setSheetUrl(url);
  };

  const status = sync.running
    ? t('sheetSyncing')
    : sync.lastSync
      ? t('sheetLast', { v: when(sync.lastSync, lang) })
      : t('sheetNever');

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: insets.bottom + space.xl }}>
      <Txt size={14} color={colors.muted}>
        {t('sheetIntro')}
      </Txt>

      {sync.url ? (
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="check-circle" size={22} color={colors.income} />
            <Txt w="medium" size={16} style={{ flex: 1 }}>
              {t('sheetOn')}
            </Txt>
          </View>
          <Txt size={13} color={colors.muted} numberOfLines={1}>
            {sync.url.replace(/^(https:\/\/[^/]+\/).*(.{6}\/exec)$/, '$1…$2')}
          </Txt>
          <Divider />
          <Txt size={14}>{status}</Txt>
          {sync.pending > 0 && !sync.running && (
            <Txt size={13} color={colors.warning}>
              {t('sheetPending', { n: sync.pending })}
            </Txt>
          )}
          {!!sync.error && !sync.running && (
            <Txt size={13} color={colors.expense}>
              {t('sheetError', { v: sync.error })}
            </Txt>
          )}
          <Button title={t('sheetSyncNow')} icon="sync" onPress={() => syncNow()} disabled={sync.running} />
          <Button
            title={t('sheetResync')}
            icon="table-refresh"
            variant="outline"
            disabled={sync.running}
            onPress={() => confirmDialog(t('sheetResync'), t('sheetResyncHint'), t('sheetResync'), t('cancel'), () => syncNow(true))}
          />
          <Button title={t('sheetDisconnect')} icon="link-off" variant="danger" onPress={() => setSheetUrl(null)} />
        </Card>
      ) : (
        <Card style={{ gap: space.md }}>
          <Txt w="medium">{t('sheetUrl')}</Txt>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="https://script.google.com/macros/s/…/exec"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={st.input}
          />
          <Txt size={12} color={colors.muted}>
            {t('sheetUrlHint')}
          </Txt>
          <Button title={testing ? t('sheetSyncing') : t('sheetConnect')} icon="link-variant" onPress={connect} disabled={testing || !draft.trim()} />
        </Card>
      )}

      <Card style={{ gap: space.sm }}>
        <Txt w="medium" size={16}>
          {t('sheetHowTitle')}
        </Txt>
        <Txt size={14} color={colors.muted} style={{ lineHeight: 22 }}>
          {t('sheetHow')}
        </Txt>
      </Card>
    </ScrollView>
  );
}
