// SOZLAMALAR — profil, AI yordamchi, ma'lumotlarni boshqarish, ilova haqida.

import { openExternal } from '@/lib/telegram';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import type { IconName } from '@/constants/modules';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { clearStudyCenter } from '@/features/studyCenter/stores';
import { useChatStore } from '@/features/ai/store';
import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { sampleLessons } from '@/features/schedule/sampleData';
import { useScheduleStore } from '@/features/schedule/store';
import { AI_LANGUAGES, useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import {
  describeBackup,
  exportBackupFile,
  getAutoSnapshot,
  openBackup,
  pickBackupFile,
  restoreBackup,
  saveAutoSnapshot,
  type BackupFile,
  type PickedBackup,
} from '@/lib/backup';
import type { ParsedBackup } from '@/lib/backupFormat';
import { rollbackToAsyncStorage, storageStats } from '@/lib/storage';
import { authenticate, getBiometricInfo, type BiometricInfo } from '@/lib/biometric';
import { confirmAction } from '@/lib/confirm';
import { showError, showInfo } from '@/lib/dialog';
import { deleteApiKey, getApiKey, maskApiKey, saveApiKey } from '@/lib/secureKey';

export default function SettingsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const name = useSettingsStore((s) => s.name);
  const setName = useSettingsStore((s) => s.setName);
  const aiLanguage = useSettingsStore((s) => s.aiLanguage);
  const setAiLanguage = useSettingsStore((s) => s.setAiLanguage);

  // --- Biometrik qulf ---
  const biometricLock = useSettingsStore((s) => s.biometricLock);
  const setBiometricLock = useSettingsStore((s) => s.setBiometricLock);
  const [bio, setBio] = useState<BiometricInfo | null>(null);
  useEffect(() => {
    getBiometricInfo().then(setBio);
  }, []);

  const toggleBiometric = async (next: boolean) => {
    // Yoqish ham, o'chirish ham egasining o'zi tomonidan tasdiqlanishi kerak
    const ok = await authenticate(next ? 'Qulfni yoqish uchun tasdiqlang' : 'Qulfni o‘chirish uchun tasdiqlang');
    if (ok) setBiometricLock(next);
  };

  // --- AI kaliti ---
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getApiKey().then(setSavedKey);
  }, []);

  const handleSaveKey = async () => {
    const key = keyInput.trim();
    if (key.length < 20 || /\s/.test(key)) {
      setKeyError('Kalit to‘liq nusxalanmaganga o‘xshaydi. Qaytadan nusxalab joylang.');
      return;
    }
    setSaving(true);
    await saveApiKey(key);
    setSavedKey(key);
    setKeyInput('');
    setKeyError(null);
    setSaving(false);
  };

  const handleDeleteKey = async () => {
    const ok = await confirmAction({
      title: 'Kalitni o‘chirish',
      message: 'AI yordamchi kalit qayta kiritilmaguncha ishlamaydi.',
      confirmText: 'O‘chirish',
    });
    if (ok) {
      await deleteApiKey();
      setSavedKey(null);
    }
  };

  // --- Ma'lumotlarni tozalash ---
  const clearSchedule = useScheduleStore((s) => s.clearAll);
  const clearStudy = useStudyStore((s) => s.clearAll);
  const clearFinance = useFinanceStore((s) => s.clearAll);
  const clearDocuments = useDocumentsStore((s) => s.clearAll);
  const clearChat = useChatStore((s) => s.clearChat);

  const dataActions: { label: string; icon: IconName; message: string; run: () => void }[] = [
    { label: 'Dars jadvalini tozalash', icon: 'calendar-outline', message: 'Barcha darslar o‘chiriladi.', run: clearSchedule },
    {
      label: 'Namuna jadvalni tiklash',
      icon: 'refresh-outline',
      message: 'Joriy jadval namuna darslar bilan almashtiriladi.',
      run: () => useScheduleStore.setState({ lessons: sampleLessons }),
    },
    { label: 'Vazifalarni tozalash', icon: 'school-outline', message: 'Barcha vazifalar o‘chiriladi.', run: clearStudy },
    { label: 'Moliyani tozalash', icon: 'wallet-outline', message: 'Barcha daromad va xarajatlar, byudjet, jamg‘arma, qarzlar va takrorlanuvchi to‘lovlar o‘chiriladi.', run: clearFinance },
    { label: 'Hujjatlarni tozalash', icon: 'document-text-outline', message: 'Barcha konspektlar va fayllar o‘chiriladi. Konspektlar zaxiradan qaytadi, lekin fayllarning o‘zi (PDF, rasm) butunlay o‘chadi.', run: clearDocuments },
    { label: 'AI suhbatlarni tozalash', icon: 'chatbubbles-outline', message: 'Barcha AI suhbatlari o‘chiriladi.', run: clearChat },
    { label: 'O‘quv markazini tozalash', icon: 'school-outline', message: 'O‘quv markazidagi hujjat tahlillari, testlar, kartochkalar, baholar, davomat va tayyorgarlik rejalari o‘chiriladi (asl fayllar va konspektlar qoladi).', run: clearStudyCenter },
  ];

  const runDataAction = async (action: (typeof dataActions)[number]) => {
    const ok = await confirmAction({
      title: action.label,
      message: `${action.message} Oldin avtomatik zaxira olinadi — kerak bo‘lsa, "Avtomatik zaxiradan tiklash" orqali qaytarasiz.`,
      confirmText: 'Ha, bajarish',
    });
    if (!ok) return;
    await saveAutoSnapshot(`"${action.label}" dan oldin`); // xato bosilsa ham ma'lumot yo'qolmasin
    action.run();
    refreshSnapshot();
  };

  // --- Zaxira nusxa ---
  const [snapshot, setSnapshot] = useState<BackupFile | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const refreshSnapshot = () => {
    getAutoSnapshot().then(setSnapshot);
  };
  useEffect(refreshSnapshot, []);


  const [includeFiles, setIncludeFiles] = useState(true);
  const [usePassword, setUsePassword] = useState(false);
  const [backupPassword, setBackupPassword] = useState('');
  const [picked, setPicked] = useState<PickedBackup | null>(null); // shifrlangan fayl — parol kutilmoqda
  const [restorePassword, setRestorePassword] = useState('');

  const confirmRestore = async (backup: BackupFile | ParsedBackup, title: string) => {
    const manifest = 'manifest' in backup ? backup.manifest : backup;
    const ok = await confirmAction({
      title,
      message: `Fayl tekshirildi ✓\n\n${describeBackup(manifest)}\n\nJoriy ma’lumotlar shu zaxira bilan almashtiriladi (oldin joriy holatning avtomatik nusxasi olinadi).`,
      confirmText: 'Tiklash',
    });
    if (!ok) return;
    setBackupBusy(true);
    try {
      await restoreBackup(backup);
      refreshSnapshot();
      showInfo('Tayyor', 'Ma’lumotlar zaxiradan tiklandi.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleExport = async () => {
    if (usePassword && backupPassword.length < 8) return showError('Parol kamida 8 belgi bo‘lsin.');
    try {
      setBackupBusy(true);
      const r = await exportBackupFile({ password: usePassword ? backupPassword : undefined, includeFiles });
      if (r.filesSkipped) showInfo('Diqqat', 'Fayllar juda katta (150 MB dan ortiq) — zaxira fayllarsiz saqlandi.');
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Zaxira yaratib bo‘lmadi.');
    } finally {
      setBackupBusy(false);
    }
  };

  const openPicked = async (file: PickedBackup, password?: string) => {
    try {
      setBackupBusy(true);
      const parsed = await openBackup(file.bytes, password);
      setBackupBusy(false);
      setPicked(null);
      setRestorePassword('');
      await confirmRestore(parsed, 'Fayldan tiklash');
    } catch (e) {
      setBackupBusy(false);
      showError(e instanceof Error ? e.message : 'Faylni o‘qib bo‘lmadi.');
    }
  };

  const handleImport = async () => {
    try {
      const file = await pickBackupFile();
      if (!file) return;
      if (file.encrypted) setPicked(file); // parol so'raladi
      else await openPicked(file);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Faylni o‘qib bo‘lmadi.');
    }
  };

  // --- Ma'lumotlar ombori ---
  const [stats, setStats] = useState<Awaited<ReturnType<typeof storageStats>> | null>(null);
  useEffect(() => {
    storageStats().then(setStats).catch(() => undefined);
  }, []);
  const handleRollback = async () => {
    const ok = await confirmAction({
      title: 'Eski omborga qaytish',
      message: 'Joriy ma’lumotlar SQLite’dan AsyncStorage’ga ko‘chiriladi va ilova eski omborda ishlaydi. Faqat SQLite bilan muammo bo‘lsa ishlating. Keyin ilovani qayta oching.',
      confirmText: 'Qaytish',
      destructive: true,
    });
    if (!ok) return;
    try {
      const n = await rollbackToAsyncStorage();
      showInfo('Tayyor', `${n} ta bo‘lim ko‘chirildi. Ilovani yopib, qayta oching.`);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Ko‘chirib bo‘lmadi');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* PROFIL */}
        <Text style={styles.section}>Profil</Text>
        <View style={styles.card}>
          <TextField
            label="Ismingiz"
            value={name}
            onChangeText={setName}
            placeholder="Masalan, Jasur"
            autoCapitalize="words"
          />
          <Text style={styles.hint}>Bosh sahifada sizga ism bilan murojaat qilinadi.</Text>
        </View>

        {/* XAVFSIZLIK */}
        <Text style={styles.section}>Xavfsizlik</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <Ionicons name="finger-print" size={22} color={bio?.available ? colors.blue : colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowText}>{bio?.label ?? 'Biometrika'} bilan qulflash</Text>
              <Text style={styles.hintInline}>
                {bio?.available
                  ? 'Ilova ochilganda va 30 soniyadan ko‘p fonda turgach qaytilganda so‘raladi'
                  : (bio?.reason ?? 'Tekshirilmoqda...')}
              </Text>
            </View>
            <Switch
              value={biometricLock}
              onValueChange={toggleBiometric}
              disabled={!bio?.available && !biometricLock}
              trackColor={{ true: colors.blue, false: colors.border }}
              accessibilityLabel="Biometrik qulf"
            />
          </View>
        </View>

        {/* AI YORDAMCHI */}
        <Text style={styles.section}>AI yordamchi</Text>
        <View style={styles.card}>
          <View style={styles.keyStatus}>
            <Ionicons
              name={savedKey ? 'checkmark-circle' : 'alert-circle-outline'}
              size={20}
              color={savedKey ? colors.green : colors.amber}
            />
            <Text style={styles.keyStatusText}>
              {savedKey ? `Ulangan: ${maskApiKey(savedKey)}` : 'API kalit kiritilmagan'}
            </Text>
          </View>

          <TextField
            label={savedKey ? 'Yangi kalit bilan almashtirish' : 'Gemini API kaliti'}
            value={keyInput}
            onChangeText={(v) => {
              setKeyInput(v);
              setKeyError(null);
            }}
            placeholder="Kalitni shu yerga joylang"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          {keyError && <Text style={styles.error}>{keyError}</Text>}

          <Button title="Kalitni saqlash" icon="key-outline" onPress={handleSaveKey} loading={saving} disabled={!keyInput.trim()} />
          {savedKey && (
            <Button
              title="Kalitni o‘chirish"
              variant="danger"
              icon="trash-outline"
              onPress={handleDeleteKey}
              style={{ marginTop: spacing.sm }}
            />
          )}

          <Pressable onPress={() => openExternal('https://aistudio.google.com/apikey')} style={styles.link}>
            <Ionicons name="open-outline" size={14} color={colors.blue} />
            <Text style={styles.linkText}>Bepul kalitni qayerdan olaman? (aistudio.google.com)</Text>
          </Pressable>
          <Text style={styles.hint}>
            Kalit faqat shu telefonning himoyalangan xotirasida saqlanadi. Uni hech kimga bermang.
            Diqqat: bepul tarifda Google suhbat matnlaridan o‘z xizmatlarini yaxshilash uchun
            foydalanishi mumkin — shaxsiy ma’lumotlarni (parol, pasport va h.k.) yozmang.
          </Text>

          <Pressable onPress={() => router.push('/ai-tarix')} style={styles.link} accessibilityRole="button">
            <Ionicons name="time-outline" size={14} color={colors.blue} />
            <Text style={styles.linkText}>AI amallari tarixi</Text>
          </Pressable>

          <FieldLabel style={{ marginTop: spacing.md }}>AI javob tili</FieldLabel>
          <SegmentedControl options={AI_LANGUAGES} value={aiLanguage} onChange={setAiLanguage} />
        </View>

        {/* ZAXIRA NUSXA */}
        <Text style={styles.section}>Zaxira nusxa</Text>
        <View style={styles.card}>
          <Text style={styles.backupText}>
            Telefon almashtirsangiz yoki ilovani qayta o‘rnatsangiz, ma’lumotlar yo‘qolmasligi uchun
            vaqti-vaqti bilan zaxira faylini saqlab qo‘ying (Telegram, Google Drive va h.k.).
          </Text>
          <View style={styles.switchRow}>
            <Text style={[styles.rowText, { flex: 1 }]}>PDF, rasm va hujjatlarni ham qo‘shish</Text>
            <Switch value={includeFiles} onValueChange={setIncludeFiles} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Fayllarni zaxiraga qo‘shish" />
          </View>
          <View style={[styles.switchRow, { marginVertical: spacing.sm }]}>
            <Text style={[styles.rowText, { flex: 1 }]}>Parol bilan shifrlash</Text>
            <Switch value={usePassword} onValueChange={setUsePassword} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Zaxirani parol bilan shifrlash" />
          </View>
          {usePassword && (
            <TextField label="Zaxira paroli (kamida 8 belgi)" value={backupPassword} onChangeText={setBackupPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Parolni unutmang — tiklab bo‘lmaydi" />
          )}
          <Button title="Zaxira faylini saqlash" icon="cloud-upload-outline" onPress={handleExport} loading={backupBusy} />
          <Button
            title="Fayldan tiklash"
            icon="cloud-download-outline"
            variant="secondary"
            onPress={handleImport}
            style={{ marginTop: spacing.sm }}
          />
          {picked && (
            <View style={{ marginTop: spacing.md }}>
              <TextField label={`«${picked.name}» paroli`} value={restorePassword} onChangeText={setRestorePassword} secureTextEntry autoCapitalize="none" autoCorrect={false} />
              <Button title="Ochish va tekshirish" icon="lock-open-outline" onPress={() => openPicked(picked, restorePassword)} loading={backupBusy} disabled={!restorePassword} />
            </View>
          )}
          {snapshot && (
            <Button
              title="Avtomatik zaxiradan tiklash"
              icon="time-outline"
              variant="secondary"
              onPress={() => confirmRestore(snapshot, 'Avtomatik zaxiradan tiklash')}
              style={{ marginTop: spacing.sm }}
            />
          )}
          <Text style={styles.hint}>
            {snapshot
              ? `Oxirgi avtomatik zaxira: ${snapshot.reason ?? ''} (${new Date(snapshot.createdAt).toLocaleString()})`
              : 'Har qanday tozalashdan oldin ilova avtomatik zaxira oladi.'}
            {'\n'}Zaxiraga barcha bo‘limlar, AI suhbatlari va (tanlansa) fayllar kiradi. API kalit hech qachon kirmaydi. Shifrlash: AES-256-GCM.
          </Text>
        </View>

        {/* MA'LUMOTLAR */}
        <Text style={styles.section}>Ma’lumotlar</Text>
        <View style={[styles.card, { paddingVertical: spacing.xs }]}>
          {dataActions.map((action, i) => (
            <Pressable
              key={action.label}
              onPress={() => runDataAction(action)}
              style={({ pressed }) => [
                styles.row,
                i < dataActions.length - 1 && styles.rowBorder,
                pressed && { opacity: 0.6 },
              ]}
            >
              <Ionicons name={action.icon} size={20} color={colors.textMuted} />
              <Text style={styles.rowText}>{action.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>Barcha ma’lumotlar faqat shu telefonda saqlanadi.</Text>

        {/* MA'LUMOTLAR OMBORI */}
        <Text style={styles.section}>Ma’lumotlar ombori</Text>
        <View style={styles.card}>
          <Text style={styles.rowText}>
            {stats ? `${stats.engine === 'sqlite' ? 'SQLite' : 'AsyncStorage'} · ${stats.keys} bo‘lim · ${(stats.bytes / 1024).toFixed(0)} KB` : 'Tekshirilmoqda…'}
          </Text>
          <Text style={styles.hint}>
            {stats?.engine === 'sqlite'
              ? 'Ma’lumotlar telefondagi SQLite bazasida (internetsiz ishlaydi). Eski AsyncStorage nusxasi va migratsiyadan oldingi zaxira saqlanib turibdi.'
              : stats?.error
                ? `SQLite ishlatilmayapti: ${stats.error}. Ma’lumotlar xavfsiz — eski omborda.`
                : 'Ma’lumotlar telefonning o‘zida saqlanadi (internetsiz ishlaydi).'}
          </Text>
          {stats?.engine === 'sqlite' && (
            <Pressable onPress={handleRollback} style={styles.link} accessibilityRole="button">
              <Ionicons name="arrow-undo-outline" size={14} color={colors.red} />
              <Text style={[styles.linkText, { color: colors.red }]}>Eski omborga qaytish (favqulodda)</Text>
            </Pressable>
          )}
        </View>

        {/* ILOVA HAQIDA */}
        <Text style={styles.section}>Ilova haqida</Text>
        <View style={styles.card}>
          <View style={styles.aboutRow}>
            <Text style={styles.rowText}>Personal Study OS</Text>
            <Text style={styles.muted}>v{Constants.expoConfig?.version ?? '1.0.0'}</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  section: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hintInline: { color: colors.textMuted, fontSize: textSize.caption, lineHeight: 17, marginTop: 2 },
  backupText: { color: colors.text, fontSize: textSize.subhead, lineHeight: 20, marginBottom: spacing.md },
  hint: { color: colors.textMuted, fontSize: textSize.caption, lineHeight: 17, marginTop: spacing.sm },
  error: { color: colors.red, fontSize: textSize.footnote, marginTop: -spacing.sm, marginBottom: spacing.sm },
  keyStatus: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  keyStatusText: { color: colors.text, fontSize: textSize.callout, fontWeight: '600' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  linkText: { color: colors.blue, fontSize: textSize.footnote, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowText: { flex: 1, color: colors.text, fontSize: textSize.callout },
  aboutRow: { flexDirection: 'row', alignItems: 'center' },
  muted: { color: colors.textMuted, fontSize: textSize.subhead },
}));
