// Joriy vaqtni qaytaradi va uni har 30 soniyada yangilab turadi.
// Shu tufayli "Hozir" belgisi va "... daqiqa qoldi" yozuvi o'z-o'zidan yangilanadi.

import { useEffect, useState } from 'react';

export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    // Ekran yopilganda taymerni to'xtatamiz (xotira isrof bo'lmasligi uchun)
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
