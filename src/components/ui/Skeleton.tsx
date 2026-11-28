// SKELETON — ma'lumot yuklanayotganda kontent o'rnida ko'rinadigan kulrang bloklar.
// Yumshoq "nafas olish" animatsiyasi; telefonda "Harakatni kamaytirish" (Reduce Motion)
// yoqilgan bo'lsa — animatsiyasiz.

import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, View, type DimensionValue, type ViewStyle } from 'react-native';
import { makeStyles, radius, spacing } from '@/theme';

type Props = {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
  style?: ViewStyle;
};

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduce)
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

export function Skeleton({ width = '100%', height = 16, rounded = radius.sm, style }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(0.55));

  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduce]);

  return <Animated.View style={[styles.block, { width, height, borderRadius: rounded, opacity }, style]} />;
}

// Bosh sahifa ko'rinishidagi tayyor skeleton (ilova ochilayotganda)
export function HomeSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.page} accessible accessibilityLabel="Yuklanmoqda">
      <Skeleton width={140} height={14} />
      <Skeleton width={220} height={30} style={{ marginTop: spacing.sm }} />
      <Skeleton height={86} rounded={radius.lg} style={{ marginTop: spacing.lg }} />
      <Skeleton width={160} height={20} style={{ marginTop: spacing.lg }} />
      <Skeleton height={150} rounded={radius.lg} style={{ marginTop: spacing.md }} />
      <Skeleton width={160} height={20} style={{ marginTop: spacing.lg }} />
      <Skeleton height={110} rounded={radius.lg} style={{ marginTop: spacing.md }} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  block: { backgroundColor: colors.surfaceLight },
  page: { flex: 1, padding: spacing.md, paddingTop: 72, backgroundColor: colors.background },
}));
