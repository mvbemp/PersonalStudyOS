// REJA (Smart Planner) — kalendar, dars jadvali va vazifalar bitta joyda.
// Yuqorida almashtirgich: "Kalendar" | "Jadval" | "Vazifalar".
//   /reja?view=vazifalar — to'g'ridan-to'g'ri vazifalarni ochadi (Bosh sahifadagi "Hammasi")

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { CalendarView } from '@/features/planner/components/CalendarView';
import { ScheduleView } from '@/features/schedule/components/ScheduleView';
import { TasksView } from '@/features/study/components/TasksView';
import { makeStyles, readableWidth, spacing } from '@/theme';

type View_ = 'kalendar' | 'jadval' | 'vazifalar';

export default function PlanScreen() {
  const styles = useStyles();
  const params = useLocalSearchParams<{ view?: string }>();
  const requested: View_ = params.view === 'vazifalar' || params.view === 'jadval' ? params.view : 'kalendar';

  // URL'dagi so'rov o'zgarsa (masalan, Bosh sahifadan "Hammasi"), ko'rinish ham almashadi
  const [view, setView] = useState<View_>(requested);
  const [lastRequested, setLastRequested] = useState(requested);
  if (requested !== lastRequested) {
    setLastRequested(requested);
    setView(requested);
  }

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <View style={styles.switcher}>
          <SegmentedControl
            options={[
              { value: 'kalendar', label: 'Kalendar' },
              { value: 'jadval', label: 'Jadval' },
              { value: 'vazifalar', label: 'Vazifalar' },
            ]}
            value={view}
            onChange={setView}
            accessibilityLabel="Reja bo‘limi"
          />
        </View>
        {view === 'kalendar' ? <CalendarView /> : view === 'jadval' ? <ScheduleView /> : <TasksView />}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, ...readableWidth },
  switcher: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
}));
