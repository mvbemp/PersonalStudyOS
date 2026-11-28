// BIOMETRIK HIMOYA — Face ID, Touch ID yoki barmoq izi bilan ilovani ochish.
//
// Agar biometrika ishlamasa (masalan, yuz tanilmasa), telefon PIN-kodi bilan ham
// ochish mumkin — aks holda foydalanuvchi o'z ilovasiga kira olmay qolishi mumkin.

import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export type BiometricInfo = {
  available: boolean; // qurilmada bor va sozlangan
  label: string; // "Face ID", "Barmoq izi" ...
  reason?: string; // nega mavjud emas
};

export async function getBiometricInfo(): Promise<BiometricInfo> {
  if (Platform.OS === 'web') {
    return { available: false, label: 'Biometrika', reason: 'Brauzerda mavjud emas — faqat telefonda ishlaydi.' };
  }
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) return { available: false, label: 'Biometrika', reason: 'Bu qurilmada biometrik sensor yo‘q.' };

  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  const label = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
    ? Platform.OS === 'ios'
      ? 'Face ID'
      : 'Yuzni tanish'
    : types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
      ? Platform.OS === 'ios'
        ? 'Touch ID'
        : 'Barmoq izi'
      : 'Biometrika';

  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (!enrolled) {
    return { available: false, label, reason: `${label} telefon sozlamalarida yoqilmagan.` };
  }
  return { available: true, label };
}

export async function authenticate(promptMessage = 'Personal Study OS ni ochish'): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Bekor qilish',
    fallbackLabel: 'Parolni kiritish',
    disableDeviceFallback: false, // PIN-kod bilan ochish imkoniyati qoladi
  });
  return result.success;
}

// Ilova fonda shuncha vaqt turgandan keyin qaytilsa — qayta qulflanadi
export const RELOCK_AFTER_MS = 30_000;

// Qulflash kerakmi? (toza funksiya — testda tekshiriladi)
export function shouldRelock(enabled: boolean, backgroundSince: number | null, now: number): boolean {
  return enabled && backgroundSince !== null && now - backgroundSince >= RELOCK_AFTER_MS;
}
