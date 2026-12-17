// PROFIL — shaxsiy kartochka, barcha qo'shimcha bo'limlar va sozlamalarga kirish.

import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import { useActionLogStore } from '@/features/ai/actionLog';
import { useDocumentsStore } from '@/features/documents/store';
import { useHeroStore } from '@/features/hero/store';
import { formatShortDate } from '@/lib/dates';
import { useScheduleStore } from '@/features/schedule/store';
import { THEME_MODES, useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { makeStyles, numeric, radius, readableWidth, spacing, textSize, typography } from '@/theme';

export default function ProfileScreen() {
  const styles = useStyles();
  const router = useRouter();

  const name = useSettingsStore((s) => s.name.trim());
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const biometricLock = useSettingsStore((s) => s.biometricLock);
  const remindersOn = useSettingsStore((s) => s.reminders.enabled);

  const lessonCount = useScheduleStore((s) => s.lessons.length);
  const tasks = useStudyStore((s) => s.tasks);
  const notes = useDocumentsStore((s) => s.notes.length);
  const files = useDocumentsStore((s) => s.files.length);
  const aiActions = useActionLogStore((s) => s.entries.length);

  const active = useMemo(() => tasks.filter((t) => !t.done).length, [tasks]);
  // Hero'dan kelgan profil (ulangan bo'lsa): to'liq ism, rasm, guruh, kurs, fakultet
  const hero = useHeroStore((s) => (s.connected ? s.profile : null));
  const [avatarFailed, setAvatarFailed] = useState(false);
  const displayName = hero?.fullName || name;
  const initial = displayName ? displayName[0].toUpperCase() : '?';
  const caption = hero ? [hero.group && `${hero.group} guruh`, hero.course && `${hero.course}-kurs`, hero.department].filter(Boolean).join(' · ') : '';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Shaxsiy kartochka */}
      <View style={styles.hero} accessible accessibilityLabel={`${displayName || 'Ism kiritilmagan'}. ${caption ? caption + '. ' : ''}${lessonCount} ta dars, ${active} ta faol vazifa, ${notes} ta konspekt`}>
        <View style={styles.avatar}>
          {hero?.avatarUrl && !avatarFailed ? (
            <Image source={{ uri: hero.avatarUrl }} style={styles.avatarImage} contentFit="cover" onError={() => setAvatarFailed(true)} accessibilityIgnoresInvertColors />
          ) : (
            <Text style={styles.avatarText}>{initial}</Text>
          )}
        </View>
        <Text style={[styles.name, { textAlign: 'center' }]}>{displayName || 'Ismingizni kiriting'}</Text>
        <Text style={[styles.caption, { textAlign: 'center' }]}>{caption || 'Personal Study OS'}</Text>
        <View style={styles.stats}>
          <Stat value={lessonCount} label="dars" />
          <Stat value={active} label="faol vazifa" />
          <Stat value={notes} label="konspekt" />
        </View>
      </View>

      {hero ? (
        <ListSection title="Universitet ma’lumotlari (Hero)">
          {[
            { icon: 'id-card-outline', title: 'Talaba ID', value: hero.studentId },
            { icon: 'people-outline', title: 'Guruh', value: hero.group },
            { icon: 'school-outline', title: 'Kurs', value: hero.course && `${hero.course}-kurs` },
            { icon: 'business-outline', title: 'Fakultet / kafedra', value: hero.department },
            { icon: 'ribbon-outline', title: 'Mutaxassislik', value: hero.specialty },
            { icon: 'checkmark-circle-outline', title: 'Holat', value: hero.status },
            { icon: 'mail-outline', title: 'Email', value: hero.email },
            { icon: 'call-outline', title: 'Telefon', value: hero.phone },
            { icon: 'gift-outline', title: 'Tug‘ilgan sana', value: hero.birthDate && formatShortDate(hero.birthDate) },
          ]
            .filter((r) => r.value)
            .map((r, i, arr) => (
              <ListRow key={r.title} icon={r.icon as 'id-card-outline'} tone="blue" title={r.title} subtitle={String(r.value)} last={i === arr.length - 1} />
            ))}
        </ListSection>
      ) : null}

      <ListSection title="Bo‘limlar">
        <ListRow
          icon="sparkles-outline"
          tone="violet"
          title="AI O‘quv markazi"
          subtitle="PDF tahlil, testlar, kartochkalar, GPA"
          onPress={() => router.push('/oquv-markazi')}
        />
        <ListRow
          icon="document-text-outline"
          tone="amber"
          title="Bilimlar bazasi"
          subtitle="Konspekt, g‘oya, kitob, havola, fayllar"
          value={`${notes + files}`}
          onPress={() => router.push('/hujjatlar')}
        />
        <ListRow icon="sync-outline" tone="blue" title="Universitet tizimi (Hero)" subtitle="Darslar, imtihonlar, baholar va davomat o‘zi keladi" onPress={() => router.push('/universitet/hero')} />
        {hero ? <ListRow icon="library-outline" tone="violet" title="Kurslar va materiallar" subtitle="Fanlar, mavzular, fayllar — AI O‘quv markaziga" onPress={() => router.push('/universitet/kurslar')} /> : null}
        <ListRow icon="school-outline" tone="violet" title="University Hub" subtitle="Semestrlar, GPA, kreditlar, JN/ON/YN" onPress={() => router.push('/universitet')} />
        <ListRow icon="map-outline" tone="green" title="O‘quv yo‘l xaritasi" subtitle="Istalgan mavzu bo‘yicha shaxsiy reja" onPress={() => router.push('/yol-xaritasi')} />
        <ListRow icon="leaf-outline" tone="green" title="Life OS" subtitle="Kundalik, xaridlar, loyihalar, sanalar, sport, suv, uyqu" onPress={() => router.push('/hayot')} />
        <ListRow icon="sunny-outline" tone="amber" title="Kunlik hisobot" subtitle="Ertalabki va kechki AI hisobot" onPress={() => router.push('/kunlik-hisobot')} />
        <ListRow icon="flag-outline" tone="blue" title="Samaradorlik" subtitle="Maqsadlar, odatlar, Eisenhower, hafta tahlili" onPress={() => router.push('/samaradorlik')} />
        <ListRow icon="timer-outline" tone="red" title="Pomodoro" subtitle="Fokus taymeri" onPress={() => router.push('/pomodoro')} />
        <ListRow icon="stats-chart-outline" tone="green" title="O‘qish statistikasi" onPress={() => router.push('/statistika')} />
        <ListRow icon="search-outline" tone="blue" title="Umumiy qidiruv" subtitle="Barcha bo‘limlar, AI suhbatlari ham" onPress={() => router.push('/qidiruv')} />
        <ListRow
          icon="time-outline"
          tone="violet"
          title="AI amallari tarixi"
          value={aiActions ? `${aiActions}` : undefined}
          onPress={() => router.push('/ai-tarix')}
          last
        />
      </ListSection>

      <ListSection title="Ko‘rinish">
        <View style={styles.themePicker}>
          <SegmentedControl options={THEME_MODES} value={themeMode} onChange={setThemeMode} />
        </View>
        <ListRow icon="color-palette-outline" tone="violet" title="Shaxsiylashtirish" subtitle="Rang, shrift, Bosh sahifa, AI nomi va uslubi" onPress={() => router.push('/korinish')} last />
      </ListSection>

      <ListSection title="Sozlamalar">
        <ListRow icon="notifications-outline" tone="amber" title="Eslatmalar" value={remindersOn ? 'Yoqilgan' : 'O‘chiq'} onPress={() => router.push('/bildirishnomalar')} />
        <ListRow icon="person-outline" tone="cyan" title="Profil va AI kaliti" onPress={() => router.push('/sozlamalar')} />
        <ListRow icon="shield-checkmark-outline" tone="green" title="Maxfiylik markazi" subtitle="AI ruxsatlari va so‘rovlar jurnali" onPress={() => router.push('/maxfiylik')} />
        <ListRow
          icon="finger-print"
          tone="green"
          title="Xavfsizlik"
          value={biometricLock ? 'Yoqilgan' : 'O‘chiq'}
          onPress={() => router.push('/sozlamalar')}
        />
        <ListRow icon="cloud-outline" tone="pink" title="Zaxira nusxa" subtitle="Ma’lumotlarni saqlash va tiklash" onPress={() => router.push('/sozlamalar')} last />
      </ListSection>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, paddingBottom: spacing.xl },
  hero: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  avatarText: { color: colors.onAccent, fontSize: textSize.largeTitle, fontWeight: '800' },
  avatarImage: { width: 76, height: 76, borderRadius: radius.full },
  name: { ...typography.title2, color: colors.text },
  caption: { ...typography.footnote, color: colors.textMuted, marginTop: 2 },
  stats: { flexDirection: 'row', marginTop: spacing.lg, alignSelf: 'stretch' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { ...typography.title3, ...numeric, color: colors.text },
  statLabel: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  themePicker: { padding: spacing.md },
}));
