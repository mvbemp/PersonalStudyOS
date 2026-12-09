// XATO EKRANI — kutilmagan xato bo'lsa, oq ekran o'rniga shu ko'rsatiladi.
// Ma'lumotlar saqlanib qoladi; "Qayta urinish" ekranni qayta chizadi.

import type { ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { AiAvatar } from '@/components/AiAvatar';
import { Button } from '@/components/ui/Button';
import { makeStyles, radius, spacing, typography } from '@/theme';

export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const styles = useStyles();
  return (
    <View style={styles.container} accessibilityRole="alert">
      <AiAvatar size={96} rounded={radius.xl} />
      <Text style={styles.title} accessibilityRole="header">
        Nimadir xato ketdi
      </Text>
      <Text style={styles.text}>
        Ma’lumotlaringiz saqlangan. Qayta urinib ko‘ring — muammo takrorlansa, ilovani yopib qayta oching.
      </Text>
      {__DEV__ ? <Text style={styles.detail}>{error.message}</Text> : null}
      <Button title="Qayta urinish" icon="refresh" onPress={retry} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  title: { ...typography.title2, color: colors.text, textAlign: 'center' },
  text: { ...typography.callout, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  detail: { ...typography.caption, color: colors.red, textAlign: 'center' },
}));
