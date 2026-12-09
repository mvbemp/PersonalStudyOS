// ILOVA QULFI VA HIMOYA QATLAMI
//
// Navigator (ekranlar) har doim chiziladi — Expo Router shuni talab qiladi.
// Uning USTIDAN yopuvchi qatlam ko'rsatiladi, qachonki:
//   1. Hali barcha bo'limlar xotiradan o'qilmagan bo'lsa — shu lahzada biror narsa
//      qo'shilib, saqlangan ma'lumot ustidan yozib yuborilmasligi uchun.
//   2. Biometrik qulf yoqilgan va ilova qulflangan bo'lsa (ochilganda va 30s+ fondan qaytganda).
//   3. Qulf yoqilgan va ilova fonga o'tgan bo'lsa — ilovalar almashtirish oynasida
//      shaxsiy ma'lumot ko'rinib qolmasligi uchun.

import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { AiAvatar } from '@/components/AiAvatar';
import { Button } from '@/components/ui/Button';
import { HomeSkeleton } from '@/components/ui/Skeleton';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { useActionLogStore } from '@/features/ai/actionLog';
import { useChatStore } from '@/features/ai/store';
import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { useFocusStore } from '@/features/focus/store';
import { usePlannerStore } from '@/features/planner/store';
import { useMemoryStore } from '@/features/ai/memory';
import { STUDY_CENTER_STORES } from '@/features/studyCenter/stores';
import { authenticate, shouldRelock } from '@/lib/biometric';

// Xotiradan o'qilishi kutiladigan barcha store'lar
const PERSISTED_STORES = [
  useSettingsStore,
  useScheduleStore,
  useStudyStore,
  useFinanceStore,
  useDocumentsStore,
  useChatStore,
  useActionLogStore,
  usePlannerStore,
  useFocusStore,
  useMemoryStore,
  ...STUDY_CENTER_STORES,
];

const allHydrated = () => PERSISTED_STORES.every((s) => s.persist.hasHydrated());

function useAllHydrated(): boolean {
  const [ready, setReady] = useState(allHydrated);
  useEffect(() => {
    if (ready) return;
    const subs = PERSISTED_STORES.map((s) => s.persist.onFinishHydration(() => allHydrated() && setReady(true)));
    // obuna bo'lish oralig'ida tugagan bo'lishi mumkin
    if (allHydrated()) setTimeout(() => setReady(true), 0);
    return () => subs.forEach((unsub) => unsub());
  }, [ready]);
  return ready;
}

export function AppLock({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const colors = useColors();
  const hydrated = useAllHydrated();
  const enabled = useSettingsStore((s) => s.biometricLock);
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [inBackground, setInBackground] = useState(false);
  const backgroundSince = useRef<number | null>(null);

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
      if (state === 'background' || state === 'inactive') {
        if (backgroundSince.current === null) backgroundSince.current = Date.now();
        setInBackground(true);
      }
      if (state === 'active') {
        if (shouldRelock(useSettingsStore.getState().biometricLock, backgroundSince.current, Date.now())) {
          setUnlocked(false);
        }
        backgroundSince.current = null;
        setInBackground(false);
      }
    });
    return () => sub.remove();
  }, []);

  const unlock = async () => {
    setBusy(true);
    const ok = await authenticate();
    setBusy(false);
    if (ok) setUnlocked(true);
  };

  const privacyCover = enabled && inBackground && !locked;

  return (
    <View style={styles.root}>
      {children}

      {/* 1. Ma'lumotlar o'qilguncha — bo'sh qatlam (bosishlarni ham to'sadi) */}
      {!hydrated && (
        <View style={styles.cover}>
          <HomeSkeleton />
        </View>
      )}

      {/* 3. Fonda — ilovalar oynasida mazmun ko'rinmasin */}
      {privacyCover && (
        <View style={[styles.cover, styles.center]}>
          <AiAvatar size={96} rounded={radius.xl} />
        </View>
      )}

      {/* 2. Qulf ekrani */}
      {locked && (
        <View style={[styles.cover, styles.lock]}>
          <AiAvatar size={110} rounded={radius.xl} />
          <Ionicons name="lock-closed" size={28} color={colors.text} style={{ marginTop: spacing.lg }} />
          <Text style={styles.title}>Ilova qulflangan</Text>
          <Text style={styles.text}>Davom etish uchun Face ID, barmoq izi yoki telefon parolini kiriting.</Text>
          <Button title="Ochish" icon="finger-print" onPress={unlock} loading={busy} style={{ alignSelf: 'stretch' }} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.background },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.background, zIndex: 100 },
  center: { alignItems: 'center', justifyContent: 'center' },
  lock: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  title: { color: colors.text, fontSize: textSize.title2, fontWeight: '800', marginTop: spacing.sm },
  text: { color: colors.textMuted, fontSize: textSize.subhead, textAlign: 'center', lineHeight: 20, marginBottom: spacing.lg },
}));
