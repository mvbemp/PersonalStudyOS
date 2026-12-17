// KURSLAR (Hero) — joriy semestr fanlari: kod, kredit/ECTS, o'qituvchilar, soatlar. Bosilsa — fan sahifasi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Card, Notice, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { useHeroStore } from '@/features/hero/store';
import { syncHero } from '@/features/hero/sync';
import { showError } from '@/lib/dialog';
import { spacing, useColors } from '@/theme';

export default function CoursesScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const connected = useHeroStore((s) => s.connected);
  const courses = useHeroStore((s) => s.courses);
  const gradebook = useHeroStore((s) => s.gradebook);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    setBusy(true);
    try {
      await syncHero();
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Yangilab bo‘lmadi', 'Hero');
    } finally {
      setBusy(false);
    }
  };

  if (!connected) {
    return (
      <View style={[b.container, { justifyContent: 'center' }]}>
        <EmptyState icon="school-outline" title="Hero’ga ulanmagan" text="Kurslar va materiallar universitet tizimidan keladi" actionLabel="Ulanish" onAction={() => router.replace('/universitet/hero')} />
      </View>
    );
  }

  const totalCredits = courses.reduce((n, c) => n + c.credits, 0);
  return (
    <ScrollView style={b.container} contentContainerStyle={b.content}>
      <Notice icon="library-outline" tone="blue">
        Fanni oching — haftalar bo‘yicha mavzular, fayllar, havolalar va adabiyotlar. Materialni AI O‘quv markaziga qo‘shib, konspekt, test va kartochkalar tayyorlang.
      </Notice>
      {courses.length > 0 && <Text style={b.muted}>{courses.length} ta fan · {totalCredits} kredit</Text>}

      {courses.length === 0 ? (
        <Card>
          <Text style={b.text}>Hali kurslar yuklanmagan.</Text>
          <Button title="Hero’dan yangilash" icon="refresh" onPress={refresh} loading={busy} />
        </Card>
      ) : (
        courses.map((c) => {
          const g = gradebook?.subjects.find((x) => x.subject.trim().toLowerCase() === c.name.trim().toLowerCase());
          return (
            <Card key={c.id} onPress={() => router.push({ pathname: '/universitet/kurs', params: { id: c.id } })} label={`${c.name}. ${c.credits} kredit`}>
              <View style={b.between}>
                <Text style={[b.title, b.flex]} numberOfLines={2}>
                  {c.name}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
              <Text style={b.muted}>
                {[c.code, c.credits ? `${c.credits} kredit` : '', c.ects ? `${c.ects} ECTS` : '', c.control].filter(Boolean).join(' · ')}
              </Text>
              {c.teachers.length > 0 && <Text style={b.muted} numberOfLines={2}>👤 {c.teachers.join(', ')}</Text>}
              <View style={[b.row, { gap: spacing.md }]}>
                {c.lectures > 0 && <Text style={b.muted}>Ma’ruza: {c.lectures}</Text>}
                {c.practices > 0 && <Text style={b.muted}>Amaliyot: {c.practices}</Text>}
                {c.labs > 0 && <Text style={b.muted}>Lab: {c.labs}</Text>}
              </View>
              {g && (
                <Text style={[b.muted, { color: g.admitted === false ? colors.red : colors.blue }]}>
                  {g.rd !== null ? `RD: ${g.rd}` : g.current.length ? `Joriy: ${g.current.join(', ')}` : 'Baho yo‘q'} · qoldirilgan: {g.absences}/{g.lessons}
                </Text>
              )}
            </Card>
          );
        })
      )}
      {busy && <ActivityIndicator color={colors.blue} />}
      {courses.length > 0 && <Button title="Yangilash" icon="refresh" variant="secondary" onPress={refresh} disabled={busy} />}
    </ScrollView>
  );
}
