// UMUMIY QIDIRUV EKRANI — darslar, vazifalar, moliya, konspektlar va fayllar bo'ylab.

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import type { IconName } from '@/constants/modules';
import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { searchAll, type SearchKind, type SearchResult } from '@/lib/search';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';

const GROUPS: Record<SearchKind, { title: string; icon: IconName; tone: Tone }> = {
  dars: { title: 'Darslar', icon: 'calendar-outline', tone: 'cyan' },
  vazifa: { title: 'Vazifalar va imtihonlar', icon: 'checkbox-outline', tone: 'blue' },
  moliya: { title: 'Moliya', icon: 'wallet-outline', tone: 'green' },
  konspekt: { title: 'Konspektlar', icon: 'document-text-outline', tone: 'amber' },
  fayl: { title: 'Fayllar', icon: 'attach-outline', tone: 'pink' },
};

function hrefFor(r: SearchResult): Href {
  switch (r.kind) {
    case 'dars':
      return { pathname: '/dars-jadvali/dars', params: { id: r.id } };
    case 'vazifa':
      return { pathname: '/mening-oqishim/vazifa', params: { id: r.id } };
    case 'moliya':
      return { pathname: '/moliya/amal', params: { id: r.id } };
    case 'konspekt':
      return { pathname: '/hujjatlar/konspekt', params: { id: r.id } };
    case 'fayl':
      return '/hujjatlar';
  }
}

export default function SearchScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);
  const transactions = useFinanceStore((s) => s.transactions);
  const notes = useDocumentsStore((s) => s.notes);
  const files = useDocumentsStore((s) => s.files);

  const results = useMemo(
    () => searchAll(query, { lessons, tasks, transactions, notes, files }),
    [query, lessons, tasks, transactions, notes, files],
  );
  const grouped = (Object.keys(GROUPS) as SearchKind[])
    .map((kind) => ({ kind, items: results.filter((r) => r.kind === kind) }))
    .filter((g) => g.items.length > 0);

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Dars, vazifa, xarajat, konspekt..."
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoFocus
          returnKeyType="search"
          accessibilityLabel="Qidiruv so‘rovi"
          clearButtonMode="never"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Tozalash" style={styles.clear}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {query.trim().length < 2 ? (
          <EmptyState icon="search-outline" title="Hamma joydan qidiring" text="Kamida 2 ta harf yozing: fan nomi, vazifa, xarajat izohi yoki konspekt matni" />
        ) : grouped.length === 0 ? (
          <EmptyState icon="sad-outline" tone="textMuted" title="Hech narsa topilmadi" text={`“${query.trim()}” bo‘yicha natija yo‘q`} />
        ) : (
          grouped.map((g) => (
            <ListSection key={g.kind} title={`${GROUPS[g.kind].title} · ${g.items.length}`}>
              {g.items.map((r, i) => (
                <ListRow
                  key={`${r.kind}-${r.id}`}
                  icon={GROUPS[r.kind].icon}
                  tone={GROUPS[r.kind].tone}
                  title={r.title}
                  subtitle={r.subtitle}
                  onPress={() => router.push(hrefFor(r))}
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
  clear: { minWidth: 32, alignItems: 'center' },
  content: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
}));
