// HUJJAT SAHIFASI — matn ajratish (progress, to'xtatish, davom ettirish), AI tahlili
// (tushuntirish, konspekt, tushunchalar) va manbali savol-javob.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Markdown } from '@/components/Markdown';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useDocumentsStore } from '@/features/documents/store';
import { askMaterial, explainMaterial, loadMaterial } from '@/features/studyCenter/aiStudy';
import { Card, Notice, ProgressBar, SectionTitle, useStudyStyles } from '@/features/studyCenter/components/ui';
import { kindMeta } from '@/features/studyCenter/kinds';
import { ensureDocConsent } from '@/features/studyCenter/consent';
import { extractDocument, needsAiToExtract } from '@/features/studyCenter/extract';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { showError, showInfo } from '@/lib/dialog';
import { closeScreen } from '@/lib/navigation';
import { makeStyles, radius, spacing, textSize, typography, useColors } from '@/theme';

type Tab = 'tushuntirish' | 'konspekt' | 'tushunchalar' | 'savol';
const TABS: { value: Tab; label: string }[] = [
  { value: 'tushuntirish', label: 'Mazmuni' },
  { value: 'konspekt', label: 'Konspekt' },
  { value: 'tushunchalar', label: 'Atamalar' },
  { value: 'savol', label: 'Savol' },
];

export default function StudyDocScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const doc = useStudyDocsStore((x) => x.docs.find((d) => d.id === id));
  const updateDoc = useStudyDocsStore((x) => x.updateDoc);
  const addQa = useStudyDocsStore((x) => x.addQa);
  const deleteDoc = useStudyDocsStore((x) => x.deleteDoc);
  const addNote = useDocumentsStore((x) => x.addNote);

  const [tab, setTab] = useState<Tab>('tushuntirish');
  const [busy, setBusy] = useState<null | 'extract' | 'explain' | 'ask'>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [question, setQuestion] = useState('');
  const [subject, setSubject] = useState(doc?.subject ?? '');
  const [preview, setPreview] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []); // sahifadan chiqilsa — to'xtatamiz (natija saqlangan)

  if (!doc) {
    return (
      <View style={s.container}>
        <Stack.Screen options={{ title: 'Hujjat' }} />
        <Text style={[s.muted, { padding: spacing.lg }]}>Hujjat topilmadi.</Text>
      </View>
    );
  }
  const meta = kindMeta(doc.kind);
  const ready = doc.status === 'tayyor';
  const start = () => {
    abort.current = new AbortController();
    return abort.current.signal;
  };

  const extract = async () => {
    if (needsAiToExtract(doc.kind) && !(await ensureDocConsent(doc))) return;
    setBusy('extract');
    setProgress(doc.pageCount ? { done: doc.donePages, total: doc.pageCount } : null);
    const r = await extractDocument(doc.id, { signal: start(), onProgress: setProgress });
    setBusy(null);
    setProgress(null);
    if (!r.ok && !r.stopped) showError(r.error, 'Matn ajratilmadi');
  };

  const explain = async () => {
    if (!(await ensureDocConsent(doc))) return;
    setBusy('explain');
    const m = await loadMaterial({ type: 'doc', id: doc.id });
    const r = await explainMaterial(m?.pages ?? [], doc.title, { signal: start(), onProgress: (done, total) => setProgress({ done, total }) });
    setBusy(null);
    setProgress(null);
    if (r.ok) updateDoc(doc.id, r.data);
    else if (r.error !== 'To‘xtatildi.') showError(r.error, 'AI tahlil');
  };

  const ask = async () => {
    const q = question.trim();
    if (!q || busy) return;
    if (!(await ensureDocConsent(doc))) return;
    setBusy('ask');
    const m = await loadMaterial({ type: 'doc', id: doc.id });
    const r = await askMaterial(m?.pages ?? [], q, doc.qa, start());
    setBusy(null);
    if (!r.ok) return r.error !== 'To‘xtatildi.' && showError(r.error, 'Savol-javob');
    setQuestion('');
    addQa(doc.id, { question: q, answer: r.answer, sources: r.sources });
  };

  const saveAsNote = () => {
    if (!doc.summary) return;
    addNote({ title: `${doc.title} — konspekt`, subject: doc.subject, body: doc.summary });
    showInfo('Saqlandi', 'Konspekt «Hujjatlar → Konspektlar» bo‘limiga qo‘shildi. AI yordamchi ham undan foydalana oladi.');
  };

  const showText = async () => {
    if (preview !== null) return setPreview(null);
    const m = await loadMaterial({ type: 'doc', id: doc.id });
    const all = (m?.pages ?? []).map((p) => `[${p.label}]\n${p.text}`).join('\n\n');
    setPreview(all.length > 4000 ? `${all.slice(0, 4000)}\n\n… (jami ${all.length.toLocaleString('ru-RU')} belgi)` : all);
  };

  const remove = async () => {
    const ok = await confirmAction({ title: 'Hujjatni o‘chirish', message: `«${doc.title}» va uning AI natijalari o‘chiriladi. Asl fayl «Hujjatlar» bo‘limida qoladi.`, confirmText: 'O‘chirish', destructive: true });
    if (!ok) return;
    deleteDoc(doc.id);
    closeScreen(router, '/oquv-markazi/hujjatlar');
  };

  const canResume = doc.kind === 'pdf' && doc.donePages > 0 && !ready;

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: doc.title }} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={s.muted}>
            {[meta.label, doc.pageCount ? `${doc.pageCount} bet` : null, doc.charCount ? `${doc.charCount.toLocaleString('ru-RU')} belgi` : null].filter(Boolean).join(' · ')}
          </Text>
          <TextField label="Fan" optional value={subject} onChangeText={setSubject} onBlur={() => updateDoc(doc.id, { subject: subject.trim() })} placeholder="Masalan: Fizika" />
          <View style={s.between}>
            <View style={s.flex}>
              <Text style={s.text}>AI ga yuborishga ruxsat</Text>
              <Text style={s.muted}>O‘chirsangiz, AI bu hujjatdan foydalanmaydi (chatdagi AI ham)</Text>
            </View>
            <Switch
              value={doc.aiConsent}
              onValueChange={(v) => {
                if (v) ensureDocConsent(doc);
                else updateDoc(doc.id, { aiConsent: false });
              }}
              trackColor={{ true: colors.blue, false: colors.border }}
              accessibilityLabel="AI ga yuborishga ruxsat"
            />
          </View>
        </Card>

        {/* Matn ajratish */}
        {!ready && (
          <Card>
            <Text style={s.title}>{canResume ? 'Matn qisman ajratilgan' : 'Avval matnni ajratish kerak'}</Text>
            <Text style={s.muted}>
              {doc.kind === 'pdf'
                ? 'PDF 8 betlik qismlarga bo‘linib AI ga yuboriladi. Har qism saqlanadi — to‘xtatsangiz, keyin qolgan joyidan davom etadi.'
                : doc.kind === 'image'
                  ? 'Rasmdagi matnni AI o‘qiydi.'
                  : 'Matn telefonning o‘zida o‘qiladi — AI kerak emas.'}
            </Text>
            {doc.error ? <Text style={s.error}>{doc.error}</Text> : null}
            {busy === 'extract' ? (
              <>
                <View style={s.row}>
                  <ActivityIndicator color={colors.blue} />
                  <Text style={s.text}>{progress ? `${progress.done} / ${progress.total} bet` : 'Tayyorlanmoqda…'}</Text>
                </View>
                {progress && <ProgressBar percent={(progress.done / Math.max(1, progress.total)) * 100} />}
                <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
              </>
            ) : (
              <Button title={canResume ? `Davom ettirish (${doc.donePages}/${doc.pageCount ?? '?'})` : 'Matnni ajratish'} icon="scan-outline" onPress={extract} />
            )}
          </Card>
        )}

        {ready && (
          <>
            <View style={s.wrap}>
              <Button title="Test yaratish" icon="checkbox-outline" variant="secondary" onPress={() => router.push({ pathname: '/oquv-markazi/test-yaratish', params: { doc: doc.id } })} style={s.flex} />
              <Button title="Kartochkalar" icon="albums-outline" variant="secondary" onPress={() => router.push({ pathname: '/oquv-markazi/kartochkalar', params: { doc: doc.id } })} style={s.flex} />
            </View>

            <SegmentedControl options={TABS} value={tab} onChange={setTab} accessibilityLabel="Hujjat bo‘limlari" />

            {tab !== 'savol' &&
              (busy === 'explain' ? (
                <Card>
                  <View style={s.row}>
                    <ActivityIndicator color={colors.violet} />
                    <Text style={s.text}>{progress && progress.total > 1 ? `Katta hujjat: ${progress.done + 1}/${progress.total}-qism tahlil qilinmoqda…` : 'AI hujjatni o‘qiyapti…'}</Text>
                  </View>
                  {progress && progress.total > 1 && <ProgressBar percent={(progress.done / progress.total) * 100} tone="violet" />}
                  <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
                </Card>
              ) : !doc.explanation ? (
                <Card>
                  <Text style={s.text}>AI hujjatni o‘qib, oddiy tilda tushuntiradi, qisqa konspekt tuzadi va asosiy atamalarni ajratadi. Natija saqlanadi.</Text>
                  <Button title="AI tahlil qilsin" icon="sparkles" onPress={explain} />
                </Card>
              ) : (
                <Card>
                  {tab === 'tushuntirish' && <Markdown text={doc.explanation} />}
                  {tab === 'konspekt' && (
                    <>
                      <Markdown text={doc.summary ?? ''} />
                      <Button title="Konspektlarimga saqlash" icon="bookmark-outline" variant="secondary" onPress={saveAsNote} />
                    </>
                  )}
                  {tab === 'tushunchalar' &&
                    (doc.concepts?.length ? (
                      doc.concepts.map((c) => (
                        <View key={c.term} style={styles.concept}>
                          <Text style={styles.term}>
                            {c.term}
                            {c.page ? <Text style={styles.page}>{`  · #${c.page}`}</Text> : null}
                          </Text>
                          <Text style={s.text}>{c.definition}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={s.muted}>Atamalar topilmadi.</Text>
                    ))}
                  <Pressable onPress={explain} style={s.row} accessibilityRole="button">
                    <Ionicons name="refresh" size={14} color={colors.blue} />
                    <Text style={styles.link}>Qayta tahlil qilish</Text>
                  </Pressable>
                </Card>
              ))}

            {tab === 'savol' && (
              <>
                <Notice icon="book-outline" tone="blue">
                  Javob faqat hujjat matnidan olinadi va manba beti ko‘rsatiladi. Hujjatda bo‘lmasa — AI shuni aytadi.
                </Notice>
                {doc.qa.map((q) => (
                  <Card key={q.id}>
                    <Text style={styles.question}>{q.question}</Text>
                    <Markdown text={q.answer} />
                    {q.sources.length > 0 && (
                      <View style={s.wrap}>
                        {q.sources.map((src) => (
                          <View key={src.page} style={styles.source}>
                            <Text style={styles.sourceLabel}>📄 {src.label}</Text>
                            {src.quote ? <Text style={styles.quote}>«{src.quote}»</Text> : null}
                          </View>
                        ))}
                      </View>
                    )}
                  </Card>
                ))}
                <View style={styles.askRow}>
                  <TextInput
                    value={question}
                    onChangeText={setQuestion}
                    placeholder="Hujjat bo‘yicha savol…"
                    placeholderTextColor={colors.textMuted + '99'}
                    style={styles.input}
                    multiline
                    maxLength={500}
                    accessibilityLabel="Hujjat bo‘yicha savol"
                  />
                  {busy === 'ask' ? (
                    <Pressable onPress={() => abort.current?.abort()} style={[styles.send, { backgroundColor: colors.red }]} accessibilityRole="button" accessibilityLabel="To‘xtatish">
                      <Ionicons name="stop" size={18} color={colors.onAccent} />
                    </Pressable>
                  ) : (
                    <Pressable onPress={ask} disabled={!question.trim()} style={[styles.send, !question.trim() && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel="Savolni yuborish">
                      <Ionicons name="arrow-up" size={20} color={colors.onAccent} />
                    </Pressable>
                  )}
                </View>
              </>
            )}

            <SectionTitle right={<Text style={styles.link} onPress={showText}>{preview === null ? 'Ko‘rsatish' : 'Yashirish'}</Text>}>Ajratilgan matn</SectionTitle>
            {preview !== null && (
              <Card>
                <Text style={styles.preview} selectable>
                  {preview}
                </Text>
              </Card>
            )}
          </>
        )}

        <Button title="Hujjatni o‘chirish" icon="trash-outline" variant="danger" onPress={remove} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  concept: { gap: 2, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  term: { ...typography.callout, fontWeight: '700', color: colors.text },
  page: { ...typography.caption, color: colors.textMuted, fontWeight: '400' },
  link: { ...typography.footnote, fontWeight: '700', color: colors.blue },
  question: { ...typography.callout, fontWeight: '700', color: colors.violet },
  source: { backgroundColor: colors.surfaceLight, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, maxWidth: '100%' },
  sourceLabel: { ...typography.caption, color: colors.text, fontWeight: '700' },
  quote: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', marginTop: 2 },
  askRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: { flex: 1, minHeight: 44, maxHeight: 120, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, color: colors.text, fontSize: textSize.callout, paddingHorizontal: spacing.md, paddingVertical: 12 },
  send: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  preview: { ...typography.footnote, color: colors.text, lineHeight: 19 },
}));
