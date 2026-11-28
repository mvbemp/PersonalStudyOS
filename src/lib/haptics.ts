// HAPTIC FEEDBACK — tugma bosilganda yengil tebranish (iPhone Taptic Engine / Android vibratsiya).
// Faqat ma'noli joylarda ishlatiladi: tanlash, saqlash, o'chirish, xato.
// Brauzerda hech narsa qilmaydi.

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const enabled = Platform.OS !== 'web';

const safe = (fn: () => Promise<void>) => {
  if (enabled) fn().catch(() => undefined);
};

export const haptics = {
  // Tab almashtirish, chip tanlash
  select: () => safe(() => Haptics.selectionAsync()),
  // Oddiy tugma bosilishi (tezkor qo'shish, belgilash)
  tap: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  // Muvaffaqiyatli saqlash
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  // O'chirishdan oldingi ogohlantirish
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  // Xato (forma xatosi, AI xatosi)
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
