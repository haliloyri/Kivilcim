import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { getCategoryImage, getCategoryTheme } from '../../utils/categoryImages';

const StoryCover = ({
  story,
  width,
  height,
  locked = false,
  showTitle = true,
}) => {
  const { isDark } = useTheme();
  const categoryName = story?.parent_cat_raw || story?.parent_cat || story?.cat;
  const categoryTheme = getCategoryTheme(categoryName, isDark);
  const categoryImage = getCategoryImage(categoryName, isDark);

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.cover, { width, height, backgroundColor: categoryTheme.strongBackgroundColor }]}
    >
      {categoryImage?.source ? (
        <Image source={categoryImage.source} resizeMode="contain" style={styles.artwork} />
      ) : null}
      {showTitle && story?.title ? (
        <Text numberOfLines={3} style={[styles.title, { color: categoryTheme.textColor }]}>
          {story.title}
        </Text>
      ) : null}
      {locked ? (
        <View style={styles.lockBadge}>
          <Ionicons name="lock-closed" size={14} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  cover: {
    position: 'relative',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 16,
  },
  artwork: {
    position: 'absolute',
    top: '8%',
    right: '6%',
    width: '88%',
    height: '76%',
    opacity: 0.4,
  },
  title: {
    paddingHorizontal: 13,
    paddingBottom: 13,
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 17,
    lineHeight: 21,
    flexShrink: 1,
  },
  lockBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
});

export default StoryCover;
