// Matn kiritish maydoni: tepasida nom (label), pastida kiritish oynasi.
// Barcha formalarda bir xil ko'rinish uchun shu komponentdan foydalanamiz.

import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';

type Props = TextInputProps & {
  label: string;
  optional?: boolean; // "(ixtiyoriy)" yozuvini ko'rsatish
};

export function TextField({ label, optional, style, ...inputProps }: Props) {
  return (
    <View style={styles.field}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {optional && <Text style={styles.optional}> (ixtiyoriy)</Text>}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textMuted + '99'}
        selectionColor={colors.blue}
        style={[styles.input, style]}
        {...inputProps}
      />
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
});

const styles = StyleSheet.create({
  field: {
    flex: 1,
    marginBottom: spacing.md,
  },
  label: fieldStyles.label,
  optional: {
    fontWeight: '400',
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
});
