// ILOVA QULFI — Sozlamalarda biometrik himoya yoqilgan bo'lsa, ilova ochilganda va
// 30 soniyadan ko'p fonda turib qaytilganda Face ID / barmoq izi so'raladi.
//
// Qulf ochilmaguncha ilova mazmuni umuman chizilmaydi (ekran ortida ham ko'rinmaydi).

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { AiAvatar } from '@/components/AiAvatar';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing } from '@/constants/theme';
import { useSettingsStore } from '@/features/settings/store';
import { authenticate, shouldRelock } from '@/lib/biometric';

export function AppLock({ children }: { children: ReactNode }) {
  const enabled = useSettingsStore((s) => s.biometricLock);
  const [hydrated, setHydrated] = useState(() => useSettingsStore.persist.hasHydrated());
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const backgroundSince = useRef<number | null>(null);

  // Sozlamalar xotiradan o'qilguncha kutamiz (aks holda qulf "chaqnab" o'tib ketishi mumkin)
  useEffect(() => {
    if (hydrated) return;
    return useSettingsStore.persist.onFinishHydration(() => setHydrated(true));
  }, [hydrated]);

  const unlock = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    const ok = await authenticate();
    setBusy(false);
    if (ok) setUnlocked(true);
  }, [busy]);

  const locked = hydrated && enabled && !unlocked;

  // Qulflangan holatda darhol Face ID oynasini ochamiz (holat faqat javob kelgach o'zgaradi)
  useEffect(() => {
    if (!locked) return;
    let cancelled = false;
    authenticate().then((ok) => {
      if (ok && !cancelled) setUnlocked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [locked]);

  // Fonga o'tish va qaytishni kuzatamiz
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundSince.current = Date.now();
      if (state === 'active') {
        if (shouldRelock(useSettingsStore.getState().biometricLock, backgroundSince.current, Date.now())) {
          setUnlocked(false);
        }
        backgroundSince.current = null;
      }
    });
    return () => sub.remove();
  }, []);

  if (!hydrated) return <View style={styles.blank} />;
  if (!locked) return <>{children}</>;

  return (
    <View style={styles.lock}>
      <AiAvatar size={110} rounded={radius.xl} />
      <Ionicons name="lock-closed" size={28} color={colors.text} style={{ marginTop: spacing.lg }} />
      <Text style={styles.title}>Ilova qulflangan</Text>
      <Text style={styles.text}>Davom etish uchun Face ID, barmoq izi yoki telefon parolini kiriting.</Text>
      <Button title="Ochish" icon="finger-print" onPress={unlock} loading={busy} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.background },
  lock: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: spacing.sm },
  text: { color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: spacing.lg },
});
