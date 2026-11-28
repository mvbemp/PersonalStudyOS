// Ikonka nomlari turi (Ionicons) — butun ilovada ishlatiladi.

import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Ionicons>['name'];
