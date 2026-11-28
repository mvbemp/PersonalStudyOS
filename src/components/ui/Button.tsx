// TUGMALAR — ilova bo'ylab bir xil ko'rinishdagi tugmalar.
//   <Button title="Saqlash" onPress={...} />                 — asosiy (ko'k)
//   <Button title="O'chirish" variant="danger" icon="trash-outline" />
//   <FloatingButton title="Qo'shish" onPress={...} />        — ekran pastida suzib turuvchi

import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, Text, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/constants/modules';
import { makeStyles, radius, spacing, useColors, type Colors } from '@/theme';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

function variantColors(variant: Variant, colors: Colors) {
  switch (variant) {
    case 'primary':
      return { bg: colors.blue, border: colors.blue, text: colors.onAccent };
    case 'secondary':
      return { bg: colors.surface, border: colors.border, text: colors.text };
    case 'danger':
      return { bg: 'transparent', border: colors.red + '55', text: colors.red };
  }
}

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const v = variantColors(variant, colors);
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: v.bg, borderColor: v.border },
        inactive && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={v.text} />}
          <Text style={[styles.text, { color: v.text }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function FloatingButton({ title, onPress, icon = 'add' }: { title: string; onPress: () => void; icon?: IconName }) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        styles.floating,
        { bottom: spacing.md + insets.bottom },
        pressed && { opacity: 0.85 },
      ]}
    >
      <Ionicons name={icon} size={22} color={colors.onAccent} />
      <Text style={[styles.text, styles.floatingText]}>{title}</Text>
    </Pressable>
  );
}

// Ro'yxat ostida suzuvchi tugma uchun qoldiriladigan bo'sh joy
export const FLOATING_BUTTON_SPACE = 120;

const useStyles = makeStyles((colors) => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: 15,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  floating: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.blue,
    borderColor: colors.blue,
  },
  floatingText: { color: colors.onAccent },
  text: {
    fontSize: 16,
    fontWeight: '700',
  },
}));
