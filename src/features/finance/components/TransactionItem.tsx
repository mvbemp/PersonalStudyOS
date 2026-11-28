// Bitta daromad/xarajat qatori.

import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { formatNumber } from '@/lib/money';
import { getCategory, type Transaction } from '../types';

type Props = {
  transaction: Transaction;
  onPress: () => void;
};

export function TransactionItem({ transaction: t, onPress }: Props) {
  const category = getCategory(t.category);
  const isIncome = t.type === 'daromad';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={`${category.label}, ${formatNumber(t.amount)} so‘m. Tahrirlash`}
    >
      <View style={[styles.icon, { backgroundColor: category.color + '26' }]}>
        <Ionicons name={category.icon} size={20} color={category.color} />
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

const styles = StyleSheet.create({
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
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
});
