// MA'RUZALAR — yozuvlar ro'yxati (fan, davomiylik, holat). Yangi yozuv — mikrofon bilan.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FloatingButton, FLOATING_BUTTON_SPACE } from '@/components/ui/Button';
import { Card, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatClock } from '@/features/recorder/lecture';
import { useLectureStore } from '@/features/recorder/store';
import { formatShortDate, toISODate } from '@/lib/dates';
import { useColors } from '@/theme';

const STATUS = { yozildi: 'Matnga aylantirilmagan', matnga: 'Matnga aylantirilmoqda…', tayyor: 'Matn tayyor', xato: 'Xato' } as const;

export default function LecturesScreen() {
  const s = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const lectures = useLectureStore((x) => x.lectures);
  const [subject, setSubject] = useState('Hammasi');
  const subjects = useMemo(() => ['Hammasi', ...new Set(lectures.map((l) => l.subject).filter(Boolean))], [lectures]);
  const visible = subject === 'Hammasi' ? lectures : lectures.filter((l) => l.subject === subject);

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        {subjects.length > 2 ? <ChipSelect options={subjects.map((x) => ({ value: x, label: x }))} value={subject} onChange={setSubject} /> : null}
        {visible.length === 0 ? (
          <EmptyState icon="mic-outline" title="Yozuv yo‘q" text="Ma’ruzani yozib oling — AI uni vaqt belgili matnga, konspekt, test va kartochkalarga aylantiradi" />
        ) : (
          visible.map((l) => (
            <Card key={l.id} onPress={() => router.push({ pathname: '/maruza/yozuv', params: { id: l.id } })} label={`${l.title}, ${formatClock(l.durationSec)}`}>
              <View style={s.row}>
                <Ionicons name={l.status === 'tayyor' ? 'document-text' : 'mic'} size={20} color={l.status === 'tayyor' ? colors.green : colors.red} />
                <Text style={[s.title, s.flex]} numberOfLines={1}>
                  {l.title}
                </Text>
                <Text style={s.muted}>{formatClock(l.durationSec)}</Text>
              </View>
              <Text style={s.muted}>{[l.subject, formatShortDate(toISODate(new Date(l.createdAt))), STATUS[l.status]].filter(Boolean).join(' · ')}</Text>
            </Card>
          ))
        )}
      </ScrollView>
      <FloatingButton title="Yangi yozuv" icon="mic" onPress={() => router.push('/maruza/yozish')} />
    </View>
  );
}
