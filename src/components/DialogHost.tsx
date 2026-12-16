// Ilova ichidagi oyna (Telegram Mini App uchun) — navbatdagi birinchi so'rovni ko'rsatadi.

import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { answerDialog, useDialogStore } from '@/lib/inAppDialog';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';

export function DialogHost() {
  const styles = useStyles();
  const colors = useColors();
  const req = useDialogStore((s) => s.queue[0]);
  if (!req) return null;
  const cancel = req.buttons.find((b) => b.style === 'cancel');
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Pressable style={styles.backdrop} onPress={() => answerDialog(req.id, cancel ? cancel.value : true)} accessibilityLabel="Yopish" />
      <View style={styles.box} accessibilityRole="alert">
        <Text style={styles.title}>{req.title}</Text>
        {req.message ? (
          <ScrollView style={{ maxHeight: 320 }}>
            <Text style={styles.message}>{req.message}</Text>
          </ScrollView>
        ) : null}
        <View style={styles.buttons}>
          {req.buttons.map((b) => {
            const primary = b.style !== 'cancel';
            const bg = !primary ? colors.surfaceLight : b.style === 'destructive' ? colors.red : colors.blue;
            return (
              <Pressable
                key={b.text}
                onPress={() => answerDialog(req.id, b.value)}
                style={({ pressed }) => [styles.button, { backgroundColor: bg }, pressed && { opacity: 0.8 }]}
                accessibilityRole="button"
                accessibilityLabel={b.text}
              >
                <Text style={[styles.buttonText, { color: primary ? colors.onAccent : colors.text }]}>{b.text}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, zIndex: 1000 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  box: { width: '100%', maxWidth: 380, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  title: { ...typography.headline, color: colors.text },
  message: { ...typography.callout, color: colors.textMuted, lineHeight: 21 },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  button: { flex: 1, minHeight: MIN_TOUCH, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  buttonText: { ...typography.callout, fontWeight: '700' },
}));
