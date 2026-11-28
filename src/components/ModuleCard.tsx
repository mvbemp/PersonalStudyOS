// Bosh sahifadagi bitta bo'lim kartochkasi (ikonka + nom).
// Bosilganda tegishli ekranga o'tadi.
//
// Barcha kartochkalar bir xil o'lchamda: ikonka bir xil balandlikda,
// nom uchun esa doim 2 qatorlik joy ajratilgan — shunda nomi qisqa yoki
// uzun bo'lishidan qat'i nazar, hammasi bir tekis turadi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { AiAvatar } from '@/components/AiAvatar';
import type { StudyModule } from '@/constants/modules';
import { makeStyles, radius, spacing, useColors } from '@/theme';

type Props = {
  item: StudyModule;
};

const ICON_SIZE = 52;

export function ModuleCard({ item }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push(item.href)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      {item.showAiAvatar ? (
        <AiAvatar size={ICON_SIZE} rounded={radius.md} />
      ) : (
        <View style={[styles.iconWrap, { backgroundColor: colors[item.tone] + '33' }]}>
          <Ionicons name={item.icon} size={26} color={colors[item.tone]} />
        </View>
      )}
      <View style={styles.titleBox}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
  iconWrap: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Nom uchun doim 2 qatorlik joy — kartochkalar balandligi bir xil bo'ladi
  titleBox: {
    height: 40,
    marginTop: spacing.sm,
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 17,
  },
}));
