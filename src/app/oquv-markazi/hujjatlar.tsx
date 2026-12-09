// O'QUV HUJJATLARI — PDF, DOCX, TXT, rasm, konspekt yoki joylangan matn.
// Fayl "Hujjatlar" bo'limiga ham saqlanadi (bitta joyda), bu yerda esa uning matni va AI natijalari.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDocumentsStore } from '@/features/documents/store';
import { filesSupported, formatFileSize, pickAndStoreFiles } from '@/features/documents/fileService';
import { Card, IconBadge, Notice, SectionTitle, useStudyStyles } from '@/features/studyCenter/components/ui';
import { checkSize, detectKind, LIMITS, UNSUPPORTED_HINT } from '@/features/studyCenter/extract';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { savePages } from '@/features/studyCenter/textCache';
import { kindMeta } from '@/features/studyCenter/kinds';
import type { StudyDoc } from '@/features/studyCenter/types';
import { showError } from '@/lib/dialog';
import { textToPages } from '@/lib/textSearch';
import { useColors } from '@/theme';


const STATUS_LABEL: Record<StudyDoc['status'], string> = { yangi: 'Matn ajratilmagan', ajratilmoqda: 'Ajratilmoqda…', tayyor: 'Tayyor', xato: 'Xato' };

export default function StudyDocsScreen() {
  const s = useStudyStyles();
  const colors = useColors();
  const router = useRouter();
  const docs = useStudyDocsStore((x) => x.docs);
  const addDoc = useStudyDocsStore((x) => x.addDoc);
  const updateDoc = useStudyDocsStore((x) => x.updateDoc);
  const notes = useDocumentsStore((x) => x.notes);
  const addFiles = useDocumentsStore((x) => x.addFiles);
  const [mode, setMode] = useState<'none' | 'note' | 'text'>('none');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const open = (id: string) => router.push({ pathname: '/oquv-markazi/hujjat', params: { id } });

  const pickFile = async () => {
    setBusy(true);
    try {
      const files = await pickAndStoreFiles();
      if (files.length === 0) return;
      const problems: string[] = [];
      const accepted = files.filter((f) => {
        const kind = detectKind(f.name, f.mimeType);
        const err = kind ? checkSize(kind, f.size) : UNSUPPORTED_HINT;
        if (err) problems.push(`${f.name}: ${err}`);
        return !err;
      });
      addFiles(files); // "Hujjatlar" bo'limida ham ko'rinsin
      let lastId = '';
      for (const f of accepted) {
        lastId = addDoc({ title: f.name.replace(/\.[^.]+$/, ''), subject: '', kind: detectKind(f.name, f.mimeType)!, source: { type: 'file', uri: f.uri, name: f.name, mimeType: f.mimeType, size: f.size, fileId: f.id } });
      }
      if (problems.length) showError(problems.join('\n\n'), 'Ba’zi fayllar qo‘shilmadi');
      if (accepted.length === 1) open(lastId);
    } catch {
      showError('Faylni ochib bo‘lmadi');
    } finally {
      setBusy(false);
    }
  };

  const addFromNote = (noteId: string) => {
    const n = notes.find((x) => x.id === noteId)!;
    const existing = docs.find((d) => d.source.type === 'note' && d.source.noteId === noteId);
    if (existing) return open(existing.id);
    const id = addDoc({ title: n.title, subject: n.subject, kind: 'note', source: { type: 'note', noteId } });
    updateDoc(id, { status: 'tayyor', charCount: n.body.length });
    setMode('none');
    open(id);
  };

  const addText = async () => {
    const clean = text.trim();
    if (!title.trim() || clean.length < 50) return showError('Sarlavha va kamida 50 belgili matn kiriting');
    if (clean.length > LIMITS.textMaxChars) return showError(`Matn juda uzun (${clean.length} belgi). Chegara — ${LIMITS.textMaxChars}.`);
    const pages = textToPages(clean);
    const id = addDoc({ title: title.trim(), subject: subject.trim(), kind: 'text', source: { type: 'text' } });
    await savePages(id, pages);
    updateDoc(id, { status: 'tayyor', donePages: pages.length, charCount: clean.length });
    setTitle('');
    setSubject('');
    setText('');
    setMode('none');
    open(id);
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.wrap}>
          <Button title="Fayl yuklash" icon="cloud-upload-outline" onPress={pickFile} loading={busy} disabled={!filesSupported} style={s.flex} />
        </View>
        <View style={s.wrap}>
          <Button title="Konspektdan" icon="create-outline" variant="secondary" onPress={() => setMode(mode === 'note' ? 'none' : 'note')} style={s.flex} />
          <Button title="Matn joylash" icon="clipboard-outline" variant="secondary" onPress={() => setMode(mode === 'text' ? 'none' : 'text')} style={s.flex} />
        </View>
        <Text style={s.muted}>
          PDF (≤ {LIMITS.pdfMaxBytes / 1048576} MB, ≤ {LIMITS.pdfMaxPages} bet), DOCX, TXT va rasm. DOCX va TXT telefonning o‘zida o‘qiladi; PDF va rasm matni — ruxsatingiz bilan AI orqali.
          {!filesSupported ? ' Fayl yuklash faqat telefonda ishlaydi.' : ''}
        </Text>

        {mode === 'note' && (
          <Card>
            <Text style={s.title}>Qaysi konspekt?</Text>
            {notes.length === 0 ? (
              <Text style={s.muted}>Hali konspekt yo‘q.</Text>
            ) : (
              notes.map((n) => (
                <Pressable key={n.id} onPress={() => addFromNote(n.id)} style={({ pressed }) => [s.between, { paddingVertical: 10 }, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel={`Konspekt: ${n.title}`}>
                  <Text style={[s.text, s.flex]} numberOfLines={1}>
                    {n.title}
                  </Text>
                  <Text style={s.muted}>{n.subject}</Text>
                </Pressable>
              ))
            )}
          </Card>
        )}

        {mode === 'text' && (
          <Card>
            <TextField label="Sarlavha" value={title} onChangeText={setTitle} placeholder="Masalan: Termodinamika ma’ruzasi" />
            <TextField label="Fan" optional value={subject} onChangeText={setSubject} placeholder="Fizika" />
            <TextField label="Matn" value={text} onChangeText={setText} placeholder="Matnni shu yerga joylang" multiline style={{ minHeight: 140, textAlignVertical: 'top' }} />
            <Button title="Qo‘shish" icon="add" onPress={addText} />
          </Card>
        )}

        <SectionTitle>Hujjatlar</SectionTitle>
        {docs.length === 0 ? (
          <EmptyState icon="document-text-outline" title="Hali hujjat yo‘q" text="Ma’ruza PDF, darslik bobi yoki konspektingizni qo‘shing — AI tushuntiradi, konspekt, test va kartochka tuzadi." />
        ) : (
          docs.map((d) => {
            const meta = kindMeta(d.kind);
            return (
              <Card key={d.id} onPress={() => open(d.id)} label={`Hujjat: ${d.title}`}>
                <View style={s.row}>
                  <IconBadge icon={meta.icon} tone={meta.tone} />
                  <View style={s.flex}>
                    <Text style={s.title} numberOfLines={1}>
                      {d.title}
                    </Text>
                    <Text style={s.muted} numberOfLines={1}>
                      {[meta.label, d.subject, d.pageCount ? `${d.pageCount} bet` : null, d.source.type === 'file' ? formatFileSize(d.source.size) : null].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <Text style={[s.muted, { color: d.status === 'tayyor' ? colors.green : d.status === 'xato' ? colors.red : colors.amber }]}>{STATUS_LABEL[d.status]}</Text>
                </View>
              </Card>
            );
          })
        )}
        {docs.some((d) => !d.aiConsent) && <Notice icon="shield-checkmark-outline" tone="blue">Hujjat AI ga faqat siz ruxsat berganingizdan keyin yuboriladi.</Notice>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
