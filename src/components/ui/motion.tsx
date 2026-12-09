// HARAKAT — ilovadagi animatsiyalar shu yerda (react-native-reanimated, UI oqimida ishlaydi).
//
// Qoida (DESIGN_SYSTEM.md, 8-bo'lim): harakat faqat foydalanuvchi amaliga javob beradi —
// bosish, belgilash, almashtirish. Ekran ochilganda har bo'lim "suzib" chiqmaydi.
// Telefonda "Harakatni kamaytirish" yoqilgan bo'lsa, Reanimated animatsiyalarni o'zi o'chiradi
// (withSpring/withTiming va layout animatsiyalarida standart: ReduceMotion.System).

import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

// Tez, ortiqcha tebranmaydigan prujina — bosish va almashtirish uchun
export const SPRING = { damping: 20, stiffness: 380, mass: 0.7 } as const;
// Progress to'lishi
export const FILL_TIMING = { duration: 650, easing: Easing.out(Easing.cubic) } as const;

// Ro'yxatdan chiqqan qator yo'qoladi, qolganlari silliq joyiga suriladi
export const listExit = FadeOut.duration(160);
export const listLayout = LinearTransition.springify().damping(22).stiffness(260);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number; // bosilganda qanchaga kichrayadi (katta blok uchun 0.98, tugma uchun 0.96)
};

// Bosilganda biroz kichrayadigan Pressable — "bosildi" hissi (opacity o'rniga)
export function PressScale({ style, scaleTo = 0.97, onPressIn, onPressOut, disabled, ...rest }: PressScaleProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        if (!disabled) scale.set(withSpring(scaleTo, SPRING));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, SPRING));
        onPressOut?.(e);
      }}
      style={[style, animated]}
    />
  );
}
