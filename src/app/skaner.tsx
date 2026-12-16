// AQLLI SKANER — bir nechta sahifa (kamera/galereya, kesish, aylantirish), sifat tekshiruvi,
// PDF yaratish, AI rejimlari (yechish, tushuntirish, tekshirish, tarjima, konspekt, OCR),
// O'quv markaziga qo'shish (test va kartochkalar). AI javobi tekshirilgan fakt emas.

import { downloadBlob } from '@/lib/download';
import { TELEGRAM_NO_DOWNLOAD } from '@/lib/telegram';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/Button';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDocumentsStore } from '@/features/documents/store';
import { runScanAi } from '@/features/scanner/ai';
import { addPages, deletePageFile, pageBase64, pageBytes, rotatePage } from '@/features/scanner/images';
import { buildScanPdf } from '@/features/scanner/pdf';
import { MAX_AI_PAGES, qualityWarnings, SCAN_MODES, type ScanAnswer, type ScanMode, type ScanPage } from '@/features/scanner/scan';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, todayISO } from '@/lib/dates';
import { showError, showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { createId } from '@/lib/id';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';

const isWeb = Platform.OS === 'web';
const LANGS = [
  { value: 'o‘zbek (lotin)', label: 'O‘zbekcha' },
  { value: 'rus', label: 'Ruscha' },
  { value: 'ingliz', label: 'Inglizcha' },
];

export default function ScannerScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const [pages, setPages] = useState<ScanPage[]>([]);
  const [crop, setCrop] = useState(false);
  const [mode, setMode] = useState<ScanMode>('yechish');
  const [lang, setLang] = useState(LANGS[0].value);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [answer, setAnswer] = useState<ScanAnswer | null>(null);
  const title = `Skan — ${formatShortDate(todayISO())}`;

  const add = async (source: 'camera' | 'library') => {
    const r = await addPages(source, crop, pages.length);
    if (!r.ok) return r.error ? showError(r.error) : undefined;
    setPages((p) => [...p, ...r.pages]);
    setAnswer(null);
    haptics.success();
  };
  const rotate = async (p: ScanPage) => {
    setBusy('Aylantirilmoqda…');
    try {
      const next = await rotatePage(p);
      setPages((list) => list.map((x) => (x.id === p.id ? next : x)));
    } catch {
      showError('Aylantirib bo‘lmadi');
    } finally {
      setBusy(null);
    }
  };
  const remove = (p: ScanPage) => {
    deletePageFile(p);
    setPages((list) => list.filter((x) => x.id !== p.id));
  };
  const move = (i: number, d: -1 | 1) =>
    setPages((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const askAi = async () => {
    const send = pages.slice(0, MAX_AI_PAGES);
    const ok = await confirmAction({
      title: 'Rasmlarni AI’ga yuborish',
      message: `${send.length} ta sahifa Google Gemini’ga yuboriladi.${pages.length > MAX_AI_PAGES ? ` (Faqat birinchi ${MAX_AI_PAGES} tasi.)` : ''}\n\nShaxsiy hujjat (pasport, karta) rasmlarini yubormang. Davom etasizmi?`,
      confirmText: 'Yuborish',
    });
    if (!ok) return;
    setBusy('AI tahlil qilmoqda…');
    setAnswer(null);
    try {
      const images = await Promise.all(send.map(async (p) => ({ mimeType: p.mimeType, data: await pageBase64(p) })));
      const r = await runScanAi(mode, images, { targetLang: lang, note: mode === 'tekshirish' ? note : undefined });
      if (r.ok) {
        setAnswer(r.result);
        haptics.success();
      } else showError(r.error);
    } catch {
      showError('Rasmni o‘qib bo‘lmadi');
    } finally {
      setBusy(null);
    }
  };

  const makePdf = async (): Promise<{ uri: string; size: number; name: string } | null> => {
    const bytes = await buildScanPdf(await Promise.all(pages.map(async (p) => ({ width: p.width, height: p.height, jpeg: await pageBytes(p) }))), title);
    const name = `${title.replace(/[\\/:*?"<>|]/g, '_')}.pdf`;
    if (isWeb) {
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), name);
      return null;
    }
    const dir = new Directory(Paths.document, 'hujjatlar');
    if (!dir.exists) dir.create({ intermediates: true });
    const id = createId();
    const file = new File(dir, `${id}_${name}`);
    file.create();
    file.write(bytes);
    useDocumentsStore.getState().addFiles([{ id, name, uri: file.uri, size: bytes.length, mimeType: 'application/pdf', addedAt: Date.now() }]);
    return { uri: file.uri, size: bytes.length, name };
  };

  const savePdf = async () => {
    setBusy('PDF yaratilmoqda…');
    try {
      const f = await makePdf();
      haptics.success();
      if (!f) return showInfo('PDF tayyor', 'Fayl yuklab olindi.');
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: f.name });
      else showInfo('PDF saqlandi', 'Bilimlar bazasi → Fayllar bo‘limida.');
    } catch (e) {
      showError(e instanceof Error && e.message === TELEGRAM_NO_DOWNLOAD ? e.message : 'PDF yaratib bo‘lmadi');
    } finally {
      setBusy(null);
    }
  };

  const toStudyCenter = async () => {
    if (isWeb) return showInfo('Faqat telefonda', 'O‘quv markaziga qo‘shish telefondagi ilovada ishlaydi.');
    setBusy('PDF yaratilmoqda…');
    try {
      const f = await makePdf();
      if (!f) return;
      const docId = useStudyDocsStore.getState().addDoc({ title, subject: '', kind: 'pdf', source: { type: 'file', uri: f.uri, name: f.name, mimeType: 'application/pdf', size: f.size } });
      haptics.success();
      router.push({ pathname: '/oquv-markazi/hujjat', params: { id: docId } });
    } catch {
      showError('Qo‘shib bo‘lmadi');
    } finally {
      setBusy(null);
    }
  };

  const saveAnswer = () => {
    if (!answer) return;
    const label = SCAN_MODES.find((m) => m.value === mode)!.label;
    const id = useDocumentsStore.getState().addNote({ title: `${label} — ${formatShortDate(todayISO())}`, subject: '', body: answer.answer, kind: 'qayd', tags: ['skaner'] });
    router.push({ pathname: '/hujjatlar/konspekt', params: { id } });
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.row}>
        <View style={s.flex}>
          <Button title="Kamera" icon="camera-outline" onPress={() => add('camera')} disabled={isWeb} />
        </View>
        <View style={s.flex}>
          <Button title="Galereya" variant="secondary" icon="images-outline" onPress={() => add('library')} />
        </View>
      </View>
      <View style={s.between}>
        <Text style={[s.text, s.flex]}>Olishda kesish (bitta rasm)</Text>
        <Switch value={crop} onValueChange={setCrop} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Olishda kesish" />
      </View>

      {pages.length === 0 ? (
        <EmptyState icon="scan-outline" title="Sahifa yo‘q" text="Darslik, konspekt, masala yoki qo‘lyozmani suratga oling. Yaxshi yorug‘likda, sahifani to‘liq va tekis tushiring" />
      ) : (
        <>
          <SectionTitle>{pages.length} ta sahifa</SectionTitle>
          {pages.map((p, i) => {
            const warn = qualityWarnings(p);
            return (
              <Card key={p.id}>
                <View style={s.row}>
                  <Image source={{ uri: p.uri }} style={styles.thumb} contentFit="cover" accessibilityLabel={`${i + 1}-sahifa`} />
                  <View style={s.flex}>
                    <Text style={s.title}>{i + 1}-sahifa</Text>
                    <Text style={s.muted}>
                      {p.width}×{p.height} · {Math.round(p.bytes / 1024)} KB
                    </Text>
                    {warn.map((w) => (
                      <Text key={w} style={[s.muted, { color: colors.amber }]}>
                        ⚠ {w}
                      </Text>
                    ))}
                  </View>
                </View>
                <View style={styles.tools}>
                  <Tool icon="arrow-up" label={`${i + 1}-sahifani yuqoriga`} onPress={() => move(i, -1)} disabled={i === 0} />
                  <Tool icon="arrow-down" label={`${i + 1}-sahifani pastga`} onPress={() => move(i, 1)} disabled={i === pages.length - 1} />
                  <Tool icon="refresh" label={`${i + 1}-sahifani aylantirish`} onPress={() => rotate(p)} />
                  <Tool icon="trash-outline" label={`${i + 1}-sahifani o‘chirish`} onPress={() => remove(p)} danger />
                </View>
              </Card>
            );
          })}

          <SectionTitle>AI bilan</SectionTitle>
          <ChipSelect options={SCAN_MODES.map((m) => ({ value: m.value, label: m.label }))} value={mode} onChange={(v) => setMode(v as ScanMode)} />
          {mode === 'tarjima' ? <ChipSelect options={LANGS} value={lang} onChange={setLang} /> : null}
          {mode === 'tekshirish' ? (
            <TextInput value={note} onChangeText={setNote} placeholder="Ixtiyoriy: masala sharti yoki savolingiz" placeholderTextColor={colors.textMuted} style={styles.input} multiline maxLength={500} accessibilityLabel="Tekshirish uchun izoh" />
          ) : null}
          {busy ? (
            <View style={s.row}>
              <ActivityIndicator color={colors.violet} />
              <Text style={s.muted}>{busy}</Text>
            </View>
          ) : (
            <Button title="AI bilan bajarish" icon="sparkles-outline" onPress={askAi} />
          )}

          {answer ? (
            <Card>
              {answer.verdict ? (
                <Text style={[s.title, { color: answer.verdict === 'to‘g‘ri' ? colors.green : answer.verdict === 'qisman' ? colors.amber : colors.red }]}>
                  Baho: {answer.verdict === 'to‘g‘ri' ? 'To‘g‘ri ✓' : answer.verdict === 'qisman' ? 'Qisman to‘g‘ri' : 'Xato bor'}
                </Text>
              ) : null}
              {answer.quality === 'yomon' || answer.issues.length ? (
                <Notice tone="amber">
                  Rasm sifati: {answer.quality ?? 'noma’lum'}
                  {answer.issues.length ? `. ${answer.issues.join('; ')}` : ''}
                </Notice>
              ) : null}
              <Markdown text={answer.answer} />
              {answer.uncertain.length ? <Text style={s.muted}>Noaniq joylar: {answer.uncertain.join('; ')}</Text> : null}
              <Text style={s.muted}>⚠ AI javobi tekshirilgan fakt emas — darslik yoki o‘qituvchi bilan solishtiring.</Text>
              <Button title="Bilimlar bazasiga saqlash" variant="secondary" icon="bookmark-outline" onPress={saveAnswer} />
            </Card>
          ) : null}

          <SectionTitle>Saqlash</SectionTitle>
          <View style={s.row}>
            <View style={s.flex}>
              <Button title="PDF yaratish" variant="secondary" icon="document-outline" onPress={savePdf} />
            </View>
            <View style={s.flex}>
              <Button title="Test va kartochka" variant="secondary" icon="school-outline" onPress={toStudyCenter} />
            </View>
          </View>
          <Text style={s.muted}>«Test va kartochka» — PDF O‘quv markaziga qo‘shiladi: u yerda matn ajratiladi, konspekt, test va kartochkalar yaratiladi.</Text>
        </>
      )}
      <Notice icon="information-circle-outline" tone="textMuted">
        Perspektivani avtomatik tuzatish (qiyshiq sahifani tekislash) Expo Go’da yo‘q — sahifani tepadan, tekis suratga oling yoki «kesish»ni yoqing.
      </Notice>
    </ScrollView>
  );
}

function Tool({ icon, label, onPress, disabled, danger }: { icon: 'arrow-up' | 'arrow-down' | 'refresh' | 'trash-outline'; label: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.tool, disabled && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}>
      <Ionicons name={icon} size={20} color={danger ? colors.red : colors.text} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  thumb: { width: 64, height: 84, borderRadius: radius.sm, backgroundColor: colors.surfaceLight },
  tools: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
  tool: { width: MIN_TOUCH, height: MIN_TOUCH - 4, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: colors.surfaceLight },
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, minHeight: 72 },
}));
