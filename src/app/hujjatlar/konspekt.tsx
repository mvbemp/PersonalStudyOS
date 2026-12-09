// YOZUV (konspekt, g'oya, qayd, kitob, havola) — yozish va tahrirlash.
//   /hujjatlar/konspekt                     → yangi yozuv
//   /hujjatlar/konspekt?tur=goya            → yangi g'oya
//   /hujjatlar/konspekt?sarlavha=Integral   → topilmagan [[havola]]dan yangi yozuv
//   /hujjatlar/konspekt?id=abc              → mavjudini tahrirlash
// Matnda [[Sarlavha]] — boshqa yozuvga havola. Pastda: bog'langanlar, backlinks, o'xshashlar, AI xulosa.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { FormFooter } from '@/components/ui/FormFooter';
import { SectionTitle } from '@/components/ui/Blocks';
import { useDocumentsStore, useNote } from '@/features/documents/store';
import { NOTE_KINDS, type NoteKind } from '@/features/documents/types';
import { summarizeNote } from '@/features/knowledge/ask';
import { KIND_META } from '@/features/knowledge/kinds';
import { buildLinkGraph, parseTags, relatedItems, toItems, type KItem } from '@/features/knowledge/knowledge';
import { confirmSendMaterial } from '@/features/studyCenter/consent';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';
import { foldUz } from '@/lib/textNormalize';
import { MIN_TOUCH, makeStyles, radius, spacing, touchSlop, typography, useColors } from '@/theme';

const isKind = (v: string | undefined): v is NoteKind => NOTE_KINDS.some((k) => k.value === v);

export default function NoteScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; tur?: string; sarlavha?: string }>();
  const existing = useNote(params.id);
  const { notes, addNote, updateNote, deleteNote, toggleFavorite } = useDocumentsStore(
    useShallow((s) => ({ notes: s.notes, addNote: s.addNote, updateNote: s.updateNote, deleteNote: s.deleteNote, toggleFavorite: s.toggleFavorite })),
  );
  const docs = useStudyDocsStore((s) => s.docs);

  const [kind, setKind] = useState<NoteKind>(existing?.kind ?? (isKind(params.tur) ? params.tur : 'konspekt'));
  const [title, setTitle] = useState(existing?.title ?? params.sarlavha ?? '');
  const [subject, setSubject] = useState(existing?.subject ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '));
  const [folder, setFolder] = useState(existing?.folder ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [error, setError] = useState<string | null>(null);
  const [linkPicker, setLinkPicker] = useState(false);
  const [linkQuery, setLinkQuery] = useState('');
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);
  const [ai, setAi] = useState<{ summary: string; points: string[] } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const items = useMemo(() => toItems(notes, docs), [notes, docs]);
  const links = useMemo(() => buildLinkGraph(items), [items]);
  const key = existing ? `n:${existing.id}` : '';
  const byKey = useMemo(() => new Map(items.map((i) => [i.key, i])), [items]);
  const outgoing = (links.outgoing.get(key) ?? []).map((k) => byKey.get(k)!).filter(Boolean);
  const backlinks = [...new Set(links.backlinks.get(key) ?? [])].map((k) => byKey.get(k)!).filter(Boolean);
  const unresolved = links.unresolved.get(key) ?? [];
  const related = useMemo(() => (existing ? relatedItems(items, key, 5).filter((r) => !outgoing.some((o) => o.key === r.item.key) && !backlinks.some((b) => b.key === r.item.key)) : []), [items, key, existing, outgoing, backlinks]);
  const pickable = useMemo(() => {
    const q = foldUz(linkQuery);
    return items.filter((i) => i.key !== key && (!q || foldUz(i.title).includes(q))).slice(0, 12);
  }, [items, key, linkQuery]);

  const open = (i: KItem) => (i.type === 'note' ? router.push({ pathname: '/hujjatlar/konspekt', params: { id: i.id } }) : router.push({ pathname: '/oquv-markazi/hujjat', params: { id: i.id } }));

  const insertLink = (t: string) => {
    const token = `[[${t}]]`;
    const at = selection?.end ?? body.length;
    const next = body.slice(0, at) + (at > 0 && !/\s$/.test(body.slice(0, at)) ? ' ' : '') + token + body.slice(at);
    setBody(next);
    setLinkPicker(false);
    setLinkQuery('');
    haptics.select();
  };

  const handleSave = () => {
    const input = { title: title.trim(), subject: subject.trim(), body: body.trim(), kind, tags: parseTags(tags), folder: folder.trim().slice(0, 40), url: url.trim().slice(0, 500) };
    if (!input.title) {
      setError('Sarlavha kiriting');
      haptics.error();
      return;
    }
    if (input.url && !/^https?:\/\//i.test(input.url)) {
      setError('Havola http:// yoki https:// bilan boshlanishi kerak');
      return;
    }
    const clash = notes.find((n) => n.id !== existing?.id && foldUz(n.title) === foldUz(input.title));
    if (clash && !existing) {
      setError('Shu sarlavhali yozuv bor — [[havolalar]] chalkashmasligi uchun boshqa nom bering');
      return;
    }
    if (existing) updateNote(existing.id, input);
    else addNote(input);
    haptics.success();
    closeScreen(router, '/hujjatlar');
  };

  const handleDelete = async () => {
    if (!existing) return;
    const ok = await confirmAction({
      title: 'Yozuvni o‘chirish',
      message: `"${existing.title}" o‘chiriladi.${backlinks.length ? `\n\n${backlinks.length} ta yozuvda unga havola bor — ular «topilmagan havola» bo‘lib qoladi.` : ''}`,
      confirmText: 'O‘chirish',
      destructive: true,
    });
    if (ok) {
      closeScreen(router, '/hujjatlar');
      deleteNote(existing.id);
    }
  };

  const handleSummarize = async () => {
    if (!body.trim()) return setError('Umumlashtirish uchun matn yo‘q');
    if (!(await confirmSendMaterial(title || 'Yozuv'))) return;
    setAiBusy(true);
    setError(null);
    const r = await summarizeNote(title, body);
    setAiBusy(false);
    if (r.ok) setAi({ summary: r.summary, points: r.points });
    else setError(r.error);
  };

  if (params.id && !existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text style={styles.muted}>Bu yozuv topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  const showUrl = kind === 'havola' || kind === 'kitob' || !!url;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: existing ? KIND_META[kind].label : `Yangi ${KIND_META[kind].label.toLowerCase()}`,
          headerRight: existing
            ? () => (
                <Pressable onPress={() => toggleFavorite(existing.id)} hitSlop={10} style={styles.headerBtn} accessibilityRole="button" accessibilityLabel={existing.favorite ? 'Sevimlilardan olish' : 'Sevimlilarga qo‘shish'}>
                  <Ionicons name={existing.favorite ? 'star' : 'star-outline'} size={22} color={existing.favorite ? colors.amber : colors.text} />
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.kinds}>
          {NOTE_KINDS.map((k) => {
            const on = k.value === kind;
            return (
              <Pressable hitSlop={touchSlop(36)} key={k.value} onPress={() => setKind(k.value)} style={[styles.kind, on && { backgroundColor: colors[k.tone] + '26', borderColor: colors[k.tone] }]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`Tur: ${k.label}`}>
                <Ionicons name={k.icon} size={16} color={colors[k.tone]} />
                <Text style={styles.kindText}>{k.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <TextField
          label="Sarlavha"
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            setError(null);
          }}
          placeholder={kind === 'kitob' ? 'Kitob nomi' : kind === 'goya' ? 'G‘oya qisqacha' : 'Masalan, 3-ma’ruza: Integrallar'}
          autoFocus={!existing && !params.sarlavha}
        />
        <TextField label="Fan" optional value={subject} onChangeText={setSubject} placeholder="Masalan, Oliy matematika" />
        {showUrl ? <TextField label={kind === 'kitob' ? 'Havola (ixtiyoriy)' : 'Havola'} optional value={url} onChangeText={setUrl} placeholder="https://..." autoCapitalize="none" keyboardType="url" /> : null}
        <TextField
          label="Matn"
          value={body}
          onChangeText={setBody}
          onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
          placeholder="Matn... Boshqa yozuvga bog‘lash uchun [[Sarlavha]] yozing"
          multiline
          style={styles.body}
        />
        <Pressable onPress={() => setLinkPicker((v) => !v)} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel="Boshqa yozuvga havola qo‘shish">
          <Ionicons name="link-outline" size={18} color={colors.blue} />
          <Text style={styles.linkBtnText}>[[ ]] Havola qo‘shish</Text>
        </Pressable>
        {linkPicker ? (
          <View style={styles.picker}>
            <TextInput value={linkQuery} onChangeText={setLinkQuery} placeholder="Yozuv nomini qidiring..." placeholderTextColor={colors.textMuted} style={styles.pickerInput} accessibilityLabel="Havola uchun yozuv qidirish" autoFocus />
            {pickable.map((i) => (
              <Pressable key={i.key} onPress={() => insertLink(i.title)} style={styles.pickRow} accessibilityRole="button" accessibilityLabel={`Havola: ${i.title}`}>
                <Ionicons name={KIND_META[i.kind].icon} size={16} color={colors[KIND_META[i.kind].tone]} />
                <Text style={styles.pickText} numberOfLines={1}>
                  {i.title}
                </Text>
              </Pressable>
            ))}
            {linkQuery.trim() && !pickable.some((p) => foldUz(p.title) === foldUz(linkQuery)) ? (
              <Pressable onPress={() => insertLink(linkQuery.trim())} style={styles.pickRow} accessibilityRole="button" accessibilityLabel={`Yangi havola: ${linkQuery.trim()}`}>
                <Ionicons name="add-circle-outline" size={16} color={colors.green} />
                <Text style={styles.pickText}>«{linkQuery.trim()}» — hali yo‘q yozuvga havola</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <TextField label="Teglar" optional value={tags} onChangeText={setTags} placeholder="fizika, kvant, imtihon" autoCapitalize="none" />
        <TextField label="Papka" optional value={folder} onChangeText={setFolder} placeholder="Masalan, 2-semestr" />

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}


        {existing ? (
          <>
            {outgoing.length || unresolved.length ? <SectionTitle>Bog‘langan yozuvlar</SectionTitle> : null}
            {outgoing.map((i) => (
              <LinkRow key={i.key} item={i} onPress={() => open(i)} />
            ))}
            {unresolved.map((t) => (
              <Pressable key={t} onPress={() => router.push({ pathname: '/hujjatlar/konspekt', params: { sarlavha: t } })} style={styles.pickRow} accessibilityRole="button" accessibilityLabel={`«${t}» yozuvini yaratish`}>
                <Ionicons name="add-circle-outline" size={18} color={colors.green} />
                <Text style={styles.pickText}>«{t}» — hali yo‘q, yaratish</Text>
              </Pressable>
            ))}

            <SectionTitle>Bu yozuvga havola qilganlar</SectionTitle>
            {backlinks.length ? backlinks.map((i) => <LinkRow key={i.key} item={i} onPress={() => open(i)} />) : <Text style={styles.muted}>Hali hech qaysi yozuv bu yerga havola qilmagan. Boshqa yozuvda [[{existing.title}]] deb yozing.</Text>}

            {related.length ? (
              <>
                <SectionTitle>O‘xshash yozuvlar</SectionTitle>
                {related.map((r) => (
                  <LinkRow key={r.item.key} item={r.item} onPress={() => open(r.item)} hint={`${Math.round(r.score * 100)}% o‘xshash`} />
                ))}
              </>
            ) : null}

            <SectionTitle>AI</SectionTitle>
            {ai ? (
              <View style={styles.aiBox}>
                <Text style={styles.aiText}>{ai.summary}</Text>
                {ai.points.map((p) => (
                  <Text key={p} style={styles.aiText}>
                    • {p}
                  </Text>
                ))}
                <Button
                  title="Matn oxiriga qo‘shish"
                  variant="secondary"
                  icon="add"
                  onPress={() => {
                    setBody((b) => `${b.trim()}\n\n## Qisqa xulosa\n${ai.summary}\n${ai.points.map((p) => `- ${p}`).join('\n')}`);
                    setAi(null);
                  }}
                />
              </View>
            ) : aiBusy ? (
              <ActivityIndicator color={colors.violet} />
            ) : (
              <Button title="AI bilan umumlashtirish" variant="secondary" icon="sparkles-outline" onPress={handleSummarize} />
            )}

            <Button title="O‘chirish" icon="trash-outline" variant="danger" onPress={handleDelete} style={{ marginTop: spacing.lg }} />
          </>
        ) : null}
      </ScrollView>
      <FormFooter>
        <Button title="Saqlash" onPress={handleSave} />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}

function LinkRow({ item, onPress, hint }: { item: KItem; onPress: () => void; hint?: string }) {
  const styles = useStyles();
  const colors = useColors();
  const meta = KIND_META[item.kind];
  return (
    <Pressable onPress={onPress} style={styles.pickRow} accessibilityRole="button" accessibilityLabel={`${meta.label}: ${item.title}`}>
      <Ionicons name={meta.icon} size={18} color={colors[meta.tone]} />
      <Text style={styles.pickText} numberOfLines={1}>
        {item.title}
      </Text>
      {hint ? <Text style={styles.muted}>{hint}</Text> : null}
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { ...typography.footnote, color: colors.textMuted },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.xs },
  kinds: { gap: spacing.sm, paddingBottom: spacing.md, alignItems: 'center' }, // chiplar ScrollView balandligiga cho'zilmasin
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 36, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  kindText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  body: { minHeight: 240, textAlignVertical: 'top', lineHeight: 22 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: MIN_TOUCH, alignSelf: 'flex-start', marginTop: -spacing.sm, marginBottom: spacing.sm },
  linkBtnText: { ...typography.subhead, fontWeight: '600', color: colors.blue },
  picker: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.sm, marginBottom: spacing.md },
  pickerInput: { ...typography.body, color: colors.text, backgroundColor: colors.surfaceLight, borderRadius: radius.sm, paddingHorizontal: spacing.md, minHeight: 40, marginBottom: spacing.xs },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH, paddingHorizontal: spacing.xs },
  pickText: { ...typography.callout, color: colors.text, flex: 1 },
  headerBtn: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  aiBox: { backgroundColor: colors.violet + '14', borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  aiText: { ...typography.callout, color: colors.text, lineHeight: 22 },
  errorBox: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.red + '1A', borderWidth: 1, borderColor: colors.red + '55', borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  errorText: { flex: 1, ...typography.subhead, color: colors.red },
}));
