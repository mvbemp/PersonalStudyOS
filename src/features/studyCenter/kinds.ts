// Hujjat turlari: ikonka, rang va nomi.

import type { IconName } from '@/constants/modules';
import type { Tone } from '@/theme';
import type { DocKind } from './types';

const KIND_META: Record<DocKind, { icon: IconName; tone: Tone; label: string }> = {
  pdf: { icon: 'document-text-outline', tone: 'red', label: 'PDF' },
  docx: { icon: 'document-outline', tone: 'blue', label: 'Word' },
  txt: { icon: 'reader-outline', tone: 'textMuted', label: 'Matn fayl' },
  image: { icon: 'image-outline', tone: 'pink', label: 'Rasm' },
  note: { icon: 'create-outline', tone: 'amber', label: 'Konspekt' },
  text: { icon: 'clipboard-outline', tone: 'violet', label: 'Joylangan matn' },
};
export const kindMeta = (k: DocKind) => KIND_META[k];
