// "Rostdan ham o'chirasizmi?" kabi tasdiqlash oynasi.
// Telefonda — tizim oynasi (Alert), brauzerda — window.confirm, Telegram Mini App'da — Telegram oynasi.

import { Alert, Platform } from 'react-native';
import { haptics } from './haptics';
import { telegramConfirm } from './telegram';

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
    const text = `${title}\n\n${message}`;
    return telegramConfirm(text) ?? Promise.resolve(window.confirm(text));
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
