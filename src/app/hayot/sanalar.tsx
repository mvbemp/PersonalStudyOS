// MUHIM SANALAR — tug'ilgan kunlar, yubileylar, muddatlar (yillik takror), oldindan eslatma.

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { nextOccurrence, upcomingDates } from '@/features/lifeos/life';
import { useLifeStore } from '@/features/lifeos/store';
import { useSettingsStore } from '@/features/settings/store';
import { formatShortDate, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, useColors } from '@/theme';

const REMIND = [
  { value: -1, label: 'Yo‘q' },
  { value: 0, label: 'O‘sha kuni' },
  { value: 1, label: '1 kun oldin' },
  { value: 3, label: '3 kun' },
  { value: 7, label: '1 hafta' },
];

export default function DatesScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const { dates, addDate, deleteDate } = useLifeStore(useShallow((x) => ({ dates: x.dates, addDate: x.addDate, deleteDate: x.deleteDate })));
  const remindersOn = useSettingsStore((x) => x.reminders.enabled);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [yearly, setYearly] = useState(true);
  const [remind, setRemind] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const today = todayISO();
  const soon = useMemo(() => upcomingDates(dates, today, 366), [dates, today]);

  const add = () => {
    if (!date) return setError('Sanani tanlang');
    if (!addDate({ title, date, yearly, remindDays: remind < 0 ? null : remind })) return setError('Nomini yozing');
    haptics.success();
    setTitle('');
    setDate(null);
    setError(null);
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {soon.length ? (
        <>
          <SectionTitle>Yaqinlashayotgan</SectionTitle>
          <Card>
            {soon.map(({ item, date: d, days, years }) => (
              <View key={item.id} style={s.row}>
                <Ionicons name="gift-outline" size={20} color={days <= 7 ? colors.red : colors.violet} />
                <View style={s.flex}>
                  <Text style={s.text}>
                    {item.title}
                    {years ? ` · ${years} yil` : ''}
                  </Text>
                  <Text style={s.muted}>
                    {formatShortDate(d)} · {days === 0 ? 'bugun!' : `${days} kun qoldi`}
                  </Text>
                </View>
                <Pressable onPress={() => deleteDate(item.id)} style={styles.icon} accessibilityRole="button" accessibilityLabel={`${item.title}ni o‘chirish`}>
                  <Ionicons name="close" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            ))}
          </Card>
        </>
      ) : null}
      {dates.filter((d) => !nextOccurrence(d, today)).length ? <Text style={s.muted}>O‘tib ketgan bir martalik sanalar ro‘yxatda ko‘rsatilmaydi.</Text> : null}

      <SectionTitle>Yangi sana</SectionTitle>
      <Card>
        <TextField label="Nomi" value={title} onChangeText={setTitle} placeholder="Masalan: Onamning tug‘ilgan kuni" maxLength={80} />
        <DateField label="Sana" value={date} onChange={setDate} quickOptions={[]} />
        <View style={s.between}>
          <Text style={[s.text, s.flex]}>Har yili takrorlanadi</Text>
          <Switch value={yearly} onValueChange={setYearly} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Har yili takrorlanadi" />
        </View>
        <FieldLabel>Eslatma</FieldLabel>
        <ChipSelect options={REMIND} value={remind} onChange={setRemind} />
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title="Qo‘shish" icon="add" onPress={add} />
      </Card>
      {!remindersOn ? <Notice icon="notifications-off-outline">Eslatma kelishi uchun Profil → Eslatmalar bo‘limida eslatmalarni yoqing.</Notice> : null}
    </ScrollView>
  );
}

const useStyles = makeStyles(() => ({
  icon: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
}));
