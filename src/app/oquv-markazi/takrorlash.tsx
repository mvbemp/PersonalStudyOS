// TAKRORLASH SEANSI — kartochka old tomoni → "Javobni ko'rsatish" → baho (Qayta/Qiyin/Yaxshi/Oson).
// "Qayta" bosilgan kartochka shu seans oxirida yana chiqadi. Keyingi sana avtomatik hisoblanadi.
//   ?deck=ID — faqat shu to'plam;  ?all=1 — muddati kelmaganlarini ham ko'rib chiqish

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Card, ProgressBar, Stat, useStudyStyles } from '@/features/studyCenter/components/ui';
import { useCardsStore } from '@/features/studyCenter/stores';
import { daysBetween, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';
import { isDue, RATINGS, review, type Rating } from '@/lib/srs';
import { makeStyles, radius, spacing, typography, useColors, type Tone } from '@/theme';

const MAX_SESSION = 50;
const RATING_TONE: Record<Rating, Tone> = { qayta: 'red', qiyin: 'amber', yaxshi: 'green', oson: 'blue' };

export default function ReviewScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { deck, all } = useLocalSearchParams<{ deck?: string; all?: string }>();
  const reviewCard = useCardsStore((x) => x.reviewCard);
  const today = todayISO();

  // Seans boshida navbat bir marta tuziladi
  const [queue, setQueue] = useState<string[]>(() =>
    useCardsStore
      .getState()
      .cards.filter((c) => (!deck || c.deckId === deck) && (all === '1' || isDue(c.srs, today)))
      .sort((a, b) => (a.srs.due < b.srs.due ? -1 : 1))
      .slice(0, MAX_SESSION)
      .map((c) => c.id),
  );
  const [initial] = useState(queue.length);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState<Record<Rating, number>>({ qayta: 0, qiyin: 0, yaxshi: 0, oson: 0 });
  const card = useCardsStore((x) => x.cards.find((c) => c.id === queue[0]));

  const rate = (r: Rating) => {
    if (!card) return;
    haptics.tap();
    reviewCard(card.id, r, today);
    setStats((st) => ({ ...st, [r]: st[r] + 1 }));
    setFlipped(false);
    setQueue((q) => (r === 'qayta' ? [...q.slice(1), q[0]] : q.slice(1)));
  };

  if (!card) {
    const done = stats.qiyin + stats.yaxshi + stats.oson;
    return (
      <ScrollView style={s.container} contentContainerStyle={s.content}>
        <Stack.Screen options={{ title: 'Takrorlash' }} />
        <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
          <View style={[styles.doneIcon, { backgroundColor: colors.green + '1F' }]}>
            <Ionicons name={initial ? 'trophy-outline' : 'checkmark-done-outline'} size={30} color={colors.green} />
          </View>
          <Text style={s.title}>{initial ? 'Bugungi takrorlash tugadi!' : 'Hozircha takrorlash kerak emas'}</Text>
          <Text style={[s.muted, { textAlign: 'center' }]}>{initial ? 'Keyingi kartochkalar o‘z vaqtida eslatiladi.' : 'Barcha kartochkalar keyingi kunlarga rejalashtirilgan.'}</Text>
        </Card>
        {initial > 0 && (
          <Card style={{ flexDirection: 'row' }}>
            <Stat value={String(done)} label="eslandi" tone="green" />
            <Stat value={String(stats.qayta)} label="qayta ko‘rildi" tone="red" />
          </Card>
        )}
        <Button title="Orqaga" onPress={() => closeScreen(router, '/oquv-markazi/kartochkalar')} />
      </ScrollView>
    );
  }

  const preview = (r: Rating) => {
    if (r === 'qayta') return 'hozir';
    const d = daysBetween(today, review(card.srs, r, today).due);
    return d === 1 ? '1 kun' : d < 30 ? `${d} kun` : `${Math.round(d / 30)} oy`;
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: `Takrorlash · ${queue.length} qoldi` }} />
      <ProgressBar percent={initial ? ((initial - Math.min(queue.length, initial)) / initial) * 100 : 0} tone="cyan" />
      <Pressable
        onPress={() => setFlipped(true)}
        disabled={flipped}
        style={[styles.card, flipped && { borderColor: colors.cyan }]}
        accessibilityRole="button"
        accessibilityLabel={flipped ? `Javob: ${card.back}` : `Savol: ${card.front}. Javobni ko‘rish uchun bosing`}
      >
        {card.topic ? <Text style={s.muted}>{card.topic}</Text> : null}
        <Text style={styles.front}>{card.front}</Text>
        {flipped ? (
          <>
            <View style={styles.divider} />
            <Text style={styles.back}>{card.back}</Text>
          </>
        ) : (
          <Text style={[s.muted, { marginTop: spacing.lg }]}>Javobni eslab ko‘ring, keyin bosing</Text>
        )}
      </Pressable>

      {flipped ? (
        <View style={styles.ratings}>
          {RATINGS.map((r) => (
            <Pressable key={r.value} onPress={() => rate(r.value)} style={({ pressed }) => [styles.rating, { borderColor: colors[RATING_TONE[r.value]] }, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={`${r.label}, keyingisi ${preview(r.value)}`}>
              <Text style={[styles.ratingLabel, { color: colors[RATING_TONE[r.value]] }]}>{r.label}</Text>
              <Text style={s.muted}>{preview(r.value)}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Button title="Javobni ko‘rsatish" icon="eye-outline" onPress={() => setFlipped(true)} />
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  doneIcon: { width: 64, height: 64, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  card: { minHeight: 260, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  front: { ...typography.title3, color: colors.text, textAlign: 'center', lineHeight: 28 },
  divider: { height: 1, alignSelf: 'stretch', backgroundColor: colors.border, marginVertical: spacing.sm },
  back: { ...typography.body, color: colors.text, textAlign: 'center', lineHeight: 24 },
  ratings: { flexDirection: 'row', gap: spacing.sm },
  rating: { flex: 1, minHeight: 60, borderRadius: radius.md, borderWidth: 1.5, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 2 },
  ratingLabel: { ...typography.callout, fontWeight: '700' },
}));
