// AI YORDAMCHI — chat ekrani.
// AI xabarlari yonida avatar, pastda xabar yozish maydoni va 📷 rasm tugmasi.
// API kalit kiritilmagan bo'lsa — Sozlamalarga yo'naltiruvchi oyna.

import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiAvatar } from '@/components/AiAvatar';
import { Button } from '@/components/ui/Button';
import { makeStyles, radius, spacing, useColors } from '@/theme';
import { pickImage, type ChatImage } from '@/features/ai/imageService';
import { DEFAULT_IMAGE_PROMPT, useChatStore, type ChatMessage } from '@/features/ai/store';
import { confirmAction } from '@/lib/confirm';
import { showError } from '@/lib/dialog';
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
  const messages = useChatStore((s) => s.messages);
  const pending = useChatStore((s) => s.pending);
  const send = useChatStore((s) => s.send);
  const clearChat = useChatStore((s) => s.clearChat);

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
  }, [messages.length, pending]);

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
  const params = useLocalSearchParams<{ rasm?: string }>();
  const handledRasm = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (params.rasm && params.rasm !== handledRasm.current && hasKey) {
      handledRasm.current = params.rasm;
      router.setParams({ rasm: undefined });
      handleAttach();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.rasm, hasKey]);

  const handleClear = async () => {
    const ok = await confirmAction({
      title: 'Yangi suhbat',
      message: 'Joriy suhbat o‘chiriladi va yangisi boshlanadi.',
      confirmText: 'Boshlash',
    });
    if (ok) clearChat();
  };

  const header = (
    <Tabs.Screen
      options={{
        title: 'AI yordamchi',
        headerRight: () => (
          <View style={styles.headerButtons}>
            <Pressable
              onPress={() => router.push('/ai-tarix')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="AI amallari tarixi"
            >
              <Ionicons name="time-outline" size={22} color={colors.text} />
            </Pressable>
            {messages.length > 0 && (
              <Pressable onPress={handleClear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Yangi suhbat">
                <Ionicons name="create-outline" size={22} color={colors.text} />
              </Pressable>
            )}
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
          messages.map((m) => <MessageBubble key={m.id} message={m} onOpenImage={setViewer} />)
        )}

        {pending && (
          <View style={styles.aiRow}>
            <AiAvatar size={32} />
            <View style={[styles.bubble, styles.aiBubble]}>
              <Text style={styles.typing}>
                {messages.at(-1)?.image ? 'Rasmni tahlil qilyapman...' : 'Yozmoqda...'}
              </Text>
            </View>
          </View>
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
        <Pressable
          onPress={() => handleSend()}
          disabled={!canSend}
          style={[styles.sendButton, !canSend && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityLabel="Yuborish"
        >
          <Ionicons name="arrow-up" size={22} color={colors.onAccent} />
        </Pressable>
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

function MessageBubble({ message, onOpenImage }: { message: ChatMessage; onOpenImage: (img: ChatImage) => void }) {
  const styles = useStyles();
  const colors = useColors();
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
  return (
    <View style={styles.aiRow}>
      <AiAvatar size={32} />
      <View style={[styles.bubble, styles.aiBubble, message.isError && styles.errorBubble]}>
        {message.isError && <Ionicons name="alert-circle" size={16} color={colors.red} style={{ marginBottom: 4 }} />}
        <Text style={[styles.aiText, message.isError && { color: colors.red }]} selectable>
          {message.text}
        </Text>
        {/* AI bajargan amallar */}
        {message.actions?.map((action, i) => (
          <View key={i} style={styles.action}>
            <Ionicons name="checkmark-circle" size={15} color={colors.green} />
            <Text style={styles.actionText}>{action}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  setup: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  setupTitle: { color: colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  setupText: { color: colors.textMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: spacing.sm },
  list: { padding: spacing.md, paddingBottom: spacing.lg, flexGrow: 1 },
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl, gap: spacing.md },
  welcomeTitle: { color: colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  welcomeText: { color: colors.textMuted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  suggestions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
  suggestion: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  suggestionText: { color: colors.text, fontSize: 14 },
  userRow: { alignItems: 'flex-end', marginBottom: spacing.md },
  aiRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginBottom: spacing.md, paddingRight: 40 },
  bubble: { borderRadius: radius.lg, paddingVertical: 10, paddingHorizontal: 14, maxWidth: '85%' },
  userBubble: { backgroundColor: colors.blue, borderBottomRightRadius: 6 },
  aiBubble: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 6,
  },
  errorBubble: { borderColor: colors.red + '55', backgroundColor: colors.red + '14' },
  userText: { color: colors.onAccent, fontSize: 15, lineHeight: 21 },
  aiText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  typing: { color: colors.textMuted, fontSize: 14, fontStyle: 'italic' },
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
  actionText: { flex: 1, color: colors.green, fontSize: 13, lineHeight: 18 },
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
    borderRadius: 11,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentHint: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  attachButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    borderRadius: 22,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 12,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
