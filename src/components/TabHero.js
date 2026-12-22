import React from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

export default function TabHero({ title, source, c, gutter, portraitArt = false }) {
  const { height, width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  // Include the status bar in the 20% budget. Leave room for the title in landscape.
  const heroHeight = Math.max(Math.round(height / 5), top + 60);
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
