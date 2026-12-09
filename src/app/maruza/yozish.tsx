// MA'RUZANI YOZISH — mikrofon, pauza/davom, vaqt, chegaralar. Yozuv faqat telefonda saqlanadi.
// Birinchi yozuvdan oldin: boshqalarning (o'qituvchi, kursdoshlar) roziligi kerakligi eslatiladi.
// Expo Go'da yozish ilova ochiq paytda ishlaydi (ekran o'chmaydi); fonda yozish — development build.

import { Ionicons } from '@expo/vector-icons';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Notice, useBlockStyles } from '@/components/ui/Blocks';
import { persistRecording } from '@/features/recorder/audioFiles';
import { formatClock, MAX_RECORD_SEC, SPEECH_QUALITY } from '@/features/recorder/lecture';
import { useLectureStore } from '@/features/recorder/store';
import { LECTURE_LANGS, type LectureLang } from '@/features/recorder/types';
import { useSubjects } from '@/features/studyCenter/subjects';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, todayISO } from '@/lib/dates';
import { showError } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { createId } from '@/lib/id';
import { makeStyles, radius, spacing, textSize, typography, useColors } from '@/theme';

const PRESET = { ...RecordingPresets.HIGH_QUALITY, ...SPEECH_QUALITY };

// Yozish paytida ekran o'chmasin. Ba'zi qurilma/brauzerda imkoni bo'lmasa — jim o'tkazib yuboriladi.
const AWAKE_TAG = 'maruza-yozuvi';
const keepAwake = (on: boolean) => {
  if (on) activateKeepAwakeAsync(AWAKE_TAG).catch(() => undefined);
  else
    Promise.resolve()
      .then(() => deactivateKeepAwake(AWAKE_TAG))
      .catch(() => undefined);
};

export default function RecordScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const recorder = useAudioRecorder(PRESET);
  const state = useAudioRecorderState(recorder, 500);
  const subjects = useSubjects();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [language, setLanguage] = useState<LectureLang>('auto');
  const [phase, setPhase] = useState<'tayyor' | 'yozilmoqda' | 'pauza' | 'saqlanmoqda'>('tayyor');
  const startedAt = useRef<number>(0);
  const sec = Math.floor((state.durationMillis ?? 0) / 1000);
  useEffect(() => () => keepAwake(false), []); // ekrandan chiqilsa — ekran yana o'chishi mumkin

  const start = async () => {
    const st = useLectureStore.getState();
    if (!st.consentShown) {
      const ok = await confirmAction({
        title: 'Yozishdan oldin',
        message:
          'Ma’ruzada boshqa odamlarning ovozi ham yoziladi. O‘qituvchi va kursdoshlaringizdan ruxsat so‘rang — ruxsatsiz yozish odobsizlik va ba’zi joylarda qonunbuzarlik bo‘lishi mumkin.\n\nYozuv faqat telefoningizda saqlanadi. Matnga aylantirish uchun AI’ga yuborishdan oldin alohida so‘raladi.',
        confirmText: 'Tushundim, ruxsat olindi',
      });
      if (!ok) return;
      st.setConsentShown();
    }
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) return showError('Mikrofonga ruxsat berilmagan. Telefon sozlamalarida ruxsat bering.');
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      startedAt.current = Date.now();
      keepAwake(true);
      setPhase('yozilmoqda');
      haptics.tap();
    } catch {
      showError('Yozishni boshlab bo‘lmadi. Mikrofon boshqa ilovada band bo‘lishi mumkin.');
    }
  };

  const togglePause = () => {
    if (phase === 'yozilmoqda') {
      recorder.pause();
      setPhase('pauza');
    } else if (phase === 'pauza') {
      recorder.record();
      setPhase('yozilmoqda');
    }
    haptics.select();
  };

  const stop = async () => {
    if (phase !== 'yozilmoqda' && phase !== 'pauza') return;
    setPhase('saqlanmoqda');
    keepAwake(false);
    try {
      const duration = Math.max(1, Math.round((state.durationMillis ?? 0) / 1000) || sec);
      await recorder.stop();
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => undefined);
      const uri = recorder.uri;
      if (!uri) throw new Error('uri yo‘q');
      const id = createId();
      const saved = await persistRecording(uri, id);
      useLectureStore.getState().add({
        id,
        title: title.trim() || `${subject || 'Ma’ruza'} — ${formatShortDate(todayISO())}`,
        subject: subject.trim(),
        uri: saved.uri,
        mimeType: uri.endsWith('.webm') || saved.uri.startsWith('data:audio/webm') ? 'audio/webm' : 'audio/mp4',
        durationSec: duration,
        sizeBytes: saved.size,
        language,
        createdAt: startedAt.current || Date.now(),
        status: 'yozildi',
      });
      haptics.success();
      router.replace({ pathname: '/maruza/yozuv', params: { id } });
    } catch {
      setPhase('tayyor');
      showError('Yozuvni saqlab bo‘lmadi.');
    }
  };

  // Chegara: 90 daqiqada avtomatik to'xtaydi (yozish davom etayotganda qolgan vaqtga taymer)
  useEffect(() => {
    if (phase !== 'yozilmoqda') return;
    const left = MAX_RECORD_SEC * 1000 - (recorder.getStatus().durationMillis ?? 0);
    const timer = setTimeout(() => void stop(), Math.max(0, left));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const recording = phase === 'yozilmoqda' || phase === 'pauza';

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <TextField label="Nomi" optional value={title} onChangeText={setTitle} placeholder="Masalan: 5-ma’ruza, Integrallar" maxLength={80} editable={!recording} />
      {subjects.length ? (
        <>
          <FieldLabel>Fan</FieldLabel>
          <ChipSelect options={subjects.map((x) => ({ value: x, label: x }))} value={subject} onChange={(v) => setSubject(subject === v ? '' : v)} />
        </>
      ) : (
        <TextField label="Fan" optional value={subject} onChangeText={setSubject} placeholder="Masalan: Oliy matematika" />
      )}
      <FieldLabel>Ma’ruza tili</FieldLabel>
      <ChipSelect options={LECTURE_LANGS} value={language} onChange={setLanguage} />

      <View style={styles.recorder}>
        {recording ? (
          <View style={styles.live} accessibilityLiveRegion="polite">
            <View style={[styles.dot, phase === 'pauza' && { backgroundColor: colors.amber }]} />
            <Text style={styles.liveText}>{phase === 'pauza' ? 'PAUZA' : 'YOZILMOQDA'}</Text>
          </View>
        ) : null}
        <Text style={styles.time} accessibilityLabel={`Vaqt ${formatClock(sec)}`}>
          {formatClock(sec)}
        </Text>
        <View style={styles.buttons}>
          {recording ? (
            <Pressable onPress={togglePause} style={[styles.round, { backgroundColor: colors.surfaceLight }]} accessibilityRole="button" accessibilityLabel={phase === 'pauza' ? 'Davom ettirish' : 'Pauza'}>
              <Ionicons name={phase === 'pauza' ? 'play' : 'pause'} size={28} color={colors.text} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={recording ? stop : start}
            disabled={phase === 'saqlanmoqda'}
            style={[styles.main, { backgroundColor: recording ? colors.text : colors.red }]}
            accessibilityRole="button"
            accessibilityLabel={recording ? 'To‘xtatish va saqlash' : 'Yozishni boshlash'}
          >
            <Ionicons name={recording ? 'stop' : 'mic'} size={36} color={recording ? colors.background : colors.onAccent} />
          </Pressable>
        </View>
        <Text style={s.muted}>{recording ? `Ko‘pi bilan ${MAX_RECORD_SEC / 60} daqiqa. Ilovani yopmang — ekran o‘chmaydi.` : 'Telefonni ma’ruzachiga yaqinroq qo‘ying'}</Text>
      </View>

      <Notice icon="information-circle-outline" tone="blue">
        Yozuv telefonda saqlanadi (≈0.25 MB/daqiqa). Matnga aylantirish — 60 daqiqagacha, AI’ga yuborishdan oldin so‘raladi. Telefon qulflansa yoki boshqa ilovaga o‘tilsa, yozish to‘xtashi mumkin (fonda yozish — keyingi bosqichdagi alohida build’da).
      </Notice>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  recorder: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border },
  live: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 12, height: 12, borderRadius: radius.full, backgroundColor: colors.red },
  liveText: { ...typography.caption, fontWeight: '800', color: colors.red, letterSpacing: 1 },
  time: { fontSize: textSize.display, fontWeight: '300', color: colors.text, fontVariant: ['tabular-nums'] },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  round: { width: 60, height: 60, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  main: { width: 84, height: 84, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
}));
