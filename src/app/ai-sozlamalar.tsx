// AI SOZLAMALARI — model tanlash (Auto Mode), xotira ruxsati, so'rovlar limiti va ovoz.
// Ulanmagan provayderlar (OpenAI, Claude, Perplexity) kulrang va TANLAB BO'LMAYDI.

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useMemoryStore } from '@/features/ai/memory';
import { AUTO, AUTO_RULES, PROVIDERS } from '@/features/ai/providers/registry';
import { useSettingsStore } from '@/features/settings/store';
import { confirmAction } from '@/lib/confirm';
import { DEFAULT_LIMITS, loadLimitState, usageToday } from '@/lib/rateLimit';
import { getApiKey } from '@/lib/secureKey';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';

export default function AiSettingsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const aiModel = useSettingsStore((s) => s.aiModel);
  const setAiModel = useSettingsStore((s) => s.setAiModel);
  const memoryEnabled = useMemoryStore((s) => s.enabled);
  const memoryCount = useMemoryStore((s) => s.items.length);
  const setMemoryEnabled = useMemoryStore((s) => s.setEnabled);
  const [used, setUsed] = useState(0);
  const [hasKey, setHasKey] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadLimitState().then((s) => setUsed(usageToday(s, Date.now())));
      getApiKey().then((k) => setHasKey(Boolean(k)));
    }, []),
  );

  const toggleMemory = async (value: boolean) => {
    if (!value) {
      setMemoryEnabled(false);
      return;
    }
    const ok = await confirmAction({
      title: 'AI xotirasini yoqish',
      message:
        'AI suhbatlarda siz aytgan fanlar, maqsadlar va o‘qish uslubingizni eslab qolishi mumkin bo‘ladi.\n\n' +
        '• Har bir yozuvdan oldin sizdan ruxsat so‘raladi.\n• Yozuvlar faqat shu telefonda saqlanadi.\n• Savolga aloqador yozuvlargina AI’ga yuboriladi.\n• Istalgan payt ko‘rish, tahrirlash va o‘chirish mumkin.',
      confirmText: 'Yoqish',
    });
    if (ok) setMemoryEnabled(true);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* MODEL */}
      <Text style={styles.section}>Model</Text>
      <View style={styles.card}>
        <ModelRow
          selected={aiModel === AUTO}
          title="Auto Mode"
          subtitle="Savolga qarab o‘zi tanlaydi: oddiy savol — tez model, rasm, reja va murakkab masala — aqlli model."
          icon="sparkles"
          onPress={() => setAiModel(AUTO)}
        />
        {PROVIDERS.map((p) => (
          <View key={p.id}>
            <View style={styles.providerHead}>
              <Text style={[styles.providerName, !p.available && styles.disabledText]}>{p.name}</Text>
              {p.available ? (
                <Text style={[styles.badge, hasKey ? styles.badgeOk : styles.badgeWarn]}>{hasKey ? 'Ulangan' : 'Kalit kerak'}</Text>
              ) : (
                <Text style={[styles.badge, styles.badgeOff]}>Ulanmagan</Text>
              )}
            </View>
            {p.models.map((m) => (
              <ModelRow
                key={m.id}
                selected={p.available && aiModel === m.id}
                disabled={!p.available}
                title={m.label}
                subtitle={p.available ? m.description : p.unavailableReason}
                icon={p.available ? (m.speed === 'tez' ? 'flash-outline' : 'bulb-outline') : 'lock-closed-outline'}
                onPress={() => setAiModel(m.id)}
              />
            ))}
          </View>
        ))}
      </View>
      <Text style={styles.hint}>
        Pullik provayderlar faqat sizning ruxsatingiz bilan, keyingi versiyalarda ulanadi. Hozir faqat bepul Gemini ishlaydi.
      </Text>
      {!hasKey && (
        <Pressable onPress={() => router.push('/sozlamalar')} style={styles.link} accessibilityRole="button">
          <Ionicons name="key-outline" size={14} color={colors.blue} />
          <Text style={styles.linkText}>Gemini API kalitini kiritish</Text>
        </Pressable>
      )}

      {/* XOTIRA */}
      <Text style={styles.section}>AI xotirasi</Text>
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <Ionicons name="bookmark-outline" size={22} color={memoryEnabled ? colors.violet : colors.textMuted} />
          <View style={styles.flex}>
            <Text style={styles.rowText}>Men haqimda eslab qolsin</Text>
            <Text style={styles.hintInline}>Fanlar, maqsadlar va o‘qish uslubi — har safar ruxsatingiz bilan</Text>
          </View>
          <Switch value={memoryEnabled} onValueChange={toggleMemory} trackColor={{ true: colors.violet, false: colors.border }} accessibilityLabel="AI xotirasi" />
        </View>
        <Pressable onPress={() => router.push('/ai-xotira')} style={[styles.navRow]} accessibilityRole="button">
          <Text style={styles.rowText}>Eslab qolinganlar</Text>
          <Text style={styles.muted}>{memoryCount} ta</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      {/* LIMIT */}
      <Text style={styles.section}>So‘rovlar limiti</Text>
      <View style={styles.card}>
        <View style={styles.usageHead}>
          <Text style={styles.rowText}>Bugun</Text>
          <Text style={styles.muted}>
            {used} / {DEFAULT_LIMITS.perDay}
          </Text>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${Math.min(100, (used / DEFAULT_LIMITS.perDay) * 100)}%` }]} />
        </View>
        <Text style={styles.hint}>
          Bepul tarifni tejash uchun ilova daqiqasiga {DEFAULT_LIMITS.perMinute} ta va kuniga {DEFAULT_LIMITS.perDay} ta so‘rovdan oshirmaydi. Bitta savolga AI bir necha
          so‘rov yuborishi mumkin (masalan, avval jadvalni o‘qib, keyin vazifa qo‘shadi). Google “kuting” desa — ilova o‘zi kutadi.
        </Text>
        <Text style={styles.hint}>Auto Mode qoidalari: {AUTO_RULES.map((r) => r.reason).join(' · ')}.</Text>
      </View>

      {/* OVOZ */}
      <Text style={styles.section}>Ovoz</Text>
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <Ionicons name="volume-high-outline" size={22} color={colors.green} />
          <View style={styles.flex}>
            <Text style={styles.rowText}>Ovoz chiqarib o‘qish — ishlaydi</Text>
            <Text style={styles.hintInline}>AI javobi ostidagi 🔊 tugmasi. O‘zbek ovozi telefonda o‘rnatilmagan bo‘lsa, standart ovoz bilan o‘qiydi.</Text>
          </View>
        </View>
        <View style={[styles.switchRow, styles.topGap]}>
          <Ionicons name="mic-outline" size={22} color={colors.amber} />
          <View style={styles.flex}>
            <Text style={styles.rowText}>Ovozli kiritish — klaviatura orqali</Text>
            <Text style={styles.hintInline}>
              Yozish maydonini bosing va klaviaturadagi 🎤 tugmasidan foydalaning (iOS va Android’da bepul, o‘zbek tilini ham qo‘llaydi). Alohida ovoz tanish moduli Expo Go’da
              ishlamaydi va qo‘shimcha o‘rnatish talab qiladi.
            </Text>
          </View>
        </View>
      </View>

      <Pressable onPress={() => router.push('/ai-tarix')} style={styles.link} accessibilityRole="button">
        <Ionicons name="time-outline" size={14} color={colors.blue} />
        <Text style={styles.linkText}>AI amallari tarixi</Text>
      </Pressable>
    </ScrollView>
  );
}

function ModelRow({ selected, disabled, title, subtitle, icon, onPress }: { selected: boolean; disabled?: boolean; title: string; subtitle?: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.modelRow, selected && styles.modelRowSelected, pressed && !disabled && { opacity: 0.7 }]}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={title}
    >
      <Ionicons name={icon} size={20} color={disabled ? colors.textMuted : selected ? colors.violet : colors.text} />
      <View style={styles.flex}>
        <Text style={[styles.rowText, disabled && styles.disabledText]}>{title}</Text>
        {subtitle ? <Text style={styles.hintInline}>{subtitle}</Text> : null}
      </View>
      {!disabled && <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? colors.violet : colors.textMuted} />}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  section: { color: colors.textMuted, fontSize: textSize.footnote, fontWeight: '600', marginTop: spacing.md, marginBottom: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.sm },
  flex: { flex: 1 },
  modelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, borderRadius: radius.md, minHeight: 48 },
  modelRowSelected: { backgroundColor: colors.violet + '1A' },
  providerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, marginTop: spacing.md, marginBottom: 4 },
  providerName: { color: colors.text, fontSize: textSize.footnote, fontWeight: '700' },
  badge: { fontSize: textSize.caption2, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full, overflow: 'hidden' },
  badgeOk: { color: colors.green, backgroundColor: colors.green + '1F' },
  badgeWarn: { color: colors.amber, backgroundColor: colors.amber + '1F' },
  badgeOff: { color: colors.textMuted, backgroundColor: colors.surfaceLight },
  disabledText: { color: colors.textMuted },
  rowText: { color: colors.text, fontSize: textSize.callout },
  muted: { color: colors.textMuted, fontSize: textSize.subhead },
  hint: { color: colors.textMuted, fontSize: textSize.caption, lineHeight: 17, marginTop: spacing.sm, paddingHorizontal: spacing.xs },
  hintInline: { color: colors.textMuted, fontSize: textSize.caption, lineHeight: 17, marginTop: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm },
  topGap: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.xs, paddingTop: spacing.md },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.xs },
  usageHead: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.sm, paddingBottom: 6 },
  bar: { height: 8, borderRadius: radius.full, backgroundColor: colors.surfaceLight, marginHorizontal: spacing.sm, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: colors.blue },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md, paddingHorizontal: spacing.xs },
  linkText: { color: colors.blue, fontSize: textSize.footnote, fontWeight: '600' },
}));
