// SHAXSIY LOYIHALAR — holat (reja / jarayonda / tugadi), progress, muddat.

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Card, ProgressBar, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { useLifeStore } from '@/features/lifeos/store';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, spacing, touchSlop, typography, useColors } from '@/theme';

const STATUS = { reja: 'Rejada', jarayonda: 'Jarayonda', tugadi: 'Tugadi ✓' } as const;

export default function ProjectsScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const { projects, addProject, updateProject, deleteProject } = useLifeStore(useShallow((x) => ({ projects: x.projects, addProject: x.addProject, updateProject: x.updateProject, deleteProject: x.deleteProject })));
  const [title, setTitle] = useState('');

  const add = () => {
    if (addProject(title)) {
      haptics.success();
      setTitle('');
    }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.row}>
        <TextInput value={title} onChangeText={setTitle} onSubmitEditing={add} placeholder="Masalan: portfolio sayt, YouTube kanal" placeholderTextColor={colors.textMuted} style={[styles.input, s.flex]} maxLength={80} accessibilityLabel="Yangi loyiha nomi" />
        <Pressable onPress={add} style={styles.add} accessibilityRole="button" accessibilityLabel="Loyiha qo‘shish">
          <Ionicons name="add" size={22} color={colors.onAccent} />
        </Pressable>
      </View>
      {projects.length === 0 ? <EmptyState icon="rocket-outline" title="Loyiha yo‘q" text="O‘qishdan tashqari shaxsiy loyihalaringizni kuzatib boring" /> : null}
      {projects.map((p) => (
        <Card key={p.id}>
          <View style={s.between}>
            <Text style={[s.title, s.flex]}>{p.title}</Text>
            <Text style={[s.muted, p.status === 'tugadi' && { color: colors.green }]}>{STATUS[p.status]}</Text>
          </View>
          <ProgressBar percent={p.progress} tone={p.status === 'tugadi' ? 'green' : 'violet'} />
          <View style={s.row}>
            <Text style={[s.muted, s.flex]}>{p.progress}%</Text>
            <Small label="−10%" a11y={`${p.title}: −10%`} onPress={() => updateProject(p.id, { progress: p.progress - 10, status: p.progress - 10 >= 100 ? 'tugadi' : p.progress - 10 > 0 ? 'jarayonda' : 'reja' })} />
            <Small label="+10%" a11y={`${p.title}: +10%`} onPress={() => updateProject(p.id, { progress: p.progress + 10 })} />
            <Pressable
              onPress={async () => {
                if (await confirmAction({ title: 'Loyihani o‘chirish', message: `«${p.title}» o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true })) deleteProject(p.id);
              }}
              style={styles.icon}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}ni o‘chirish`}
            >
              <Ionicons name="trash-outline" size={18} color={colors.red} />
            </Pressable>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

function Small({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable hitSlop={touchSlop(36)} onPress={onPress} style={styles.small} accessibilityRole="button" accessibilityLabel={a11y}>
      <Text style={styles.smallText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: MIN_TOUCH },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.md, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  small: { paddingHorizontal: spacing.md, minHeight: 36, justifyContent: 'center', borderRadius: radius.sm, backgroundColor: colors.violet + '1F' },
  smallText: { ...typography.subhead, fontWeight: '700', color: colors.violet },
  icon: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
}));
