// Bir nechta variantdan bittasini tanlash (tugmachalar ko'rinishida).
// Masalan: hafta kuni yoki dars turi.

import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { makeStyles, radius, spacing, textSize, touchSlop } from '@/theme';

type Option<T> = {
  value: T;
  label: string;
};

type Props<T> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  equalWidth?: boolean; // true — barcha tugmalar bir xil enli (hafta kunlari uchun)
};

export function ChipSelect<T extends string | number>({
  options,
  value,
  onChange,
  equalWidth,
}: Props<T>) {
  const styles = useStyles();
  return (
    <View style={[styles.row, !equalWidth && styles.wrap]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            hitSlop={touchSlop(36)}
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            style={[styles.chip, equalWidth && styles.equal, selected && styles.selected]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  wrap: {
    flexWrap: 'wrap',
  },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  equal: {
    flex: 1,
    paddingHorizontal: 0,
  },
  selected: {
    backgroundColor: colors.blue,
    borderColor: colors.blue,
  },
  label: {
    color: colors.textMuted,
    fontSize: textSize.subhead,
    fontWeight: '600',
  },
  labelSelected: {
    color: colors.onAccent,
  },
}));
