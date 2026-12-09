// AI YORDAMCHI — chat ekrani (AI 2.0).
// Streaming javob (Markdown, formula, jadval, kod), to'xtatish, qayta yaratish, nusxalash,
// ovoz chiqarib o'qish, suhbatlar tarixi, model tanlash va AI amallarini bekor qilish.
// API kalit kiritilmagan bo'lsa — Sozlamalarga yo'naltiruvchi oyna.

import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { memo, useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiAvatar } from '@/components/AiAvatar';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/Button';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { pickImage, type ChatImage } from '@/features/ai/imageService';
import { AUTO, findModel } from '@/features/ai/providers/registry';
import { hasVoiceFor, speakText, stopSpeaking } from '@/features/ai/speech';
import { DEFAULT_IMAGE_PROMPT, useChatStore, type ChatMessage } from '@/features/ai/store';
import { canUndo } from '@/features/ai/tools';
import { useSettingsStore } from '@/features/settings/store';
import { showError, showInfo } from '@/lib/dialog';
import { markdownToPlain } from '@/lib/markdown';
import { getApiKey } from '@/lib/secureKey';

const SUGGESTIONS = [
  'Bugungi darslarim qanday?',
  'Ertaga fizikadan referat topshirishim kerak, vazifaga qo‘sh',
  'Bugun tushlikka 25 000 so‘m sarfladim',
  'Integralni oddiy tushuntirib ber',
];

export default function AiAssistantScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const conversation = useChatStore((s) => s.conversations.find((c) => c.id === s.activeId));
  const messages = conversation?.messages ?? EMPTY;
  const pending = useChatStore((s) => s.pending);
  const aiName = useSettingsStore((s) => s.aiName.trim() || 'AI yordamchi');
  const status = useChatStore((s) => s.status);
  const send = useChatStore((s) => s.send);
  const stop = useChatStore((s) => s.stop);
  const newChat = useChatStore((s) => s.newChat);
  const aiModel = useSettingsStore((s) => s.aiModel);
  const modelLabel = aiModel === AUTO ? 'Auto' : (findModel(aiModel)?.label ?? 'Auto');

  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ChatImage | null>(null); // yuborishga tayyor rasm
  const [picking, setPicking] = useState(false);
  const [viewer, setViewer] = useState<ChatImage | null>(null); // to'liq ekranda ko'rilayotgan rasm
  const [hasKey, setHasKey] = useState<boolean | null>(null); // null — hali tekshirilmoqda
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Ekran ochilganda (Sozlamalardan qaytganda ham) kalit borligini tekshiramiz
  useFocusEffect(
    useCallback(() => {
      getApiKey().then((key) => setHasKey(Boolean(key)));
    }, []),
  );

  // Yangi xabar kelganda pastga aylantiramiz
  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, pending, conversation?.id]);

  const handleSend = (text: string = input) => {
    if ((!text.trim() && !attachment) || pending) return;
    setInput('');
    const image = attachment ?? undefined;
    setAttachment(null);
    send(text, image);
  };

  const choose = async (source: 'camera' | 'library') => {
    setPicking(true);
    const result = await pickImage(source);
    setPicking(false);
    if (result.ok) setAttachment(result.image);
    else if (result.error) showError(result.error, 'Rasm');
  };

  // 📷 tugmasi: telefonda — kamera yoki galereya tanlovi, brauzerda — fayl tanlash
  const handleAttach = () => {
    if (pending || picking) return;
    if (Platform.OS === 'web') {
      choose('library');
      return;
    }
    Alert.alert('Rasm yuborish', 'Masala, savol yoki ishlanmangiz rasmini yuboring', [
      { text: 'Kamera', onPress: () => choose('camera') },
      { text: 'Galereya', onPress: () => choose('library') },
      { text: 'Bekor qilish', style: 'cancel' },
    ]);
  };

  const canSend = (Boolean(input.trim()) || Boolean(attachment)) && !pending;

  // Bosh sahifadagi tezkor "Masala rasmi" tugmasi: /ai?rasm=1 — rasm tanlash darhol ochiladi
  const params = useLocalSearchParams<{ rasm?: string; suhbat?: string }>();
  // Qidiruvdan: /ai?suhbat=<id> — o'sha suhbat ochiladi
  useEffect(() => {
    if (params.suhbat) {
      useChatStore.getState().openChat(params.suhbat);
      router.setParams({ suhbat: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.suhbat]);
  const handledRasm = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (params.rasm && params.rasm !== handledRasm.current && hasKey) {
      handledRasm.current = params.rasm;
      router.setParams({ rasm: undefined });
      handleAttach();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.rasm, hasKey]);


  const header = (
    <Tabs.Screen
      options={{
        title: aiName,
        headerLeft: () => (
          <Pressable
            onPress={() => router.push('/ai-sozlamalar')}
            style={styles.modelChip}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Model: ${modelLabel}. AI sozlamalari`}
          >
            <Ionicons name="sparkles" size={13} color={colors.violet} />
            <Text style={styles.modelChipText} numberOfLines={1}>
              {modelLabel}
            </Text>
          </Pressable>
        ),
        headerRight: () => (
          <View style={styles.headerButtons}>
            <Pressable onPress={() => router.push('/ai-suhbatlar')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Suhbatlar tarixi">
              <Ionicons name="chatbubbles-outline" size={22} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={newChat}
              disabled={pending || messages.length === 0}
              style={(pending || messages.length === 0) && { opacity: 0.35 }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Yangi suhbat"
            >
              <Ionicons name="create-outline" size={22} color={colors.text} />
            </Pressable>
          </View>
        ),
      }}
    />
  );

  // Kalit yo'q — avval sozlash kerak
  if (hasKey === false) {
    return (
      <View style={[styles.container, styles.setup]}>
        {header}
        <AiAvatar size={132} rounded={radius.xl} />
        <Text style={styles.setupTitle}>AI yordamchini ulang</Text>
        <Text style={styles.setupText}>
          AI ishlashi uchun Gemini API kaliti kerak (bepul). Uni bir marta Sozlamalarda kiritasiz —
          kalit telefoningizning himoyalangan xotirasida saqlanadi.
        </Text>
        <Button title="Sozlamalarga o‘tish" icon="key-outline" onPress={() => router.push('/sozlamalar')} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {header}
      <ScrollView ref={scrollRef} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {messages.length === 0 ? (
          <View style={styles.welcome}>
            <AiAvatar size={112} rounded={radius.xl} />
            <Text style={styles.welcomeTitle}>Salom! Men sizning AI yordamchingizman</Text>
            <Text style={styles.welcomeText}>
              Savol bering, masala rasmini yuboring yoki topshiriq bering — dars, vazifa, xarajat va
              konspektlarni o‘zim qo‘shaman, belgilayman va o‘chiraman.
            </Text>
            <View style={styles.suggestions}>
              <Pressable
                onPress={handleAttach}
                style={({ pressed }) => [styles.suggestion, styles.photoSuggestion, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="camera-outline" size={18} color={colors.violet} />
                <Text style={styles.suggestionText}>Rasmdagi masalani yechib berish</Text>
              </Pressable>
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => handleSend(s)}
                  style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          messages.map((m, i) => (
            <MessageBubble
              key={m.id}
              message={m}
              isLast={i === messages.length - 1}
              status={i === messages.length - 1 ? status : null}
              hasImageQuestion={Boolean(messages[i - 1]?.image)}
              onOpenImage={setViewer}
            />
          ))
        )}
      </ScrollView>

      {/* Yuborishga tayyorlangan rasm */}
      {(attachment || picking) && (
        <View style={styles.attachmentBar}>
          {picking ? (
            <View style={[styles.attachmentThumb, styles.center]}>
              <ActivityIndicator color={colors.blue} />
            </View>
          ) : (
            attachment && (
              <View>
                <Image source={{ uri: attachment.uri }} style={styles.attachmentThumb} contentFit="cover" />
                <Pressable
                  onPress={() => setAttachment(null)}
                  style={styles.attachmentRemove}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Rasmni olib tashlash"
                >
                  <Ionicons name="close" size={14} color={colors.onAccent} />
                </Pressable>
              </View>
            )
          )}
          <Text style={styles.attachmentHint}>
            {picking ? 'Rasm tayyorlanmoqda...' : 'Savol yozing yoki shunchaki yuboring — AI rasmni tahlil qiladi'}
          </Text>
        </View>
      )}

      {/* Xabar yozish maydoni */}
      <View style={[styles.inputBar, { paddingBottom: spacing.sm }]}>
        <Pressable
          onPress={handleAttach}
          disabled={pending || picking}
          style={[styles.attachButton, (pending || picking) && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityLabel="Rasm yuborish"
        >
          <Ionicons name="camera-outline" size={22} color={colors.text} />
        </Pressable>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={attachment ? 'Rasm haqida savol (ixtiyoriy)...' : 'Savolingizni yozing...'}
          placeholderTextColor={colors.textMuted + '99'}
          selectionColor={colors.blue}
          style={styles.input}
          multiline
          maxLength={4000}
        />
        {pending ? (
          <Pressable onPress={stop} style={[styles.sendButton, styles.stopButton]} accessibilityRole="button" accessibilityLabel="Generatsiyani to‘xtatish">
            <Ionicons name="stop" size={18} color={colors.onAccent} />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => handleSend()}
            disabled={!canSend}
            style={[styles.sendButton, !canSend && { opacity: 0.4 }]}
            accessibilityRole="button"
            accessibilityLabel="Yuborish"
          >
            <Ionicons name="arrow-up" size={22} color={colors.onAccent} />
          </Pressable>
        )}
      </View>

      {/* Rasmni to'liq ekranda ko'rish */}
      <Modal visible={Boolean(viewer)} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)} accessibilityLabel="Yopish">
          {viewer && <Image source={{ uri: viewer.uri }} style={styles.viewerImage} contentFit="contain" />}
          <View style={[styles.viewerClose, { top: insets.top + spacing.md }]}>
            <Ionicons name="close" size={26} color={colors.onAccent} />
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const BUBBLE_IMAGE_WIDTH = 230;

type BubbleProps = { message: ChatMessage; isLast: boolean; status: string | null; hasImageQuestion: boolean; onOpenImage: (img: ChatImage) => void };

// memo: streaming paytida faqat yozilayotgan (oxirgi) xabar qayta chiziladi
const MessageBubble = memo(function MessageBubble({ message, isLast, status, hasImageQuestion, onOpenImage }: BubbleProps) {
  const styles = useStyles();
  if (message.role === 'user') {
    const image = message.image;
    // Rasm izohsiz yuborilgan bo'lsa, standart topshiriq matnini ko'rsatmaymiz
    const showText = !(image && message.text === DEFAULT_IMAGE_PROMPT);
    return (
      <View style={styles.userRow}>
        {image && (
          <Pressable onPress={() => onOpenImage(image)} accessibilityRole="imagebutton" accessibilityLabel="Rasmni kattalashtirish">
            <Image
              source={{ uri: image.uri }}
              style={[
                styles.bubbleImage,
                { width: BUBBLE_IMAGE_WIDTH, height: Math.min(320, (BUBBLE_IMAGE_WIDTH * image.height) / image.width) },
              ]}
              contentFit="cover"
            />
          </Pressable>
        )}
        {showText && (
          <View style={[styles.bubble, styles.userBubble]}>
            <Text style={styles.userText} selectable>
              {message.text}
            </Text>
          </View>
        )}
      </View>
    );
  }
  return <AiBubble message={message} isLast={isLast} status={status} hasImageQuestion={hasImageQuestion} />;
});

function AiBubble({ message, isLast, status, hasImageQuestion }: Omit<BubbleProps, 'onOpenImage'>) {
  const styles = useStyles();
  const colors = useColors();
  const pending = useChatStore((s) => s.pending);
  const regenerate = useChatStore((s) => s.regenerate);
  const undo = useChatStore((s) => s.undo);
  const language = useSettingsStore((s) => s.aiLanguage);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const streaming = message.status === 'streaming';

  const copy = async () => {
    await Clipboard.setStringAsync(markdownToPlain(message.text));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const toggleSpeak = async () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (!(await hasVoiceFor(language))) {
      showInfo('Ovoz', 'Telefoningizda bu til uchun ovoz o‘rnatilmagan — tizimning standart ovozi bilan o‘qiladi. Telefon sozlamalari → Matnni nutqqa aylantirish bo‘limidan ovoz qo‘shishingiz mumkin.');
    }
    setSpeaking(true);
    speakText(message.text, language, { onEnd: () => setSpeaking(false) });
  };

  const handleUndo = (actionId: string) => {
    if (!undo(message.id, actionId)) showInfo('Bekor qilib bo‘lmaydi', 'Bu amalni endi bekor qilib bo‘lmaydi (ilova qayta ochilgan). Kerak bo‘lsa, tegishli bo‘limda qo‘lda o‘zgartiring.');
  };

  return (
    <View style={styles.aiRow}>
      <AiAvatar size={32} />
      <View style={[styles.bubble, styles.aiBubble, message.isError && styles.errorBubble]}>
        {message.isError ? (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={16} color={colors.red} />
            <Text style={[styles.aiText, styles.flex, { color: colors.red }]} selectable>
              {message.text}
            </Text>
          </View>
        ) : streaming && !message.text ? (
          <View style={styles.errorRow}>
            <ActivityIndicator size="small" color={colors.violet} />
            <Text style={styles.typing}>{status ?? (hasImageQuestion ? 'Rasmni tahlil qilyapman…' : 'O‘ylayapman…')}</Text>
          </View>
        ) : (
          <Markdown text={message.text} streaming={streaming} />
        )}

        {/* AI bajargan amallar — "Bekor qilish" bilan */}
        {message.actions?.map((action, i) => (
          <View key={action.id ?? i} style={[styles.action, action.undone && styles.actionUndone]}>
            <Ionicons name={action.undone ? 'arrow-undo-circle' : 'checkmark-circle'} size={15} color={action.undone ? colors.textMuted : colors.green} />
            <Text style={[styles.actionText, action.undone && styles.actionTextUndone]}>{action.text}</Text>
            {action.id && !action.undone && canUndo(action.id) && (
              <Pressable onPress={() => handleUndo(action.id!)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Bekor qilish: ${action.text}`}>
                <Text style={styles.undo}>Bekor qilish</Text>
              </Pressable>
            )}
            {action.undone && <Text style={styles.undoneLabel}>bekor qilindi</Text>}
          </View>
        ))}

        {/* Asboblar: nusxalash, ovoz, qayta yaratish, model va token */}
        {!streaming && (
          <View style={styles.tools}>
            {!message.isError && (
              <>
                <ToolButton icon={copied ? 'checkmark' : 'copy-outline'} label={copied ? 'Nusxalandi' : 'Nusxalash'} onPress={copy} active={copied} />
                <ToolButton icon={speaking ? 'stop-circle-outline' : 'volume-high-outline'} label={speaking ? 'To‘xtatish' : 'O‘qish'} onPress={toggleSpeak} active={speaking} />
              </>
            )}
            {isLast && !pending && <ToolButton icon="refresh" label="Qayta" onPress={regenerate} />}
            {message.model && (
              <Text style={styles.meta} numberOfLines={1}>
                {message.model}
                {message.usage?.total ? ` · ${message.usage.total.toLocaleString('ru-RU')} token` : ''}
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

function ToolButton({ icon, label, onPress, active }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; active?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.toolButton, pressed && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={15} color={active ? colors.green : colors.textMuted} />
    </Pressable>
  );
}

const EMPTY: ChatMessage[] = [];

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  setup: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  setupTitle: { color: colors.text, fontSize: textSize.title2, fontWeight: '800', textAlign: 'center' },
  setupText: { color: colors.textMuted, fontSize: textSize.callout, lineHeight: 22, textAlign: 'center', marginBottom: spacing.sm },
  list: { padding: spacing.md, paddingBottom: spacing.lg, flexGrow: 1 },
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl, gap: spacing.md },
  welcomeTitle: { color: colors.text, fontSize: textSize.title3, fontWeight: '800', textAlign: 'center' },
  welcomeText: { color: colors.textMuted, fontSize: textSize.subhead, lineHeight: 21, textAlign: 'center' },
  suggestions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
  suggestion: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  suggestionText: { color: colors.text, fontSize: textSize.subhead },
  userRow: { alignItems: 'flex-end', marginBottom: spacing.md },
  aiRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginBottom: spacing.md, paddingRight: 12 },
  bubble: { borderRadius: radius.lg, paddingVertical: 10, paddingHorizontal: 14, maxWidth: '88%' },
  userBubble: { backgroundColor: colors.blue, borderBottomRightRadius: radius.xs },
  aiBubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: radius.xs,
  },
  errorBubble: { borderColor: colors.red + '55', backgroundColor: colors.red + '14' },
  userText: { color: colors.onAccent, fontSize: textSize.callout, lineHeight: 21 },
  aiText: { color: colors.text, fontSize: textSize.callout, lineHeight: 22 },
  typing: { color: colors.textMuted, fontSize: textSize.subhead, fontStyle: 'italic' },
  action: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: spacing.sm,
    backgroundColor: colors.green + '14',
    borderRadius: radius.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
  },
  actionText: { flex: 1, color: colors.green, fontSize: textSize.footnote, lineHeight: 18 },
  actionUndone: { backgroundColor: colors.surfaceLight },
  actionTextUndone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  undo: { color: colors.blue, fontSize: textSize.footnote, fontWeight: '700' },
  undoneLabel: { color: colors.textMuted, fontSize: textSize.caption },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: spacing.sm, marginLeft: -6 },
  toolButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  meta: { flexShrink: 1, color: colors.textMuted, fontSize: textSize.caption2, marginLeft: spacing.xs },
  stopButton: { backgroundColor: colors.red },
  modelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.violet + '1F',
    borderWidth: 1,
    borderColor: colors.violet + '55',
    maxWidth: 120,
  },
  modelChipText: { color: colors.text, fontSize: textSize.caption, fontWeight: '700' },
  center: { alignItems: 'center', justifyContent: 'center' },
  headerButtons: { flexDirection: 'row', gap: spacing.lg, marginRight: spacing.md },
  photoSuggestion: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderColor: colors.violet + '66' },
  bubbleImage: { borderRadius: radius.lg, marginBottom: 6, backgroundColor: colors.surface },
  attachmentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  attachmentThumb: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.surface },
  attachmentRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentHint: { flex: 1, color: colors.textMuted, fontSize: textSize.footnote, lineHeight: 18 },
  attachButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewer: { flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center' },
  viewerImage: { width: '100%', height: '85%' },
  viewerClose: { position: 'absolute', right: spacing.md },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 44,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    color: colors.text,
    fontSize: textSize.callout,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 12,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
