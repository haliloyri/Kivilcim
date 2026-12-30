import React, { useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

const heroHeightFor = (height, top) => Math.max(Math.round(height / 5), top + 60);

/**
 * Page colour behind the status bar once the title scrolls under it.
 * Pass `onScroll` to the scroll view and render `backdrop` after it.
 */
export const useStatusBackdrop = (c) => {
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  // The centred 40-point title line reaches the status bar at this offset.
  const covered = Math.max(1, (heroHeightFor(height, top) - top - 40) / 2);
  const opacity = scrollY.interpolate({ inputRange: [0, covered], outputRange: [0, 1], extrapolate: 'clamp' });
  return {
    onScroll: Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false }),
    backdrop: (
      <Animated.View
        testID="status-backdrop"
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: c.page, opacity }}
      />
    ),
  };
};

export default function TabHero({ title, source, c, gutter, portraitArt = false }) {
  const { height, width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  // Include the status bar in the 20% budget. Leave room for the title in landscape.
  const heroHeight = heroHeightFor(height, top);
  const art = Image.resolveAssetSource(source);
  const artWidth = art?.height ? heroHeight * art.width / art.height : width;
  const imageWidth = portraitArt ? artWidth : Math.max(width, artWidth);
  const left = portraitArt ? width - artWidth : (width - imageWidth) / 2;
  // Fade the edge of the right-aligned profile artwork into the page.
  const edge = Math.max(0, left / width);
  return (
    <View style={{ height: heroHeight, paddingTop: top, paddingHorizontal: gutter, justifyContent: 'center', overflow: 'hidden', backgroundColor: c.page }}>
      <Image source={source} accessible={false} importantForAccessibility="no"
        style={{ position: 'absolute', left, top: 0, width: imageWidth, height: heroHeight }}
        resizeMode="cover" />
      <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }} end={{ x: Math.max(0.63, edge + 0.18), y: 0 }}
        locations={[edge / Math.max(0.63, edge + 0.18), 1]}
        colors={[portraitArt ? c.page : `${c.page}C0`, `${c.page}00`]} />
      <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
        locations={[0.82, 1]} colors={[`${c.page}00`, c.page]} />
      <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit
        style={{ color: c.title, maxWidth: '57%', fontFamily: 'Lora_700Bold', fontSize: 32, lineHeight: 40 }}>
        {title}
      </Text>
    </View>
  );
}
