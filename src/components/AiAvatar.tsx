// AI YORDAMCHI AVATARI — ilovaning hamma joyida shu komponent ishlatiladi
// (Bosh sahifa kartochkasi, AI yordamchi ekrani, keyinchalik chat xabarlari).
//
// Rasm doim kvadrat (1:1) bo'ladi va hech qachon cho'zilmaydi.
// expo-image katta rasmni kichraytirganda ham sifatini saqlaydi.

import { Image } from 'expo-image';
import { View } from 'react-native';
import { makeStyles } from '@/theme';

export const aiAvatarSource = require('../../assets/images/ai-avatar.png');

type Props = {
  size?: number; // avatar o'lchami (eni = bo'yi)
  rounded?: number; // burchak radiusi; berilmasa — to'liq doira
};

export function AiAvatar({ size = 48, rounded }: Props) {
  const styles = useStyles();
  const borderRadius = rounded ?? size / 2;

  return (
    <View
      style={[styles.wrap, { width: size, height: size, borderRadius }]}
      accessibilityRole="image"
      accessibilityLabel="AI yordamchi avatari"
    >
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
