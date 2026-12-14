import { Alert, Platform } from 'react-native';

/**
 * Ask a yes/no question with the platform's own dialog.
 * React Native Web's Alert is a no-op, so the web build falls back to window.confirm.
 */
export function confirm(
  title: string,
  message: string,
  confirmLabel: string,
  { destructive = false }: { destructive?: boolean } = {}
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' ? window.confirm(`${title}\n\n${message}`) : true);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
