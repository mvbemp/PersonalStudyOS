// MA'RUZA YOZUVI — pleyer, vaqt belgili matn (bosilsa o'sha joyga o'tadi), AI konspekt
// (xulosa, asosiy fikrlar, tushunchalar, formulalar), O'quv markaziga qo'shish (test va kartochkalar uchun),
// bilimlar bazasiga konspekt sifatida saqlash. AI'ga yuborish — har safar tasdiq bilan.

import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/Button';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { useDocumentsStore } from '@/features/documents/store';
import { readAudioBase64 } from '@/features/recorder/audioFiles';
import { summarizeLecture, transcribe } from '@/features/recorder/ai';
import { checkTranscribable, estimateTokens, formatClock, segmentAt, transcriptText } from '@/features/recorder/lecture';
import { useLectureStore } from '@/features/recorder/store';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { savePages } from '@/features/studyCenter/textCache';
import { confirmAction } from '@/lib/confirm';
import { showError, showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { textToPages } from '@/lib/textSearch';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';

export default function LectureScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lecture = useLectureStore((x) => x.lectures.find((l) => l.id === id));
  if (!lecture) {
    return (
      <View style={{ flex: 1, padding: spacing.md }}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text>Bu yozuv topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }
  return <LectureView key={lecture.id} id={lecture.id} />;
}

function LectureView({ id }: { id: string }) {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const lecture = useLectureStore((x) => x.lectures.find((l) => l.id === id))!;
  const update = useLectureStore((x) => x.update);
  const player = useAudioPlayer(lecture.uri);
  const status = useAudioPlayerStatus(player);
  const [busy, setBusy] = useState<string | null>(null);
  const [quality, setQuality] = useState<string | null>(null);
  const segments = useMemo(() => lecture.transcript ?? [], [lecture.transcript]);
  const active = segmentAt(segments, status.currentTime ?? 0);
  const limit = checkTranscribable(lecture.durationSec, lecture.sizeBytes);

  const play = async () => {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => undefined);
    if (status.playing) player.pause();
    else {
      if (status.didJustFinish || (status.duration && status.currentTime >= status.duration - 0.2)) player.seekTo(0);
      player.play();
    }
  };
  const seek = (sec: number) => {
    player.seekTo(Math.max(0, sec));
    haptics.select();
  };

  const toText = async () => {
    if (limit) return showError(limit);
    const minutes = Math.max(1, Math.round(lecture.durationSec / 60));
    const ok = await confirmAction({
      title: 'Audio’ni AI’ga yuborish',
      message: `«${lecture.title}» (${minutes} daqiqa, ${(lecture.sizeBytes / 1048576).toFixed(1)} MB) matnga aylantirish uchun Google Gemini’ga yuboriladi.\n\nTaxminan ${estimateTokens(lecture.durationSec).toLocaleString('ru-RU')} token — bepul kunlik limitning bir qismi sarflanadi.\n\nYozuvda boshqa odamlarning ovozi bo‘lsa, ularning roziligi borligiga ishonch hosil qiling. Davom etasizmi?`,
      confirmText: 'Yuborish',
    });
    if (!ok) return;
    setBusy('Matnga aylantirilmoqda… (bir necha daqiqa olishi mumkin)');
    update(id, { status: 'matnga', error: undefined });
    const base64 = await readAudioBase64(lecture.uri);
    if (!base64) {
      setBusy(null);
      update(id, { status: 'xato', error: 'Audio fayl topilmadi' });
      return showError('Audio fayl telefonda topilmadi.');
    }
    const r = await transcribe(base64, lecture.mimeType, lecture.durationSec, lecture.language);
    setBusy(null);
    if (!r.ok) {
      update(id, { status: 'xato', error: r.error });
      return showError(r.error);
    }
    update(id, { status: 'tayyor', transcript: r.segments });
    setQuality(r.quality);
    haptics.success();
  };

  const makeNotes = async () => {
    const ok = await confirmAction({ title: 'Konspekt yaratish', message: 'Ma’ruza matni Google Gemini’ga yuboriladi. Davom etasizmi?', confirmText: 'Yuborish' });
    if (!ok) return;
    setBusy('Konspekt tuzilmoqda…');
    const r = await summarizeLecture(lecture.title, segments);
    setBusy(null);
    if (!r.ok) return showError(r.error);
    update(id, { summary: r.notes.summary, keyPoints: r.notes.keyPoints, concepts: r.notes.concepts, formulas: r.notes.formulas });
    haptics.success();
  };

  const notesMarkdown = () =>
    [
      lecture.summary ? `## Xulosa\n${lecture.summary}` : '',
      lecture.keyPoints?.length ? `## Asosiy fikrlar\n${lecture.keyPoints.map((p) => `- ${p}`).join('\n')}` : '',
      lecture.concepts?.length ? `## Tushunchalar\n${lecture.concepts.map((c) => `- **${c.term}** — ${c.definition}`).join('\n')}` : '',
      lecture.formulas?.length ? `## Formulalar\n${lecture.formulas.map((f) => `- ${f}`).join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

  const saveNote = () => {
    const body = `${notesMarkdown()}\n\n## Ma’ruza matni\n${transcriptText(segments)}`.trim();
    const noteId = useDocumentsStore.getState().addNote({ title: lecture.title, subject: lecture.subject, body, kind: 'konspekt', tags: ['maruza'] });
    haptics.success();
    router.push({ pathname: '/hujjatlar/konspekt', params: { id: noteId } });
  };

  const toStudyCenter = async () => {
    if (lecture.studyDocId && useStudyDocsStore.getState().docs.some((d) => d.id === lecture.studyDocId)) {
      return router.push({ pathname: '/oquv-markazi/hujjat', params: { id: lecture.studyDocId } });
    }
    const st = useStudyDocsStore.getState();
    const docId = st.addDoc({ title: lecture.title, subject: lecture.subject, kind: 'text', source: { type: 'text' } });
    const text = transcriptText(segments);
    await savePages(docId, textToPages(text));
    st.updateDoc(docId, { status: 'tayyor', aiConsent: true, charCount: text.length, donePages: 1, summary: lecture.summary, concepts: lecture.concepts });
    update(id, { studyDocId: docId });
    haptics.success();
    showInfo('O‘quv markaziga qo‘shildi', 'Endi bu ma’ruza bo‘yicha savol berish, test va kartochkalar yaratish mumkin.');
    router.push({ pathname: '/oquv-markazi/hujjat', params: { id: docId } });
  };

  const remove = async () => {
    const ok = await confirmAction({ title: 'Yozuvni o‘chirish', message: `«${lecture.title}» audio va matni bilan o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (!ok) return;
    player.pause();
    router.back();
    useLectureStore.getState().remove(id);
  };

  const pos = status.currentTime ?? 0;
  const dur = status.duration || lecture.durationSec;

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: lecture.title }} />
      <Card>
        <View style={styles.player}>
          <Pressable onPress={() => seek(pos - 15)} style={styles.small} accessibilityRole="button" accessibilityLabel="15 soniya orqaga">
            <Ionicons name="play-back" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={play} style={styles.play} accessibilityRole="button" accessibilityLabel={status.playing ? 'Pauza' : 'Tinglash'}>
            <Ionicons name={status.playing ? 'pause' : 'play'} size={30} color={colors.onAccent} />
          </Pressable>
          <Pressable onPress={() => seek(pos + 15)} style={styles.small} accessibilityRole="button" accessibilityLabel="15 soniya oldinga">
            <Ionicons name="play-forward" size={22} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.min(100, (pos / Math.max(1, dur)) * 100)}%` }]} />
        </View>
        <Text style={[s.muted, { textAlign: 'center' }]}>
          {formatClock(pos)} / {formatClock(dur)} · {lecture.subject || 'Fansiz'} · {(lecture.sizeBytes / 1048576).toFixed(1)} MB
        </Text>
      </Card>

      {busy ? (
        <View style={s.row}>
          <ActivityIndicator color={colors.violet} />
          <Text style={s.muted}>{busy}</Text>
        </View>
      ) : null}

      {segments.length === 0 ? (
        <>
          {lecture.status === 'xato' && lecture.error ? <Text style={s.error}>{lecture.error}</Text> : null}
          {limit ? <Notice tone="amber">{limit}</Notice> : null}
          {!busy ? <Button title="Matnga aylantirish (AI)" icon="document-text-outline" onPress={toText} disabled={!!limit} /> : null}
          <Text style={s.muted}>Vaqt belgilari bilan; o‘zbek, rus va ingliz tillari. Sifat ovoz aniqligiga bog‘liq — natijani tekshiring.</Text>
        </>
      ) : (
        <>
          {quality === 'yomon' ? <Notice tone="amber">Audio sifati past — matnda xatolar bo‘lishi mumkin.</Notice> : null}
          {lecture.summary ? (
            <Card>
              <Markdown text={notesMarkdown()} />
              <Text style={s.muted}>AI konspekti — ma’ruza bilan solishtirib tekshiring.</Text>
            </Card>
          ) : !busy ? (
            <Button title="Konspekt yaratish (AI)" icon="sparkles-outline" onPress={makeNotes} />
          ) : null}
          <View style={s.row}>
            <View style={s.flex}>
              <Button title="Test va kartochka" variant="secondary" icon="school-outline" onPress={toStudyCenter} />
            </View>
            <View style={s.flex}>
              <Button title="Bazaga saqlash" variant="secondary" icon="bookmark-outline" onPress={saveNote} />
            </View>
          </View>

          <SectionTitle>Matn ({segments.length} qism)</SectionTitle>
          <Card>
            {segments.map((seg, i) => (
              <Pressable key={`${seg.t}-${i}`} onPress={() => seek(seg.t)} style={[styles.seg, i === active && status.playing && { backgroundColor: colors.blue + '14' }]} accessibilityRole="button" accessibilityLabel={`${formatClock(seg.t)} dan tinglash`}>
                <Text style={styles.stamp}>{formatClock(seg.t)}</Text>
                <Text style={[s.text, s.flex]}>{seg.text}</Text>
              </Pressable>
            ))}
          </Card>
        </>
      )}

      <Button title="O‘chirish" variant="danger" icon="trash-outline" onPress={remove} />
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  player: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  small: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  play: { width: 64, height: 64, borderRadius: radius.full, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: radius.full, backgroundColor: colors.surfaceLight, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.blue },
  seg: { flexDirection: 'row', gap: spacing.sm, paddingVertical: 6, borderRadius: radius.sm },
  stamp: { ...typography.footnote, fontWeight: '700', color: colors.blue, width: 52, fontVariant: ['tabular-nums'] },
}));
