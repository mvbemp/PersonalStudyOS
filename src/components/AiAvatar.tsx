// AI YORDAMCHI AVATARI — ilovaning hamma joyida shu komponent ishlatiladi
// (Bosh sahifa kartochkasi, AI yordamchi ekrani, keyinchalik chat xabarlari).
//
// Rasm doim kvadrat (1:1) bo'ladi va hech qachon cho'zilmaydi.
// expo-image katta rasmni kichraytirganda ham sifatini saqlaydi.

import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { AI_AVATARS, type AiAvatarId } from '@/features/settings/personalization';
import { useSettingsStore } from '@/features/settings/store';
import { makeStyles, useColors } from '@/theme';

export const aiAvatarSource = require('../../assets/images/ai-avatar.png');

type Props = {
  size?: number; // avatar o'lchami (eni = bo'yi)
  rounded?: number; // burchak radiusi; berilmasa — to'liq doira
  variant?: AiAvatarId; // berilmasa — foydalanuvchi tanlagani (Ko'rinish sozlamasi)
};

export function AiAvatar({ size = 48, rounded, variant }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const chosen = useSettingsStore((s) => s.aiAvatar);
  const id = variant ?? chosen;
  const borderRadius = rounded ?? size / 2;
  const icon = AI_AVATARS.find((a) => a.id === id)?.icon;

  if (icon) {
    return (
      <LinearGradient
        colors={[colors.blue, colors.violet]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.wrap, { width: size, height: size, borderRadius }]}
        accessibilityRole="image"
        accessibilityLabel="AI yordamchi avatari"
      >
        <Ionicons name={icon} size={size * 0.52} color={colors.onAccent} />
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius }]} accessibilityRole="image" accessibilityLabel="AI yordamchi avatari">
      <Image
        source={aiAvatarSource}
        // Rasm atrofida shaffof bo'sh joy bor, shuning uchun biroz kattaroq
        // ko'rsatamiz — robot ramkani yaxshiroq to'ldiradi. Nisbat 1:1 qoladi.
        style={{ width: size * 1.25, height: size * 1.25 }}
        contentFit="contain"
        transition={150}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    backgroundColor: colors.violet + '33',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
}));
