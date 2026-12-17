// FAN SAHIFASI (Hero) — tavsif, fan hujjatlari, haftalar bo'yicha darslar va ularning materiallari.
// Har material: «Ochish» va «AI O'quv markaziga» (konspekt, test, kartochkalar).

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { HeroCourseDetail, HeroCourseLesson, HeroFile } from '@/features/hero/map';
import { addHeroFileToStudyCenter, addLessonToStudyCenter, openHeroFile } from '@/features/hero/materials';
import { useHeroStore } from '@/features/hero/store';
import { loadCourseDetail } from '@/features/hero/sync';
import { showError } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { openExternal } from '@/lib/telegram';
import { radius, spacing, useColors } from '@/theme';

export default function CourseScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = useHeroStore((s) => s.courses.find((c) => c.id === id));
  const cached = useHeroStore((s) => (id ? s.courseDetails[id]?.detail : undefined));
  const [detail, setDetail] = useState<HeroCourseDetail | null>(cached ?? null);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null); // qaysi material ustida ish ketyapti

  useEffect(() => {
    if (course) navigation.setOptions({ title: course.name });
  }, [course, navigation]);

  const load = async (force = false) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      setDetail(await loadCourseDetail(id, force));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Yuklab bo‘lmadi');
    } finally {
      setLoading(false);
    }
  };
  // Birinchi yuklash: state faqat javob kelganda o'zgaradi (effekt ichida darhol setState yo'q)
  useEffect(() => {
    if (!id) return;
    let alive = true;
    loadCourseDetail(id)
      .then((d) => alive && setDetail(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Yuklab bo‘lmadi'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  const weeks = useMemo(() => {
    const m = new Map<number, HeroCourseLesson[]>();
    for (const l of detail?.lessons ?? []) m.set(l.week, [...(m.get(l.week) ?? []), l]);
    return [...m.entries()].sort((a, c) => a[0] - c[0]);
  }, [detail]);

  const run = async (key: string, fn: () => Promise<string | void>) => {
    setBusy(key);
    try {
      const docId = await fn();
      haptics.success();
      if (docId) router.push({ pathname: '/oquv-markazi/hujjat', params: { id: docId } });
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Bajarib bo‘lmadi');
    } finally {
      setBusy(null);
    }
  };
  const subject = course?.name ?? '';

  const FileRow = ({ f }: { f: HeroFile }) => (
    <View style={{ gap: 6, paddingVertical: 6 }}>
      <View style={b.row}>
        <Ionicons name={f.ext === 'pdf' ? 'document-text-outline' : /png|jpe?g/.test(f.ext) ? 'image-outline' : /pptx?/.test(f.ext) ? 'easel-outline' : 'document-outline'} size={18} color={colors.blue} />
        <Text style={[b.text, b.flex]} numberOfLines={2}>
          {f.name}
          {f.size ? <Text style={b.muted}> · {f.size}</Text> : null}
        </Text>
        {busy === f.id && <ActivityIndicator color={colors.blue} />}
      </View>
      <View style={b.wrap}>
        <Pressable onPress={() => run(f.id, () => openHeroFile(f))} disabled={!!busy} style={chip(colors.blue)} accessibilityRole="button" accessibilityLabel={`${f.name}: ochish`}>
          <Text style={[b.muted, { color: colors.blue, fontWeight: '600' }]}>Ochish</Text>
        </Pressable>
        <Pressable onPress={() => run(f.id, () => addHeroFileToStudyCenter(f, subject))} disabled={!!busy} style={chip(colors.violet)} accessibilityRole="button" accessibilityLabel={`${f.name}: AI O‘quv markaziga qo‘shish`}>
          <Text style={[b.muted, { color: colors.violet, fontWeight: '600' }]}>✨ AI O‘quv markaziga</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <ScrollView style={b.container} contentContainerStyle={b.content}>
      {course && (
        <Card>
          <Text style={b.title}>{course.name}</Text>
          <Text style={b.muted}>{[course.code, course.credits ? `${course.credits} kredit` : '', course.ects ? `${course.ects} ECTS` : '', course.control].filter(Boolean).join(' · ')}</Text>
          {course.teachers.length > 0 && <Text style={b.muted}>👤 {course.teachers.join(', ')}</Text>}
        </Card>
      )}

      {loading && !detail && (
        <Card>
          <View style={b.row}>
            <ActivityIndicator color={colors.blue} />
            <Text style={b.text}>Fan materiallari yuklanmoqda…</Text>
          </View>
        </Card>
      )}
      {error && (
        <Notice icon="warning-outline" tone="amber">
          {error}
        </Notice>
      )}

      {detail && (
        <>
          {detail.description ? (
            <Card>
              <Text style={b.title}>Fan haqida</Text>
              <Text style={b.text}>{detail.description.slice(0, 1500)}</Text>
            </Card>
          ) : null}

          {detail.documents.length > 0 && (
            <Card>
              <Text style={b.title}>📚 Fan hujjatlari (sillabus, УМКД)</Text>
              {detail.documents.map((f) => (
                <FileRow key={f.id} f={f} />
              ))}
            </Card>
          )}

          <SectionTitle>Mavzular · {detail.lessons.length} ta dars</SectionTitle>
          {detail.lessons.length === 0 && <Text style={b.muted}>Hero’da bu fan uchun mavzular hali joylanmagan.</Text>}
          {weeks.map(([week, list]) => (
            <View key={week} style={{ gap: spacing.sm }}>
              {week > 0 && <Text style={[b.muted, { fontWeight: '700' }]}>{week}-hafta</Text>}
              {list.map((l) => {
                const isOpen = open === l.id;
                const count = l.files.length + l.links.length + l.videos.length;
                return (
                  <Card key={l.id}>
                    <Pressable onPress={() => setOpen(isOpen ? null : l.id)} style={b.between} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
                      <View style={b.flex}>
                        <Text style={[b.text, { fontWeight: '600' }]}>{l.name}</Text>
                        <Text style={b.muted}>{[l.type, count ? `${count} ta material` : '', l.books.length ? `${l.books.length} ta adabiyot` : ''].filter(Boolean).join(' · ')}</Text>
                      </View>
                      <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
                    </Pressable>
                    {isOpen && (
                      <View style={{ gap: spacing.sm }}>
                        {l.description ? <Text style={b.text}>{l.description.slice(0, 2000)}</Text> : null}
                        {l.files.map((f) => (
                          <FileRow key={f.id} f={f} />
                        ))}
                        {l.videos.map((v) => (
                          <Pressable key={v.id} onPress={() => run(v.id, () => openHeroFile(v))} style={b.row} accessibilityRole="button">
                            <Ionicons name="play-circle-outline" size={18} color={colors.red} />
                            <Text style={[b.text, b.flex, { color: colors.blue }]}>{v.name}</Text>
                          </Pressable>
                        ))}
                        {l.links.map((k) => (
                          <Pressable key={k.url} onPress={() => openExternal(k.url)} style={b.row} accessibilityRole="link">
                            <Ionicons name="link-outline" size={18} color={colors.blue} />
                            <Text style={[b.text, b.flex, { color: colors.blue }]} numberOfLines={2}>
                              {k.name}
                            </Text>
                          </Pressable>
                        ))}
                        {l.books.length > 0 && <Text style={b.muted}>📖 {l.books.join('; ')}</Text>}
                        <Button title={busy === l.id ? 'Qo‘shilmoqda…' : 'Mavzuni AI O‘quv markaziga'} icon="sparkles-outline" variant="secondary" onPress={() => run(l.id, () => addLessonToStudyCenter(l, subject))} disabled={!!busy} />
                      </View>
                    )}
                  </Card>
                );
              })}
            </View>
          ))}
          <Button title="Qayta yuklash" icon="refresh" variant="secondary" onPress={() => load(true)} loading={loading} />
        </>
      )}
    </ScrollView>
  );
}

const chip = (c: string) => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: c + '55', backgroundColor: c + '12', minHeight: 36, justifyContent: 'center' as const });
