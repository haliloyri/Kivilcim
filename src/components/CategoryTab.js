import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const CategoryTab = ({ label, active = false, onPress }) => {
  const { colors, typography } = useTheme();
  // CategoryPill ile aynı temizlik: etiketin başındaki emoji ve işaretleri at.
  const displayLabel = String(label || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  return (
    <TouchableOpacity
      style={styles.tab}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={displayLabel}
    >
      <Text
        numberOfLines={1}
        style={{
          fontFamily: 'Inter_500Medium',
          fontSize: typography.scale.body,
          color: active ? colors.primaryText : colors.textSecondary,
        }}
      >
        {displayLabel}
      </Text>
      {active ? <View style={[styles.underline, { backgroundColor: colors.primaryText }]} /> : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tab: { minHeight: 44, justifyContent: 'center' },
  underline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
});

export default CategoryTab;
