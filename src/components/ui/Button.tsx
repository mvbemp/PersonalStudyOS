// TUGMALAR — ilova bo'ylab bir xil ko'rinishdagi tugmalar.
//   <Button title="Saqlash" onPress={...} />                 — asosiy (ko'k)
//   <Button title="O'chirish" variant="danger" icon="trash-outline" />
//   <FloatingButton title="Qo'shish" onPress={...} />        — ekran pastida suzib turuvchi

import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/constants/modules';
import { colors, radius, spacing } from '@/constants/theme';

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

const variantStyles: Record<Variant, { bg: string; border: string; text: string }> = {
  primary: { bg: colors.blue, border: colors.blue, text: '#FFFFFF' },
  secondary: { bg: colors.surface, border: colors.border, text: colors.text },
  danger: { bg: 'transparent', border: colors.red + '55', text: colors.red },
};

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style }: Props) {
  const v = variantStyles[variant];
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
      <Ionicons name={icon} size={22} color="#FFFFFF" />
      <Text style={[styles.text, { color: '#FFFFFF' }]}>{title}</Text>
    </Pressable>
  );
}

// Ro'yxat ostida suzuvchi tugma uchun qoldiriladigan bo'sh joy
export const FLOATING_BUTTON_SPACE = 120;

const styles = StyleSheet.create({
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
  text: {
    fontSize: 16,
    fontWeight: '700',
  },
});
