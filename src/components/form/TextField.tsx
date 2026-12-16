import type { ReactNode } from 'react';
// Matn kiritish maydoni: tepasida nom (label), pastida kiritish oynasi.
// Barcha formalarda bir xil ko'rinish uchun shu komponentdan foydalanamiz.

import { type StyleProp, type TextInputProps, type TextStyle, View, type ViewStyle } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';

type Props = TextInputProps & {
  label: string;
  optional?: boolean; // "(ixtiyoriy)" yozuvini ko'rsatish
  containerStyle?: StyleProp<ViewStyle>; // tashqi quti (masalan, qatorda yonma-yon turish uchun { flex: 1 })
};

export function TextField({ label, optional, style, containerStyle, ...inputProps }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={[styles.field, containerStyle]}>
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

// Maydon nomi (forma ichidagi kichik sarlavha) — rejimga mos rangda
export function FieldLabel({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const styles = useStyles();
  return <Text style={[styles.label, style]}>{children}</Text>;
}

const useStyles = makeStyles((colors) => ({
  // flex: 1 bu yerda BO'LMASLIGI kerak: brauzerda (Telegram Mini App) ustun ichida maydonlar
  // cho'zilib/siqilib, pastdagi elementlar ustiga chiqib qolardi. Qatorda kerak bo'lsa — containerStyle.
  field: {
    marginBottom: spacing.md,
  },
  label: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  optional: {
    fontWeight: '400',
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: textSize.body,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
}));
