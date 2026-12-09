// XARIDLAR RO'YXATI — nom, miqdor, taxminiy narx; olinganini belgilash; xohlasangiz xarajat sifatida yozish.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { Card, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { shoppingTotal } from '@/features/lifeos/life';
import { useLifeStore } from '@/features/lifeos/store';
import { haptics } from '@/lib/haptics';
import { formatAmountInput, formatMoney, parseAmountInput } from '@/lib/money';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';

export default function ShoppingScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { items, addShop, toggleShop, deleteShop, clearBought } = useLifeStore(useShallow((x) => ({ items: x.shopping, addShop: x.addShop, toggleShop: x.toggleShop, deleteShop: x.deleteShop, clearBought: x.clearBought })));
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const sum = shoppingTotal(items);
  const bought = items.filter((i) => i.done);

  const add = () => {
    if (!addShop(title, '', price ? parseAmountInput(price) : null)) return setError(title.trim() ? 'Bu ro‘yxatda bor' : 'Nomini yozing');
    setTitle('');
    setPrice('');
    setError(null);
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.row}>
        <TextInput value={title} onChangeText={setTitle} onSubmitEditing={add} placeholder="Non, sut, daftar…" placeholderTextColor={colors.textMuted} style={[styles.input, { flex: 2, minWidth: 0 }]} maxLength={80} accessibilityLabel="Xarid nomi" />
        <TextInput value={price} onChangeText={(t) => setPrice(formatAmountInput(t))} placeholder="Narx" placeholderTextColor={colors.textMuted} keyboardType="number-pad" style={[styles.input, { flex: 1, minWidth: 0 }]} accessibilityLabel="Taxminiy narx" />
        <Pressable onPress={add} style={styles.add} accessibilityRole="button" accessibilityLabel="Ro‘yxatga qo‘shish">
          <Ionicons name="add" size={22} color={colors.onAccent} />
        </Pressable>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
      {items.length === 0 ? (
        <EmptyState icon="cart-outline" title="Ro‘yxat bo‘sh" text="Bozorga borishdan oldin kerakli narsalarni yozing" />
      ) : (
        <Card>
          {items.map((i) => (
            <View key={i.id} style={s.row}>
              <Pressable
                onPress={() => {
                  haptics.tap();
                  toggleShop(i.id);
                }}
                style={styles.check}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: i.done }}
                accessibilityLabel={i.title}
              >
                <Ionicons name={i.done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={i.done ? colors.green : colors.textMuted} />
              </Pressable>
              <Text style={[s.text, s.flex, i.done && styles.done]}>{i.title}</Text>
              {i.price !== null ? <Text style={s.muted}>{formatMoney(i.price)}</Text> : null}
              <Pressable onPress={() => deleteShop(i.id)} style={styles.check} accessibilityRole="button" accessibilityLabel={`${i.title}ni o‘chirish`}>
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          {sum.planned ? <Text style={s.muted}>Taxminan: {formatMoney(sum.planned)} · olingani {formatMoney(sum.bought)}</Text> : null}
        </Card>
      )}
      {bought.length ? (
        <View style={s.row}>
          <View style={s.flex}>
            <Button title="Olinganlarni tozalash" variant="secondary" icon="trash-outline" onPress={clearBought} />
          </View>
          {sum.bought ? (
            <View style={s.flex}>
              <Button title="Xarajatga yozish" variant="secondary" icon="wallet-outline" onPress={() => router.push({ pathname: '/moliya/amal', params: { type: 'xarajat' } })} />
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: MIN_TOUCH },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.md, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
}));
