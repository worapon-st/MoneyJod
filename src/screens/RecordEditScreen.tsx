import React, { useEffect } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { EntryPad } from '../components/EntryPad';
import { colors } from '../theme';
import type { RootScreenProps } from '../navigation';

/** Edit (or add from elsewhere): the same pad as Home, closing once saved. */
export default function RecordEditScreen({ route, navigation }: RootScreenProps<'RecordEdit'>) {
  const editId = route.params?.id;
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    navigation.setOptions({ title: editId ? t('editRecord') : t('newRecord') });
  }, [editId, navigation, t]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: 16, paddingBottom: Math.max(insets.bottom, 16) }}>
        <EntryPad editId={editId} initialType={route.params?.type} openCamera={route.params?.camera} onSaved={() => navigation.goBack()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
