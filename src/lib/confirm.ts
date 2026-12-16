// "Rostdan ham o'chirasizmi?" kabi tasdiqlash oynasi.
// Telefonda — tizim oynasi (Alert), brauzerda — window.confirm, Telegram Mini App'da — Telegram oynasi.

import { Alert, Platform } from 'react-native';
import { haptics } from './haptics';
import { askInApp } from './inAppDialog';
import { isTelegram } from './telegram';

type Options = {
  title: string;
  message: string;
  confirmText?: string;
  destructive?: boolean; // qizil tugma (o'chirish kabi qaytarib bo'lmaydigan amallar uchun)
};

export function confirmAction({
  title,
  message,
  confirmText = 'Ha',
  destructive = true,
}: Options): Promise<boolean> {
  if (destructive) haptics.warning();
  if (Platform.OS === 'web') {
    // Telegram ichida window.confirm ishonchsiz — ilovaning o'z oynasi
    if (isTelegram()) {
      return askInApp(title, message, [
        { text: 'Bekor qilish', value: false, style: 'cancel' },
        { text: confirmText, value: true, style: destructive ? 'destructive' : 'default' },
      ]);
    }
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }

  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Bekor qilish', style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmText,
        style: destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ],
    // Android: oyna tashqarisiga bosib yopilsa — "yo'q" deb hisoblaymiz
    { cancelable: true, onDismiss: () => resolve(false) });
  });
}
