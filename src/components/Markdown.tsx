// MARKDOWN KO'RSATUVCHI — AI javobini chiroyli chiqaradi: sarlavha, ro'yxat, jadval,
// kod bloki (nusxalash tugmasi bilan), formula (LaTeX → Unicode), qalin/kursiv, havola.
// Keng jadval va kod — gorizontal aylantiriladi (kichik ekranda ham sig'adi).

import { openExternal } from '@/lib/telegram';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { memo, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { latexToUnicode } from '@/lib/latex';
import { parseMarkdown, type Block, type Inline } from '@/lib/markdown';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

function InlineText({ nodes, styles }: { nodes: Inline[]; styles: ReturnType<typeof useStyles> }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case 'text':
            return n.v;
          case 'bold':
            return (
              <Text key={i} style={styles.bold}>
                <InlineText nodes={n.c} styles={styles} />
              </Text>
            );
          case 'italic':
            return (
              <Text key={i} style={styles.italic}>
                <InlineText nodes={n.c} styles={styles} />
              </Text>
            );
          case 'code':
            return (
              <Text key={i} style={styles.inlineCode}>
                {` ${n.v} `}
              </Text>
            );
          case 'math':
            return (
              <Text key={i} style={styles.inlineMath}>
                {latexToUnicode(n.v)}
              </Text>
            );
          case 'link':
            return (
              <Text key={i} style={styles.link} onPress={() => openExternal(n.url)} accessibilityRole="link">
                <InlineText nodes={n.c} styles={styles} />
              </Text>
            );
        }
      })}
    </>
  );
}

function CodeBlock({ lang, code, styles }: { lang: string; code: string; styles: ReturnType<typeof useStyles> }) {
  const colors = useColors();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <View style={styles.codeBox}>
      <View style={styles.codeHeader}>
        <Text style={styles.codeLang}>{lang || 'kod'}</Text>
        <Pressable onPress={copy} hitSlop={8} accessibilityRole="button" accessibilityLabel="Kodni nusxalash" style={styles.codeCopy}>
          <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={copied ? colors.green : colors.textMuted} />
          <Text style={[styles.codeLang, copied && { color: colors.green }]}>{copied ? 'Nusxalandi' : 'Nusxalash'}</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text style={styles.code} selectable>
          {code}
        </Text>
      </ScrollView>
    </View>
  );
}

function BlockView({ block, styles }: { block: Block; styles: ReturnType<typeof useStyles> }) {
  switch (block.type) {
    case 'heading':
      return (
        <Text style={[styles.text, styles[`h${block.level}`]]} accessibilityRole="header">
          <InlineText nodes={block.c} styles={styles} />
        </Text>
      );
    case 'paragraph':
      return (
        <Text style={styles.text} selectable>
          <InlineText nodes={block.c} styles={styles} />
        </Text>
      );
    case 'list':
      return (
        <View style={styles.list}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.listItem}>
              <Text style={[styles.text, styles.bullet]}>{block.ordered ? `${block.start + i}.` : '•'}</Text>
              <Text style={[styles.text, styles.flex]} selectable>
                <InlineText nodes={item} styles={styles} />
              </Text>
            </View>
          ))}
        </View>
      );
    case 'code':
      return <CodeBlock lang={block.lang} code={block.v} styles={styles} />;
    case 'math':
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mathBox}>
          <Text style={styles.math} selectable>
            {latexToUnicode(block.v)}
          </Text>
        </ScrollView>
      );
    case 'quote':
      return (
        <View style={styles.quote}>
          <Text style={[styles.text, styles.quoteText]}>
            <InlineText nodes={block.c} styles={styles} />
          </Text>
        </View>
      );
    case 'hr':
      return <View style={styles.hr} />;
    case 'table':
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator style={styles.tableScroll}>
          <View style={styles.table}>
            {[block.header, ...block.rows].map((row, r) => (
              <View key={r} style={[styles.row, r === 0 && styles.headRow]}>
                {block.header.map((_, c) => (
                  <View key={c} style={styles.cell}>
                    <Text style={[styles.cellText, r === 0 && styles.bold]} selectable>
                      <InlineText nodes={row[c] ?? []} styles={styles} />
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      );
  }
}

export const Markdown = memo(function Markdown({ text, streaming }: { text: string; streaming?: boolean }) {
  const styles = useStyles();
  const blocks = useMemo(() => parseMarkdown(streaming ? `${text}▍` : text), [text, streaming]);
  return (
    <View style={styles.root}>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} styles={styles} />
      ))}
    </View>
  );
});

const useStyles = makeStyles((colors) => ({
  root: { gap: spacing.sm },
  flex: { flex: 1 },
  text: { color: colors.text, fontSize: textSize.callout, lineHeight: 22 },
  h1: { fontSize: textSize.title3, lineHeight: 26, fontWeight: '800' },
  h2: { fontSize: textSize.title3, lineHeight: 24, fontWeight: '800' },
  h3: { fontSize: textSize.body, lineHeight: 22, fontWeight: '700' },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  link: { color: colors.blue, textDecorationLine: 'underline' },
  inlineCode: { fontFamily: MONO, fontSize: textSize.footnote, color: colors.violet, backgroundColor: colors.surfaceLight },
  inlineMath: { color: colors.cyan, fontSize: textSize.callout },
  list: { gap: 4 },
  listItem: { flexDirection: 'row', gap: 6 },
  bullet: { minWidth: 16, color: colors.textMuted },
  codeBox: { backgroundColor: colors.background, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  codeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.sm, paddingVertical: 6, backgroundColor: colors.surfaceLight },
  codeCopy: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  codeLang: { color: colors.textMuted, fontSize: textSize.caption },
  code: { fontFamily: MONO, fontSize: textSize.footnote, lineHeight: 19, color: colors.text, padding: spacing.sm },
  mathBox: { paddingVertical: 6, paddingHorizontal: spacing.sm, backgroundColor: colors.surfaceLight, borderRadius: radius.md, minWidth: '100%', justifyContent: 'center' },
  math: { color: colors.cyan, fontSize: textSize.headline, lineHeight: 26, textAlign: 'center' },
  quote: { borderLeftWidth: 3, borderLeftColor: colors.violet, paddingLeft: spacing.sm },
  quoteText: { color: colors.textMuted },
  hr: { height: 1, backgroundColor: colors.border, marginVertical: 4 },
  tableScroll: { flexGrow: 0 },
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  headRow: { backgroundColor: colors.surfaceLight },
  cell: { width: 120, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRightWidth: 1, borderRightColor: colors.border },
  cellText: { color: colors.text, fontSize: textSize.footnote, lineHeight: 18 },
}));
