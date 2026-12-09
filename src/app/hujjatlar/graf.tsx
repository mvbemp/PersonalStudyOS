// BILIMLAR XARITASI — yozuvlar va ular orasidagi bog'lanishlar (havola — qalin chiziq,
// bir xil teg/fan — ingichka). Tugunni bosing — tanlanadi; ikkinchi marta — ochiladi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDocumentsStore } from '@/features/documents/store';
import { KIND_META } from '@/features/knowledge/kinds';
import { buildGraph, buildLinkGraph, toItems } from '@/features/knowledge/knowledge';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { makeStyles, radius, spacing, typography, useColors } from '@/theme';
import { fonts } from '@/theme/fonts';

// SVG matni Text komponenti emas — ilova shrifti (Inter) qo'lda beriladi
const SVG_FONT = fonts.semibold;

export default function GraphScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const notes = useDocumentsStore((s) => s.notes);
  const docs = useStudyDocsStore((s) => s.docs);
  const [selected, setSelected] = useState<string | null>(null);

  const items = useMemo(() => toItems(notes, docs), [notes, docs]);
  const graph = useMemo(() => buildGraph(items, buildLinkGraph(items)), [items]);
  const size = Math.min(width - spacing.md * 2, 640);
  const pos = useMemo(() => new Map(graph.nodes.map((n) => [n.key, { x: n.x * size, y: n.y * size }])), [graph, size]);
  const neighbours = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(graph.edges.flatMap((e) => (e.from === selected ? [e.to] : e.to === selected ? [e.from] : [])));
  }, [graph, selected]);
  const sel = graph.nodes.find((n) => n.key === selected);

  const open = (key: string) => {
    const [t, id] = key.split(':');
    if (t === 'n') router.push({ pathname: '/hujjatlar/konspekt', params: { id } });
    else router.push({ pathname: '/oquv-markazi/hujjat', params: { id } });
  };

  if (graph.nodes.length < 2) {
    return (
      <View style={styles.container}>
        <EmptyState icon="git-network-outline" title="Xarita uchun yozuv kam" text="Kamida 2 ta yozuv qo‘shing va ularni [[Sarlavha]] havolasi, umumiy teg yoki fan bilan bog‘lang" actionLabel="Yangi yozuv" onAction={() => router.push('/hujjatlar/konspekt')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.legend}>
        <Legend color={colors.blue} label="Havola" thick />
        <Legend color={colors.textMuted} label="Teg yoki fan" />
        <Text style={styles.muted}>
          {graph.nodes.length} ta yozuv · {graph.edges.length} ta bog‘lanish
        </Text>
      </View>

      <View style={[styles.canvas, { width: size, height: size }]} accessible accessibilityLabel={`Bilimlar xaritasi: ${graph.nodes.length} ta yozuv`}>
        <Svg width={size} height={size}>
          {graph.edges.map((e) => {
            const a = pos.get(e.from)!;
            const b = pos.get(e.to)!;
            const hot = selected && (e.from === selected || e.to === selected);
            return (
              <Line
                key={`${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={e.kind === 'havola' ? colors.blue : colors.textMuted}
                strokeOpacity={selected && !hot ? 0.12 : e.kind === 'havola' ? 0.8 : 0.35}
                strokeWidth={e.kind === 'havola' ? 2 : 1}
              />
            );
          })}
          {graph.nodes.map((n) => {
            const p = pos.get(n.key)!;
            const tone = colors[KIND_META[n.kind].tone];
            const dim = selected && n.key !== selected && !neighbours.has(n.key);
            const r = 6 + Math.min(10, n.degree * 1.5);
            return (
              <Circle key={n.key} cx={p.x} cy={p.y} r={r} fill={tone} fillOpacity={dim ? 0.25 : 1} stroke={n.key === selected ? colors.text : colors.surface} strokeWidth={n.key === selected ? 3 : 1.5} />
            );
          })}
          {graph.nodes
            .filter((n) => n.degree >= 2 || n.key === selected || neighbours.has(n.key) || graph.nodes.length <= 20)
            .map((n) => {
              const p = pos.get(n.key)!;
              const r = 6 + Math.min(10, n.degree * 1.5);
              // Chetdagi tugun nomi kesilmasin: chap/o'ng chetda matn ichkariga tekislanadi, tepada esa tugun ostiga tushadi
              const anchor = n.x < 0.22 ? 'start' : n.x > 0.78 ? 'end' : 'middle';
              const x = anchor === 'start' ? p.x - r : anchor === 'end' ? p.x + r : p.x;
              const y = n.y < 0.15 ? p.y + r + 13 : p.y - r - 6;
              return (
                <SvgText key={`t-${n.key}`} x={x} y={y} fontSize={11} fontFamily={SVG_FONT} fill={colors.text} fillOpacity={selected && n.key !== selected && !neighbours.has(n.key) ? 0.3 : 0.9} textAnchor={anchor}>
                  {n.title.length > 18 ? `${n.title.slice(0, 17)}…` : n.title}
                </SvgText>
              );
            })}
        </Svg>
        {/* Bosish maydonlari (SVG ustida — veb va telefonda bir xil ishlaydi) */}
        {graph.nodes.map((n) => {
          const p = pos.get(n.key)!;
          return (
            <Pressable
              key={`p-${n.key}`}
              onPress={() => (selected === n.key ? open(n.key) : setSelected(n.key))}
              style={[styles.hit, { left: p.x - 20, top: p.y - 20 }]}
              accessibilityRole="button"
              accessibilityLabel={`${KIND_META[n.kind].label}: ${n.title}`}
            />
          );
        })}
      </View>

      {sel ? (
        <View style={styles.selCard}>
          <Ionicons name={KIND_META[sel.kind].icon} size={20} color={colors[KIND_META[sel.kind].tone]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.selTitle}>{sel.title}</Text>
            <Text style={styles.muted}>{neighbours.size} ta bog‘langan yozuv</Text>
          </View>
          <Pressable onPress={() => open(sel.key)} style={styles.openBtn} accessibilityRole="button" accessibilityLabel={`${sel.title}ni ochish`}>
            <Text style={styles.openText}>Ochish</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.muted}>Tugunni bosing — bog‘lanishlari ajralib ko‘rinadi. Yana bir bosish — yozuv ochiladi.</Text>
      )}
    </ScrollView>
  );
}

function Legend({ color, label, thick }: { color: string; label: string; thick?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <View style={{ width: 18, height: thick ? 3 : 1.5, backgroundColor: color, borderRadius: radius.xs }} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, alignItems: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md, alignSelf: 'stretch' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  canvas: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  hit: { position: 'absolute', width: 40, height: 40, borderRadius: radius.full },
  muted: { ...typography.footnote, color: colors.textMuted },
  selCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  selTitle: { ...typography.headline, color: colors.text },
  openBtn: { paddingHorizontal: spacing.md, minHeight: 40, justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.blue },
  openText: { ...typography.subhead, fontWeight: '700', color: colors.onAccent },
}));
