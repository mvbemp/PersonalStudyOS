// TEZKOR QO'SHISH — Bosh sahifadagi "+" tugmasi ochadigan pastki oyna.
// Bir bosishda: dars, vazifa, imtihon, xarajat, daromad, konspekt yoki masala rasmi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Modal, Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/constants/modules';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';

type Item = { key: string; label: string; icon: IconName; tone: Tone; href: Href };

const ITEMS: Item[] = [
  { key: 'dars', label: 'Dars', icon: 'calendar-outline', tone: 'cyan', href: '/dars-jadvali/dars' },
  { key: 'vazifa', label: 'Vazifa', icon: 'checkbox-outline', tone: 'blue', href: '/mening-oqishim/vazifa' },
  { key: 'imtihon', label: 'Imtihon', icon: 'school-outline', tone: 'violet', href: { pathname: '/mening-oqishim/vazifa', params: { kind: 'imtihon' } } },
  { key: 'xarajat', label: 'Xarajat', icon: 'arrow-up-circle-outline', tone: 'red', href: { pathname: '/moliya/amal', params: { type: 'xarajat' } } },
  { key: 'daromad', label: 'Daromad', icon: 'arrow-down-circle-outline', tone: 'green', href: { pathname: '/moliya/amal', params: { type: 'daromad' } } },
  { key: 'konspekt', label: 'Konspekt', icon: 'create-outline', tone: 'amber', href: '/hujjatlar/konspekt' },
  { key: 'rasm', label: 'Masala rasmi', icon: 'camera-outline', tone: 'pink', href: { pathname: '/ai', params: { rasm: '1' } } },
  { key: 'skaner', label: 'Skaner', icon: 'scan-outline', tone: 'cyan', href: '/skaner' },
  { key: 'maruza', label: 'Ma’ruza yozish', icon: 'mic-outline', tone: 'red', href: '/maruza/yozish' },
];

type Props = { visible: boolean; onClose: () => void };

export function QuickAddSheet({ visible, onClose }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const open = (item: Item) => {
    haptics.tap();
    onClose();
    router.push(item.href);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Yopish" accessibilityRole="button" />
      <View style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]} accessibilityViewIsModal>
        <View style={styles.handle} />
        <Text style={styles.title} accessibilityRole="header">
          Tezkor qo‘shish
        </Text>
        <View style={styles.grid}>
          {ITEMS.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => open(item)}
              style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityLabel={`${item.label} qo‘shish`}
            >
              <View style={[styles.itemIcon, { backgroundColor: colors[item.tone] + '1F' }]}>
                <Ionicons name={item.icon} size={24} color={colors[item.tone]} />
              </View>
              <Text style={styles.itemLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={onClose} style={styles.cancel} accessibilityRole="button">
          <Text style={styles.cancelText}>Bekor qilish</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: colors.dim },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    shadowColor: colors.shadow,
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 16,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: radius.full, backgroundColor: colors.border, marginBottom: spacing.md },
  title: { ...typography.headline, color: colors.text, textAlign: 'center', marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  item: { width: '25%', alignItems: 'center', gap: 6, minHeight: MIN_TOUCH },
  itemIcon: { width: 54, height: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  itemLabel: { ...typography.caption, color: colors.text, textAlign: 'center' },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH, marginTop: spacing.md },
  cancelText: { ...typography.headline, color: colors.blue },
}));
