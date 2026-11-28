// Bosh sahifadagi bo'limlar ro'yxati.
// Yangi bo'lim qo'shish uchun shu ro'yxatga bitta element qo'shing
// va src/app/ papkasida xuddi shu nomdagi ekran faylini yarating.

import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import type { Tone } from '@/theme/palette';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type StudyModule = {
  key: string;
  title: string;
  icon: IconName;
  tone: Tone;
  href: Href;
  showAiAvatar?: boolean; // true bo'lsa, ikonka o'rniga AI avatari ko'rsatiladi
};

export const modules: StudyModule[] = [
  {
    key: 'ai',
    title: 'AI yordamchi',
    icon: 'sparkles',
    tone: 'violet',
    href: '/ai-yordamchi',
    showAiAvatar: true,
  },
  {
    key: 'study',
    title: 'Mening o‘qishim',
    icon: 'school',
    tone: 'blue',
    href: '/mening-oqishim',
  },
  {
    key: 'schedule',
    title: 'Dars jadvali',
    icon: 'calendar',
    tone: 'cyan',
    href: '/dars-jadvali',
  },
  {
    key: 'docs',
    title: 'Hujjatlar',
    icon: 'document-text',
    tone: 'amber',
    href: '/hujjatlar',
  },
  {
    key: 'finance',
    title: 'Mening moliyam',
    icon: 'wallet',
    tone: 'green',
    href: '/moliya',
  },
  {
    key: 'settings',
    title: 'Sozlamalar',
    icon: 'settings',
    tone: 'pink',
    href: '/sozlamalar',
  },
];
