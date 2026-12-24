import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  parseTransactionsWithAI,
  type ParsedTransactionDraft,
} from "../lib/aiParser";
import { money, type Wallet } from "../types/wallet";
import { ScalePressable } from "../lib/motion";
import { formatActivityDateLabel } from "./DateTimePicker";
import { Icon } from "./Icon";
import {
  cardShadow,
  DarkLeatherSurface,
  EdgeFade,
  hexToRgba,
  LightLeatherSurface,
  SaffianoSheetSurface,
  softShadow,
  type ThemeColors,
} from "./SharedUI";

const EXAMPLE_PROMPTS = [
  "mcdonalds 199 gcash",
  "salary 9,200 bpi",
  "transfer 2000 from gcash to maya",
  "coffee 150 cash and grab 220 gcash",
  "nagbayad ako 1,850 meralco gamit maya kahapon",
] as const;

export const AiAssistantModal = React.memo(function AiAssistantModal({
  visible,
  wallets,
  expenseCategories,
  incomeCategories,
  theme,
  onSaveBatch,
  onClose,
}: {
  visible: boolean;
  wallets: Wallet[];
  expenseCategories?: [string, string][];
  incomeCategories?: [string, string][];
  theme: ThemeColors;
  onSaveBatch: (items: ParsedTransactionDraft[]) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetStartY = Math.max(windowHeight, 560) + 40;

  const [renderedVisible, setRenderedVisible] = useState(visible);
  const [inputText, setInputText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<ParsedTransactionDraft[]>([]);

  const sheetAnim = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const rootRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const [androidKeyboardPad, setAndroidKeyboardPad] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "android" || !renderedVisible) {
      setAndroidKeyboardPad(0);
      return;
    }
    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      const kbTop = e.endCoordinates.screenY;
      requestAnimationFrame(() => {
        rootRef.current?.measureInWindow((_x, y, _w, h) => {
          const overlap = Math.max(0, y + h - kbTop);
          setAndroidKeyboardPad(overlap > 4 ? overlap : 0);
        });
      });
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setAndroidKeyboardPad(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [renderedVisible]);

  useEffect(() => {
    if (visible) {
      closingRef.current = false;
      setRenderedVisible(true);
      setError("");
      sheetAnim.stopAnimation();
      sheetAnim.setValue(0);
      Animated.timing(sheetAnim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (renderedVisible && !closingRef.current) {
      closingRef.current = true;
      sheetAnim.stopAnimation();
      Animated.timing(sheetAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        closingRef.current = false;
        if (finished) setRenderedVisible(false);
      });
    }
  }, [visible, renderedVisible, sheetAnim]);

  const dismiss = useCallback(() => {
    if (closingRef.current) return;
    Keyboard.dismiss();
    closingRef.current = true;
    sheetAnim.stopAnimation();
    Animated.timing(sheetAnim, {
      toValue: 0,
      duration: 210,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      closingRef.current = false;
      if (finished) {
        setRenderedVisible(false);
        onClose();
      }
    });
  }, [onClose, sheetAnim]);

  const handleParse = useCallback(async () => {
    if (parsing) return;
    Keyboard.dismiss();
    const trimmed = inputText.trim();
    if (!trimmed) {
      setError("Type a transaction like \"mcdonalds 199 gcash\".");
      return;
    }
    setParsing(true);
    setError("");
    const res = await parseTransactionsWithAI(trimmed, wallets, expenseCategories, incomeCategories);
    setParsing(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setDrafts(res.transactions);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [inputText, parsing, wallets]);

  const updateDraft = useCallback(
    (tempId: string, patch: Partial<ParsedTransactionDraft>) => {
      setDrafts((prev) =>
        prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d))
      );
    },
    []
  );

  const removeDraft = useCallback((tempId: string) => {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  }, []);

  const includedDrafts = useMemo(
    () => drafts.filter((d) => d.included),
    [drafts]
  );

  const hasInvalidIncluded = useMemo(
    () =>
      includedDrafts.some((d) => {
        if (!d.walletId) return true;
        if (d.type === "transfer" && (!d.destWalletId || d.destWalletId === d.walletId)) {
          return true;
        }
        return false;
      }),
    [includedDrafts]
  );

  const canSave = includedDrafts.length > 0 && !hasInvalidIncluded;

  const handleSave = useCallback(() => {
    if (!canSave) return;
    const toSave = includedDrafts;
    setInputText("");
    setDrafts([]);
    setError("");
    onSaveBatch(toSave);
    dismiss();
  }, [canSave, dismiss, includedDrafts, onSaveBatch]);

  const showingResults = drafts.length > 0;

  return (
    <Modal
      transparent
      visible={renderedVisible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <View ref={rootRef} style={styles.overlay}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: "rgba(8, 12, 20, 0.56)",
              opacity: sheetAnim,
            },
          ]}
        />
        <KeyboardAvoidingView
          style={[
            styles.root,
            {
              paddingTop: insets.top,
              paddingBottom:
                Platform.OS === "android" ? androidKeyboardPad : 0,
            },
          ]}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
          <Animated.View
            renderToHardwareTextureAndroid
            style={[
              styles.sheet,
              {
                backgroundColor: theme.page,
                paddingBottom:
                  androidKeyboardPad > 0 ? 12 : Math.max(20, insets.bottom + 8),
                transform: [
                  {
                    translateY: sheetAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [sheetStartY, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View pointerEvents="none" style={styles.sheetTextureClip}>
              <SaffianoSheetSurface theme={theme} radius={32} />
            </View>
            <View
              style={[
                styles.handle,
                { backgroundColor: hexToRgba(theme.leather.accent, 0.26) },
              ]}
            />

            {/* Header */}
            <View style={styles.header}>
              <ScalePressable
                onPress={dismiss}
                scaleTo={0.92}
                accessibilityRole="button"
                accessibilityLabel="Close AI Quick Log"
                style={[
                  styles.roundBtn,
                  {
                    overflow: "hidden",
                    backgroundColor: theme.leather.edge,
                    borderColor: theme.leather.edge,
                  },
                  cardShadow(theme.dark),
                ]}
              >
                <DarkLeatherSurface theme={theme} radius={21} />
                <Icon name="close" size={16} strokeWidth={2.3} color="#ffffff" />
              </ScalePressable>
              <View style={styles.headerCenter}>
                <View style={styles.titleRow}>
                  <Icon name="sparkles" size={17} color={theme.leather.accent} />
                  <Text style={[styles.title, { color: theme.ink }]}>
                    AI Quick Log
                  </Text>
                </View>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  English or Taglish · 1 or multiple entries
                </Text>
              </View>
              <View style={styles.roundBtnPlaceholder} />
            </View>

            {/* Body */}
            <View style={{ flex: 1, position: "relative" }}>
              <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollContent}
              >
                {!showingResults ? (
                  <>
                    {/* Input Card */}
                    <View
                      style={[
                        styles.inputCard,
                        {
                          overflow: "hidden",
                          backgroundColor: theme.card,
                          borderColor: hexToRgba(theme.leather.accent, 0.26),
                        },
                        cardShadow(theme.dark),
                      ]}
                    >
                      <LightLeatherSurface theme={theme} radius={20} />
                      <Text style={[styles.fieldLabel, { color: theme.muted }]}>
                        Describe your transaction(s)
                      </Text>
                      <TextInput
                        value={inputText}
                        onChangeText={(t) => {
                          setInputText(t);
                          if (error) setError("");
                        }}
                        multiline
                        maxLength={500}
                        editable={!parsing}
                        placeholder='e.g. "coffee 150 cash and grab 220 gcash"'
                        placeholderTextColor={theme.muted}
                        style={[styles.textArea, { color: theme.ink }]}
                        textAlignVertical="top"
                      />
                      <View style={styles.inputMetaRow}>
                        <Text style={[styles.charCount, { color: theme.muted }]}>
                          Only this phrase + wallet names are sent
                        </Text>
                        <Text style={[styles.charCount, { color: theme.muted }]}>
                          {inputText.length}/500
                        </Text>
                      </View>
                    </View>

                    {error ? (
                      <View
                        style={[
                          styles.errorCard,
                          {
                            overflow: "hidden",
                            backgroundColor: theme.card,
                            borderColor: hexToRgba("#dc2626", 0.3),
                          },
                        ]}
                      >
                        <LightLeatherSurface theme={theme} radius={14} />
                        <Text style={styles.errorText}>{error}</Text>
                      </View>
                    ) : null}

                    {/* Examples */}
                    <View style={styles.examplesBlock}>
                      <Text style={[styles.sectionLabel, { color: theme.muted }]}>
                        Try an example
                      </Text>
                      <View style={styles.examplesList}>
                        {EXAMPLE_PROMPTS.map((example) => (
                          <Pressable
                            key={example}
                            disabled={parsing}
                            onPress={() => {
                              setInputText(example);
                              setError("");
                            }}
                            style={({ pressed }) => [
                              styles.exampleChip,
                              {
                                overflow: "hidden",
                                backgroundColor: theme.card,
                                borderColor: hexToRgba(theme.leather.accent, 0.22),
                                transform: [{ scale: pressed ? 0.98 : 1 }],
                              },
                              softShadow(theme.dark),
                            ]}
                          >
                            <LightLeatherSurface theme={theme} radius={14} />
                            <Icon name="sparkles" size={13} color={theme.leather.accent} />
                            <Text
                              style={[styles.exampleText, { color: theme.ink }]}
                              numberOfLines={1}
                            >
                              {example}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    {/* Source Message Recap */}
                    <View
                      style={[
                        styles.recapCard,
                        {
                          overflow: "hidden",
                          backgroundColor: theme.leather.colors[1],
                          borderColor: theme.leather.edge,
                        },
                        cardShadow(theme.dark),
                      ]}
                    >
                      <DarkLeatherSurface theme={theme} radius={18} />
                      <Text style={styles.recapLabel}>Parsed from</Text>
                      <Text style={styles.recapText} numberOfLines={3}>
                        “{inputText.trim()}”
                      </Text>
                    </View>

                    <Text style={[styles.sectionLabel, { color: theme.muted }]}>
                      Review {drafts.length}{" "}
                      {drafts.length === 1 ? "transaction" : "transactions"}
                    </Text>

                    {drafts.map((item) => {
                      const srcWallet = wallets.find((w) => w.id === item.walletId);
                      const destWallet = wallets.find((w) => w.id === item.destWalletId);
                      const needsSrc = !srcWallet;
                      const needsDest =
                        item.type === "transfer" &&
                        (!destWallet || destWallet.id === srcWallet?.id);
                      const amountColor =
                        item.type === "income"
                          ? "#047857"
                          : item.type === "transfer"
                            ? theme.leather.accent
                            : theme.ink;
                      const prefix =
                        item.type === "income"
                          ? "+ "
                          : item.type === "expense"
                            ? "- "
                            : "";
                      const badgeLabel =
                        item.type === "income"
                          ? "Income"
                          : item.type === "transfer"
                            ? "Transfer"
                            : "Expense";

                      return (
                        <View
                          key={item.tempId}
                          style={[
                            styles.draftCard,
                            {
                              overflow: "hidden",
                              backgroundColor: theme.card,
                              borderColor:
                                item.included && (needsSrc || needsDest)
                                  ? hexToRgba("#d97706", 0.55)
                                  : hexToRgba(theme.leather.accent, 0.24),
                              opacity: item.included ? 1 : 0.52,
                            },
                            cardShadow(theme.dark),
                          ]}
                        >
                          <LightLeatherSurface theme={theme} radius={18} />

                          <View style={styles.draftTopRow}>
                            <Pressable
                              accessibilityRole="checkbox"
                              accessibilityState={{ checked: item.included }}
                              onPress={() =>
                                updateDraft(item.tempId, {
                                  included: !item.included,
                                })
                              }
                              style={[
                                styles.checkBox,
                                {
                                  backgroundColor: item.included
                                    ? theme.leather.edge
                                    : theme.page,
                                  borderColor: item.included
                                    ? theme.leather.edge
                                    : hexToRgba(theme.leather.accent, 0.35),
                                },
                              ]}
                            >
                              {item.included ? (
                                <Icon name="check" size={12} strokeWidth={2.8} color="#ffffff" />
                              ) : null}
                            </Pressable>

                            <Text
                              style={[styles.draftTitle, { color: theme.ink, flex: 1 }]}
                              numberOfLines={1}
                            >
                              {item.title}
                            </Text>

                            <Text style={[styles.draftAmount, { color: amountColor }]}>
                              {prefix}
                              {money(item.amount)}
                            </Text>

                            <Pressable
                              accessibilityLabel={`Remove ${item.title}`}
                              hitSlop={8}
                              onPress={() => removeDraft(item.tempId)}
                              style={styles.removeBtn}
                            >
                              <Icon name="close" size={14} color={theme.muted} />
                            </Pressable>
                          </View>

                          <View style={styles.draftMetaRow}>
                            <Text
                              style={[styles.draftMeta, { color: theme.muted, flex: 1 }]}
                              numberOfLines={1}
                            >
                              {badgeLabel} · {item.category}
                            </Text>
                            <Text
                              style={[styles.draftMeta, { color: theme.muted }]}
                              numberOfLines={1}
                            >
                              {formatActivityDateLabel(new Date(item.occurredAt))}
                            </Text>
                          </View>

                          {/* Wallet row */}
                          <View style={styles.walletPickBlock}>
                            <Text
                              style={[
                                styles.walletPickLabel,
                                {
                                  color: needsSrc ? "#b45309" : theme.muted,
                                },
                              ]}
                            >
                              {item.type === "transfer"
                                ? needsSrc
                                  ? "Choose source wallet"
                                  : `From: ${srcWallet.name}`
                                : needsSrc
                                  ? "Choose a wallet"
                                  : `Wallet: ${srcWallet.name}`}
                            </Text>
                            <ScrollView
                              horizontal
                              showsHorizontalScrollIndicator={false}
                              contentContainerStyle={styles.walletChipsRow}
                            >
                              {wallets.map((w) => {
                                const active = w.id === item.walletId;
                                return (
                                  <Pressable
                                    key={w.id}
                                    onPress={() =>
                                      updateDraft(item.tempId, {
                                        walletId: w.id,
                                        ...(item.type === "transfer" &&
                                        item.destWalletId === w.id
                                          ? { destWalletId: null }
                                          : {}),
                                      })
                                    }
                                    style={[
                                      styles.miniChip,
                                      {
                                        overflow: "hidden",
                                        backgroundColor: active
                                          ? theme.leather.edge
                                          : theme.page,
                                        borderColor: active
                                          ? theme.leather.edge
                                          : hexToRgba(theme.leather.accent, 0.22),
                                      },
                                    ]}
                                  >
                                    {active ? (
                                      <DarkLeatherSurface theme={theme} radius={10} />
                                    ) : null}
                                    <Text
                                      style={[
                                        styles.miniChipText,
                                        { color: active ? "#ffffff" : theme.ink },
                                      ]}
                                    >
                                      {w.name}
                                    </Text>
                                  </Pressable>
                                );
                              })}
                            </ScrollView>
                          </View>

                          {item.type === "transfer" ? (
                            <View style={styles.walletPickBlock}>
                              <Text
                                style={[
                                  styles.walletPickLabel,
                                  {
                                    color: needsDest ? "#b45309" : theme.muted,
                                  },
                                ]}
                              >
                                {needsDest
                                  ? "Choose destination wallet"
                                  : `To: ${destWallet?.name ?? ""}`}
                              </Text>
                              <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.walletChipsRow}
                              >
                                {wallets
                                  .filter((w) => w.id !== item.walletId)
                                  .map((w) => {
                                    const active = w.id === item.destWalletId;
                                    return (
                                      <Pressable
                                        key={w.id}
                                        onPress={() =>
                                          updateDraft(item.tempId, {
                                            destWalletId: w.id,
                                          })
                                        }
                                        style={[
                                          styles.miniChip,
                                          {
                                            overflow: "hidden",
                                            backgroundColor: active
                                              ? theme.leather.edge
                                              : theme.page,
                                            borderColor: active
                                              ? theme.leather.edge
                                              : hexToRgba(theme.leather.accent, 0.22),
                                          },
                                        ]}
                                      >
                                        {active ? (
                                          <DarkLeatherSurface theme={theme} radius={10} />
                                        ) : null}
                                        <Text
                                          style={[
                                            styles.miniChipText,
                                            { color: active ? "#ffffff" : theme.ink },
                                          ]}
                                        >
                                          {w.name}
                                        </Text>
                                      </Pressable>
                                    );
                                  })}
                              </ScrollView>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}

                    {hasInvalidIncluded ? (
                      <Text style={styles.warnHint}>
                        Select a wallet for highlighted items before saving.
                      </Text>
                    ) : null}
                  </>
                )}
              </ScrollView>
              <EdgeFade position="bottom" color={theme.page} size={22} />
            </View>

            {/* Sticky Bottom Footer */}
            <View style={styles.footer}>
              {showingResults ? (
                <>
                  <View style={[{ borderRadius: 18 }, cardShadow(theme.dark)]}>
                    <Pressable
                      onPress={() => {
                        setDrafts([]);
                        setError("");
                      }}
                      style={({ pressed }) => [
                        styles.backBtn,
                        {
                          overflow: "hidden",
                          backgroundColor: theme.card,
                          borderColor: hexToRgba(theme.leather.accent, 0.26),
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      <LightLeatherSurface theme={theme} radius={18} />
                      <Icon name="back" size={15} color={theme.ink} />
                      <Text style={[styles.backBtnText, { color: theme.ink }]}>
                        Edit
                      </Text>
                    </Pressable>
                  </View>
                  <View
                    style={[
                      { flex: 1, borderRadius: 18 },
                      canSave && cardShadow(theme.dark),
                    ]}
                  >
                    <Pressable
                      disabled={!canSave}
                      onPress={handleSave}
                      style={({ pressed }) => [
                        styles.primaryBtn,
                        {
                          overflow: "hidden",
                          borderColor: theme.leather.edge,
                          opacity: canSave ? 1 : 0.45,
                          transform: [{ scale: pressed ? 0.985 : 1 }],
                        },
                      ]}
                    >
                      <DarkLeatherSurface theme={theme} radius={18} />
                      <Text style={styles.primaryBtnText}>
                        Save {includedDrafts.length}{" "}
                        {includedDrafts.length === 1 ? "entry" : "entries"}
                      </Text>
                      <Icon name="check" size={17} color="#ffffff" />
                    </Pressable>
                  </View>
                </>
              ) : (
                <>
                  <View style={[{ borderRadius: 18 }, cardShadow(theme.dark)]}>
                    <Pressable
                      onPress={dismiss}
                      style={({ pressed }) => [
                        styles.backBtn,
                        {
                          overflow: "hidden",
                          backgroundColor: theme.card,
                          borderColor: hexToRgba(theme.leather.accent, 0.26),
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      <LightLeatherSurface theme={theme} radius={18} />
                      <Text style={[styles.backBtnText, { color: theme.ink }]}>
                        Close
                      </Text>
                    </Pressable>
                  </View>
                  <View
                    style={[
                      { flex: 1, borderRadius: 18 },
                      !parsing && Boolean(inputText.trim()) && cardShadow(theme.dark),
                    ]}
                  >
                    <Pressable
                      disabled={parsing || !inputText.trim()}
                      onPress={() => {
                        void handleParse();
                      }}
                      style={({ pressed }) => [
                        styles.primaryBtn,
                        {
                          overflow: "hidden",
                          borderColor: theme.leather.edge,
                          opacity: parsing || !inputText.trim() ? 0.5 : 1,
                          transform: [{ scale: pressed ? 0.985 : 1 }],
                        },
                      ]}
                    >
                      <DarkLeatherSurface theme={theme} radius={18} />
                      {parsing ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Icon name="sparkles" size={17} color="#ffffff" />
                      )}
                      <Text style={styles.primaryBtnText}>
                        {parsing ? "Parsing…" : "Parse with AI"}
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    flex: 1,
    width: "100%",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 14,
    boxShadow: "0px -8px 24px rgba(0, 0, 0, 0.18)",
  },
  sheetTextureClip: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: "hidden",
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  roundBtnPlaceholder: {
    width: 42,
    height: 42,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 19,
    letterSpacing: -0.3,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11.5,
    marginTop: 1,
    includeFontPadding: false,
  },
  scrollContent: {
    paddingTop: 4,
    paddingBottom: 20,
    gap: 12,
  },
  inputCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 8,
    flexShrink: 0,
  },
  fieldLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    includeFontPadding: false,
  },
  textArea: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    lineHeight: 23,
    minHeight: 108,
    paddingTop: 2,
    paddingBottom: 4,
  },
  inputMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  charCount: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    includeFontPadding: false,
  },
  errorCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: {
    color: "#b91c1c",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12.5,
  },
  examplesBlock: {
    marginTop: 4,
    gap: 8,
  },
  sectionLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    marginLeft: 4,
    includeFontPadding: false,
  },
  examplesList: {
    gap: 8,
  },
  exampleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  exampleText: {
    flex: 1,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    includeFontPadding: false,
  },
  recapCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 2,
  },
  recapLabel: {
    color: "rgba(255,255,255,0.68)",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10.5,
    textTransform: "uppercase",
    letterSpacing: 1,
    includeFontPadding: false,
  },
  recapText: {
    color: "#ffffff",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13.5,
  },
  draftCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    gap: 10,
  },
  draftTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  draftMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: -2,
  },
  draftTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    includeFontPadding: false,
  },
  draftMeta: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  draftAmount: {
    fontFamily: "Poppins_800ExtraBold",
    fontSize: 14,
    includeFontPadding: false,
  },
  removeBtn: {
    padding: 2,
  },
  walletPickBlock: {
    gap: 5,
  },
  walletPickLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    includeFontPadding: false,
  },
  walletChipsRow: {
    gap: 6,
  },
  miniChip: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  miniChipText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11.5,
    includeFontPadding: false,
  },
  warnHint: {
    color: "#b45309",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    marginLeft: 4,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 10,
  },
  backBtn: {
    height: 52,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  backBtnText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 13.5,
    includeFontPadding: false,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontFamily: "Poppins_800ExtraBold",
    fontSize: 14.5,
    includeFontPadding: false,
  },
});
