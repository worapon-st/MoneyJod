import { Alert, Platform } from 'react-native';

/** Alert.alert with buttons is a no-op on react-native-web, so fall back to window dialogs there. */
export function confirmDialog(title: string, message: string, yes: string, cancel: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: cancel, style: 'cancel' },
    { text: yes, style: 'destructive', onPress: onYes },
  ]);
}

export function infoDialog(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}
