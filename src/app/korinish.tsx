// KO'RINISH VA SHAXSIYLASHTIRISH — rejim, aksent rang, shrift o'lchami, Bosh sahifa
// kartochkalari va AI yordamchining nomi, avatari va javob uslubi.
// Har bir aksent to'plam kontrast testidan o'tgan (theme/__tests__/contrast.test.ts).

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { AiAvatar } from '@/components/AiAvatar';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/constants/modules';
import {
  AI_AVATARS,
  AI_LENGTHS,
  AI_TONES,
  DEFAULT_AI_NAME,
  FONT_SCALES,
  HOME_CARDS,
  moveCard,
  resolveHomeOrder,
  toggleCard,
  type FontScale,
} from '@/features/settings/personalization';
import { THEME_MODES, useSettingsStore } from '@/features/settings/store';
import { haptics } from '@/lib/haptics';
import { ACCENTS, makeStyles, MIN_TOUCH, radius, readableWidth, spacing, typography, useColors, useScheme } from '@/theme';

const FONT_OPTIONS = FONT_SCALES.map((f) => ({ value: String(f.value), label: f.label }));

export default function AppearanceScreen() {
  const styles = useStyles();
  const colors = useColors();
  const scheme = useScheme();
  const s = useSettingsStore(
    useShallow((st) => ({
      themeMode: st.themeMode,
      accent: st.accent,
      fontScale: st.fontScale,
      home: st.home,
      aiName: st.aiName,
      aiAvatar: st.aiAvatar,
      aiLength: st.aiLength,
      aiTone: st.aiTone,
      setThemeMode: st.setThemeMode,
      setLook: st.setLook,
    })),
  );
  const [name, setName] = useState(s.aiName);
  const order = resolveHomeOrder(s.home);

  const saveName = () => {
    const n = name.replace(/\s+/g, ' ').trim().slice(0, 30);
    s.setLook({ aiName: n || DEFAULT_AI_NAME });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ListSection title="Rejim">
        <View style={styles.pad}>
          <SegmentedControl options={THEME_MODES} value={s.themeMode} onChange={s.setThemeMode} accessibilityLabel="Ko‘rinish rejimi" />
        </View>
      </ListSection>

      <ListSection title="Aksent rang">
        <View style={[styles.pad, styles.row]}>
          {ACCENTS.map((a) => {
            const selected = a.id === s.accent;
            const pair = a[scheme];
            return (
              <Pressable
                key={a.id}
                onPress={() => {
                  haptics.select();
                  s.setLook({ accent: a.id });
                }}
                style={[styles.accent, selected && { borderColor: colors.text }]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Aksent rang: ${a.label}`}
              >
                <View style={styles.swatches}>
                  <View style={[styles.swatch, { backgroundColor: pair.blue }]} />
                  <View style={[styles.swatch, { backgroundColor: pair.violet }]} />
                </View>
                <Text style={styles.accentLabel} numberOfLines={1}>
                  {a.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ListSection>

      <ListSection title="Shrift o‘lchami">
        <View style={styles.pad}>
          <SegmentedControl options={FONT_OPTIONS} value={String(s.fontScale)} onChange={(v) => s.setLook({ fontScale: Number(v) as FontScale })} accessibilityLabel="Shrift o‘lchami" />
          <Text style={styles.preview}>Namuna: Bugun 3 ta dars va 2 ta vazifa bor.</Text>
          <Text style={styles.hint}>Telefonning o‘z shrift o‘lchami ham hisobga olinadi.</Text>
        </View>
      </ListSection>

      <ListSection title="Bosh sahifa kartochkalari">
        {order.map((id, i) => {
          const card = HOME_CARDS.find((c) => c.id === id)!;
          const hidden = s.home.hidden.includes(id);
          return (
            <ListRow
              key={id}
              icon={card.icon}
              tone={hidden ? 'textMuted' : 'blue'}
              title={card.label}
              subtitle={hidden ? 'Yashirilgan' : undefined}
              last={i === order.length - 1}
              right={
                <View style={styles.cardActions}>
                  <IconButton icon="chevron-up" label={`${card.label}: yuqoriga`} disabled={i === 0} onPress={() => s.setLook({ home: moveCard(s.home, id, -1) })} />
                  <IconButton icon="chevron-down" label={`${card.label}: pastga`} disabled={i === order.length - 1} onPress={() => s.setLook({ home: moveCard(s.home, id, 1) })} />
                  <IconButton icon={hidden ? 'eye-off-outline' : 'eye-outline'} label={hidden ? `${card.label}ni ko‘rsatish` : `${card.label}ni yashirish`} onPress={() => s.setLook({ home: toggleCard(s.home, id) })} />
                </View>
              }
            />
          );
        })}
      </ListSection>

      <ListSection title="AI yordamchi">
        <View style={styles.pad}>
          <Text style={styles.label}>Nomi</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            onBlur={saveName}
            onSubmitEditing={saveName}
            maxLength={30}
            placeholder={DEFAULT_AI_NAME}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            accessibilityLabel="AI yordamchi nomi"
            returnKeyType="done"
          />

          <Text style={styles.label}>Avatar</Text>
          <View style={styles.row}>
            {AI_AVATARS.map((a) => {
              const selected = a.id === s.aiAvatar;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => s.setLook({ aiAvatar: a.id })}
                  style={[styles.avatarOption, selected && { borderColor: colors.blue }]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Avatar: ${a.label}`}
                >
                  <AiAvatar size={48} variant={a.id} />
                  <Text style={styles.accentLabel}>{a.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Javob uzunligi</Text>
          <SegmentedControl options={AI_LENGTHS} value={s.aiLength} onChange={(v) => s.setLook({ aiLength: v })} accessibilityLabel="AI javob uzunligi" />
          <Text style={[styles.label, { marginTop: spacing.md }]}>Uslub</Text>
          <SegmentedControl options={AI_TONES} value={s.aiTone} onChange={(v) => s.setLook({ aiTone: v })} accessibilityLabel="AI javob uslubi" />
        </View>
      </ListSection>
    </ScrollView>
  );
}

function IconButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.iconBtn, disabled && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}>
      <Ionicons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, paddingBottom: spacing.xl },
  pad: { padding: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  accent: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: MIN_TOUCH + 12,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceLight,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  swatches: { flexDirection: 'row' },
  swatch: { width: 22, height: 22, borderRadius: radius.full, marginRight: -6, borderWidth: 2, borderColor: colors.surface },
  accentLabel: { ...typography.subhead, fontWeight: '600', color: colors.text, marginLeft: 6, flexShrink: 1 },
  preview: { ...typography.body, color: colors.text, marginTop: spacing.md },
  hint: { ...typography.footnote, color: colors.textMuted, marginTop: 4 },
  cardActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 40, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  label: { ...typography.subhead, fontWeight: '600', color: colors.textMuted, marginBottom: spacing.sm },
  input: {
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: MIN_TOUCH,
    marginBottom: spacing.md,
  },
  avatarOption: {
    alignItems: 'center',
    gap: 4,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 72,
    marginBottom: spacing.md,
  },
}));
