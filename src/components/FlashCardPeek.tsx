import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { resolveWalletCardDesign, resolveWalletWordmark } from "../data/walletPresets";
import { money, tonePalette, Wallet } from "../types/wallet";
import { Icon } from "./Icon";
import { TexturedGradientSurface } from "./SharedUI";
import { Amount, WalletLogoBadge } from "./WalletFolder";

export type FlashCardOrigin = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type FlashCardPayload = {
  wallet: Wallet;
  hidden: boolean;
  monthLabel?: string;
  flow?: { earned: number; spent: number };
  origin?: FlashCardOrigin | null;
  sourceKey?: string;
};

type FlashCardPeekContextValue = {
  peekingKey: string | null;
  showFlashCard: (payload: FlashCardPayload) => void;
  hideFlashCard: () => void;
};

const FlashCardPeekContext = createContext<FlashCardPeekContextValue>({
  peekingKey: null,
  showFlashCard: () => {},
  hideFlashCard: () => {},
});

export function useFlashCardPeek() {
  return useContext(FlashCardPeekContext);
}

const FlashCardFace = React.memo(function FlashCardFace({
  payload,
}: {
  payload: FlashCardPayload;
}) {
  const { wallet, hidden, monthLabel, flow } = payload;
  const fadeId = "flashFade" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const palette = tonePalette[wallet.tone] || tonePalette.blue;
  const design = resolveWalletCardDesign(wallet.logoKey, wallet.name);
  const wordmark = resolveWalletWordmark(wallet.logoKey, wallet.name);
  const ink = design?.ink ?? palette.ink;
  const isLightInk = ink === "#ffffff";
  const flowPillBg = isLightInk ? "rgba(8, 12, 20, 0.42)" : "rgba(255, 255, 255, 0.72)";
  const flowSubInk = isLightInk ? "rgba(255, 255, 255, 0.8)" : "rgba(20, 32, 26, 0.75)";
  const inColor = isLightInk ? "#6ee7b7" : "#047857";
  const outColor = isLightInk ? "#fda4af" : "#be123c";

  return (
    <View
      style={[
        styles.cardShell,
        { backgroundColor: design?.isDark ? "#090e17" : palette.to },
      ]}
    >
      {design ? (
        <Image
          source={design.source}
          resizeMode="cover"
          fadeDuration={0}
          style={styles.cardBg}
        />
      ) : (
        <TexturedGradientSurface fromColor={palette.from} toColor={palette.to} />
      )}
      <Svg pointerEvents="none" width="100%" height={110} style={styles.topFade}>
        <Defs>
          <RadialGradient id={fadeId} cx="100%" cy="0%" rx="62%" ry="100%">
            <Stop
              offset="0"
              stopColor={isLightInk ? "#000000" : "#ffffff"}
              stopOpacity="0.28"
            />
            <Stop
              offset="1"
              stopColor={isLightInk ? "#000000" : "#ffffff"}
              stopOpacity="0"
            />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${fadeId})`} />
      </Svg>

      <View style={styles.content}>
        {/* Top Row: Wordmark Logo (or Icon + Name fallback) */}
        <View style={styles.topRow}>
          {wordmark ? (
            <View style={styles.wordmarkWrap}>
              <Image
                source={wordmark.source}
                resizeMode="contain"
                fadeDuration={0}
                tintColor={ink}
                style={{
                  height: 24,
                  width: Math.min(185, 24 * wordmark.ratio),
                  maxWidth: "100%",
                }}
              />
            </View>
          ) : (
            <>
              <WalletLogoBadge
                logoKey={wallet.logoKey}
                name={wallet.name}
                mark={wallet.mark}
                size={28}
                radius={8}
                ink={ink}
              />
              <Text style={[styles.cardName, { color: ink }]} numberOfLines={1}>
                {wallet.name}
              </Text>
            </>
          )}
          <Text style={[styles.currencyTag, { color: ink }]}>PHP</Text>
        </View>

        {/* Center: Wallet type + Balance + Monthly In/Out */}
        <View style={styles.body}>
          <Text style={[styles.walletType, { color: ink }]} numberOfLines={1}>
            {wallet.type}
          </Text>
          <Amount value={wallet.balance} hidden={hidden} size="lg" color={ink} />
          {flow ? (
            <View style={[styles.flowPill, { backgroundColor: flowPillBg }]}>
              <Text style={[styles.flowMonth, { color: flowSubInk }]}>
                {monthLabel || "Month"}
              </Text>
              <View style={styles.flowStat}>
                <Icon name="arrow-down" size={11} strokeWidth={2.5} color={inColor} />
                <Text style={[styles.flowVal, { color: inColor }]} numberOfLines={1}>
                  {hidden ? "••" : `+${money(flow.earned, true)}`}
                </Text>
              </View>
              <View style={styles.flowStat}>
                <Icon name="arrow-up" size={11} strokeWidth={2.5} color={outColor} />
                <Text style={[styles.flowVal, { color: outColor }]} numberOfLines={1}>
                  {hidden ? "••" : `-${money(flow.spent, true)}`}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Footer: Account label */}
        <View style={styles.footer}>
          <Text style={[styles.accountLabel, { color: ink }]} numberOfLines={1}>
            {wallet.account || "Personal wallet"}
          </Text>
          {wallet.isHidden ? (
            <View style={[styles.hiddenBadge, { backgroundColor: flowPillBg }]}>
              <Icon name="eye-off" size={11} color={ink} />
              <Text style={[styles.hiddenBadgeText, { color: ink }]}>Hidden</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
});

const CARD_ASPECT = 85.6 / 53.98;

export function FlashCardPeekProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { width: winW, height: winH } = useWindowDimensions();
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const rootOriginRef = useRef<{ x: number; y: number; width: number; height: number }>({
    x: 0,
    y: 0,
    width: winW,
    height: winH,
  });

  const [payload, setPayload] = useState<FlashCardPayload | null>(null);
  const [slotHidden, setSlotHidden] = useState(false);

  // Separate native-driven channels so enter (2-beat pull & sweep) and exit (direct glide back)
  // never reverse awkwardly across a peak vertex or bump upward on release.
  const cardX = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(1)).current;
  const cardRotZ = useRef(new Animated.Value(0)).current;
  const cardRotX = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;
  const backdrop = useRef(new Animated.Value(0)).current;
  const hint = useRef(new Animated.Value(0)).current;

  const activeRef = useRef(false);
  const animGenRef = useRef(0);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetRef = useRef<{
    startX: number;
    startY: number;
    startScale: number;
  }>({ startX: 0, startY: 60, startScale: 0.85 });

  const stopAll = useCallback(() => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (activeAnimRef.current) {
      activeAnimRef.current.stop();
      activeAnimRef.current = null;
    }
    cardX.stopAnimation();
    cardY.stopAnimation();
    cardScale.stopAnimation();
    cardRotZ.stopAnimation();
    cardRotX.stopAnimation();
    cardOpacity.stopAnimation();
    backdrop.stopAnimation();
    hint.stopAnimation();
  }, [backdrop, cardOpacity, cardRotX, cardRotZ, cardScale, cardX, cardY, hint]);

  const measureRoot = useCallback(() => {
    const node = rootRef.current;
    if (node && typeof node.measureInWindow === "function") {
      node.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          rootOriginRef.current = { x, y, width, height };
        }
      });
    }
  }, []);

  const finalW = Math.min(Math.max(winW - 44, 240), 400);
  const finalH = finalW / CARD_ASPECT;

  const showFlashCard = useCallback(
    (next: FlashCardPayload) => {
      stopAll();
      animGenRef.current += 1;
      activeRef.current = true;

      const root = rootOriginRef.current;
      const overlayW = root.width > 0 ? root.width : winW;
      const overlayH = root.height > 0 ? root.height : winH;
      const targetFinalW = Math.min(Math.max(overlayW - 44, 240), 400);
      const targetFinalH = targetFinalW / CARD_ASPECT;
      const origin = next.origin;

      const startX = origin
        ? origin.x - root.x + origin.width / 2 - overlayW / 2
        : 0;
      const startY = origin
        ? origin.y - root.y + origin.height / 2 - overlayH / 2
        : 60;
      const startScale = origin
        ? Math.max(0.55, Math.min(1.0, origin.width / targetFinalW))
        : 0.86;

      targetRef.current = { startX, startY, startScale };

      // Gentle upward pull from the wallet pocket before sweeping forward to center
      const liftOut = Math.max(105, (origin?.height ?? targetFinalH * 0.82) * 0.72);
      const peakY = Math.max(-overlayH * 0.28, startY - liftOut);
      const peakX = startX + 8;

      cardX.setValue(startX);
      cardY.setValue(startY);
      cardScale.setValue(startScale);
      cardRotZ.setValue(0);
      cardRotX.setValue(0);
      cardOpacity.setValue(1);
      backdrop.setValue(0);
      hint.setValue(0);

      setPayload(next);
      setSlotHidden(true);

      // Beat 1 (300ms): pull straight UP out of the pocket with a subtle deck tilt
      // Beat 2 (360ms): sweep smoothly forward to exact center while dimming the background
      const anim = Animated.sequence([
        Animated.parallel([
          Animated.timing(cardX, {
            toValue: peakX,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(cardY, {
            toValue: peakY,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(cardScale, {
            toValue: Math.min(0.96, startScale * 1.03),
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(cardRotZ, {
            toValue: -3.8,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(cardRotX, {
            toValue: -5.5,
            duration: 300,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(backdrop, {
            toValue: 0.38,
            duration: 300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(cardX, {
            toValue: 0,
            duration: 360,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
          Animated.timing(cardY, {
            toValue: 0,
            duration: 360,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
          Animated.timing(cardScale, {
            toValue: 1,
            duration: 360,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
          Animated.timing(cardRotZ, {
            toValue: 0,
            duration: 360,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
          Animated.timing(cardRotX, {
            toValue: 0,
            duration: 360,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
          Animated.timing(backdrop, {
            toValue: 0.74,
            duration: 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(hint, {
            toValue: 1,
            duration: 240,
            delay: 110,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]);

      activeAnimRef.current = anim;
      anim.start(() => {
        if (activeAnimRef.current === anim) {
          activeAnimRef.current = null;
        }
      });
    },
    [
      backdrop,
      cardOpacity,
      cardRotX,
      cardRotZ,
      cardScale,
      cardX,
      cardY,
      hint,
      stopAll,
      winH,
      winW,
    ]
  );

  const hideFlashCard = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    const gen = ++animGenRef.current;

    stopAll();

    const { startX, startY, startScale } = targetRef.current;
    const glideDuration = 340;
    const fadeDelay = 150;
    const fadeDuration = 190;
    const glideEase = Easing.bezier(0.32, 0.0, 0.18, 1);

    // Reveal the real card inside the wallet tucked behind its neighbors right before the
    // overlay dissolves into the exact same slot, preventing both empty-slot flashes and pops.
    revealTimerRef.current = setTimeout(() => {
      revealTimerRef.current = null;
      if (animGenRef.current === gen && !activeRef.current) {
        setSlotHidden(false);
      }
    }, fadeDelay - 20);

    const anim = Animated.parallel([
      Animated.timing(hint, {
        toValue: 0,
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(backdrop, {
        toValue: 0,
        duration: glideDuration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardX, {
        toValue: startX,
        duration: glideDuration,
        easing: glideEase,
        useNativeDriver: true,
      }),
      Animated.timing(cardY, {
        toValue: startY,
        duration: glideDuration,
        easing: glideEase,
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: startScale,
        duration: glideDuration,
        easing: glideEase,
        useNativeDriver: true,
      }),
      Animated.timing(cardRotZ, {
        toValue: 0,
        duration: glideDuration,
        easing: glideEase,
        useNativeDriver: true,
      }),
      Animated.timing(cardRotX, {
        toValue: 0,
        duration: glideDuration,
        easing: glideEase,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 0,
        duration: fadeDuration,
        delay: fadeDelay,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    activeAnimRef.current = anim;
    anim.start(({ finished }) => {
      if (activeAnimRef.current === anim) {
        activeAnimRef.current = null;
      }
      if (finished && animGenRef.current === gen && !activeRef.current) {
        setSlotHidden(false);
        setPayload(null);
      }
    });
  }, [
    backdrop,
    cardOpacity,
    cardRotX,
    cardRotZ,
    cardScale,
    cardX,
    cardY,
    hint,
    stopAll,
  ]);

  React.useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  const peekingKey = slotHidden ? (payload?.sourceKey ?? null) : null;

  const ctxValue = useMemo(
    () => ({ peekingKey, showFlashCard, hideFlashCard }),
    [peekingKey, showFlashCard, hideFlashCard]
  );

  const rotateZ = cardRotZ.interpolate({
    inputRange: [-15, 15],
    outputRange: ["-15deg", "15deg"],
    extrapolate: "clamp",
  });
  const rotateX = cardRotX.interpolate({
    inputRange: [-15, 15],
    outputRange: ["-15deg", "15deg"],
    extrapolate: "clamp",
  });
  const hintTranslateY = hint.interpolate({
    inputRange: [0, 1],
    outputRange: [finalH / 2 + 34, finalH / 2 + 24],
    extrapolate: "clamp",
  });

  return (
    <FlashCardPeekContext.Provider value={ctxValue}>
      <View
        ref={rootRef}
        collapsable={false}
        style={styles.root}
        onLayout={measureRoot}
      >
        {children}
        {payload ? (
          <View pointerEvents="none" style={styles.overlayRoot}>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.backdrop,
                { opacity: backdrop },
              ]}
            />
            {/* Card centered independently so the release pill never shifts startY/centerY */}
            <Animated.View
              style={[
                styles.cardMotionBox,
                {
                  width: finalW,
                  opacity: cardOpacity,
                  transform: [
                    { perspective: 1100 },
                    { translateX: cardX },
                    { translateY: cardY },
                    { rotateX },
                    { rotateZ },
                    { scale: cardScale },
                  ],
                },
              ]}
            >
              <FlashCardFace payload={payload} />
            </Animated.View>

            <Animated.View
              style={[
                styles.releaseHintPill,
                {
                  opacity: hint,
                  transform: [{ translateY: hintTranslateY }],
                },
              ]}
            >
              <Text style={styles.releaseHint}>Release to close</Text>
            </Animated.View>
          </View>
        ) : null}
      </View>
    </FlashCardPeekContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlayRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 999,
    elevation: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    backgroundColor: "#060a12",
  },
  cardMotionBox: {
    position: "absolute",
    alignItems: "center",
  },
  cardShell: {
    width: "100%",
    aspectRatio: CARD_ASPECT,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.24)",
    boxShadow: "0px 22px 42px rgba(0, 0, 0, 0.48)",
  },
  cardBg: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  topFade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardName: {
    flex: 1,
    fontFamily: "Poppins_700Bold",
    fontSize: 16.5,
    lineHeight: 21,
    includeFontPadding: false,
  },
  wordmarkWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingRight: 8,
  },
  currencyTag: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11,
    letterSpacing: 0.6,
    opacity: 0.85,
  },
  body: {
    gap: 4,
  },
  walletType: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11.5,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    opacity: 0.82,
  },
  flowPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 10,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  flowMonth: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  flowStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  flowVal: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  accountLabel: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    opacity: 0.86,
  },
  hiddenBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  hiddenBadgeText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10,
  },
  releaseHintPill: {
    position: "absolute",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(10, 14, 22, 0.78)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  releaseHint: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.92)",
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
});
