// BILIMLAR BAZASIDAN SO'RASH — savolga mos parchalar telefonda topiladi, faqat ular (tasdiq bilan)
// AI'ga yuboriladi; javobda manbalar [#raqam] bilan ko'rsatiladi va bosib ochiladi.
// O'quv markazi hujjatlaridan faqat AI ruxsati berilganlari ishlatiladi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Markdown } from '@/components/Markdown';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { useDocumentsStore } from '@/features/documents/store';
import { askKnowledge, selectKnowledgeChunks, type KAnswerSource, type KSource } from '@/features/knowledge/ask';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { loadPages } from '@/features/studyCenter/textCache';
import { confirmAction } from '@/lib/confirm';
import { textToPages } from '@/lib/textSearch';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';

type Result = { question: string; answer: string; found: boolean; sources: KAnswerSource[] };

export default function KnowledgeAskScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const notes = useDocumentsStore((x) => x.notes);
  const docs = useStudyDocsStore((x) => x.docs);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);

  const ready = useMemo(() => docs.filter((d) => d.status === 'tayyor' && d.aiConsent), [docs]);
  const skipped = docs.filter((d) => d.status === 'tayyor' && !d.aiConsent).length;

  const ask = async () => {
    const q = question.trim();
    if (q.length < 3) return setError('Savolni to‘liqroq yozing');
    setError(null);
    setBusy(true);
    try {
      const sources: KSource[] = notes.filter((n) => n.body.trim()).map((n) => ({ key: `n:${n.id}`, title: n.title, pages: textToPages(n.body) }));
      for (const d of ready) {
        const pages = await loadPages(d.id).catch(() => []);
        sources.push({ key: `d:${d.id}`, title: d.title, pages: pages.length ? pages : textToPages(d.summary ?? '') });
      }
      const chunks = selectKnowledgeChunks(sources, q, 8000);
      if (chunks.length === 0) {
        setBusy(false);
        return setError('Bazangizda bu savolga mos yozuv topilmadi. Boshqa so‘zlar bilan so‘rab ko‘ring.');
      }
      const titles = [...new Set(chunks.map((c) => c.title))];
      const ok = await confirmAction({
        title: 'Bazadan AI’ga yuborish',
        message: `Savolingizga mos ${chunks.length} ta parcha topildi:\n\n${titles.slice(0, 8).map((t) => `• ${t}`).join('\n')}${titles.length > 8 ? `\n… va yana ${titles.length - 8} ta` : ''}\n\nFaqat shu parchalar Google Gemini’ga yuboriladi. Davom etasizmi?`,
        confirmText: 'Yuborish',
      });
      if (!ok) return setBusy(false);
      const r = await askKnowledge(q, chunks);
      if (!r.ok) setError(r.error);
      else {
        setResults((list) => [{ question: q, answer: r.answer, found: r.found, sources: r.sources }, ...list].slice(0, 10));
        setQuestion('');
      }
    } finally {
      setBusy(false);
    }
  };

  const open = (key: string) => {
    const [t, id] = key.split(':');
    if (t === 'n') router.push({ pathname: '/hujjatlar/konspekt', params: { id } });
    else router.push({ pathname: '/oquv-markazi/hujjat', params: { id } });
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Notice icon="library-outline" tone="blue">
        {notes.length} ta yozuv va {ready.length} ta hujjat bo‘yicha javob beriladi. Butun baza yuborilmaydi — faqat savolga mos parchalar.
        {skipped ? ` ${skipped} ta hujjatga AI ruxsati berilmagan — ular ishlatilmaydi.` : ''}
      </Notice>

      <View style={styles.inputRow}>
        <TextInput
          value={question}
          onChangeText={(v) => {
            setQuestion(v);
            setError(null);
          }}
          placeholder="Masalan: Integralning geometrik ma’nosi nima?"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
          maxLength={400}
          accessibilityLabel="Bilimlar bazasiga savol"
        />
        <Pressable onPress={ask} disabled={busy} style={[styles.send, busy && { opacity: 0.5 }]} accessibilityRole="button" accessibilityLabel="Savolni yuborish">
          {busy ? <ActivityIndicator color={colors.onAccent} /> : <Ionicons name="arrow-up" size={22} color={colors.onAccent} />}
        </Pressable>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}

      {results.map((r, i) => (
        <Card key={`${i}-${r.question}`}>
          <Text style={s.title}>{r.question}</Text>
          <Markdown text={r.answer} />
          {r.sources.length ? (
            <>
              <SectionTitle>Manbalar</SectionTitle>
              {r.sources.map((src) => (
                <Pressable key={src.ref} onPress={() => open(src.key)} style={styles.source} accessibilityRole="button" accessibilityLabel={`Manba ${src.ref}: ${src.title}`}>
                  <Text style={styles.ref}>#{src.ref}</Text>
                  <View style={s.flex}>
                    <Text style={s.text} numberOfLines={1}>
                      {src.title}
                      {src.label ? <Text style={s.muted}>{`  ·  ${src.label}`}</Text> : null}
                    </Text>
                    {src.quote ? (
                      <Text style={s.muted} numberOfLines={2}>
                        «{src.quote}»
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ))}
            </>
          ) : (
            <Text style={s.muted}>{r.found ? 'Manba ko‘rsatilmadi — javobni ehtiyotkorlik bilan qabul qiling.' : 'Bazada mos ma’lumot topilmadi.'}</Text>
          )}
        </Card>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: { flex: 1, ...typography.body, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, minHeight: MIN_TOUCH + 8, maxHeight: 140 },
  send: { width: MIN_TOUCH + 4, height: MIN_TOUCH + 4, borderRadius: radius.md, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  source: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH },
  ref: { ...typography.subhead, fontWeight: '800', color: colors.violet, minWidth: 28 },
}));
