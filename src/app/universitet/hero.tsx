// HERO STUDY SPACE — universitet tizimiga ulanish: darslar, imtihonlar va uy vazifalari o'zi keladi.
// Login/parol himoyalangan omborda saqlanadi va qayta kirishda o'zi to'ldiriladi.

import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { TextField } from '@/components/form/TextField';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { analyzeStudy, type Insight } from '@/features/hero/analysis';
import { HeroError } from '@/features/hero/api';
import { forgetAll, loadCredentials } from '@/features/hero/credentials';
import { useHeroStore } from '@/features/hero/store';
import { connectHero, heroUniversity, syncHero } from '@/features/hero/sync';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, todayISO, toISODate } from '@/lib/dates';
import { showError, showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { spacing, useColors } from '@/theme';

export default function HeroScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const hero = useHeroStore();
  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showDiag, setShowDiag] = useState(false);
  const uni = heroUniversity();

  // Saqlangan login/parol — formaga o'zi to'ldiriladi
  useEffect(() => {
    void loadCredentials().then((c) => {
      if (c) {
        setLogin(c.login);
        setPassword(c.password);
      }
    });
  }, []);

  const analysis = useMemo(() => analyzeStudy(tasks, lessons, todayISO(), hero.gradebook), [tasks, lessons, hero.gradebook]);

  const connect = async () => {
    if (!login.trim() || !password) return showError('Login va parolni kiriting.');
    setBusy(true);
    try {
      const r = await connectHero(login, password);
      haptics.success();
      showInfo('Ulandi ✅', summary(r));
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Ulanib bo‘lmadi', 'Hero');
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    setBusy(true);
    try {
      const r = await syncHero();
      haptics.success();
      if (r.errors.length) showInfo('Qisman yangilandi', `${summary(r)}\n\n${r.errors.join('\n')}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Yangilab bo‘lmadi';
      useHeroStore.getState().set({ lastError: msg });
      showError(e instanceof HeroError && e.auth ? `${msg}. Parol o‘zgargan bo‘lsa, qayta ulaning.` : msg, 'Hero');
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    const ok = await confirmAction({ title: 'Hero’dan uzish', message: 'Avtomatik yangilanish to‘xtaydi va saqlangan login/parol o‘chiriladi. Jadval va vazifalaringiz qoladi.', confirmText: 'Uzish' });
    if (!ok) return;
    await forgetAll();
    hero.set({ connected: false, lastSync: null, lastError: null, diagnostics: null, profile: null, gradebook: null, courses: [], courseDetails: {} });
    setPassword('');
  };

  return (
    <KeyboardAvoidingView style={b.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
        <Notice icon="school-outline" tone="blue">
          {uni.name} — HeRo Study Space. Ulangandan keyin darslar, imtihon/nazoratlar va uy vazifalari o‘zi keladi va har safar yangilanadi.
        </Notice>

        {!hero.connected ? (
          <Card>
            <Text style={b.title}>Hero’ga kirish</Text>
            <Text style={b.muted}>{uni.web.replace('https://', '')} dagi login va parolingiz.</Text>
            <TextField label="Login (email yoki ID)" value={login} onChangeText={setLogin} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" placeholder="talaba@kokanduni.uz" />
            <View>
              <TextField label="Parol" value={password} onChangeText={setPassword} secureTextEntry={!showPass} autoCapitalize="none" autoCorrect={false} autoComplete="password" textContentType="password" onSubmitEditing={connect} />
              <Pressable onPress={() => setShowPass((v) => !v)} style={{ position: 'absolute', right: 12, top: 38, padding: 6 }} accessibilityRole="button" accessibilityLabel={showPass ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            <Button title="Ulanish" icon="log-in-outline" onPress={connect} loading={busy} />
            <Text style={b.muted}>🔒 Parol faqat shu qurilmaning himoyalangan xotirasida saqlanadi va faqat Hero serveriga yuboriladi. Keyingi safar o‘zi to‘ldiriladi.</Text>
          </Card>
        ) : (
          <Card>
            <View style={b.between}>
              <View style={b.flex}>
                <Text style={b.title}>✅ Ulangan: {hero.profile?.fullName || hero.login}</Text>
                {hero.profile && (hero.profile.group || hero.profile.course) ? (
                  <Text style={b.muted}>{[hero.profile.group && `${hero.profile.group} guruh`, hero.profile.course && `${hero.profile.course}-kurs`, hero.profile.department].filter(Boolean).join(' · ')}</Text>
                ) : null}
                <Text style={b.muted}>
                  {hero.lastSync ? `Oxirgi yangilanish: ${syncTime(hero.lastSync.at)} · hafta ${formatShortDate(hero.lastSync.week)}` : 'Hali yangilanmagan'}
                </Text>
              </View>
              {busy && <ActivityIndicator color={colors.blue} />}
            </View>
            {hero.lastSync && (
              <Text style={b.text}>
                📅 {count(hero.lastSync.lessons, 'dars')} · 🎓 {count(hero.lastSync.exams, 'imtihon/nazorat')} · 📝 {count(hero.lastSync.homework, 'uy vazifasi')}
                {hero.lastSync.grades != null ? ` · ⭐ ${hero.lastSync.grades} ta baho · ✅ ${hero.lastSync.attendance ?? 0} ta davomat` : ''}
                {hero.lastSync.courses != null ? ` · 📚 ${hero.lastSync.courses} ta fan` : ''}
              </Text>
            )}
            {hero.lastError && (
              <Notice icon="warning-outline" tone="amber">
                {hero.lastError}
              </Notice>
            )}
            <View style={b.wrap}>
              <Button title="Hozir yangilash" icon="refresh" onPress={refresh} disabled={busy} style={b.flex} />
              <Button title="Jadval" icon="calendar-outline" variant="secondary" onPress={() => router.push('/reja?view=jadval')} style={b.flex} />
            </View>
            <Button title={`Kurslar va materiallar${hero.courses.length ? ` (${hero.courses.length})` : ''}`} icon="library-outline" variant="secondary" onPress={() => router.push('/universitet/kurslar')} />
            <View style={b.between}>
              <Text style={[b.text, b.flex]}>Avtomatik yangilash (ilova ochilganda)</Text>
              <Switch value={hero.autoSync} onValueChange={(v) => hero.set({ autoSync: v })} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Avtomatik yangilash" />
            </View>
          </Card>
        )}

        <SectionTitle>Tahlil va tavsiyalar</SectionTitle>
        {analysis.insights.map((i) => (
          <InsightRow key={i.text} insight={i} />
        ))}

        {analysis.upcomingExams.length > 0 && (
          <Card>
            <Text style={b.title}>🎓 Yaqin imtihon va nazoratlar</Text>
            {analysis.upcomingExams.slice(0, 8).map((e) => (
              <View key={e.id} style={b.between}>
                <Text style={[b.text, b.flex]} numberOfLines={2}>
                  {e.subject || e.title}
                  <Text style={b.muted}>{e.subject && e.title !== e.subject ? ` · ${e.title}` : ''}</Text>
                </Text>
                <Text style={[b.muted, { color: e.inDays <= 3 ? colors.red : colors.textMuted }]}>{formatShortDate(e.dueDate!)}</Text>
              </View>
            ))}
          </Card>
        )}

        {hero.gradebook && hero.gradebook.subjects.length > 0 && (
          <Card>
            <View style={b.between}>
              <Text style={[b.title, b.flex]}>⭐ Baholar va davomat · {hero.gradebook.semester.name}</Text>
            </View>
            {hero.gradebook.subjects.map((x) => {
              const avg = x.current.length ? Math.round(x.current.reduce((a, c) => a + c, 0) / x.current.length) : null;
              const danger = x.admitted === false || (x.absencesLeft !== null && x.absencesLeft <= 0);
              return (
                <View key={x.subject} style={{ gap: 2, paddingVertical: 4 }}>
                  <View style={b.between}>
                    <Text style={[b.text, b.flex, { fontWeight: '600' }]} numberOfLines={2}>
                      {x.subject}
                    </Text>
                    <Text style={[b.text, { fontWeight: '700', color: x.rd !== null && hero.gradebook!.semester.rdMin && x.rd < hero.gradebook!.semester.rdMin ? colors.red : colors.text }]}>{x.rd ?? avg ?? '—'}</Text>
                  </View>
                  <Text style={[b.muted, danger ? { color: colors.red } : null]}>
                    {[
                      x.current.length ? `joriy: ${x.current.join(', ')}` : '',
                      x.midterms.length ? `oraliq: ${x.midterms.join(', ')}` : '',
                      x.exam !== null ? `imtihon: ${x.exam}` : '',
                      x.final !== null ? `yakuniy: ${x.final}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Hali baho yo‘q'}
                  </Text>
                  <Text style={[b.muted, danger ? { color: colors.red } : null]}>
                    Davomat: {x.absences}/{x.lessons} qoldirilgan ({Math.round(x.absencePercent)}%)
                    {x.absencesLeft !== null ? ` · yana ${Math.max(0, x.absencesLeft)} ta mumkin` : ''}
                    {x.admitted === false ? ' · ruxsat yo‘q' : x.admitted ? ' · ruxsat bor' : ''}
                  </Text>
                </View>
              );
            })}
            <Button title="Akademik bo‘lim (GPA, grafiklar)" icon="stats-chart-outline" variant="secondary" onPress={() => router.push('/oquv-markazi/akademik')} />
          </Card>
        )}

        {(analysis.dueSoon.length > 0 || analysis.overdue.length > 0) && (
          <Card>
            <Text style={b.title}>📝 Uy vazifalari</Text>
            {[...analysis.overdue, ...analysis.dueSoon].slice(0, 8).map((t) => (
              <Pressable key={t.id} onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { id: t.id } })} style={b.between} accessibilityRole="button">
                <Text style={[b.text, b.flex]} numberOfLines={2}>
                  {t.title}
                  {t.subject ? <Text style={b.muted}> · {t.subject}</Text> : null}
                </Text>
                <Text style={[b.muted, { color: t.dueDate! < todayISO() ? colors.red : colors.textMuted }]}>{formatShortDate(t.dueDate!)}</Text>
              </Pressable>
            ))}
          </Card>
        )}

        {hero.connected && (
          <>
            <Pressable onPress={() => setShowDiag((v) => !v)} style={{ paddingVertical: spacing.sm }} accessibilityRole="button">
              <Text style={[b.muted, { color: colors.blue }]}>{showDiag ? '▲' : '▼'} Diagnostika (xato bo‘lsa dasturchiga yuborish uchun)</Text>
            </Pressable>
            {showDiag && (
              <Card>
                <Text style={b.muted}>Javoblarning faqat tuzilishi — ism, baho yoki parol yo‘q.</Text>
                <Text style={[b.muted, { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]} selectable>
                  {hero.diagnostics || 'Hali ma’lumot yo‘q — «Hozir yangilash» ni bosing.'}
                </Text>
                <Button title="Nusxa olish" icon="copy-outline" variant="secondary" onPress={() => void Clipboard.setStringAsync(hero.diagnostics ?? '').then(() => showInfo('Nusxa olindi', 'Endi uni yuborishingiz mumkin.'))} />
              </Card>
            )}
            <Button title="Hero’dan uzish" icon="log-out-outline" variant="secondary" onPress={disconnect} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InsightRow({ insight }: { insight: Insight }) {
  const colors = useColors();
  const b = useBlockStyles();
  const c = colors[insight.tone];
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: 14, backgroundColor: c + '14', borderWidth: 1, borderColor: c + '33' }}>
      <Ionicons name={insight.icon as never} size={20} color={c} />
      <Text style={[b.text, b.flex]}>{insight.text}</Text>
    </View>
  );
}

const syncTime = (ms: number) => {
  const d = new Date(ms);
  return `${formatShortDate(toISODate(d))}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const count = (n: number | null, word: string) => (n === null ? `${word}: —` : `${n} ta ${word}`);

function summary(r: { lessons: number | null; exams: number | null; homework: number | null; scheduleChanged: boolean; grades?: number | null; attendance?: number | null; courses?: number | null }) {
  return [
    r.lessons !== null ? `📅 ${r.lessons} ta dars${r.scheduleChanged ? ' — jadval yangilandi' : ' (o‘zgarish yo‘q)'}` : '',
    r.exams !== null ? `🎓 ${r.exams} ta imtihon/nazorat` : '',
    r.homework !== null ? `📝 ${r.homework} ta uy vazifasi` : '',
    r.grades != null ? `⭐ ${r.grades} ta baho, ${r.attendance ?? 0} ta davomat yozuvi` : '',
    r.courses != null ? `📚 ${r.courses} ta fan (kurslar va materiallar)` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
