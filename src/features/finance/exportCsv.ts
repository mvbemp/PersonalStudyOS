// CSV EKSPORT — Excel / Google Sheets'da ochiladi (UTF-8, o'zbek harflari bilan).

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { todayISO } from '@/lib/dates';
import { toCSV } from './analytics';
import type { Transaction } from './types';

export async function exportTransactionsCsv(list: Transaction[]): Promise<void> {
  const csv = toCSV(list);
  const name = `moliya-${todayISO()}.csv`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(csv);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu qurilmada ulashish imkoni yo‘q');
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: name });
}
