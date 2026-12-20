import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  AccessibilityInfo,
  useWindowDimensions,
} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useTheme } from '../context/ThemeContext';
import { t } from '../locales/i18n';

// Measurements come from the splash design (reference frame 390 × 844).
const REF_WIDTH = 390;
const BG_SIZE = { width: 596, height: 1290 };
const LOGO = { width: 146, aspect: 438 / 395, centerY: 0.3896, maxWidthOfHeight: 0.2 };
const DOTS = {
  delayMs: 450,
  fadeMs: 160,
  diameter: 5.33,
  centerDistance: 15,
  centerY: 0.5154,
  cycleMs: 1350,
  staggerMs: 180,
  restOpacity: 0.25,
  staticOpacity: 0.7,
};
const LOAD_TIMEOUT_MS = 12000;

export const LAUNCH_THEMES = {
  light: {
    background: require('../../assets/logo/splash/albor-splash-bg-light.webp'),
    logo: require('../../assets/logo/splash/albor-splash-logo-light.png'),
    fallback: '#FFF9EF',
    indicator: '#A4431E',
    text: '#172B44',
  },
  dark: {
    background: require('../../assets/logo/splash/albor-splash-bg-dark.webp'),
    logo: require('../../assets/logo/splash/albor-splash-logo-dark.png'),
    fallback: '#101E30',
    indicator: '#FFBE82',
    text: '#FFF9EF',
  },
};

// One looping 0→1 driver; each dot peaks 180 ms after the previous one.
const dotOpacity = (pulse, index) => {
  const start = (index * DOTS.staggerMs) / DOTS.cycleMs;
  const rest = DOTS.restOpacity;
  const inputRange = [start, start + 0.3, start + 0.65, 1];
  const outputRange = [rest, 1, rest, rest];
  if (start > 0) {
    inputRange.unshift(0);
    outputRange.unshift(rest);
  }
  return pulse.interpolate({ inputRange, outputRange });
};

const LaunchScreen = ({ errorMessage = null, onRetry }) => {
  const { isDark, layout, lang } = useTheme();
  const { width, height } = useWindowDimensions();
  const theme = isDark ? LAUNCH_THEMES.dark : LAUNCH_THEMES.light;

  const [attempt, setAttempt] = useState(0);
  const [showDots, setShowDots] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const announced = useRef(false);
  const fade = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  const failed = Boolean(errorMessage) || timedOut;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => { if (!cancelled) setReduceMotion(Boolean(enabled)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Dots only appear when preparation outlasts the delay; a load that never
  // finishes ends in the retry state instead of an endless wait.
  useEffect(() => {
    setShowDots(false);
    setTimedOut(false);
    const dotsTimer = setTimeout(() => setShowDots(true), DOTS.delayMs);
    const timeoutTimer = setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS);
    return () => {
      clearTimeout(dotsTimer);
      clearTimeout(timeoutTimer);
    };
  }, [attempt]);

  const dotsVisible = showDots && !failed;

  useEffect(() => {
    if (!dotsVisible) return undefined;
    if (!announced.current) {
      announced.current = true;
      AccessibilityInfo.announceForAccessibility(t('launch_loading', lang));
    }
    if (reduceMotion) {
      fade.setValue(1);
      return undefined;
    }
    fade.setValue(0);
    pulse.setValue(0);
    const fadeIn = Animated.timing(fade, {
      toValue: 1,
      duration: DOTS.fadeMs,
      useNativeDriver: true,
    });
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: DOTS.cycleMs,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    fadeIn.start();
    loop.start();
    return () => {
      fadeIn.stop();
      loop.stop();
    };
  }, [dotsVisible, reduceMotion, fade, pulse, lang]);

  // Cover, anchored to the bottom so the landscape is never cropped; any
  // spare room above it is filled with the theme colour.
  const bgScale = Math.max(width / BG_SIZE.width, height / BG_SIZE.height);
  const bgWidth = BG_SIZE.width * bgScale;
  const bgHeight = BG_SIZE.height * bgScale;

  const logoWidth = Math.min((width * LOGO.width) / REF_WIDTH, height * LOGO.maxWidthOfHeight);
  const logoHeight = logoWidth / LOGO.aspect;
  const unit = logoWidth / LOGO.width;
  const dotSize = DOTS.diameter * unit;
  const dotsTop = height * DOTS.centerY;

  return (
    <View style={[styles.container, { backgroundColor: theme.fallback }]}>
      <Image
        source={theme.background}
        style={{
          position: 'absolute',
          bottom: 0,
          left: (width - bgWidth) / 2,
          width: bgWidth,
          height: bgHeight,
        }}
        fadeDuration={0}
        accessible={false}
        // The native splash hands over once the full scene is on screen.
        onLoadEnd={() => { SplashScreen.hideAsync().catch(() => {}); }}
      />

      <Image
        source={theme.logo}
        style={{
          position: 'absolute',
          left: (width - logoWidth) / 2,
          top: height * LOGO.centerY - logoHeight / 2,
          width: logoWidth,
          height: logoHeight,
        }}
        fadeDuration={0}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Albor"
      />

      {dotsVisible ? (
        <Animated.View
          style={[styles.dots, { top: dotsTop - dotSize / 2, opacity: fade }]}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {[0, 1, 2].map((index) => (
            <Animated.View
              key={index}
              style={{
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                marginHorizontal: ((DOTS.centerDistance - DOTS.diameter) * unit) / 2,
                backgroundColor: theme.indicator,
                opacity: reduceMotion ? DOTS.staticOpacity : dotOpacity(pulse, index),
              }}
            />
          ))}
        </Animated.View>
      ) : null}

      {failed ? (
        <View style={[styles.failure, { top: dotsTop - 10 }]}>
          <Text
            style={[styles.statusText, { color: theme.text }]}
            accessibilityLiveRegion="polite"
          >
            {t('launch_loading_failed', lang)}
          </Text>
          {onRetry ? (
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: theme.indicator, borderRadius: layout.radius.button }]}
              onPress={() => {
                setAttempt((n) => n + 1);
                onRetry();
              }}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('launch_try_again', lang)}
            >
              <Text style={[styles.retryButtonText, { color: theme.fallback }]}>
                {t('launch_try_again', lang)}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  failure: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  statusText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    minHeight: 44,
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  retryButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
});

export default LaunchScreen;
