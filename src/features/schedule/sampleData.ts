// NAMUNA DARSLAR — ilova birinchi marta ochilganda ko'rsatiladi,
// shunda jadval bo'm-bo'sh bo'lib turmaydi. Keyin ularni ilova ichidan
// o'zgartirish, o'chirish yoki "Jadvalni tozalash" tugmasi bilan olib tashlash mumkin.

import type { Lesson } from './types';

export const sampleLessons: Lesson[] = [
  // Dushanba
  { id: 's1', day: 1, start: '08:30', end: '09:50', subject: 'Oliy matematika', room: '204-xona', teacher: 'Karimov A.', type: 'Ma’ruza' },
  { id: 's2', day: 1, start: '10:00', end: '11:20', subject: 'Ingliz tili', room: '312-xona', teacher: 'Saidova M.', type: 'Amaliyot' },
  { id: 's3', day: 1, start: '11:30', end: '12:50', subject: 'Dasturlash asoslari', room: 'Kompyuter xonasi 2', teacher: 'Rahimov B.', type: 'Laboratoriya' },

  // Seshanba
  { id: 's4', day: 2, start: '08:30', end: '09:50', subject: 'Fizika', room: '105-xona', teacher: 'Toshmatov D.', type: 'Ma’ruza' },
  { id: 's5', day: 2, start: '10:00', end: '11:20', subject: 'Oliy matematika', room: '204-xona', teacher: 'Karimov A.', type: 'Amaliyot' },

  // Chorshanba
  { id: 's6', day: 3, start: '09:00', end: '10:20', subject: 'O‘zbekiston tarixi', room: '401-xona', teacher: 'Yusupova N.', type: 'Seminar' },
  { id: 's7', day: 3, start: '10:30', end: '11:50', subject: 'Dasturlash asoslari', room: '210-xona', teacher: 'Rahimov B.', type: 'Ma’ruza' },
  { id: 's8', day: 3, start: '13:00', end: '14:20', subject: 'Ingliz tili', room: '312-xona', teacher: 'Saidova M.', type: 'Amaliyot' },

  // Payshanba
  { id: 's9', day: 4, start: '08:30', end: '09:50', subject: 'Fizika', room: 'Laboratoriya 1', teacher: 'Toshmatov D.', type: 'Laboratoriya' },
  { id: 's10', day: 4, start: '10:00', end: '11:20', subject: 'Falsafa', room: '305-xona', teacher: 'Ergashev S.', type: 'Ma’ruza' },

  // Juma
  { id: 's11', day: 5, start: '08:30', end: '09:50', subject: 'Oliy matematika', room: '204-xona', teacher: 'Karimov A.', type: 'Amaliyot' },
  { id: 's12', day: 5, start: '10:00', end: '11:20', subject: 'Dasturlash asoslari', room: 'Kompyuter xonasi 2', teacher: 'Rahimov B.', type: 'Laboratoriya' },
  { id: 's13', day: 5, start: '11:30', end: '12:50', subject: 'Jismoniy tarbiya', room: 'Sport zali', teacher: 'Qodirov J.', type: 'Amaliyot' },

  // Shanba
  { id: 's14', day: 6, start: '09:00', end: '10:20', subject: 'Ingliz tili', room: '312-xona', teacher: 'Saidova M.', type: 'Seminar' },
  { id: 's15', day: 6, start: '10:30', end: '11:50', subject: 'Falsafa', room: '305-xona', teacher: 'Ergashev S.', type: 'Seminar' },
];
