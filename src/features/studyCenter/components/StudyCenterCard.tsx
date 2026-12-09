// BOSH SAHIFADAGI "AI O'QUV MARKAZI" KARTOCHKASI — bugungi takrorlash va eng yaqin tayyorgarlik.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { todayISO } from '@/lib/dates';
import { isDue } from '@/lib/srs';
import { makeStyles, radius, spacing, typography, useColors } from '@/theme';
import { useCardsStore, useStudyDocsStore } from '../stores';

export function StudyCenterCard() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const cards = useCardsStore((s) => s.cards);
  const docs = useStudyDocsStore((s) => s.docs.length);
  const due = useMemo(() => {
    const today = todayISO();
    return cards.filter((c) => isDue(c.srs, today)).length;
  }, [cards]);

  const subtitle = due > 0 ? `Bugun ${due} ta kartochkani takrorlash kerak` : docs > 0 ? `${docs} ta hujjat · testlar, kartochkalar, GPA` : 'PDF yuklang — AI tushuntiradi, test va kartochka tuzadi';

  return (
    <Pressable
      onPress={() => router.push(due > 0 ? '/oquv-markazi/takrorlash' : '/oquv-markazi')}
      style={({ pressed }) => [styles.card, due > 0 && { borderColor: colors.cyan + '88' }, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityLabel={`AI O‘quv markazi. ${subtitle}`}
    >
      <View style={[styles.icon, { backgroundColor: (due > 0 ? colors.cyan : colors.violet) + '1F' }]}>
        <Ionicons name={due > 0 ? 'repeat' : 'sparkles-outline'} size={22} color={due > 0 ? colors.cyan : colors.violet} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>AI O‘quv markazi</Text>
        <Text style={styles.text} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  icon: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.headline, color: colors.text },
  text: { ...typography.footnote, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
}));
