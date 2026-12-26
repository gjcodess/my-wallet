import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Pattern,
  RadialGradient as SvgRadialGradient,
  Rect as SvgRect,
  Stop,
} from "react-native-svg";
import { MOTION_EASE } from "../lib/motion";
import { hexToRgba, ThemeColors } from "./SharedUI";

const PITAKA_MARK_WHITE = require("../../assets/brand/pitaka-mark-white.webp");
const PITAKA_WALLET_MARK = require("../../assets/brand/pitaka-wallet-mark-white.webp");
const PITAKA_TITLE_WHITE = require("../../assets/brand/pitaka-title-white.webp");
const PITAKA_TITLE_DARK = require("../../assets/brand/pitaka-title-black.webp");
const PITAKA_TITLE_BY_FINISH: Record<string, any> = {
  navy: require("../../assets/brand/pitaka-title-navy.webp"),
  brown: require("../../assets/brand/pitaka-title-brown.webp"),
  black: require("../../assets/brand/pitaka-title-black.webp"),
  green: require("../../assets/brand/pitaka-title-green.webp"),
  red: require("../../assets/brand/pitaka-title-red.webp"),
  tan: require("../../assets/brand/pitaka-title-tan.webp"),
  slate: require("../../assets/brand/pitaka-title-slate.webp"),
  plum: require("../../assets/brand/pitaka-title-plum.webp"),
  olive: require("../../assets/brand/pitaka-title-olive.webp"),
};
const WORDMARK_GCASH = require("../../assets/wordmarks/gcash.webp");
const WORDMARK_BPI = require("../../assets/wordmarks/bpi.webp");
const CARD_GCASH = require("../../assets/cards/gcash.webp");
const CARD_BPI = require("../../assets/cards/bpi.webp");

const WALLET_W = 236;
const WALLET_H = 158;
const FLAP_H = 104;

export const LaunchIntro = React.memo(function LaunchIntro({
  theme,
  onDismissStart,
  onFinish,
}: {
  theme: ThemeColors;
  onDismissStart?: () => void;
  onFinish: () => void;
}) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [exiting, setExiting] = useState(false);

  const [anims] = useState(() => ({
    overlayOpacity: new Animated.Value(1),
    overlayScale: new Animated.Value(1),
    walletOpacity: new Animated.Value(0),
    walletScale: new Animated.Value(0.88),
    walletTranslateY: new Animated.Value(18),
    snapScale: new Animated.Value(1),
    ringScale: new Animated.Value(0.65),
    ringOpacity: new Animated.Value(0),
    flapProgress: new Animated.Value(0), // 0 = closed, 1 = open (168deg)
    cardsLift: new Animated.Value(0), // 0 = tucked, 1 = peeking out
    markOpacity: new Animated.Value(0),
    markScale: new Animated.Value(0.84),
    titleOpacity: new Animated.Value(0),
    titleTranslateY: new Animated.Value(22),
    titleScale: new Animated.Value(0.92),
    exitDriftY: new Animated.Value(0),
  }));

  const dismissingRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runDismiss = useCallback(
    (fast: boolean) => {
      if (dismissingRef.current) return;
      dismissingRef.current = true;
      setExiting(true);
      onDismissStart?.();

      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }

      Object.values(anims).forEach((v) => v.stopAnimation());

      const duration = fast ? 140 : 280;
      Animated.parallel([
        Animated.timing(anims.overlayOpacity, {
          toValue: 0,
          duration,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(anims.overlayScale, {
          toValue: fast ? 1.02 : 1.06,
          duration,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(anims.exitDriftY, {
          toValue: fast ? -6 : -18,
          duration,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onFinish();
      });
    },
    [anims, onDismissStart, onFinish]
  );

  useEffect(() => {
    const sequence = Animated.sequence([
      // Phase 1: Stitched wallet settles into center
      Animated.parallel([
        Animated.timing(anims.walletOpacity, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(anims.walletScale, {
          toValue: 1,
          speed: 20,
          bounciness: 5,
          useNativeDriver: true,
        }),
        Animated.timing(anims.walletTranslateY, {
          toValue: 0,
          duration: 270,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // Phase 2: Snap button pops, curved flap hinges open, cards peek up, title glides out
      Animated.parallel([
        // Snap button micro pop + ripple ring
        Animated.sequence([
          Animated.timing(anims.snapScale, {
            toValue: 1.24,
            duration: 90,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anims.snapScale, {
            toValue: 1,
            duration: 120,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(anims.ringOpacity, {
            toValue: 0.55,
            duration: 100,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anims.ringOpacity, {
            toValue: 0,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(anims.ringScale, {
          toValue: 2.35,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),

        // 3D flap hinge open upward
        Animated.sequence([
          Animated.delay(55),
          Animated.timing(anims.flapProgress, {
            toValue: 1,
            duration: 470,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
        ]),

        // Subtle shift down so the opened wallet stays optically centered with its flap
        Animated.sequence([
          Animated.delay(55),
          Animated.timing(anims.walletTranslateY, {
            toValue: 22,
            duration: 470,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: true,
          }),
        ]),

        // Real card edges gently peek out of the opened leather pocket
        Animated.sequence([
          Animated.delay(190),
          Animated.spring(anims.cardsLift, {
            toValue: 1,
            speed: 14,
            bounciness: 5,
            useNativeDriver: true,
          }),
        ]),

        // Embossed Pitaka mark softly reveals inside the open wallet
        Animated.sequence([
          Animated.delay(220),
          Animated.parallel([
            Animated.timing(anims.markOpacity, {
              toValue: 0.92,
              duration: 240,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.spring(anims.markScale, {
              toValue: 1,
              speed: 16,
              bounciness: 6,
              useNativeDriver: true,
            }),
          ]),
        ]),

        // Title wordmark glides cleanly into view
        Animated.sequence([
          Animated.delay(280),
          Animated.parallel([
            Animated.timing(anims.titleOpacity, {
              toValue: 1,
              duration: 280,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(anims.titleTranslateY, {
              toValue: 0,
              duration: 320,
              easing: Easing.bezier(0.22, 1, 0.36, 1),
              useNativeDriver: true,
            }),
            Animated.spring(anims.titleScale, {
              toValue: 1,
              speed: 18,
              bounciness: 4,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
    ]);

    sequence.start(({ finished }) => {
      if (!finished || dismissingRef.current) return;
      holdTimerRef.current = setTimeout(() => {
        holdTimerRef.current = null;
        runDismiss(false);
      }, 340);
    });

    return () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
      }
    };
  }, [anims, runDismiss]);

  const handleSkip = useCallback(() => {
    runDismiss(true);
  }, [runDismiss]);

  const bgColor = theme.dark ? "#08090b" : theme.page;
  const glowColor = theme.leather.colors[0];
  const titleSource = theme.dark
    ? PITAKA_TITLE_WHITE
    : PITAKA_TITLE_BY_FINISH[theme.leather.id] ?? PITAKA_TITLE_DARK;

  // 3D flap rotation pivoting along the wallet's top hinge line (y = 0)
  const flapRotateX = anims.flapProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "168deg"],
  });
  const flapFrontOpacity = anims.flapProgress.interpolate({
    inputRange: [0, 0.46, 0.52, 1],
    outputRange: [1, 1, 0, 0],
  });
  const flapBackOpacity = anims.flapProgress.interpolate({
    inputRange: [0, 0.48, 0.54, 1],
    outputRange: [0, 0, 1, 1],
  });

  // Card lift offsets inside the pocket
  const bpiTranslateY = anims.cardsLift.interpolate({
    inputRange: [0, 1],
    outputRange: [26, -12],
  });
  const gcashTranslateY = anims.cardsLift.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 4],
  });

  // Flap curved outline matching PhysicalWallet's arched snap profile
  const flapPath = `M0 18Q0 0 18 0H${WALLET_W - 18}Q${WALLET_W} 0 ${WALLET_W} 18V${
    FLAP_H - 36
  }C${WALLET_W} ${FLAP_H - 22} ${WALLET_W - 14} ${FLAP_H - 18} ${
    WALLET_W * 0.68
  } ${FLAP_H - 18}C${WALLET_W * 0.58} ${FLAP_H - 18} ${WALLET_W * 0.56} ${
    FLAP_H
  } ${WALLET_W / 2} ${FLAP_H}C${WALLET_W * 0.44} ${FLAP_H} ${
    WALLET_W * 0.42
  } ${FLAP_H - 18} ${WALLET_W * 0.32} ${FLAP_H - 18}C14 ${
    FLAP_H - 18
  } 0 ${FLAP_H - 22} 0 ${FLAP_H - 36}Z`;

  const flapStitchPath = `M6 18Q6 6 18 6H${WALLET_W - 18}Q${WALLET_W - 6} 6 ${
    WALLET_W - 6
  } 18V${FLAP_H - 36}C${WALLET_W - 6} ${FLAP_H - 27} ${WALLET_W - 17} ${
    FLAP_H - 24
  } ${WALLET_W * 0.68} ${FLAP_H - 24}C${WALLET_W * 0.56} ${FLAP_H - 24} ${
    WALLET_W * 0.55
  } ${FLAP_H - 6} ${WALLET_W / 2} ${FLAP_H - 6}C${WALLET_W * 0.45} ${
    FLAP_H - 6
  } ${WALLET_W * 0.44} ${FLAP_H - 24} ${WALLET_W * 0.32} ${FLAP_H - 24}C17 ${
    FLAP_H - 24
  } 6 ${FLAP_H - 27} 6 ${FLAP_H - 36}Z`;

  // Front pocket curved upper lip matching PhysicalWallet
  const pocketH = 82;
  const pocketPath = `M0 16Q0 0 18 0C36 0 42 12 62 12H${WALLET_W - 62}C${
    WALLET_W - 42
  } 12 ${WALLET_W - 36} 0 ${WALLET_W - 18} 0Q${WALLET_W} 0 ${WALLET_W} 16V${
    pocketH - 20
  }Q${WALLET_W} ${pocketH} ${WALLET_W - 20} ${pocketH}H20Q0 ${pocketH} 0 ${
    pocketH - 20
  }Z`;

  const pocketStitchPath = `M6 16Q6 6 18 6C34 6 41 18 62 18H${WALLET_W - 62}C${
    WALLET_W - 41
  } 18 ${WALLET_W - 34} 6 ${WALLET_W - 18} 6Q${WALLET_W - 6} 6 ${
    WALLET_W - 6
  } 16V${pocketH - 20}Q${WALLET_W - 6} ${pocketH - 6} ${WALLET_W - 20} ${
    pocketH - 6
  }H20Q6 ${pocketH - 6} 6 ${pocketH - 20}Z`;

  const gradFlapOuter = `liFlapOut${uid}`;
  const gradFlapInner = `liFlapIn${uid}`;
  const gradPocket = `liPocket${uid}`;
  const patGrain = `liGrain${uid}`;

  return (
    <Animated.View
      pointerEvents={exiting ? "none" : "auto"}
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: bgColor,
          opacity: anims.overlayOpacity,
          transform: [{ scale: anims.overlayScale }],
        },
      ]}
    >
      {/* Subtle leather-tinted ambient glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <SvgRadialGradient id={`liGlow${uid}`} cx="50%" cy="46%" rx="60%" ry="42%">
              <Stop
                offset="0%"
                stopColor={glowColor}
                stopOpacity={theme.dark ? "0.28" : "0.18"}
              />
              <Stop
                offset="55%"
                stopColor={glowColor}
                stopOpacity={theme.dark ? "0.09" : "0.05"}
              />
              <Stop offset="100%" stopColor={glowColor} stopOpacity="0" />
            </SvgRadialGradient>
          </Defs>
          <SvgRect x="0" y="0" width="100%" height="100%" fill={`url(#liGlow${uid})`} />
        </Svg>
      </View>

      <Pressable
        onPressIn={handleSkip}
        onPress={handleSkip}
        accessibilityRole="button"
        accessibilityLabel="Skip intro animation"
        style={styles.touchArea}
      >
        <View style={styles.stage}>
          {/* Animated stitched leather wallet */}
          <Animated.View
            style={[
              styles.walletWrap,
              {
                opacity: anims.walletOpacity,
                transform: [
                  { translateY: anims.walletTranslateY },
                  { translateY: anims.exitDriftY },
                  { scale: anims.walletScale },
                ],
              },
            ]}
          >
            {/* Wallet soft contact shadow tucked beneath the wallet */}
            <Svg
              width={WALLET_W + 24}
              height={30}
              viewBox="0 0 260 30"
              style={styles.walletShadow}
            >
              <Defs>
                <SvgLinearGradient id={`lish_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop
                    offset="0"
                    stopColor={theme.leather.edge}
                    stopOpacity={theme.dark ? "0.45" : "0.26"}
                  />
                  <Stop offset="1" stopColor={theme.leather.edge} stopOpacity="0" />
                </SvgLinearGradient>
              </Defs>
              <SvgRect x="20" y="0" width="220" height="20" rx="10" fill={`url(#lish_${uid})`} />
            </Svg>

            {/* Back stitched leather body (flat top edge meets the hinge seamlessly) */}
            <View style={styles.walletBody}>
              <Svg width={WALLET_W} height={WALLET_H} viewBox={`0 0 ${WALLET_W} ${WALLET_H}`}>
                <Defs>
                  <SvgLinearGradient id={`libody_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0" stopColor={theme.leather.colors[1]} />
                    <Stop offset="1" stopColor={theme.leather.colors[2]} />
                  </SvgLinearGradient>
                  <Pattern id={`${patGrain}b`} width={6} height={6} patternUnits="userSpaceOnUse">
                    <Path
                      d="M1 1l1.4 .5m2 3l1 .6M1 5l.6 -.3"
                      stroke="#071522"
                      strokeWidth="0.7"
                      opacity="0.46"
                    />
                    <Path
                      d="M2 2l1 .5m-2 3l1 .4M4 2l.9 -.3"
                      stroke={theme.leather.thread}
                      strokeWidth="0.65"
                      opacity="0.22"
                    />
                  </Pattern>
                </Defs>
                <Path
                  d={`M0 0 H${WALLET_W} V${WALLET_H - 22} Q${WALLET_W} ${WALLET_H} ${WALLET_W - 22} ${WALLET_H} H22 Q0 ${WALLET_H} 0 ${WALLET_H - 22} Z`}
                  fill={`url(#libody_${uid})`}
                  stroke={theme.leather.edge}
                  strokeWidth="1.5"
                />
                <Path
                  d={`M0 0 H${WALLET_W} V${WALLET_H - 22} Q${WALLET_W} ${WALLET_H} ${WALLET_W - 22} ${WALLET_H} H22 Q0 ${WALLET_H} 0 ${WALLET_H - 22} Z`}
                  fill={`url(#${patGrain}b)`}
                />
                <Path
                  d={`M7 0 V${WALLET_H - 22} Q7 ${WALLET_H - 7} 22 ${WALLET_H - 7} H${WALLET_W - 22} Q${WALLET_W - 7} ${WALLET_H - 7} ${WALLET_W - 7} ${WALLET_H - 22} V0`}
                  fill="none"
                  stroke={theme.leather.thread}
                  strokeWidth="1.05"
                  strokeDasharray="3.5 3"
                  opacity="0.56"
                />
              </Svg>

              {/* Subtle darker interior cavity */}
              <View
                style={[
                  styles.cavity,
                  {
                    backgroundColor: "rgba(0, 0, 0, 0.26)",
                  },
                ]}
              />

              {/* Peeking real card edges */}
              <View style={styles.cardsClip}>
                <Animated.View
                  style={[
                    styles.miniCard,
                    {
                      backgroundColor: "#7f1d1d",
                      transform: [{ translateY: bpiTranslateY }],
                    },
                  ]}
                >
                  <Image
                    source={CARD_BPI}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                  <View style={[StyleSheet.absoluteFill, styles.miniCardScrim]} />
                  <View style={styles.miniCardTopRow}>
                    <Image
                      source={WORDMARK_BPI}
                      style={styles.miniCardWordmarkBpi}
                      resizeMode="contain"
                      tintColor="#ffffff"
                    />
                  </View>
                </Animated.View>
                <Animated.View
                  style={[
                    styles.miniCard,
                    styles.miniCardFront,
                    {
                      backgroundColor: "#0057e7",
                      transform: [{ translateY: gcashTranslateY }],
                    },
                  ]}
                >
                  <Image
                    source={CARD_GCASH}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                  <View style={[StyleSheet.absoluteFill, styles.miniCardScrim]} />
                  <View style={styles.miniCardTopRow}>
                    <Image
                      source={WORDMARK_GCASH}
                      style={styles.miniCardWordmarkGcash}
                      resizeMode="contain"
                      tintColor="#ffffff"
                    />
                  </View>
                </Animated.View>
              </View>

              {/* Front curved stitched leather pocket */}
              <View style={styles.pocketLayer}>
                <Svg width={WALLET_W} height={pocketH} viewBox={`0 0 ${WALLET_W} ${pocketH}`}>
                  <Defs>
                    <SvgLinearGradient id={gradPocket} x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0" stopColor={theme.leather.colors[1]} />
                      <Stop offset="1" stopColor={theme.leather.colors[2]} />
                    </SvgLinearGradient>
                    <Pattern id={patGrain} width={6} height={6} patternUnits="userSpaceOnUse">
                      <Path
                        d="M1 1l1.4 .5m2 3l1 .6M1 5l.6 -.3"
                        stroke="#071522"
                        strokeWidth="0.7"
                        opacity="0.42"
                      />
                      <Path
                        d="M2 2l1 .5m-2 3l1 .4M4 2l.9 -.3"
                        stroke={theme.leather.thread}
                        strokeWidth="0.65"
                        opacity="0.24"
                      />
                    </Pattern>
                  </Defs>
                  <Path d={pocketPath} fill={`url(#${gradPocket})`} />
                  <Path d={pocketPath} fill={`url(#${patGrain})`} />
                  <Path
                    d={pocketStitchPath}
                    fill="none"
                    stroke={theme.leather.thread}
                    strokeWidth="1.15"
                    strokeDasharray="3.5 3"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                </Svg>

                {/* Embossed Pitaka mark on the front pocket */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.pocketMarkWrap,
                    {
                      opacity: anims.markOpacity,
                      transform: [{ scale: anims.markScale }],
                    },
                  ]}
                >
                  <Image
                    source={PITAKA_MARK_WHITE}
                    style={styles.pocketMark}
                    resizeMode="contain"
                  />
                </Animated.View>
              </View>
            </View>

            {/* 3D Hinged Curved Leather Flap — double-height box puts native rotation center strictly on y = 0 */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.flapHinge,
                {
                  transform: [
                    { perspective: 1100 },
                    { rotateX: flapRotateX },
                  ],
                },
              ]}
            >
              <View style={styles.flapFace}>
                {/* Outer flap face (stitched leather + snap button) */}
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: flapFrontOpacity }]}>
                  <Svg width={WALLET_W} height={FLAP_H} viewBox={`0 0 ${WALLET_W} ${FLAP_H}`}>
                    <Defs>
                      <SvgLinearGradient id={gradFlapOuter} x1="10%" y1="0%" x2="90%" y2="100%">
                        <Stop offset="0" stopColor={theme.leather.colors[0]} />
                        <Stop offset="0.55" stopColor={theme.leather.colors[1]} />
                        <Stop offset="1" stopColor={theme.leather.colors[2]} />
                      </SvgLinearGradient>
                      <Pattern id={`${patGrain}f`} width={6} height={6} patternUnits="userSpaceOnUse">
                        <Path
                          d="M1 1l1.4 .5m2 3l1 .6M1 5l.6 -.3"
                          stroke="#071522"
                          strokeWidth="0.7"
                          opacity="0.45"
                        />
                        <Path
                          d="M2 2l1 .5m-2 3l1 .4M4 2l.9 -.3"
                          stroke={theme.leather.thread}
                          strokeWidth="0.65"
                          opacity="0.24"
                        />
                      </Pattern>
                    </Defs>
                    <Path
                      d={flapPath}
                      fill={`url(#${gradFlapOuter})`}
                      stroke={theme.leather.edge}
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <Path d={flapPath} fill={`url(#${patGrain}f)`} />
                    <Path
                      d={flapStitchPath}
                      fill="none"
                      stroke={theme.leather.thread}
                      strokeWidth="1.2"
                      strokeDasharray="3.5 3"
                      strokeLinecap="round"
                      opacity="0.86"
                    />
                    {/* Subtle snap ring */}
                    <Circle
                      cx={WALLET_W / 2}
                      cy={FLAP_H - 18}
                      r={10.5}
                      fill="#141923"
                      stroke={hexToRgba(theme.leather.thread, 0.55)}
                      strokeWidth={1.2}
                    />
                    <Circle
                      cx={WALLET_W / 2}
                      cy={FLAP_H - 18}
                      r={6.2}
                      fill={theme.leather.colors[1]}
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth={0.9}
                    />
                  </Svg>

                  {/* Stitched wallet logo centered on the outer flap cover */}
                  <Image
                    source={PITAKA_WALLET_MARK}
                    resizeMode="contain"
                    style={styles.flapOuterMark}
                  />

                  {/* Animated ripple ring on snap release */}
                  <Animated.View
                    style={[
                      styles.snapRing,
                      {
                        borderColor: hexToRgba(theme.leather.thread, 0.85),
                        opacity: anims.ringOpacity,
                        transform: [{ scale: anims.ringScale }],
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.snapHighlight,
                      {
                        backgroundColor: hexToRgba(theme.leather.thread, 0.25),
                        transform: [{ scale: anims.snapScale }],
                      },
                    ]}
                  />
                </Animated.View>

                {/* Inner flap underside shown once rotated past 90deg (uniform leather + grain, zero banding) */}
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: flapBackOpacity }]}>
                  <Svg width={WALLET_W} height={FLAP_H} viewBox={`0 0 ${WALLET_W} ${FLAP_H}`}>
                    <Defs>
                      <Pattern id={`${patGrain}i`} width={6} height={6} patternUnits="userSpaceOnUse">
                        <Path
                          d="M1 1l1.4 .5m2 3l1 .6M1 5l.6 -.3"
                          stroke="#071522"
                          strokeWidth="0.7"
                          opacity="0.48"
                        />
                        <Path
                          d="M2 2l1 .5m-2 3l1 .4M4 2l.9 -.3"
                          stroke={theme.leather.thread}
                          strokeWidth="0.65"
                          opacity="0.2"
                        />
                      </Pattern>
                    </Defs>
                    <Path
                      d={flapPath}
                      fill={theme.leather.colors[2]}
                      stroke={theme.leather.edge}
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <Path d={flapPath} fill={`url(#${patGrain}i)`} />
                    <Path
                      d={flapStitchPath}
                      fill="none"
                      stroke={theme.leather.thread}
                      strokeWidth="1"
                      strokeDasharray="3.5 3"
                      strokeLinecap="round"
                      opacity="0.48"
                    />
                  </Svg>

                  {/* Subtle stitched wallet logo on the inside flap cover (flipped upright for rotateX) */}
                  <Image
                    source={PITAKA_WALLET_MARK}
                    resizeMode="contain"
                    style={styles.flapInnerMark}
                  />
                </Animated.View>
              </View>
            </Animated.View>

            {/* Seamless stitched leather hinge crease joining flap & body */}
            <Svg
              width={WALLET_W}
              height={8}
              viewBox={`0 0 ${WALLET_W} 8`}
              style={styles.hingeCrease}
            >
              <Defs>
                <SvgLinearGradient id={`lihg_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0" stopColor={theme.leather.colors[1]} />
                  <Stop offset="0.5" stopColor={theme.leather.edge} />
                  <Stop offset="1" stopColor={theme.leather.colors[1]} />
                </SvgLinearGradient>
              </Defs>
              <SvgRect x="0" y="0" width={WALLET_W} height="8" rx="2" fill={`url(#lihg_${uid})`} />
              <Path d={`M6 4 H${WALLET_W - 6}`} stroke="rgba(0,0,0,0.45)" strokeWidth="1" />
            </Svg>
          </Animated.View>

          {/* Embroidered Pitaka title wordmark revealed beneath the opened wallet */}
          <Animated.View
            style={[
              styles.titleWrap,
              {
                opacity: anims.titleOpacity,
                transform: [
                  { translateY: anims.titleTranslateY },
                  { translateY: anims.exitDriftY },
                  { scale: anims.titleScale },
                ],
              },
            ]}
          >
            <Image
              source={titleSource}
              style={styles.titleWordmark}
              resizeMode="contain"
            />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
  },
  touchArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stage: {
    alignItems: "center",
    justifyContent: "center",
    gap: 26,
  },
  walletWrap: {
    width: WALLET_W,
    height: WALLET_H,
    marginTop: FLAP_H * 0.5,
    position: "relative",
    overflow: "visible",
  },
  walletShadow: {
    position: "absolute",
    bottom: -20,
    alignSelf: "center",
  },
  walletBody: {
    width: WALLET_W,
    height: WALLET_H,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    overflow: "hidden",
    position: "relative",
  },
  cavity: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    height: 82,
    borderRadius: 14,
  },
  cardsClip: {
    position: "absolute",
    top: 14,
    left: 16,
    right: 16,
    height: 92,
    overflow: "hidden",
  },
  miniCard: {
    position: "absolute",
    top: 22,
    left: 0,
    right: 0,
    height: 78,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.36)",
  },
  miniCardScrim: {
    backgroundColor: "rgba(6, 12, 22, 0.24)",
  },
  miniCardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingTop: 6,
  },
  miniCardWordmarkBpi: {
    height: 15,
    width: Math.round(15 * 2.271),
  },
  miniCardWordmarkGcash: {
    height: 15,
    width: Math.round(15 * 4.26),
  },
  miniCardLogo: {
    width: 15,
    height: 15,
    borderRadius: 4,
  },
  miniCardLabel: {
    fontFamily: "Poppins_700Bold",
    fontSize: 10,
    color: "#ffffff",
    letterSpacing: 0.1,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  miniCardFront: {
    top: 32,
  },
  pocketLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 82,
    alignItems: "center",
    justifyContent: "center",
  },
  pocketMarkWrap: {
    position: "absolute",
    top: 22,
    left: 0,
    right: 0,
    bottom: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  pocketMark: {
    width: 34,
    height: 38,
    opacity: 0.94,
  },
  flapHinge: {
    position: "absolute",
    top: -FLAP_H,
    left: 0,
    width: WALLET_W,
    height: 2 * FLAP_H,
    zIndex: 10,
  },
  flapFace: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    bottom: 0,
  },
  hingeCrease: {
    position: "absolute",
    top: -4,
    left: 0,
    zIndex: 12,
  },
  flapOuterMark: {
    position: "absolute",
    alignSelf: "center",
    top: 16,
    width: 48,
    height: 49,
    opacity: 0.9,
  },
  flapInnerMark: {
    position: "absolute",
    alignSelf: "center",
    top: 22,
    width: 46,
    height: 47,
    opacity: 0.34,
    transform: [{ scaleY: -1 }],
  },
  snapRing: {
    position: "absolute",
    left: WALLET_W / 2 - 12,
    top: FLAP_H - 30,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  snapHighlight: {
    position: "absolute",
    left: WALLET_W / 2 - 10,
    top: FLAP_H - 28,
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  titleWrap: {
    marginTop: 18,
  },
  titleWordmark: {
    width: 152,
    height: 52,
  },
});
