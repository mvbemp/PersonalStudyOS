// Bilimlar bazasidagi yozuv turlarining ko'rinishi (ikonka, rang).

import type { IconName } from '@/constants/modules';
import { NOTE_KINDS } from '@/features/documents/types';
import type { Tone } from '@/theme/palette';
import type { KItem } from './knowledge';

export const KIND_META: Record<KItem['kind'], { label: string; icon: IconName; tone: Tone }> = {
  ...(Object.fromEntries(NOTE_KINDS.map((k) => [k.value, { label: k.label, icon: k.icon, tone: k.tone }])) as Record<(typeof NOTE_KINDS)[number]['value'], { label: string; icon: IconName; tone: Tone }>),
  hujjat: { label: 'Hujjat', icon: 'library-outline', tone: 'pink' },
};
