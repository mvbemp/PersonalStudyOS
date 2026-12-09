// Bitta daromad/xarajat qatori.

import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { formatNumber } from '@/lib/money';
import { getCategory, type Transaction } from '../types';

type Props = {
  transaction: Transaction;
  onPress: () => void;
};

export function TransactionItem({ transaction: t, onPress }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const category = getCategory(t.category);
  const isIncome = t.type === 'daromad';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={`${category.label}, ${formatNumber(t.amount)} so‘m. Tahrirlash`}
    >
      <View style={[styles.icon, { backgroundColor: colors[category.tone] + '26' }]}>
        <Ionicons name={category.icon} size={20} color={colors[category.tone]} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {category.label}
        </Text>
        {t.note ? (
          <Text style={styles.note} numberOfLines={1}>
            {t.note}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.amount, { color: isIncome ? colors.green : colors.text }]}>
        {isIncome ? '+' : '−'}
        {formatNumber(t.amount)}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: textSize.callout,
    fontWeight: '600',
  },
  note: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    marginTop: 2,
  },
  amount: {
    fontSize: textSize.callout,
    fontWeight: '700',
  },
}));
