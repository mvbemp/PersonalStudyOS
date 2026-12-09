// AI MOLIYAVIY TAHLIL — oylik tahlil, tejash tavsiyalari, "Boshqa" xarajatlarni avtomatik kategoriyalash
// va moliyaviy ma'lumotlarni AI ga yuborish ruxsati.

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { aiCategorize, analyzeMonth, guessCategory } from '@/features/finance/aiFinance';
import { periodFor } from '@/features/finance/analytics';
import { useFinanceStore } from '@/features/finance/store';
import { getCategory } from '@/features/finance/types';
import { todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { showError, showInfo } from '@/lib/dialog';
import { formatNumber } from '@/lib/money';
import { useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

export default function FinanceAnalysisScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const { transactions, analyses, aiConsent, setAiConsent, updateTransaction } = useFinanceStore(useShallow((s) => ({ transactions: s.transactions, analyses: s.analyses, aiConsent: s.aiConsent, setAiConsent: s.setAiConsent, updateTransaction: s.updateTransaction })));
  const [shift, setShift] = useState(0);
  const [busy, setBusy] = useState<null | 'analysis' | 'categorize'>(null);
  const abort = useRef<AbortController | null>(null);
  const period = periodFor('oy', todayISO(), shift);
  const month = period.from.slice(0, 7);
  const analysis = analyses[month];
  const others = useMemo(() => transactions.filter((t) => (t.category === 'boshqa' || t.category === 'boshqa_d') && t.note.trim()), [transactions]);

  const analyze = async () => {
    setBusy('analysis');
    abort.current = new AbortController();
    const r = await analyzeMonth(month, abort.current.signal);
    setBusy(null);
    if (!r.ok && r.error !== 'Ruxsat berilmadi') showError(r.error, 'AI tahlil');
  };

  // "Boshqa" dagi yozuvlar: avval telefonda kalit so'zlar bilan, qolgani AI bilan; natija tasdiqdan keyin saqlanadi
  const categorize = async () => {
    const local: Record<string, string> = {};
    for (const t of others) {
      const g = guessCategory(t.note, t.type);
      if (g && g !== t.category) local[t.id] = g;
    }
    const rest = others.filter((t) => !local[t.id]);
    let ai: Record<string, string> = {};
    if (rest.length) {
      setBusy('categorize');
      const r = await aiCategorize(rest.map((t) => ({ id: t.id, note: t.note, amount: t.amount, type: t.type })));
      setBusy(null);
      if (r.ok) ai = r.results;
      else if (r.error !== 'Ruxsat berilmadi') showError(r.error);
    }
    const changes = Object.entries({ ...ai, ...local }).filter(([id, cat]) => others.find((t) => t.id === id)?.category !== cat);
    if (!changes.length) return showInfo('Kategoriyalash', 'O‘zgartiriladigan yozuv topilmadi.');
    const lines = changes.slice(0, 12).map(([id, cat]) => {
      const t = others.find((x) => x.id === id)!;
      return `• ${t.note} (${formatNumber(t.amount)}) → ${getCategory(cat).label}`;
    });
    const ok = await confirmAction({ title: 'Kategoriyalarni yangilash', message: `${changes.length} ta yozuv:\n${lines.join('\n')}${changes.length > 12 ? '\n…' : ''}\n\nSaqlansinmi?`, confirmText: 'Saqlash' });
    if (!ok) return;
    for (const [id, cat] of changes) {
      const t = transactions.find((x) => x.id === id)!;
      updateTransaction(id, { type: t.type, amount: t.amount, category: cat, date: t.date, note: t.note, source: t.source, recurringId: t.recurringId, receiptKey: t.receiptKey });
    }
  };

  return (
    <ScrollView style={b.container} contentContainerStyle={b.content}>
      <Card>
        <View style={b.between}>
          <View style={b.flex}>
            <Text style={b.text}>Moliyaviy ma’lumotlarni AI ga yuborish</Text>
            <Text style={b.muted}>Tahlil, kategoriyalash, chek o‘qish va chatdagi AI ning moliyani ko‘rishi uchun kerak. O‘chirsangiz — hech biri AI ga yuborilmaydi.</Text>
          </View>
          <Switch value={aiConsent} onValueChange={setAiConsent} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Moliyaviy ma’lumotlarni AI ga yuborishga ruxsat" />
        </View>
      </Card>

      <View style={b.between}>
        <Pressable onPress={() => setShift((x) => x - 1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Oldingi oy">
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={b.title}>{period.label}</Text>
        <Pressable onPress={() => setShift((x) => x + 1)} disabled={shift >= 0} hitSlop={12} accessibilityRole="button" accessibilityLabel="Keyingi oy">
          <Ionicons name="chevron-forward" size={22} color={shift >= 0 ? colors.border : colors.text} />
        </Pressable>
      </View>

      {busy === 'analysis' ? (
        <Card>
          <View style={b.row}>
            <ActivityIndicator color={colors.violet} />
            <Text style={b.text}>AI oyni tahlil qilyapti…</Text>
          </View>
          <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
        </Card>
      ) : (
        <Button title={analysis ? 'Qayta tahlil qilish' : 'AI tahlil qilsin'} icon="sparkles" onPress={analyze} />
      )}
      <Text style={b.muted}>AI ga asosan yig‘ma raqamlar yuboriladi: kategoriyalar bo‘yicha jami, byudjet, maqsadlar va eng katta 10 ta xarajat (izoh 40 belgigacha).</Text>

      {analysis && (
        <>
          <Card>
            <Text style={b.text}>{analysis.summary}</Text>
          </Card>
          <SectionTitle>Kuzatuvlar</SectionTitle>
          {analysis.insights.map((x, i) => (
            <Card key={i}>
              <Text style={b.title}>{x.title}</Text>
              <Text style={b.text}>{x.text}</Text>
            </Card>
          ))}
          <SectionTitle>Tejash bo‘yicha tavsiyalar</SectionTitle>
          {analysis.recommendations.map((x, i) => (
            <Card key={i} style={{ borderColor: colors.green + '55' }}>
              <View style={b.between}>
                <Text style={[b.title, b.flex]}>💡 {x.title}</Text>
                {x.saving ? <Text style={[b.muted, { color: colors.green, fontWeight: '700' }]}>~{formatNumber(x.saving)}/oy</Text> : null}
              </View>
              <Text style={b.text}>{x.text}</Text>
            </Card>
          ))}
          <Text style={b.muted}>Tahlil: {new Date(analysis.at).toLocaleString('ru-RU')}. AI tavsiyalari maslahat xarakterida.</Text>
        </>
      )}

      <SectionTitle>Avtomatik kategoriyalash</SectionTitle>
      <Card>
        <Text style={b.text}>«Boshqa» kategoriyasida izohli {others.length} ta yozuv bor.</Text>
        <Text style={b.muted}>Avval telefonning o‘zida kalit so‘zlar bo‘yicha (taksi → Transport), aniqlanmaganlari AI bilan. O‘zgarishlar tasdiqlaganingizdan keyin saqlanadi.</Text>
        {busy === 'categorize' ? <ActivityIndicator color={colors.violet} /> : <Button title="Kategoriyalash" icon="pricetags-outline" variant="secondary" onPress={categorize} disabled={!others.length} />}
      </Card>
      {!aiConsent && <Notice icon="lock-closed-outline" tone="blue">Ruxsat o‘chiq — AI funksiyasini bosganingizda ruxsat so‘raladi.</Notice>}
    </ScrollView>
  );
}
