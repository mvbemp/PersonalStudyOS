// REJA — dars jadvali va vazifalar (imtihonlar ham) bitta joyda.
// Yuqorida almashtirgich: "Jadval" | "Vazifalar".
//   /reja?view=vazifalar — to'g'ridan-to'g'ri vazifalarni ochadi (Bosh sahifadagi "Hammasi")

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ChipSelect } from '@/components/form/ChipSelect';
import { ScheduleView } from '@/features/schedule/components/ScheduleView';
import { TasksView } from '@/features/study/components/TasksView';
import { makeStyles, spacing } from '@/theme';

type View_ = 'jadval' | 'vazifalar';

export default function PlanScreen() {
  const styles = useStyles();
  const params = useLocalSearchParams<{ view?: string }>();
  const requested: View_ = params.view === 'vazifalar' ? 'vazifalar' : 'jadval';

  // URL'dagi so'rov o'zgarsa (masalan, Bosh sahifadan "Hammasi"), ko'rinish ham almashadi
  const [view, setView] = useState<View_>(requested);
  const [lastRequested, setLastRequested] = useState(requested);
  if (requested !== lastRequested) {
    setLastRequested(requested);
    setView(requested);
  }

  return (
    <View style={styles.container}>
      <View style={styles.switcher}>
        <ChipSelect
          options={[
            { value: 'jadval', label: 'Dars jadvali' },
            { value: 'vazifalar', label: 'Vazifalar' },
          ]}
          value={view}
          onChange={setView}
          equalWidth
        />
      </View>
      {view === 'jadval' ? <ScheduleView /> : <TasksView />}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  switcher: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
}));
