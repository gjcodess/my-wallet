import React, { useCallback, useEffect, useRef } from "react";
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Pattern,
  Rect as SvgRect,
  Stop,
} from "react-native-svg";
import { MOTION_EASE } from "../lib/motion";
import { Icon } from "./Icon";
import { hexToRgba, ThemeColors } from "./SharedUI";

const PITAKA_MARK_WHITE = require("../../assets/brand/pitaka-mark-white.webp");
const PITAKA_WALLET_MARK = require("../../assets/brand/pitaka-wallet-mark-white.webp");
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
const PITAKA_TITLE_FALLBACK = require("../../assets/brand/pitaka-title-black.webp");
const WORDMARK_GCASH = require("../../assets/wordmarks/gcash.webp");
const WORDMARK_BPI = require("../../assets/wordmarks/bpi.webp");
const CARD_GCASH = require("../../assets/cards/gcash.webp");
const CARD_BPI = require("../../assets/cards/bpi.webp");

const WALLET_W = 248;
const WALLET_H = 166;
const FLAP_H = 108;

export const OnboardingWelcomeSplash = React.memo(function OnboardingWelcomeSplash({
  theme,
  onContinue,
}: {
  theme: ThemeColors;
  onContinue: () => void;
}) {
  const insets = useSafeAreaInsets();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const continuingRef = useRef(false);
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const [anims] = React.useState(() => ({
    overlayOpacity: new Animated.Value(1),
    overlayScale: new Animated.Value(1),
    walletOpacity: new Animated.Value(0),
    walletScale: new Animated.Value(0.86),
    walletTranslateY: new Animated.Value(22),
    snapScale: new Animated.Value(1),
    ringScale: new Animated.Value(0.6),
    ringOpacity: new Animated.Value(0),
    flapProgress: new Animated.Value(0),
    cardsLift: new Animated.Value(0),
    pocketMarkOpacity: new Animated.Value(0),
    pocketMarkScale: new Animated.Value(0.86),
    titleOpacity: new Animated.Value(0),
    titleTranslateY: new Animated.Value(20),
    titleScale: new Animated.Value(0.92),
    taglineOpacity: new Animated.Value(0),
    hintOpacity: new Animated.Value(0),
    hintTranslateY: new Animated.Value(12),
    tapPulse: new Animated.Value(0),
    tapRipple: new Animated.Value(0),
  }));

  const handleContinue = useCallback(() => {
    if (continuingRef.current) return;
    continuingRef.current = true;
    pulseLoopRef.current?.stop();
    Object.values(anims).forEach((v) => v.stopAnimation());

    Animated.parallel([
      Animated.timing(anims.overlayOpacity, {
        toValue: 0,
        duration: 240,
        easing: MOTION_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(anims.overlayScale, {
        toValue: 1.04,
        duration: 240,
        easing: MOTION_EASE,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onContinue();
    });
  }, [anims, onContinue]);

  useEffect(() => {
    const seq = Animated.sequence([
      // 1. Stitched wallet settles into view
      Animated.parallel([
        Animated.timing(anims.walletOpacity, {
          toValue: 1,
          duration: 340,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
        Animated.spring(anims.walletScale, {
          toValue: 1,
          damping: 15,
          stiffness: 180,
          mass: 0.9,
          useNativeDriver: true,
        }),
        Animated.timing(anims.walletTranslateY, {
          toValue: 0,
          duration: 420,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
      ]),
      // 2. Brief tactile pause before snap pops
      Animated.delay(140),
      // 3. Snap release ripple
      Animated.parallel([
        Animated.sequence([
          Animated.timing(anims.snapScale, {
            toValue: 1.24,
            duration: 120,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(anims.snapScale, {
            toValue: 0.9,
            duration: 110,
            easing: MOTION_EASE,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(anims.ringOpacity, {
            toValue: 0.72,
            duration: 70,
            useNativeDriver: true,
          }),
          Animated.parallel([
            Animated.timing(anims.ringScale, {
              toValue: 2.3,
              duration: 380,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(anims.ringOpacity, {
              toValue: 0,
              duration: 380,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
      // 4. Flap flips open in 3D while cards peek out
      Animated.parallel([
        Animated.timing(anims.flapProgress, {
          toValue: 1,
          duration: 600,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(160),
          Animated.spring(anims.cardsLift, {
            toValue: 1,
            damping: 14,
            stiffness: 140,
            mass: 0.95,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.delay(180),
          Animated.parallel([
            Animated.timing(anims.pocketMarkOpacity, {
              toValue: 1,
              duration: 260,
              easing: MOTION_EASE,
              useNativeDriver: true,
            }),
            Animated.spring(anims.pocketMarkScale, {
              toValue: 1,
              damping: 16,
              stiffness: 200,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
      // 5. Reveal embroidered Pitaka wordmark + tagline
      Animated.parallel([
        Animated.timing(anims.titleOpacity, {
          toValue: 1,
          duration: 380,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
        Animated.spring(anims.titleTranslateY, {
          toValue: 0,
          damping: 15,
          stiffness: 170,
          useNativeDriver: true,
        }),
        Animated.spring(anims.titleScale, {
          toValue: 1,
          damping: 15,
          stiffness: 170,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(160),
          Animated.timing(anims.taglineOpacity, {
            toValue: 1,
            duration: 300,
            easing: MOTION_EASE,
            useNativeDriver: true,
          }),
        ]),
      ]),
      // 6. Fade in bottom "Tap anywhere to continue" prompt
      Animated.delay(120),
      Animated.parallel([
        Animated.timing(anims.hintOpacity, {
          toValue: 1,
          duration: 360,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(anims.hintTranslateY, {
          toValue: 0,
          duration: 360,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
      ]),
    ]);

    seq.start(({ finished }) => {
      if (!finished || continuingRef.current) return;
      const loop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(anims.tapPulse, {
              toValue: 1,
              duration: 950,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(anims.tapPulse, {
              toValue: 0,
              duration: 950,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(anims.tapRipple, {
              toValue: 1,
              duration: 1400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(anims.tapRipple, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
            Animated.delay(500),
          ]),
        ])
      );
      pulseLoopRef.current = loop;
      loop.start();
    });

    return () => {
      seq.stop();
      pulseLoopRef.current?.stop();
    };
  }, [anims]);

  const titleSource =
    PITAKA_TITLE_BY_FINISH[theme.leather.id] ?? PITAKA_TITLE_FALLBACK;

  // Derived 3D animations
  const flapRotateX = anims.flapProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "168deg"],
  });
  const flapFrontOpacity = anims.flapProgress.interpolate({
    inputRange: [0, 0.49, 0.505, 1],
    outputRange: [1, 1, 0, 0],
  });
  const flapBackOpacity = anims.flapProgress.interpolate({
    inputRange: [0, 0.495, 0.51, 1],
    outputRange: [0, 0, 1, 1],
  });
  const cardBackY = anims.cardsLift.interpolate({
    inputRange: [0, 1],
    outputRange: [28, -28],
  });
  const cardFrontY = anims.cardsLift.interpolate({
    inputRange: [0, 1],
    outputRange: [30, -10],
  });
  const cardsOpacity = anims.flapProgress.interpolate({
    inputRange: [0, 0.34, 0.58, 1],
    outputRange: [0, 0, 1, 1],
  });
  const tapIconScale = anims.tapPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.88],
  });
  const tapIconY = anims.tapPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });
  const rippleScale = anims.tapRipple.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1.85],
  });
  const rippleOpacity = anims.tapRipple.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.55, 0],
  });

  // Wallet SVG geometry
  const gradBody = `owBody${uid}`;
  const gradPocket = `owPocket${uid}`;
  const gradFlapOuter = `owFlapOut${uid}`;
  const gradFlapInner = `owFlapIn${uid}`;
  const patGrain = `owGrain${uid}`;
  const patBg = `owBg${uid}`;

  const walletBodyPath = `M0 0 H${WALLET_W} V${WALLET_H - 24} Q${WALLET_W} ${WALLET_H} ${WALLET_W - 24} ${WALLET_H} H24 Q0 ${WALLET_H} 0 ${WALLET_H - 24} Z`;
  const walletBodyStitchPath = `M7 0 V${WALLET_H - 24} Q7 ${WALLET_H - 7} 24 ${WALLET_H - 7} H${WALLET_W - 24} Q${WALLET_W - 7} ${WALLET_H - 7} ${WALLET_W - 7} ${WALLET_H - 24} V0`;
  const flapPath = `M0 0 H${WALLET_W} V${FLAP_H - 36} Q${WALLET_W} ${FLAP_H - 18} ${WALLET_W - 22} ${FLAP_H - 18} H${WALLET_W / 2 + 44} C${WALLET_W / 2 + 24} ${FLAP_H - 18} ${WALLET_W / 2 + 18} ${FLAP_H} ${WALLET_W / 2} ${FLAP_H} C${WALLET_W / 2 - 18} ${FLAP_H} ${WALLET_W / 2 - 24} ${FLAP_H - 18} ${WALLET_W / 2 - 44} ${FLAP_H - 18} H22 Q0 ${FLAP_H - 18} 0 ${FLAP_H - 36} Z`;
  const flapStitchPath = `M8 4 V${FLAP_H - 37} Q8 ${FLAP_H - 25} 23 ${FLAP_H - 25} H${WALLET_W / 2 - 44} C${WALLET_W / 2 - 26} ${FLAP_H - 25} ${WALLET_W / 2 - 20} ${FLAP_H - 7} ${WALLET_W / 2} ${FLAP_H - 7} C${WALLET_W / 2 + 20} ${FLAP_H - 7} ${WALLET_W / 2 + 26} ${FLAP_H - 25} ${WALLET_W / 2 + 44} ${FLAP_H - 25} H${WALLET_W - 23} Q${WALLET_W - 8} ${FLAP_H - 25} ${WALLET_W - 8} ${FLAP_H - 37} V4`;
  const pocketPath = `M0 18 Q0 2 18 2 C36 2 42 12 60 12 H${WALLET_W - 60} C${WALLET_W - 42} 12 ${WALLET_W - 36} 2 ${WALLET_W - 18} 2 Q${WALLET_W} 2 ${WALLET_W} 18 V68 Q${WALLET_W} 84 ${WALLET_W - 18} 84 H18 Q0 84 0 68 Z`;
  const pocketStitchPath = `M7 20 Q7 9 19 9 C35 9 41 19 59 19 H${WALLET_W - 59} C${WALLET_W - 41} 19 ${WALLET_W - 35} 9 ${WALLET_W - 19} 9 Q${WALLET_W - 7} 9 ${WALLET_W - 7} 20 V66 Q${WALLET_W - 7} 77 ${WALLET_W - 19} 77 H19 Q7 77 7 66 Z`;

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        {
          backgroundColor: theme.page,
          opacity: anims.overlayOpacity,
          transform: [{ scale: anims.overlayScale }],
        },
      ]}
    >
      {/* Subtle diagonal woven background matching Pitaka's canvas */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id={patBg} width={16} height={16} patternUnits="userSpaceOnUse">
              <Path
                d="M-2 14L14 -2M2 18L18 2"
                stroke={theme.leather.accent}
                strokeWidth="0.6"
                opacity="0.06"
              />
            </Pattern>
          </Defs>
          <SvgRect x="0" y="0" width="100%" height="100%" fill={`url(#${patBg})`} />
        </Svg>
      </View>

      <Pressable
        onPress={handleContinue}
        accessibilityRole="button"
        accessibilityLabel="Tap anywhere to continue to the app tour"
        style={[
          styles.pressable,
          {
            paddingTop: insets.top + 32,
            paddingBottom: Math.max(insets.bottom, 22) + 18,
          },
        ]}
      >
        <View style={styles.centerStage}>
          {/* Animated 3D stitched leather wallet */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.walletWrap,
              {
                opacity: anims.walletOpacity,
                transform: [
                  { translateY: anims.walletTranslateY },
                  { scale: anims.walletScale },
                ],
              },
            ]}
          >
            {/* Soft contact shadow tucked beneath the wallet */}
            <Svg
              width={WALLET_W + 24}
              height={32}
              viewBox="0 0 272 32"
              style={styles.walletShadow}
            >
              <Defs>
                <SvgLinearGradient id={`sh_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0" stopColor={theme.leather.edge} stopOpacity="0.28" />
                  <Stop offset="1" stopColor={theme.leather.edge} stopOpacity="0" />
                </SvgLinearGradient>
              </Defs>
              <SvgRect x="22" y="0" width="228" height="22" rx="11" fill={`url(#sh_${uid})`} />
            </Svg>

            {/* Wallet Base Body (flat top edge meets the hinge seamlessly) */}
            <View style={styles.walletBody}>
              <Svg width={WALLET_W} height={WALLET_H} viewBox={`0 0 ${WALLET_W} ${WALLET_H}`}>
                <Defs>
                  <SvgLinearGradient id={gradBody} x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0" stopColor={theme.leather.colors[1]} />
                    <Stop offset="1" stopColor={theme.leather.colors[2]} />
                  </SvgLinearGradient>
                  <Pattern id={patGrain} width={6} height={6} patternUnits="userSpaceOnUse">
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
                      opacity="0.22"
                    />
                  </Pattern>
                </Defs>
                <Path
                  d={walletBodyPath}
                  fill={`url(#${gradBody})`}
                  stroke={theme.leather.edge}
                  strokeWidth="1.5"
                />
                <Path d={walletBodyPath} fill={`url(#${patGrain})`} />
                <Path
                  d={walletBodyStitchPath}
                  fill="none"
                  stroke={theme.leather.thread}
                  strokeWidth="1.05"
                  strokeDasharray="3.5 3"
                  opacity="0.58"
                />
              </Svg>

              {/* Cards sliding smoothly upward when the flap opens */}
              <Animated.View style={[styles.cardsClip, { opacity: cardsOpacity }]}>
                <Animated.View
                  style={[
                    styles.miniCard,
                    { transform: [{ translateY: cardBackY }] },
                  ]}
                >
                  <Image source={CARD_BPI} style={StyleSheet.absoluteFill} resizeMode="cover" />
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
                    { transform: [{ translateY: cardFrontY }] },
                  ]}
                >
                  <Image source={CARD_GCASH} style={StyleSheet.absoluteFill} resizeMode="cover" />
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
              </Animated.View>

              {/* Curved front stitched pocket */}
              <View style={styles.pocketLayer}>
                <Svg width={WALLET_W} height={84} viewBox={`0 0 ${WALLET_W} 84`}>
                  <Defs>
                    <SvgLinearGradient id={gradPocket} x1="0%" y1="0%" x2="0%" y2="100%">
                      <Stop offset="0" stopColor={theme.leather.colors[0]} />
                      <Stop offset="0.35" stopColor={theme.leather.colors[1]} />
                      <Stop offset="1" stopColor={theme.leather.colors[2]} />
                    </SvgLinearGradient>
                    <Pattern id={`${patGrain}p`} width={6} height={6} patternUnits="userSpaceOnUse">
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
                        opacity="0.22"
                      />
                    </Pattern>
                  </Defs>
                  <Path d={pocketPath} fill={`url(#${gradPocket})`} />
                  <Path d={pocketPath} fill={`url(#${patGrain}p)`} />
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

                <Animated.View
                  style={[
                    styles.pocketMarkWrap,
                    {
                      opacity: anims.pocketMarkOpacity,
                      transform: [{ scale: anims.pocketMarkScale }],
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
                {/* Outer Flap Cover */}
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
                      strokeWidth="1.15"
                      strokeDasharray="3.5 3"
                      strokeLinecap="round"
                      opacity="0.86"
                    />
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

                  <Image
                    source={PITAKA_WALLET_MARK}
                    resizeMode="contain"
                    style={styles.flapOuterMark}
                  />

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

                {/* Inner Flap Lining (uniform leather + grain, zero banding stripe, upright emblem) */}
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
                <SvgLinearGradient id={`hg_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0" stopColor={theme.leather.colors[1]} />
                  <Stop offset="0.5" stopColor={theme.leather.edge} />
                  <Stop offset="1" stopColor={theme.leather.colors[1]} />
                </SvgLinearGradient>
              </Defs>
              <SvgRect x="0" y="0" width={WALLET_W} height="8" rx="2" fill={`url(#hg_${uid})`} />
              <Path
                d={`M6 4 H${WALLET_W - 6}`}
                stroke="rgba(0,0,0,0.45)"
                strokeWidth="1"
              />
            </Svg>
          </Animated.View>

          {/* Embroidered Pitaka wordmark revealed after wallet opens */}
          <Animated.View
            style={[
              styles.titleWrap,
              {
                opacity: anims.titleOpacity,
                transform: [
                  { translateY: anims.titleTranslateY },
                  { scale: anims.titleScale },
                ],
              },
            ]}
          >
            <Image
              source={titleSource}
              style={styles.titleWordmark}
              resizeMode="contain"
              accessibilityLabel="Pitaka"
            />
          </Animated.View>

          <Animated.Text
            style={[
              styles.tagline,
              { color: theme.muted, opacity: anims.taglineOpacity },
            ]}
          >
            Every peso, neatly pocketed.
          </Animated.Text>
        </View>

        {/* Bottom prompt: Tap icon on left + "Tap anywhere to continue" */}
        <Animated.View
          style={[
            styles.continueHintWrap,
            {
              opacity: anims.hintOpacity,
              transform: [{ translateY: anims.hintTranslateY }],
            },
          ]}
        >
          <View style={styles.tapIconSlot}>
            <Animated.View
              style={[
                styles.tapRippleRing,
                {
                  borderColor: hexToRgba(theme.leather.accent, 0.45),
                  opacity: rippleOpacity,
                  transform: [{ scale: rippleScale }],
                },
              ]}
            />
            <Animated.View
              style={{
                transform: [{ scale: tapIconScale }, { translateY: tapIconY }],
              }}
            >
              <Icon
                name="tap"
                size={18}
                color={theme.leather.accent}
                strokeWidth={1.9}
              />
            </Animated.View>
          </View>
          <Text
            numberOfLines={1}
            style={[styles.continueHintText, { color: theme.ink }]}
          >
            Tap anywhere to continue
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: {
    zIndex: 95,
  },
  pressable: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
  },
  centerStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  walletWrap: {
    width: WALLET_W,
    height: WALLET_H,
    marginTop: FLAP_H * 0.52,
    alignItems: "center",
    justifyContent: "center",
  },
  walletShadow: {
    position: "absolute",
    bottom: -22,
    alignSelf: "center",
  },
  walletBody: {
    width: WALLET_W,
    height: WALLET_H,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: "hidden",
  },
  cardsClip: {
    position: "absolute",
    top: 14,
    left: 16,
    right: 16,
    height: 98,
    overflow: "hidden",
  },
  miniCard: {
    position: "absolute",
    top: 24,
    left: 0,
    right: 0,
    height: 82,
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
    gap: 6,
    paddingHorizontal: 10,
    paddingTop: 7,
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
    width: 16,
    height: 16,
    borderRadius: 4,
  },
  miniCardLabel: {
    fontFamily: "Poppins_700Bold",
    fontSize: 10.5,
    color: "#ffffff",
    letterSpacing: 0.1,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  miniCardFront: {
    top: 34,
  },
  pocketLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 84,
    alignItems: "center",
    justifyContent: "center",
  },
  pocketMarkWrap: {
    position: "absolute",
    top: 24,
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
    top: 17,
    width: 50,
    height: 51,
    opacity: 0.9,
  },
  flapInnerMark: {
    position: "absolute",
    alignSelf: "center",
    top: 22,
    width: 48,
    height: 49,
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
    marginTop: 22,
  },
  titleWordmark: {
    width: 162,
    height: 56,
  },
  tagline: {
    marginTop: 8,
    fontFamily: "Poppins_500Medium",
    fontSize: 13.5,
    letterSpacing: 0.1,
    textAlign: "center",
  },
  continueHintWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  tapIconSlot: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  tapRippleRing: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.4,
  },
  continueHintText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    letterSpacing: -0.1,
    includeFontPadding: false,
    textAlignVertical: "center",
    opacity: 0.78,
  },
});
