// RASMDAN JADVAL — haftalik jadval rasmini yuboring, AI o'qiydi va jadval O'ZI yangilanadi.
// Tasdiqlash so'ralmaydi (foydalanuvchi shuni xohlagan); o'rniga:
//   • almashtirishdan oldin avtomatik zaxira olinadi,
//   • natija darhol ko'rsatiladi va «Bekor qilish» eski jadvalni bir bosishda qaytaradi.

import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Switch, View } from 'react-native';
import { TextField } from '@/components/form/TextField';
import { Card, Notice, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { pickImages, type ChatImage } from '@/features/ai/imageService';
import { diffWeeks, MAX_SCHEDULE_IMAGES, readScheduleImages, targetWeek, type ParsedSchedule, type TargetWeek, type WeekDiff } from '@/features/schedule/photoImport';
import { useScheduleStore } from '@/features/schedule/store';
import { getLessonsForDay, WEEK_DAYS } from '@/features/schedule/utils';
import { saveAutoSnapshot } from '@/lib/backup';
import { showError, showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { getApiKey } from '@/lib/secureKey';
import { radius, spacing, useColors } from '@/theme';

type Done = { parsed: ParsedSchedule; week: TargetWeek; diff: WeekDiff; fullWeek: boolean };

export default function ScheduleFromPhotoScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const photo = useScheduleStore((s) => s.photo);
  const lessons = useScheduleStore((s) => s.lessons);
  const setPhoto = useScheduleStore((s) => s.setPhoto);
  const [group, setGroup] = useState(photo.group);
  const [images, setImages] = useState<ChatImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [fullWeek, setFullWeek] = useState(false); // rasmda butun hafta bor — boshqa kunlar tozalansin
  const [done, setDone] = useState<Done | null>(null);
  const abort = useRef<AbortController | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const week = targetWeek();
  // AI kaliti bormi? (Sozlamalardan qaytganda qayta tekshiriladi)
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      void getApiKey().then((k) => setHasKey(Boolean(k)));
    }, []),
  );

  const run = async (source: 'camera' | 'library') => {
    if (hasKey === false) return showError('Avval Profil → Sozlamalar’da bepul Gemini AI kalitini kiriting — rasmni AI o‘qiydi.', 'AI kaliti kerak');
    const picked = await pickImages(source, MAX_SCHEDULE_IMAGES);
    if (!picked.ok) return picked.error && showError(picked.error);
    const g = group.trim();
    if (g !== photo.group) setPhoto({ group: g });
    setImages(picked.images);
    setDone(null);
    setBusy(true);
    abort.current = new AbortController();
    const res = await readScheduleImages(picked.images, { group: g, signal: abort.current.signal });
    if (!res.ok) {
      setBusy(false);
      if (res.error !== 'Ruxsat berilmadi' && !abort.current.signal.aborted) showError(res.error, 'Jadval');
      return;
    }
    // Avtomatik almashtirish: avval zaxira, keyin yangi jadval
    const before = useScheduleStore.getState().lessons;
    await saveAutoSnapshot('Jadval rasmdan yangilanishidan oldin').catch(() => undefined);
    useScheduleStore.getState().replaceWeek(res.parsed.lessons, fullWeek ? undefined : res.parsed.days);
    setBusy(false);
    haptics.success();
    const touched = (l: { day: number }) => fullWeek || res.parsed.days.includes(l.day);
    setDone({ parsed: res.parsed, week: res.week, fullWeek, diff: diffWeeks(before.filter(touched), res.parsed.lessons) });
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 300); // natija pastda — ko'rinsin
  };

  const undo = () => {
    if (useScheduleStore.getState().undoReplace()) {
      setDone(null);
      showInfo('Qaytarildi', 'Eski jadval joyiga qo‘yildi.');
    }
  };

  return (
    <KeyboardAvoidingView style={b.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView ref={scroll} contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
        <Notice icon="camera-outline" tone="blue">
          Jadvalingiz rasmini yoki universitet ilovasidan skrinshotlarni yuboring — AI darslarni o‘qiydi va rasmda ko‘ringan kunlar o‘zi yangilanadi. Boshqa kunlar o‘zgarmaydi.
        </Notice>

        {hasKey === false && (
          <Card>
            <Text style={b.title}>AI kaliti kerak</Text>
            <Text style={b.muted}>Rasmni AI o‘qiydi. Buning uchun bir marta bepul Gemini kalitini kiriting (aistudio.google.com, 1 daqiqa).</Text>
            <Button title="Kalitni kiritish" icon="key-outline" onPress={() => router.push('/sozlamalar')} />
          </Card>
        )}

        <Card>
          <Text style={b.title}>Hafta: {week.label}</Text>
          <Text style={b.muted}>{week.isNext ? 'Kelasi hafta jadvali' : 'Joriy hafta jadvali'} · hozir {lessons.length} ta dars</Text>
        </Card>

        <TextField
          label="Guruhingiz"
          optional
          value={group}
          onChangeText={setGroup}
          onBlur={() => setPhoto({ group: group.trim() })}
          placeholder="Masalan, 211-21 yoki KI-22"
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Text style={[b.muted, { marginTop: -spacing.sm }]}>Rasmda bir nechta guruh bo‘lsa, AI faqat shu guruh darslarini oladi.</Text>

        <View style={b.wrap}>
          {Platform.OS !== 'web' && <Button title="Suratga olish" icon="camera-outline" onPress={() => run('camera')} disabled={busy} style={b.flex} />}
          <Button
            title={Platform.OS === 'web' ? 'Jadval rasmini tanlash' : 'Galereyadan'}
            icon="images-outline"
            variant={Platform.OS === 'web' ? 'primary' : 'secondary'}
            onPress={() => run('library')}
            disabled={busy}
            style={b.flex}
          />
        </View>
        <Text style={b.muted}>Bir nechta rasm tanlash mumkin (ko‘pi bilan {MAX_SCHEDULE_IMAGES} ta) — masalan, jadvalning ikki sahifasi.</Text>

        {images.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            {images.map((img, i) => (
              <Image
                key={img.uri.slice(-40) + i}
                source={{ uri: img.uri }}
                style={{ width: images.length === 1 ? 320 : 160, height: 200, borderRadius: radius.md, backgroundColor: colors.surface }}
                contentFit="contain"
                accessibilityLabel={`Jadval rasmi ${i + 1}`}
              />
            ))}
          </ScrollView>
        )}

        {busy && (
          <Card>
            <View style={b.row}>
              <ActivityIndicator color={colors.violet} />
              <Text style={[b.text, b.flex]}>AI jadvalni o‘qiyapti… Bu 10–30 soniya olishi mumkin.</Text>
            </View>
            <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
          </Card>
        )}


        <Card>
          <View style={b.between}>
            <View style={b.flex}>
              <Text style={b.text}>Rasmda butun hafta bor</Text>
              <Text style={b.muted}>Yoqilsa, rasmda yo‘q kunlardagi darslar o‘chiriladi. Skrinshotlar uchun o‘chiq qoldiring.</Text>
            </View>
            <Switch value={fullWeek} onValueChange={setFullWeek} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Rasmda butun hafta bor" />
          </View>
        </Card>

        <Card>
          <View style={b.between}>
            <View style={b.flex}>
              <Text style={b.text}>Yakshanba eslatmasi</Text>
              <Text style={b.muted}>Har yakshanba 18:00 da «yangi hafta jadvalini yuboring» deb eslatadi{Platform.OS === 'web' ? ' (bosh sahifada)' : ''}.</Text>
            </View>
            <Switch
              value={photo.sundayReminder}
              onValueChange={(v) => setPhoto({ sundayReminder: v })}
              trackColor={{ true: colors.blue, false: colors.border }}
              accessibilityLabel="Yakshanba eslatmasi"
            />
          </View>
        </Card>

        {done && <Result done={done} onUndo={undo} onOpen={() => router.replace('/reja?view=jadval')} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Result({ done, onUndo, onOpen }: { done: Done; onUndo: () => void; onOpen: () => void }) {
  const b = useBlockStyles();
  const colors = useColors();
  const { parsed, diff } = done;
  const days = WEEK_DAYS.map((d) => ({ ...d, items: getLessonsForDay(parsed.lessons.map((l, i) => ({ ...l, id: String(i) })), d.day) })).filter((d) => d.items.length);
  return (
    <Card>
      <Text style={[b.title, { color: colors.green }]}>✓ Jadval yangilandi</Text>
      <Text style={b.muted}>
        {parsed.lessons.length} ta dars, {days.length} kun · yangi: {diff.added}, olib tashlandi: {diff.removed}, o‘zgarmadi: {diff.same}
      </Text>
      <Text style={b.muted}>
        {done.fullWeek ? 'Butun hafta almashtirildi.' : `Yangilangan kunlar: ${days.map((d) => d.full).join(', ')}. Qolgan kunlar o‘zgarmadi.`}
      </Text>
      {parsed.warnings.map((w) => (
        <Notice key={w} icon="warning-outline" tone="amber">
          {w}
        </Notice>
      ))}
      {days.map((d) => (
        <View key={d.day} style={{ gap: 2, marginTop: spacing.xs }}>
          <Text style={[b.text, { fontWeight: '700' }]}>{d.full}</Text>
          {d.items.map((l) => (
            <Text key={l.id} style={b.muted}>
              {l.start}–{l.end}  {l.subject}
              {l.room ? ` · ${l.room}` : ''}
              {l.type !== 'Ma’ruza' ? ` · ${l.type}` : ''}
            </Text>
          ))}
        </View>
      ))}
      <View style={[b.wrap, { marginTop: spacing.sm }]}>
        <Button title="Jadvalni ko‘rish" icon="calendar-outline" onPress={onOpen} style={b.flex} />
        <Button title="Bekor qilish" icon="arrow-undo-outline" variant="secondary" onPress={onUndo} style={b.flex} />
      </View>
    </Card>
  );
}
