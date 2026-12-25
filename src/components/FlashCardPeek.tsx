import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { resolveWalletCardDesign } from "../data/walletPresets";
import { money, tonePalette, Wallet } from "../types/wallet";
import { Icon } from "./Icon";
import { TexturedGradientSurface } from "./SharedUI";
import { Amount, WalletLogoBadge } from "./WalletFolder";

export type FlashCardPayload = {
  wallet: Wallet;
  hidden: boolean;
  monthLabel?: string;
  flow?: { earned: number; spent: number };
};

type FlashCardPeekContextValue = {
  showFlashCard: (payload: FlashCardPayload) => void;
  hideFlashCard: () => void;
};

const FlashCardPeekContext = createContext<FlashCardPeekContextValue>({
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
        {/* Top Row: Logo + Name */}
        <View style={styles.topRow}>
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

export function FlashCardPeekProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [payload, setPayload] = useState<FlashCardPayload | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const activeRef = useRef(false);

  const showFlashCard = useCallback(
    (next: FlashCardPayload) => {
      activeRef.current = true;
      setPayload(next);
      progress.stopAnimation();
      progress.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        damping: 18,
        stiffness: 240,
        mass: 0.78,
        useNativeDriver: true,
      }).start();
    },
    [progress]
  );

  const hideFlashCard = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    progress.stopAnimation();
    Animated.timing(progress, {
      toValue: 0,
      duration: 165,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !activeRef.current) {
        setPayload(null);
      }
    });
  }, [progress]);

  const ctxValue = useMemo(
    () => ({ showFlashCard, hideFlashCard }),
    [showFlashCard, hideFlashCard]
  );

  const backdropOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.72],
    extrapolate: "clamp",
  });
  const cardTranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [92, 0],
  });
  const cardScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1],
  });
  const cardOpacity = progress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 1, 1],
    extrapolate: "clamp",
  });

  return (
    <FlashCardPeekContext.Provider value={ctxValue}>
      {children}
      {payload ? (
        <View pointerEvents="none" style={styles.overlayRoot}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.backdrop,
              { opacity: backdropOpacity },
            ]}
          />
          <Animated.View
            style={[
              styles.cardWrap,
              {
                opacity: cardOpacity,
                transform: [
                  { translateY: cardTranslateY },
                  { scale: cardScale },
                ],
              },
            ]}
          >
            <FlashCardFace payload={payload} />
            <View style={styles.releaseHintPill}>
              <Text style={styles.releaseHint}>Release to close</Text>
            </View>
          </Animated.View>
        </View>
      ) : null}
    </FlashCardPeekContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 999,
    elevation: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  backdrop: {
    backgroundColor: "#060a12",
  },
  cardWrap: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    gap: 14,
  },
  cardShell: {
    width: "100%",
    aspectRatio: 85.6 / 53.98,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    boxShadow: "0px 20px 38px rgba(0, 0, 0, 0.42)",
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
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(10, 14, 22, 0.76)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  releaseHint: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.9)",
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
});
