// INTERAKTIV GRAFIKLAR
//  • BarChart — daromad/xarajat ustunlari; ustunni bossangiz — aniq summa chiqadi.
//  • DonutChart — kategoriyalar ulushi; bo'lakni yoki ro'yxat qatorini bossangiz — tanlanadi.

import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import Svg, { Circle, G } from 'react-native-svg';
import { formatCompact, formatMoney } from '@/lib/money';
import { makeStyles, radius, spacing, textSize, typography, useColors, type Tone } from '@/theme';
import type { SeriesPoint } from '../analytics';

const BAR_HEIGHT = 140;
const DENSE_COL = 16; // ko'p ustunli rejimda bitta ustun kengligi

export function BarChart({ points, showIncome = true }: { points: SeriesPoint[]; showIncome?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => Math.max(p.expense, showIncome ? p.income : 0)));
  const dense = points.length > 12;
  const sel = selected !== null ? points[selected] : null;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewW = useRef(0);
  // Ko'p ustunli grafikda bugungi kun (yoki oxirgi yozuvli kun) ko'rinsin — oy oxiridagi bo'sh kunlar emas
  const focusIndex = () => {
    const today = new Date().toISOString().slice(0, 10);
    const t = points.findIndex((p) => p.key === today);
    if (t >= 0) return t;
    for (let i = points.length - 1; i >= 0; i--) if (points[i].income || points[i].expense) return i;
    return points.length - 1;
  };
  const scrollToFocus = () => {
    if (!dense || !viewW.current) return;
    const colW = DENSE_COL + 3;
    const x = (focusIndex() + 1) * colW - viewW.current + colW * 3;
    scroll.current?.scrollTo({ x: Math.max(0, x), animated: false });
  };

  return (
    <View>
      <View style={styles.tooltip}>
        {sel ? (
          <Text style={styles.tooltipText}>
            {sel.label}: <Text style={{ color: colors.red }}>−{formatMoney(sel.expense)}</Text>
            {showIncome && sel.income ? <Text style={{ color: colors.green }}>{`  +${formatMoney(sel.income)}`}</Text> : null}
          </Text>
        ) : (
          <Text style={styles.hint}>Ustunni bosing — aniq summa ko‘rinadi · eng katta: {formatCompact(max)}</Text>
        )}
      </View>
      {/* Ko'p ustunli grafik (oy) — bugungi kun atrofi ko'rinadigan joyga avtomatik aylantiriladi */}
      <ScrollView
        ref={scroll}
        horizontal={dense}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={!dense && { flexGrow: 1 }}
        onLayout={(e) => {
          viewW.current = e.nativeEvent.layout.width;
          scrollToFocus();
        }}
        onContentSizeChange={scrollToFocus}
      >
        <View style={[styles.bars, !dense && { flex: 1 }]}>
          {points.map((p, i) => {
            const active = selected === i;
            return (
              <Pressable
                key={p.key}
                onPress={() => setSelected(active ? null : i)}
                style={[styles.col, dense ? { width: DENSE_COL } : { flex: 1 }]}
                accessibilityRole="button"
                accessibilityLabel={`${p.label}: xarajat ${formatMoney(p.expense)}${showIncome ? `, daromad ${formatMoney(p.income)}` : ''}`}
              >
                <View style={styles.barArea}>
                  {showIncome && <View style={[styles.bar, { height: p.income ? Math.max(2, (p.income / max) * BAR_HEIGHT) : 0, backgroundColor: colors.green, opacity: active || selected === null ? 1 : 0.35 }]} />}
                  <View style={[styles.bar, { height: p.expense ? Math.max(2, (p.expense / max) * BAR_HEIGHT) : 0, backgroundColor: colors.red, opacity: active || selected === null ? 1 : 0.35 }]} />
                </View>
                {(!dense || i % 5 === 0 || active) && (
                  <Text style={[styles.label, active && { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
                    {p.label}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

export type DonutSlice = { key: string; label: string; amount: number; tone: Tone };

export function DonutChart({ slices, total }: { slices: DonutSlice[]; total: number }) {
  const styles = useStyles();
  const colors = useColors();
  const [selected, setSelected] = useState<string | null>(null);
  const size = 150;
  const stroke = 22;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // Har bo'lakning boshlanish nuqtasi oldindan hisoblanadi (render paytida o'zgaruvchi o'zgartirilmaydi)
  const lengths = slices.map((s) => (total ? (s.amount / total) * c : 0));
  const offsets = lengths.map((_, i) => lengths.slice(0, i).reduce((n, v) => n + v, 0));
  const sel = slices.find((s) => s.key === selected);

  return (
    <View style={styles.donutRow}>
      <View style={{ width: size, height: size }}>
        {/* -90° — diagramma tepadan boshlanadi; tanlash ro'yxat qatorlari orqali (barcha platformada bir xil) */}
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
          <G>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceLight} strokeWidth={stroke} fill="none" />
            {slices.map((s, i) => {
              const len = lengths[i];
              return (
                <Circle
                  key={s.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={colors[s.tone]}
                  strokeWidth={selected === s.key ? stroke + 6 : stroke}
                  strokeOpacity={selected && selected !== s.key ? 0.3 : 1}
                  fill="none"
                  strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
                  strokeDashoffset={-offsets[i]}
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.donutCenter} pointerEvents="none">
          <Text style={styles.donutValue} numberOfLines={1} adjustsFontSizeToFit>
            {sel ? `${Math.round((sel.amount / total) * 100)}%` : formatCompact(total)}
          </Text>
          <Text style={styles.hint} numberOfLines={1}>
            {sel ? sel.label : 'jami'}
          </Text>
        </View>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        {slices.slice(0, 6).map((s) => (
          <Pressable key={s.key} onPress={() => setSelected(selected === s.key ? null : s.key)} style={[styles.legend, selected === s.key && styles.legendActive]} accessibilityRole="button" accessibilityLabel={`${s.label}: ${formatMoney(s.amount)}`}>
            <View style={[styles.dot, { backgroundColor: colors[s.tone] }]} />
            <Text style={styles.legendText} numberOfLines={1}>
              {s.label}
            </Text>
            <Text style={styles.hint}>{total ? Math.round((s.amount / total) * 100) : 0}%</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  tooltip: { minHeight: 22, marginBottom: spacing.sm },
  tooltipText: { ...typography.footnote, color: colors.text, fontWeight: '600' },
  hint: { ...typography.caption, color: colors.textMuted },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  col: { alignItems: 'center', gap: 4 },
  barArea: { height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 1 },
  bar: { width: 6, borderTopLeftRadius: radius.full, borderTopRightRadius: radius.full },
  label: { ...typography.caption, fontSize: textSize.caption2, color: colors.textMuted },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  donutCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  donutValue: { ...typography.title3, color: colors.text },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 6, borderRadius: radius.sm },
  legendActive: { backgroundColor: colors.surfaceLight },
  dot: { width: 10, height: 10, borderRadius: radius.full },
  legendText: { ...typography.footnote, color: colors.text, flex: 1 },
}));
