// SEGMENTED CONTROL — Apple uslubidagi almashtirgich: bitta yo'lak ichida tanlangan qism ajralib turadi.
// Ko'rinishlar orasida almashish uchun (Jadval/Vazifalar, Faol/Bajarilgan, Xarajat/Daromad, rejim).
// Bir nechta variantdan biror QIYMAT tanlash uchun esa ChipSelect ishlatiladi.

import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SPRING } from '@/components/ui/motion';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, touchSlop, typography } from '@/theme';

type Option<T> = { value: T; label: string };

type Props<T> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
};

export function SegmentedControl<T extends string>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  const styles = useStyles();
  // Tanlangan bo'lak foni alohida qatlam: tanlov o'zgarganda yangi joyga sirpanib o'tadi
  const [trackWidth, setTrackWidth] = useState(0);
  const segment = trackWidth ? (trackWidth - TRACK_PAD * 2) / options.length : 0;
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const x = useSharedValue(0);
  const placed = useRef(false);
  useEffect(() => {
    if (!segment) return;
    // Birinchi o'lchovda joyiga darhol qo'yiladi, keyingi tanlovlarda sirpanadi
    x.set(placed.current ? withSpring(index * segment, SPRING) : index * segment);
    placed.current = true;
  }, [x, index, segment]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View style={styles.track} accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
      {segment > 0 && <Animated.View pointerEvents="none" style={[styles.thumb, styles.selected, { width: segment }, thumb]} />}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            hitSlop={touchSlop(36)}
            key={o.value}
            onPress={() => {
              if (selected) return;
              haptics.select();
              onChange(o.value);
            }}
            // O'lcham hali noma'lum bo'lsa (birinchi kadr) — fon bo'lakning o'zida
            style={[styles.segment, selected && !segment && styles.selected]}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
          >
            <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const TRACK_PAD = 3;

const useStyles = makeStyles((colors) => ({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.md,
    padding: TRACK_PAD,
  },
  thumb: {
    position: 'absolute',
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    left: TRACK_PAD,
    borderRadius: radius.sm,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
  },
  selected: {
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  label: { ...typography.subhead, fontWeight: '600', color: colors.textMuted },
  labelSelected: { color: colors.text },
}));
