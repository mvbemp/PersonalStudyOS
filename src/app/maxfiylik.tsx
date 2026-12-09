// MAXFIYLIK MARKAZI — AI'ga nima yuborilishi va AI nima qila olishi bitta joyda.
//
// 1) Ma'lumot ruxsatlari: moliya, AI xotirasi, hujjatlar (har biri o'z bo'limida saqlanadi).
// 2) AI agent darajalari: o'qish / yaratish / tahrir / o'chirish / moliya.
// 3) Oxirgi AI so'rovlari jurnali (matnsiz — faqat qaysi turdagi ma'lumot ketgani).

import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import { useMemoryStore } from '@/features/ai/memory';
import { useFinanceStore } from '@/features/finance/store';
import { AGENT_LEVELS, usePrivacyStore, type AgentLevel } from '@/features/privacy/store';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { makeStyles, readableWidth, spacing, typography, useColors, type Tone } from '@/theme';

const LEVEL_ICON: Record<AgentLevel, { icon: 'eye-outline' | 'add-circle-outline' | 'create-outline' | 'trash-outline' | 'wallet-outline'; tone: Tone }> = {
  read: { icon: 'eye-outline', tone: 'cyan' },
  create: { icon: 'add-circle-outline', tone: 'blue' },
  edit: { icon: 'create-outline', tone: 'amber' },
  delete: { icon: 'trash-outline', tone: 'red' },
  finance: { icon: 'wallet-outline', tone: 'green' },
};

function formatTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PrivacyScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();

  const { financeConsent, setFinanceConsent } = useFinanceStore(useShallow((s) => ({ financeConsent: s.aiConsent, setFinanceConsent: s.setAiConsent })));
  const { memoryOn, setMemoryOn, memoryCount } = useMemoryStore(useShallow((s) => ({ memoryOn: s.enabled, setMemoryOn: s.setEnabled, memoryCount: s.items.length })));
  const docs = useStudyDocsStore((s) => s.docs);
  const updateDoc = useStudyDocsStore((s) => s.updateDoc);
  const { levels, setLevel, log, clearLog } = usePrivacyStore(useShallow((s) => ({ levels: s.agentLevels, setLevel: s.setAgentLevel, log: s.requestLog, clearLog: s.clearLog })));

  const consentedDocs = useMemo(() => docs.filter((d) => d.aiConsent), [docs]);
  const track = { true: colors.blue, false: colors.border };

  const revokeDocs = async () => {
    const ok = await confirmAction({
      title: 'Hujjat ruxsatlari',
      message: `${consentedDocs.length} ta hujjatga berilgan AI ruxsati bekor qilinadi. Keyingi safar AI’ga yuborishdan oldin yana so‘raladi. Hujjatlarning o‘zi o‘chirilmaydi.`,
      confirmText: 'Bekor qilish',
      destructive: true,
    });
    if (ok) for (const d of consentedDocs) updateDoc(d.id, { aiConsent: false });
  };

  const revokeAll = async () => {
    const ok = await confirmAction({
      title: 'Barcha AI ruxsatlari',
      message: 'Moliya, AI xotirasi va hujjatlarga berilgan ruxsatlar o‘chiriladi. Ma’lumotlaringiz o‘chirilmaydi — faqat AI ularni so‘rashdan oldin yana ruxsat so‘raydi.',
      confirmText: 'O‘chirish',
      destructive: true,
    });
    if (!ok) return;
    setFinanceConsent(false);
    setMemoryOn(false);
    for (const d of consentedDocs) updateDoc(d.id, { aiConsent: false });
    haptics.success();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Notice icon="shield-checkmark-outline" tone="green">
        Ma’lumotlaringiz faqat telefoningizda saqlanadi. AI (Google Gemini) ga faqat siz so‘ragan narsa va ruxsat bergan turdagi ma’lumot yuboriladi.
      </Notice>

      <ListSection title="AI’ga yuboriladigan ma’lumotlar">
        <ListRow
          icon="wallet-outline"
          tone="green"
          title="Moliyaviy ma’lumotlar"
          subtitle={financeConsent ? 'Balans, xarajatlar AI chat va tahlilda ishlatiladi' : 'AI so‘rasa, avval ruxsat so‘raladi'}
          right={<Switch value={financeConsent} onValueChange={setFinanceConsent} trackColor={track} accessibilityLabel="Moliyaviy ma’lumotlarni AI’ga yuborish" />}
        />
        <ListRow
          icon="bulb-outline"
          tone="violet"
          title="AI xotirasi"
          subtitle={memoryOn ? `${memoryCount} ta yozuv — savolga aloqadorlari yuboriladi` : 'O‘chiq'}
          right={<Switch value={memoryOn} onValueChange={setMemoryOn} trackColor={track} accessibilityLabel="AI xotirasi" />}
        />
        <ListRow
          icon="document-text-outline"
          tone="amber"
          title="Hujjatlar"
          subtitle={consentedDocs.length ? `${consentedDocs.length} ta hujjatga ruxsat berilgan` : 'Har hujjat alohida so‘raladi'}
          value={consentedDocs.length ? 'Bekor qilish' : undefined}
          onPress={consentedDocs.length ? revokeDocs : undefined}
        />
        <ListRow icon="key-outline" tone="cyan" title="API kalit" subtitle="Telefonning himoyalangan omborida (SecureStore)" onPress={() => router.push('/sozlamalar')} last />
      </ListSection>

      <ListSection title="AI agent nima qila oladi">
        {AGENT_LEVELS.map((l, i) => (
          <ListRow
            key={l.value}
            icon={LEVEL_ICON[l.value].icon}
            tone={LEVEL_ICON[l.value].tone}
            title={l.label}
            subtitle={l.description}
            last={i === AGENT_LEVELS.length - 1}
            right={<Switch value={levels[l.value]} onValueChange={(v) => setLevel(l.value, v)} trackColor={track} accessibilityLabel={`AI agent: ${l.label}`} />}
          />
        ))}
      </ListSection>
      <Text style={styles.hint}>O‘chirilgan turdagi amallar AI’ga umuman berilmaydi. O‘chirish va muhim o‘zgarishlar har doim sizning tasdig‘ingiz bilan bajariladi.</Text>

      <ListSection title="Oxirgi AI so‘rovlari">
        {log.length === 0 ? (
          <EmptyState icon="time-outline" title="Hali so‘rov yo‘q" text="AI’ga yuborilgan har bir so‘rov shu yerda ko‘rinadi (matnisiz)" />
        ) : (
          log.slice(0, 20).map((e, i, arr) => (
            <ListRow
              key={e.id}
              icon={e.ok ? 'cloud-upload-outline' : 'alert-circle-outline'}
              tone={e.ok ? 'blue' : 'red'}
              title={`${e.feature} · ${formatTime(e.at)}`}
              subtitle={e.data.join(', ')}
              value={e.model}
              last={i === arr.length - 1}
            />
          ))
        )}
      </ListSection>
      {log.length > 0 ? (
        <View style={styles.actions}>
          <Button title="Jurnalni tozalash" variant="secondary" icon="trash-outline" onPress={clearLog} />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button title="Barcha AI ruxsatlarini o‘chirish" variant="danger" icon="shield-outline" onPress={revokeAll} />
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  hint: { ...typography.footnote, color: colors.textMuted, marginTop: -spacing.sm, marginBottom: spacing.md, paddingHorizontal: spacing.sm },
  actions: { marginBottom: spacing.md },
}));
