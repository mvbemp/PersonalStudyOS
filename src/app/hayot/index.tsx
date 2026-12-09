// LIFE OS — shaxsiy hayot modullari. Har biri ixtiyoriy: shu yerda yoqiladi/o'chiriladi
// (o'chirilsa ham ma'lumot saqlanadi). Sog'liq modullari (sport, suv, uyqu) AI'ga yuborilmaydi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import { Notice, useBlockStyles } from '@/components/ui/Blocks';
import { upcomingDates } from '@/features/lifeos/life';
import { useHealthStore, useLifeStore } from '@/features/lifeos/store';
import { LIFE_MODULES, type LifeModule } from '@/features/lifeos/types';
import { todayISO } from '@/lib/dates';
import { useColors } from '@/theme';

const ROUTE: Record<LifeModule, Href> = {
  maqsadlar: '/samaradorlik',
  odatlar: '/samaradorlik',
  kundalik: '/hayot/kundalik',
  goyalar: { pathname: '/hujjatlar/konspekt', params: { tur: 'goya' } },
  xaridlar: '/hayot/xaridlar',
  kitoblar: { pathname: '/hujjatlar/konspekt', params: { tur: 'kitob' } },
  loyihalar: '/hayot/loyihalar',
  sanalar: '/hayot/sanalar',
  sport: { pathname: '/hayot/salomatlik', params: { tab: 'sport' } },
  suv: { pathname: '/hayot/salomatlik', params: { tab: 'suv' } },
  uyqu: { pathname: '/hayot/salomatlik', params: { tab: 'uyqu' } },
};

export default function LifeHub() {
  const s = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const { modules, setModule, journal, shopping, projects, dates } = useLifeStore(
    useShallow((x) => ({ modules: x.modules, setModule: x.setModule, journal: x.journal, shopping: x.shopping, projects: x.projects, dates: x.dates })),
  );
  const { waterLog, water } = useHealthStore(useShallow((x) => ({ waterLog: x.waterLog, water: x.water })));
  const today = todayISO();
  const enabled = LIFE_MODULES.filter((m) => modules[m.id]);
  const soon = upcomingDates(dates, today, 14);

  const summary = (id: LifeModule): string | undefined => {
    if (id === 'kundalik') return journal.some((j) => j.date === today) ? 'Bugun yozildi ✓' : 'Bugun hali yozilmagan';
    if (id === 'xaridlar') return `${shopping.filter((i) => !i.done).length} ta olinadi`;
    if (id === 'loyihalar') return `${projects.filter((p) => p.status !== 'tugadi').length} ta faol`;
    if (id === 'sanalar') return soon[0] ? `${soon[0].item.title} — ${soon[0].days === 0 ? 'bugun' : `${soon[0].days} kun`}` : 'Yaqin sana yo‘q';
    if (id === 'suv') return `${waterLog[today] ?? 0}/${water.goal} stakan`;
    return undefined;
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {enabled.length === 0 ? (
        <Notice icon="sparkles-outline" tone="violet">
          Life OS — kundalik, xaridlar, loyihalar, muhim sanalar, sport, suv va uyqu. Keraklilarini pastda yoqing — qolganlari ko‘rinmaydi.
        </Notice>
      ) : (
        <ListSection title="Mening modullarim">
          {enabled.map((m, i) => (
            <ListRow key={m.id} icon={m.icon} tone={m.tone} title={m.label} subtitle={summary(m.id)} onPress={() => router.push(ROUTE[m.id])} last={i === enabled.length - 1} />
          ))}
        </ListSection>
      )}

      <ListSection title="Modullarni yoqish">
        {LIFE_MODULES.map((m, i) => (
          <ListRow
            key={m.id}
            icon={m.icon}
            tone={modules[m.id] ? m.tone : 'textMuted'}
            title={m.label}
            subtitle={m.health ? 'Sog‘liq — AI’ga yuborilmaydi' : undefined}
            last={i === LIFE_MODULES.length - 1}
            right={<Switch value={!!modules[m.id]} onValueChange={(v) => setModule(m.id, v)} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel={`${m.label} moduli`} />}
          />
        ))}
      </ListSection>
      <View style={s.row}>
        <Ionicons name="medkit-outline" size={16} color={colors.textMuted} />
        <Text style={[s.muted, s.flex]}>Sog‘liq bo‘limlari faqat shaxsiy kuzatuv uchun — tibbiy tashxis yoki maslahat emas. Muammo bo‘lsa shifokorga murojaat qiling.</Text>
      </View>
    </ScrollView>
  );
}
