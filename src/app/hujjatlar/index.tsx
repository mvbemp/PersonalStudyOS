// BILIMLAR BAZASI (Second Brain) — konspektlar, g'oyalar, qaydlar, kitoblar, havolalar va
// O'quv markazi hujjatlari bitta joyda: qidiruv, tur/teg/papka filtri, sevimlilar,
// bilimlar xaritasi, AI savol-javob, takroriy yozuvlar. "Fayllar" bo'limi — saqlangan fayllar.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/constants/modules';
import { fileIcon, filesSupported, formatFileSize, openStoredFile, pickAndStoreFiles, storedFileExists } from '@/features/documents/fileService';
import { useDocumentsStore } from '@/features/documents/store';
import type { StoredFile } from '@/features/documents/types';
import { countBy, filterItems, findDuplicates, toItems, type KItem } from '@/features/knowledge/knowledge';
import { KIND_META } from '@/features/knowledge/kinds';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, toISODate } from '@/lib/dates';
import { showError, showInfo } from '@/lib/dialog';
import { MIN_TOUCH, makeStyles, radius, readableWidth, spacing, touchSlop, typography, useColors, type Tone } from '@/theme';

type Tab = 'bilim' | 'fayl';
type KindFilter = KItem['kind'] | 'all' | 'sevimli';


export default function KnowledgeScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { notes, files, addFiles, deleteFile, toggleFavorite } = useDocumentsStore(
    useShallow((s) => ({ notes: s.notes, files: s.files, addFiles: s.addFiles, deleteFile: s.deleteFile, toggleFavorite: s.toggleFavorite })),
  );
  const docs = useStudyDocsStore((s) => s.docs);

  const [tab, setTab] = useState<Tab>('bilim');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [tag, setTag] = useState<string | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useDeferredValue(query.trim());

  const items = useMemo(() => toItems(notes, docs), [notes, docs]);
  const tags = useMemo(() => countBy(items, (i) => i.tags).slice(0, 15), [items]);
  const folders = useMemo(() => countBy(items, (i) => [i.folder]), [items]);
  const duplicates = useMemo(() => findDuplicates(items).length, [items]);
  const visible = useMemo(
    () => filterItems(items, { query: q, kind: kind === 'sevimli' ? 'all' : kind, favorites: kind === 'sevimli', tag, folder }),
    [items, q, kind, tag, folder],
  );
  const visibleFiles = useMemo(() => [...files].sort((a, b) => b.addedAt - a.addedAt).filter((f) => !q || f.name.toLowerCase().includes(q.toLowerCase())), [files, q]);

  const open = (i: KItem) => (i.type === 'note' ? router.push({ pathname: '/hujjatlar/konspekt', params: { id: i.id } }) : router.push({ pathname: '/oquv-markazi/hujjat', params: { id: i.id } }));

  const handleAddFiles = async () => {
    if (!filesSupported) return showInfo('Faqat telefonda', 'Fayl qo‘shish telefondagi ilovada ishlaydi.');
    try {
      setBusy(true);
      const stored = await pickAndStoreFiles();
      if (stored.length) addFiles(stored);
    } catch {
      showError('Faylni saqlab bo‘lmadi. Qaytadan urinib ko‘ring.');
    } finally {
      setBusy(false);
    }
  };
  const handleOpenFile = async (file: StoredFile) => {
    if (!storedFileExists(file)) return showInfo('Fayl topilmadi', 'Bu fayl telefonda yo‘q. Uni ro‘yxatdan o‘chirib, qayta qo‘shing.');
    try {
      await openStoredFile(file);
    } catch {
      showError('Faylni ochib bo‘lmadi.');
    }
  };
  const handleDeleteFile = async (file: StoredFile) => {
    const ok = await confirmAction({ title: 'Faylni o‘chirish', message: `"${file.name}" telefondan o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (ok) deleteFile(file.id);
  };

  const kindOptions: { value: KindFilter; label: string }[] = [
    { value: 'all', label: `Hammasi ${items.length}` },
    { value: 'sevimli', label: '★ Sevimlilar' },
    ...(Object.keys(KIND_META) as KItem['kind'][]).map((k) => ({ value: k, label: KIND_META[k].label })),
  ];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: FLOATING_BUTTON_SPACE }]} keyboardShouldPersistTaps="handled">
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Sarlavha, matn, teg yoki papka..." placeholderTextColor={colors.textMuted} style={styles.searchInput} accessibilityLabel="Bilimlar bazasidan qidirish" />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tozalash">
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <SegmentedControl
          options={[
            { value: 'bilim', label: `Bilimlar (${items.length})` },
            { value: 'fayl', label: `Fayllar (${files.length})` },
          ]}
          value={tab}
          onChange={setTab}
          accessibilityLabel="Bo‘lim"
        />

        {tab === 'bilim' ? (
          <>
            <View style={styles.actions}>
              <Action icon="git-network-outline" tone="violet" label="Bilimlar xaritasi" onPress={() => router.push('/hujjatlar/graf')} />
              <Action icon="sparkles-outline" tone="blue" label="Bazadan so‘rash" onPress={() => router.push('/hujjatlar/savol')} />
              <Action icon="copy-outline" tone={duplicates ? 'amber' : 'textMuted'} label={duplicates ? `Takroriy: ${duplicates}` : 'Takroriy yo‘q'} onPress={() => router.push('/hujjatlar/takroriy')} />
            </View>

            <ChipRow options={kindOptions} value={kind} onChange={(v) => setKind(v)} label="Tur" />
            {tags.length ? <ChipRow options={tags.map((t) => ({ value: t.name, label: `#${t.name}` }))} value={tag} onChange={(v) => setTag(tag === v ? null : v)} label="Teg" /> : null}
            {folders.length ? <ChipRow options={folders.map((f) => ({ value: f.name, label: `📁 ${f.name}` }))} value={folder} onChange={(v) => setFolder(folder === v ? null : v)} label="Papka" /> : null}

            {visible.length === 0 ? (
              <EmptyState
                icon="bulb-outline"
                title={q || kind !== 'all' || tag || folder ? 'Hech narsa topilmadi' : 'Bilimlar bazasi bo‘sh'}
                text={q || kind !== 'all' || tag || folder ? 'Filtrni o‘zgartirib ko‘ring' : 'Konspekt, g‘oya, kitob yoki havola qo‘shing. [[Sarlavha]] yozib yozuvlarni bir-biriga bog‘lang'}
              />
            ) : (
              visible.map((i) => {
                const meta = KIND_META[i.kind];
                return (
                  <View key={i.key} style={styles.card}>
                    <Pressable onPress={() => open(i)} style={styles.cardMain} accessibilityRole="button" accessibilityLabel={`${meta.label}: ${i.title}`}>
                      <View style={[styles.kindIcon, { backgroundColor: colors[meta.tone] + '1F' }]}>
                        <Ionicons name={meta.icon} size={20} color={colors[meta.tone]} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.title} numberOfLines={1}>
                          {i.title}
                        </Text>
                        {i.text ? (
                          <Text style={styles.preview} numberOfLines={2}>
                            {i.text.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1')}
                          </Text>
                        ) : null}
                        <Text style={styles.meta} numberOfLines={1}>
                          {[i.subject, i.folder ? `📁 ${i.folder}` : '', i.tags.map((t) => `#${t}`).join(' '), formatShortDate(toISODate(new Date(i.updatedAt)))].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                    </Pressable>
                    {i.type === 'note' ? (
                      <Pressable onPress={() => toggleFavorite(i.id)} style={styles.star} accessibilityRole="button" accessibilityLabel={i.favorite ? `${i.title}: sevimlilardan olish` : `${i.title}: sevimlilarga qo‘shish`}>
                        <Ionicons name={i.favorite ? 'star' : 'star-outline'} size={20} color={i.favorite ? colors.amber : colors.textMuted} />
                      </Pressable>
                    ) : null}
                  </View>
                );
              })
            )}
          </>
        ) : (
          <>
            {!filesSupported ? (
              <View style={styles.notice}>
                <Ionicons name="phone-portrait-outline" size={16} color={colors.amber} />
                <Text style={styles.noticeText}>Fayllar faqat telefondagi ilovada ishlaydi.</Text>
              </View>
            ) : null}
            {visibleFiles.length === 0 ? (
              <EmptyState icon="folder-open-outline" title={q ? 'Hech narsa topilmadi' : 'Fayl yo‘q'} text={q ? undefined : 'PDF, rasm, Word yoki taqdimot fayllarini saqlab qo‘ying'} />
            ) : (
              visibleFiles.map((file) => (
                <View key={file.id} style={styles.card}>
                  <Pressable onPress={() => handleOpenFile(file)} style={styles.cardMain} accessibilityRole="button" accessibilityLabel={`${file.name} faylini ochish`}>
                    <View style={[styles.kindIcon, { backgroundColor: colors.amber + '26' }]}>
                      <Ionicons name={fileIcon(file.name)} size={22} color={colors.amber} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title} numberOfLines={1}>
                        {file.name}
                      </Text>
                      <Text style={styles.meta}>
                        {formatFileSize(file.size)} · {formatShortDate(toISODate(new Date(file.addedAt)))}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable onPress={() => handleDeleteFile(file)} style={styles.star} accessibilityRole="button" accessibilityLabel={`${file.name} faylini o‘chirish`}>
                    <Ionicons name="trash-outline" size={20} color={colors.red} />
                  </Pressable>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {tab === 'bilim' ? (
        <FloatingButton title="Yangi yozuv" icon="create-outline" onPress={() => router.push({ pathname: '/hujjatlar/konspekt', params: kind !== 'all' && kind !== 'sevimli' && kind !== 'hujjat' ? { tur: kind } : {} })} />
      ) : (
        <FloatingButton title={busy ? 'Saqlanmoqda...' : 'Fayl qo‘shish'} icon="attach" onPress={handleAddFiles} />
      )}
    </View>
  );
}

function Action({ icon, tone, label, onPress }: { icon: IconName; tone: Tone; label: string; onPress: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={colors[tone]} />
      <Text style={styles.actionText} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

function ChipRow<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void; label: string }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityLabel={label}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable hitSlop={touchSlop(34)} key={o.value} onPress={() => onChange(o.value)} style={[styles.chip, selected && { backgroundColor: colors.blue, borderColor: colors.blue }]} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${label}: ${o.label}`}>
            <Text style={[styles.chipText, selected && { color: colors.onAccent }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, gap: spacing.sm },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 12 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  action: { flex: 1, minHeight: 64, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 4, padding: spacing.sm },
  actionText: { ...typography.caption, color: colors.text, textAlign: 'center' },
  chips: { gap: spacing.sm, paddingVertical: 2 },
  chip: { paddingHorizontal: 12, minHeight: 34, justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  kindIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.headline, color: colors.text },
  preview: { ...typography.subhead, color: colors.textMuted, lineHeight: 20, marginTop: 2 },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  star: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: spacing.xs },
  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.amber + '1A', borderRadius: radius.md, padding: spacing.md },
  noticeText: { ...typography.footnote, color: colors.amber, flex: 1 },
}));
