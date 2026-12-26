import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Image,
  type ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  MOTION_DURATIONS,
  MOTION_EASE,
  MOTION_EASE_EXIT,
  ScalePressable,
} from "../lib/motion";
import { Icon } from "./Icon";
import {
  cardShadow,
  DarkLeatherSurface,
  EdgeFade,
  hexToRgba,
  LightLeatherSurface,
  SaffianoSheetSurface,
  type ThemeColors,
} from "./SharedUI";

type WidgetVariant = {
  size: "4×2" | "2×2";
  isSquare: boolean;
  preview: ImageSourcePropType;
  description: string;
  highlights: string[];
};

type WidgetGroup = {
  id: string;
  name: string;
  variants: WidgetVariant[];
};

const WIDGET_GROUPS: WidgetGroup[] = [
  {
    id: "quick-log",
    name: "Quick Log",
    variants: [
      {
        size: "4×2",
        isSquare: false,
        preview: require("../../assets/widgets/widget_preview_quick_log.webp"),
        description:
          "See your total available funds and jump straight into logging an expense or launching the AI Quick Log overlay without opening the full app.",
        highlights: [
          "Live balance & card count",
          "+ Log and AI Quick Log buttons",
          "Independent eye toggle",
        ],
      },
      {
        size: "2×2",
        isSquare: true,
        preview: require("../../assets/widgets/widget_preview_quick_log_compact.webp"),
        description:
          "A smaller square version of Quick Log designed to fit neatly beside app icons while keeping instant expense and AI shortcuts within reach.",
        highlights: [
          "Compact 2×2 footprint",
          "Instant + Log & AI buttons",
          "Independent eye toggle",
        ],
      },
    ],
  },
  {
    id: "monthly-pulse",
    name: "Monthly Pulse",
    variants: [
      {
        size: "4×2",
        isSquare: false,
        preview: require("../../assets/widgets/widget_preview_monthly_pulse.webp"),
        description:
          "Track how your month is pacing at a glance with today's spending, monthly net cashflow, savings rate, and a live budget progress bar.",
        highlights: [
          "Spent today & monthly net",
          "Savings rate percentage",
          "Monthly budget progress bar",
        ],
      },
      {
        size: "2×2",
        isSquare: true,
        preview: require("../../assets/widgets/widget_preview_monthly_pulse_compact.webp"),
        description:
          "A square glanceable summary of today's spend, monthly net, and budget status for clean minimal home screens.",
        highlights: [
          "Compact 2×2 summary",
          "Spent today & net cashflow",
          "Quick budget status bar",
        ],
      },
    ],
  },
  {
    id: "wallets-stack",
    name: "Wallets Stack",
    variants: [
      {
        size: "4×2",
        isSquare: false,
        preview: require("../../assets/widgets/widget_preview_wallets_stack.webp"),
        description:
          "Brings your Pitaka leather wallet straight to the home screen, showing your front 3 cards with their white brand wordmarks and live balances.",
        highlights: [
          "Matches your front 3 app cards",
          "Stitched leather depth & wordmarks",
          "Total funds pocket + eye toggle",
        ],
      },
    ],
  },
];

const HOW_TO_STEPS = [
  {
    step: "1",
    title: "Long-press your home screen",
    detail:
      "Tap and hold any empty spot on your Android home screen until the menu pops up.",
  },
  {
    step: "2",
    title: "Open Widgets & find Pitaka",
    detail:
      'Tap Widgets, then scroll down or search for "Pitaka" to view all 5 widget styles.',
  },
  {
    step: "3",
    title: "Drag & drop onto your screen",
    detail:
      "Hold any widget preview and drag it onto your home screen. Tap its eye icon anytime to hide or show amounts independently.",
  },
];

const WidgetGroupCard = React.memo(function WidgetGroupCard({
  group,
  theme,
}: {
  group: WidgetGroup;
  theme: ThemeColors;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const variant = group.variants[selectedIdx] ?? group.variants[0];
  const hasMultiple = group.variants.length > 1;

  return (
    <View
      style={[
        styles.widgetCard,
        {
          backgroundColor: theme.card,
          borderColor: hexToRgba(theme.leather.accent, 0.24),
        },
        cardShadow(theme.dark),
      ]}
    >
      <LightLeatherSurface theme={theme} radius={20} />

      <View style={styles.widgetTopRow}>
        <Text style={[styles.widgetName, { color: theme.ink }]} numberOfLines={1}>
          {group.name}
        </Text>

        {hasMultiple ? (
          <View
            style={[
              styles.sizeToggleTrack,
              {
                backgroundColor: theme.dark
                  ? "rgba(0, 0, 0, 0.28)"
                  : "rgba(18, 20, 20, 0.08)",
                borderColor: hexToRgba(theme.leather.accent, 0.22),
              },
            ]}
          >
            {group.variants.map((v, idx) => {
              const active = idx === selectedIdx;
              return (
                <Pressable
                  key={v.size}
                  onPress={() => setSelectedIdx(idx)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${group.name} ${v.size}`}
                  style={[
                    styles.sizeToggleBtn,
                    active && {
                      backgroundColor: theme.leather.colors[1],
                      borderColor: theme.leather.edge,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.sizeToggleText,
                      { color: active ? "#ffffff" : theme.muted },
                    ]}
                  >
                    {v.size}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View
            style={[
              styles.sizePill,
              {
                backgroundColor: theme.leather.colors[1],
                borderColor: theme.leather.edge,
              },
            ]}
          >
            <Text style={styles.sizePillText}>{variant.size}</Text>
          </View>
        )}
      </View>

      <View
        style={[
          styles.previewFrame,
          {
            backgroundColor: theme.dark
              ? "rgba(0, 0, 0, 0.24)"
              : "rgba(18, 20, 20, 0.05)",
            borderColor: hexToRgba(theme.leather.accent, 0.14),
          },
        ]}
      >
        <Image
          source={variant.preview}
          resizeMode="contain"
          style={[
            styles.previewImg,
            variant.isSquare ? styles.previewImgSquare : styles.previewImgWide,
          ]}
        />
      </View>

      <Text style={[styles.widgetDesc, { color: theme.muted }]}>
        {variant.description}
      </Text>

      <View style={styles.highlightsList}>
        {variant.highlights.map((hl) => (
          <View key={hl} style={styles.highlightRow}>
            <Icon
              name="check"
              size={13}
              strokeWidth={2.5}
              color={theme.leather.accent}
            />
            <Text style={[styles.highlightText, { color: theme.ink }]}>
              {hl}
            </Text>
          </View>
        ))}
      </View>

      {hasMultiple ? (
        <View style={styles.dotsRow}>
          {group.variants.map((v, idx) => {
            const active = idx === selectedIdx;
            return (
              <Pressable
                key={v.size}
                onPress={() => setSelectedIdx(idx)}
                hitSlop={8}
                style={[
                  styles.dot,
                  {
                    width: active ? 18 : 6,
                    backgroundColor: active
                      ? theme.leather.accent
                      : hexToRgba(theme.leather.accent, 0.25),
                  },
                ]}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
});

export const WidgetsGuideModal = React.memo(function WidgetsGuideModal({
  theme,
  onClose,
}: {
  theme: ThemeColors;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetStartY = Math.max(windowHeight, 560) + 40;
  const openAnim = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    closingRef.current = false;
    openAnim.setValue(0);
    const raf = requestAnimationFrame(() => {
      Animated.timing(openAnim, {
        toValue: 1,
        duration: MOTION_DURATIONS.sheetIn,
        easing: MOTION_EASE,
        useNativeDriver: true,
      }).start();
    });
    return () => cancelAnimationFrame(raf);
  }, [openAnim]);

  const dismiss = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.timing(openAnim, {
      toValue: 0,
      duration: MOTION_DURATIONS.sheetOut,
      easing: MOTION_EASE_EXIT,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  }, [openAnim, onClose]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  }, [dismiss]);

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: false }
  );

  return (
    <View style={styles.root}>
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: openAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            }),
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
      </Animated.View>

      <View pointerEvents="box-none" style={styles.sheetOuter}>
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.page,
              maxHeight: Math.round(windowHeight * 0.9),
              transform: [
                {
                  translateY: openAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [sheetStartY, 0],
                  }),
                },
                {
                  scale: openAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.982, 1],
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
              { backgroundColor: hexToRgba(theme.leather.accent, 0.25) },
            ]}
          />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerBtnPlaceholder} />
            <Text style={[styles.headerTitle, { color: theme.ink }]} numberOfLines={1}>
              Home Screen Widgets
            </Text>
            <ScalePressable
              onPress={dismiss}
              accessibilityRole="button"
              accessibilityLabel="Close"
              scaleTo={0.92}
              style={[
                styles.headerBtn,
                {
                  backgroundColor: theme.leather.edge,
                  borderColor: theme.leather.edge,
                },
                cardShadow(theme.dark),
              ]}
            >
              <DarkLeatherSurface theme={theme} radius={21} />
              <Icon name="close" size={17} strokeWidth={2.3} color="#ffffff" />
            </ScalePressable>
          </View>

          <View style={{ flex: 1, position: "relative" }}>
            <Animated.ScrollView
              showsVerticalScrollIndicator={false}
              onScroll={onScroll}
              scrollEventThrottle={16}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: Math.max(36, insets.bottom + 24) },
              ]}
            >
              {/* How to Add Card */}
              <View
                style={[
                  styles.howToCard,
                  {
                    backgroundColor: theme.leather.colors[1],
                    borderColor: theme.leather.edge,
                  },
                  cardShadow(theme.dark),
                ]}
              >
                <DarkLeatherSurface theme={theme} radius={22} />
                <View style={styles.howToHeader}>
                  <View style={styles.howToBadge}>
                    <Icon name="grid" size={15} color="#ffffff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.howToTitle}>How to add a widget</Text>
                    <Text style={[styles.howToSub, { color: theme.heroMuted }]}>
                      Android home screen · 5 widgets in 3 styles
                    </Text>
                  </View>
                </View>

                <View style={styles.stepsList}>
                  {HOW_TO_STEPS.map((item) => (
                    <View key={item.step} style={styles.stepRow}>
                      <View
                        style={[
                          styles.stepNum,
                          { backgroundColor: "rgba(255, 255, 255, 0.14)" },
                        ]}
                      >
                        <Text style={styles.stepNumText}>{item.step}</Text>
                      </View>
                      <View style={styles.stepCopy}>
                        <Text style={styles.stepTitle}>{item.title}</Text>
                        <Text style={[styles.stepDetail, { color: theme.heroMuted }]}>
                          {item.detail}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* Widgets Gallery */}
              <Text style={[styles.sectionHeading, { color: theme.muted }]}>
                AVAILABLE WIDGETS (3 STYLES · 2 SIZES)
              </Text>

              {WIDGET_GROUPS.map((group) => (
                <WidgetGroupCard key={group.id} group={group} theme={theme} />
              ))}

              {/* Tip footer */}
              <View
                style={[
                  styles.tipBox,
                  {
                    backgroundColor: hexToRgba(
                      theme.leather.accent,
                      theme.dark ? 0.14 : 0.07
                    ),
                    borderColor: hexToRgba(theme.leather.accent, 0.2),
                  },
                ]}
              >
                <Icon name="eye-off" size={15} color={theme.leather.accent} />
                <Text style={[styles.tipText, { color: theme.muted }]}>
                  Each widget keeps its own privacy toggle—hiding balances on a widget won't hide them inside the app, and vice versa.
                </Text>
              </View>
            </Animated.ScrollView>

            <EdgeFade
              position="top"
              size={24}
              color={theme.page}
              opacity={scrollY.interpolate({
                inputRange: [0, 24],
                outputRange: [0, 1],
                extrapolate: "clamp",
              })}
            />
            <EdgeFade position="bottom" size={28} color={theme.page} />
          </View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 920,
    elevation: 30,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(6, 10, 18, 0.56)",
  },
  sheetOuter: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: "hidden",
  },
  sheetTextureClip: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerBtnPlaceholder: {
    width: 42,
    height: 42,
  },
  headerBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Poppins_700Bold",
    fontSize: 17.5,
    includeFontPadding: false,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 14,
  },
  howToCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    overflow: "hidden",
    gap: 14,
  },
  howToHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  howToBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  howToTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 15.5,
    color: "#ffffff",
    includeFontPadding: false,
  },
  howToSub: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11.5,
    includeFontPadding: false,
    marginTop: 2,
  },
  stepsList: {
    gap: 12,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 12,
    color: "#ffffff",
    includeFontPadding: false,
  },
  stepCopy: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13.5,
    color: "#ffffff",
    includeFontPadding: false,
  },
  stepDetail: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  sectionHeading: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11,
    letterSpacing: 0.9,
    marginTop: 4,
    marginLeft: 4,
    includeFontPadding: false,
  },
  widgetCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    overflow: "hidden",
    gap: 12,
  },
  widgetTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  widgetName: {
    flex: 1,
    fontFamily: "Poppins_700Bold",
    fontSize: 15.5,
    includeFontPadding: false,
  },
  sizeToggleTrack: {
    flexDirection: "row",
    alignItems: "center",
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  sizeToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "transparent",
  },
  sizeToggleText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11,
    includeFontPadding: false,
  },
  sizePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  sizePillText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11,
    color: "#ffffff",
    includeFontPadding: false,
  },
  previewFrame: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImg: {
    maxWidth: "100%",
  },
  previewImgWide: {
    width: "100%",
    height: 148,
  },
  previewImgSquare: {
    width: 156,
    height: 156,
  },
  widgetDesc: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12.5,
    lineHeight: 18,
  },
  highlightsList: {
    gap: 6,
    marginTop: 2,
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  highlightText: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    includeFontPadding: false,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 2,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  tipBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  tipText: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
});
