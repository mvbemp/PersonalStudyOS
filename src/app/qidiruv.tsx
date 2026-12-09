// UMUMIY QIDIRUV EKRANI — ilovaning barcha bo'limlari bo'ylab (qidiruv 2.0).
// Bo'lim va sana bo'yicha filtr, qidiruv tarixi; natijani bosganda aynan o'sha yozuv ochiladi.
// "o‘/o'/o", kirill/lotin va x/h farqlari hisobga olinmaydi (lib/textNormalize.ts).

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/constants/modules';
import { useChatStore } from '@/features/ai/store';
import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { usePlannerStore } from '@/features/planner/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { useCardsStore, useQuizStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { buildSearchIndex, pushHistory, querySearch, SEARCH_KINDS, type DateRange, type SearchKind, type SearchResult } from '@/lib/search';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';

export const SEARCH_GROUPS: Record<SearchKind, { title: string; short: string; icon: IconName; tone: Tone }> = {
  dars: { title: 'Darslar', short: 'Darslar', icon: 'calendar-outline', tone: 'cyan' },
  vazifa: { title: 'Vazifalar va imtihonlar', short: 'Vazifalar', icon: 'checkbox-outline', tone: 'blue' },
  reja: { title: 'Kalendar rejalari', short: 'Rejalar', icon: 'time-outline', tone: 'violet' },
  konspekt: { title: 'Bilimlar bazasi (yozuvlar)', short: 'Yozuvlar', icon: 'document-text-outline', tone: 'amber' },
  hujjat: { title: 'O‘quv markazi hujjatlari', short: 'Hujjatlar', icon: 'library-outline', tone: 'violet' },
  fayl: { title: 'Fayllar', short: 'Fayllar', icon: 'attach-outline', tone: 'pink' },
  test: { title: 'Testlar', short: 'Testlar', icon: 'help-circle-outline', tone: 'blue' },
  kartochka: { title: 'Kartochkalar', short: 'Kartochkalar', icon: 'albums-outline', tone: 'lime' },
  suhbat: { title: 'AI suhbatlari', short: 'AI suhbatlar', icon: 'chatbubbles-outline', tone: 'violet' },
  moliya: { title: 'Moliya', short: 'Moliya', icon: 'wallet-outline', tone: 'green' },
  maqsad: { title: 'Jamg‘arma maqsadlari', short: 'Maqsadlar', icon: 'flag-outline', tone: 'green' },
  qarz: { title: 'Qarzlar', short: 'Qarzlar', icon: 'swap-horizontal-outline', tone: 'amber' },
};

const RANGES: { value: DateRange; label: string }[] = [
  { value: 'all', label: 'Hammasi' },
  { value: 'week', label: '7 kun' },
  { value: 'month', label: '30 kun' },
  { value: 'year', label: 'Yil' },
];

export default function SearchScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<SearchKind | 'all'>('all');
  const [range, setRange] = useState<DateRange>('all');
  const deferred = useDeferredValue(query); // tez yozilganda ekran qotmasin

  const { lessons } = useScheduleStore(useShallow((s) => ({ lessons: s.lessons })));
  const tasks = useStudyStore((s) => s.tasks);
  const { transactions, goals, debts } = useFinanceStore(useShallow((s) => ({ transactions: s.transactions, goals: s.goals, debts: s.debts })));
  const { notes, files } = useDocumentsStore(useShallow((s) => ({ notes: s.notes, files: s.files })));
  const events = usePlannerStore((s) => s.events);
  const studyDocs = useStudyDocsStore((s) => s.docs);
  const quizzes = useQuizStore((s) => s.quizzes);
  const decks = useCardsStore((s) => s.decks);
  const chats = useChatStore((s) => s.conversations);
  const { history, setHistory } = useSettingsStore(useShallow((s) => ({ history: s.searchHistory, setHistory: s.setSearchHistory })));

  // Indeks faqat ma'lumot o'zgarganda quriladi; har harfda — faqat filtr
  const index = useMemo(
    () => buildSearchIndex({ lessons, tasks, transactions, notes, files, events, studyDocs, quizzes, decks, chats, goals, debts }),
    [lessons, tasks, transactions, notes, files, events, studyDocs, quizzes, decks, chats, goals, debts],
  );
  const results = useMemo(() => querySearch(index, deferred, { kinds: kind === 'all' ? undefined : [kind], range }), [index, deferred, kind, range]);
  const grouped = SEARCH_KINDS.map((k) => ({ kind: k, items: results.filter((r) => r.kind === k) })).filter((g) => g.items.length > 0);

  const open = (r: SearchResult) => {
    setHistory(pushHistory(history, query));
    router.push(r.href);
  };

  const typed = query.trim().length >= 2;

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Dars, vazifa, konspekt, suhbat..."
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoFocus
          returnKeyType="search"
          onSubmitEditing={() => setHistory(pushHistory(history, query))}
          accessibilityLabel="Qidiruv so‘rovi"
          clearButtonMode="never"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Tozalash" style={styles.clear}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled" style={styles.chipsBar}>
        {(['all', ...SEARCH_KINDS] as const).map((k) => {
          const selected = k === kind;
          return (
            <Pressable
              key={k}
              onPress={() => setKind(k)}
              style={[styles.chip, selected && { backgroundColor: colors.blue, borderColor: colors.blue }]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={k === 'all' ? 'Barcha bo‘limlar' : SEARCH_GROUPS[k].title}
            >
              <Text style={[styles.chipText, selected && { color: colors.onAccent }]}>{k === 'all' ? 'Hammasi' : SEARCH_GROUPS[k].short}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.range}>
        <SegmentedControl options={RANGES} value={range} onChange={setRange} accessibilityLabel="Sana bo‘yicha filtr" />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!typed ? (
          history.length > 0 ? (
            <ListSection title="Oxirgi qidiruvlar">
              {history.map((h, i) => (
                <View key={h} style={[styles.historyRow, i < history.length - 1 && styles.historyDivider]}>
                  <Pressable onPress={() => setQuery(h)} style={styles.historyMain} accessibilityRole="button" accessibilityLabel={`Qayta qidirish: ${h}`}>
                    <Ionicons name="time-outline" size={18} color={colors.textMuted} />
                    <Text style={styles.historyText} numberOfLines={1}>
                      {h}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => setHistory(history.filter((x) => x !== h))} hitSlop={10} accessibilityRole="button" accessibilityLabel={`«${h}» ni tarixdan o‘chirish`} style={styles.historyRemove}>
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
            </ListSection>
          ) : (
            <EmptyState
              icon="search-outline"
              title="Hamma joydan qidiring"
              text="Kamida 2 ta harf yozing. Darslar, vazifalar, konspektlar, O‘quv markazi, AI suhbatlari va moliya bo‘ylab qidiriladi"
            />
          )
        ) : grouped.length === 0 ? (
          <EmptyState
            icon="sad-outline"
            tone="textMuted"
            title="Hech narsa topilmadi"
            text={`“${query.trim()}” bo‘yicha natija yo‘q${kind !== 'all' || range !== 'all' ? '. Filtrlarni olib tashlab ko‘ring' : ''}`}
          />
        ) : (
          grouped.map((g) => (
            <ListSection key={g.kind} title={`${SEARCH_GROUPS[g.kind].title} · ${g.items.length}`}>
              {g.items.map((r, i) => (
                <ListRow
                  key={`${r.kind}-${r.id}`}
                  icon={SEARCH_GROUPS[r.kind].icon}
                  tone={SEARCH_GROUPS[r.kind].tone}
                  title={r.title}
                  subtitle={r.subtitle}
                  onPress={() => open(r)}
                  last={i === g.items.length - 1}
                />
              ))}
            </ListSection>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: MIN_TOUCH + 4,
  },
  input: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 10 },
  clear: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  chipsBar: { flexGrow: 0 },
  chips: { paddingHorizontal: spacing.md, gap: spacing.sm, paddingBottom: spacing.sm },
  chip: {
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  range: { paddingHorizontal: spacing.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH + 4 },
  historyDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  historyMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, minHeight: MIN_TOUCH + 4 },
  historyText: { ...typography.body, color: colors.text, flex: 1 },
  historyRemove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
}));
