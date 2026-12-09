// FORMA OSTI — asosiy amal tugmasi ("Saqlash") ekran pastiga yopishadi.
// Uzun formada tugma varaq oxirida qolib ketmaydi; klaviatura ochilsa, KeyboardAvoidingView
// ichida bo'lgani uchun u bilan birga ko'tariladi.
//
//   <KeyboardAvoidingView …>
//     <ScrollView …>…maydonlar…</ScrollView>
//     <FormFooter><Button title="Saqlash" onPress={save} /></FormFooter>
//   </KeyboardAvoidingView>

import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTENT_MAX_WIDTH, makeStyles, spacing } from '@/theme';

export function FormFooter({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: spacing.sm + Math.max(insets.bottom, spacing.sm) }]}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  footer: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm + 4,
    paddingHorizontal: spacing.md,
  },
  inner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: spacing.sm },
}));
