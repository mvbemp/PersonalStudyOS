// Bosh sahifadagi bo'limlar ro'yxati.
// Yangi bo'lim qo'shish uchun shu ro'yxatga bitta element qo'shing
// va src/app/ papkasida xuddi shu nomdagi ekran faylini yarating.

import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import { colors } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type StudyModule = {
  key: string;
  title: string;
  icon: IconName;
  color: string;
  href: Href;
  showAiAvatar?: boolean; // true bo'lsa, ikonka o'rniga AI avatari ko'rsatiladi
};

export const modules: StudyModule[] = [
  {
    key: 'ai',
    title: 'AI yordamchi',
    icon: 'sparkles',
    color: colors.violet,
    href: '/ai-yordamchi',
    showAiAvatar: true,
  },
  {
    key: 'study',
    title: 'Mening o‘qishim',
    icon: 'school',
    color: colors.blue,
    href: '/mening-oqishim',
  },
  {
    key: 'schedule',
    title: 'Dars jadvali',
    icon: 'calendar',
    color: colors.cyan,
    href: '/dars-jadvali',
  },
  {
    key: 'docs',
    title: 'Hujjatlar',
    icon: 'document-text',
    color: colors.amber,
    href: '/hujjatlar',
  },
  {
    key: 'finance',
    title: 'Mening moliyam',
    icon: 'wallet',
    color: colors.green,
    href: '/moliya',
  },
  {
    key: 'settings',
    title: 'Sozlamalar',
    icon: 'settings',
    color: colors.pink,
    href: '/sozlamalar',
  },
];
