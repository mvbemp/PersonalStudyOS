// O'QUV YO'L XARITALARI — ro'yxat va progress. Yangi xarita: mavzu, daraja, maqsad, muddat, kunlik vaqt.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { FloatingButton, FLOATING_BUTTON_SPACE } from '@/components/ui/Button';
import { Card, ProgressBar, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { pathProgress } from '@/features/learningPath/plan';
import { useLearningPathStore } from '@/features/learningPath/store';
import { formatShortDate, todayISO } from '@/lib/dates';
import { useColors } from '@/theme';

const STATUS = { oldinda: { label: 'Rejadan oldinda', tone: 'green' }, rejada: { label: 'Rejada', tone: 'blue' }, ortda: { label: 'Ortda qolmoqda', tone: 'amber' }, tugadi: { label: 'Tugadi 🎉', tone: 'green' } } as const;

export default function PathsScreen() {
  const s = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const paths = useLearningPathStore((x) => x.paths);
  const today = todayISO();
  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        {paths.length === 0 ? (
          <EmptyState icon="map-outline" title="Yo‘l xaritasi yo‘q" text="Istalgan mavzu yoki ko‘nikmani — Python, IELTS, organik kimyo — haftalik reja va kunlik vazifalar bilan o‘rganing" />
        ) : (
          paths.map((p) => {
            const pr = pathProgress(p, today);
            const st = STATUS[pr.status];
            return (
              <Card key={p.id} onPress={() => router.push({ pathname: '/yol-xaritasi/reja', params: { id: p.id } })} label={`${p.topic}. ${pr.percent}% bajarildi. ${st.label}`}>
                <View style={s.between}>
                  <Text style={[s.title, s.flex]} numberOfLines={1}>
                    {p.topic}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>
                <ProgressBar percent={pr.percent} tone={st.tone} />
                <Text style={s.muted}>
                  {pr.done}/{pr.total} vazifa · {p.weeks.length} hafta · muddat {formatShortDate(p.deadline)} · <Text style={{ color: colors[st.tone] }}>{st.label}</Text>
                </Text>
              </Card>
            );
          })
        )}
      </ScrollView>
      <FloatingButton title="Yangi yo‘l xaritasi" icon="add" onPress={() => router.push('/yol-xaritasi/yangi')} />
    </View>
  );
}
