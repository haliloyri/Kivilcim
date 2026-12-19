import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

/** Serif section title with the amber bar on its left. `p` is a HOME_PALETTE entry. */
const CareerSectionHeading = ({ p, children, subtitle, headingRef }) => (
  <View style={styles.row}>
    <View style={[styles.bar, { backgroundColor: p.amber }]} />
    <View style={styles.body}>
      <Text ref={headingRef} accessible accessibilityRole="header" selectable style={[styles.title, { color: p.petrol }]}>{children}</Text>
      {typeof subtitle === 'string' ? <Text selectable style={[styles.subtitle, { color: p.textSecondary }]}>{subtitle}</Text> : subtitle}
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  bar: { width: 3, borderRadius: 2 },
  body: { flex: 1, gap: 4 },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, lineHeight: 26 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
});

export default CareerSectionHeading;
