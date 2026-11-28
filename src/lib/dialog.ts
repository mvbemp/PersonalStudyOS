// OGOHLANTIRISH OYNALARI — ilova bo'ylab yagona usul.
// Telefonda — tizim oynasi (Apple HIG bo'yicha eng tanish ko'rinish), brauzerda — window.alert.

import { Alert, Platform } from 'react-native';
import { haptics } from './haptics';

function show(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message, [{ text: 'Tushunarli' }]);
}

// Xato: tebranish + oyna
export function showError(message: string, title = 'Xatolik') {
  haptics.error();
  show(title, message);
}

// Oddiy xabar (masalan, "Ma'lumotlar tiklandi")
export function showInfo(title: string, message: string) {
  show(title, message);
}
