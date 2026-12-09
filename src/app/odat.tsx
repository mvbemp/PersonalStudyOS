// ODAT — yangi odat qo'shish yoki tahrirlash (nom, ikonka, rang, hafta kunlari).

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { FormFooter } from '@/components/ui/FormFooter';
import { SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { useProductivityStore } from '@/features/productivity/store';
import { ALL_DAYS, HABIT_ICONS, HABIT_PRESETS, type Habit } from '@/features/productivity/types';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, spacing, touchSlop, typography, useColors, type Tone } from '@/theme';

const TONES: Tone[] = ['blue', 'violet', 'green', 'amber', 'pink', 'cyan', 'red', 'lime'];
const DAY_LABEL: Record<number, string> = { 1: 'Du', 2: 'Se', 3: 'Ch', 4: 'Pa', 5: 'Ju', 6: 'Sh', 0: 'Ya' };

export default function HabitScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useProductivityStore((x) => x.habits.find((h) => h.id === id));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [icon, setIcon] = useState<Habit['icon']>(existing?.icon ?? 'checkmark-circle-outline');
  const [tone, setTone] = useState<Tone>(existing?.tone ?? 'blue');
  const [days, setDays] = useState<number[]>(existing?.days ?? ALL_DAYS);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const store = useProductivityStore.getState();
    if (!title.trim()) return setError('Odat nomini yozing');
    if (days.length === 0) return setError('Kamida bitta kunni tanlang');
    if (existing) store.updateHabit(existing.id, { title: title.trim().slice(0, 60), icon, tone, days: [...days].sort() });
    else if (!store.addHabit({ title, icon, tone, days })) return setError('Bunday odat allaqachon bor');
    haptics.success();
    router.back();
  };

  const remove = async () => {
    if (!existing) return;
    const ok = await confirmAction({ title: 'Odatni o‘chirish', message: `«${existing.title}» va uning butun tarixi o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (ok) {
      useProductivityStore.getState().deleteHabit(existing.id);
      router.back();
    }
  };

  return (
    <View style={s.container}>
      <ScrollView style={s.flex} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <TextField label="Odat nomi" value={title} onChangeText={setTitle} placeholder="Masalan: 20 bet kitob o‘qish" maxLength={60} />
        {!existing ? (
          <View style={s.wrap}>
            {HABIT_PRESETS.map((p) => (
              <Pressable
                hitSlop={touchSlop(36)}
                key={p.title}
                onPress={() => {
                  setTitle(p.title);
                  setIcon(p.icon);
                  setTone(p.tone);
                }}
                style={styles.preset}
                accessibilityRole="button"
                accessibilityLabel={`Namuna: ${p.title}`}
              >
                <Ionicons name={p.icon} size={16} color={colors[p.tone]} />
                <Text style={styles.presetText}>{p.title}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <SectionTitle>Kunlar</SectionTitle>
        <View style={s.row}>
          {ALL_DAYS.map((d) => {
            const on = days.includes(d);
            return (
              <Pressable
                key={d}
                onPress={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                style={[styles.day, on && { backgroundColor: colors.blue, borderColor: colors.blue }]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={DAY_LABEL[d]}
              >
                <Text style={[styles.dayText, on && { color: colors.onAccent }]}>{DAY_LABEL[d]}</Text>
              </Pressable>
            );
          })}
        </View>

        <SectionTitle>Ikonka va rang</SectionTitle>
        <View style={s.wrap}>
          {HABIT_ICONS.map((i) => (
            <Pressable key={i} onPress={() => setIcon(i)} style={[styles.icon, icon === i && { borderColor: colors[tone] }]} accessibilityRole="radio" accessibilityState={{ selected: icon === i }} accessibilityLabel={`Ikonka ${i}`}>
              <Ionicons name={i} size={22} color={colors[tone]} />
            </Pressable>
          ))}
        </View>
        <View style={s.wrap}>
          {TONES.map((t) => (
            <Pressable hitSlop={touchSlop(36, 36)} key={t} onPress={() => setTone(t)} style={[styles.tone, { backgroundColor: colors[t] }, tone === t && styles.toneOn]} accessibilityRole="radio" accessibilityState={{ selected: tone === t }} accessibilityLabel={`Rang ${t}`} />
          ))}
        </View>

        {error ? <Text style={s.error}>{error}</Text> : null}
        {existing ? <Button title="O‘chirish" variant="danger" icon="trash-outline" onPress={remove} /> : null}
      </ScrollView>
      <FormFooter>
        <Button title="Saqlash" icon="checkmark" onPress={save} />
      </FormFooter>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  preset: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.sm, minHeight: 36, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  presetText: { ...typography.subhead, color: colors.text },
  day: { flex: 1, minHeight: MIN_TOUCH, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dayText: { ...typography.subhead, fontWeight: '700', color: colors.text },
  icon: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.md, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  tone: { width: 36, height: 36, borderRadius: radius.full, margin: 4 },
  toneOn: { borderWidth: 3, borderColor: colors.text },
}));
