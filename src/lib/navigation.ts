// EKRANNI YOPISH — orqaga qaytadigan joy bo'lmasa ham (masalan, ilova bildirishnoma yoki
// havola orqali to'g'ridan-to'g'ri shu formada ochilgan bo'lsa) xavfsiz yopadi.

import type { Href, useRouter } from 'expo-router';

type AppRouter = ReturnType<typeof useRouter>;

export function closeScreen(router: AppRouter, fallback: Href = '/'): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
