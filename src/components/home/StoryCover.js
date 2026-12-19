import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { getCategoryEmblem } from '../../utils/categoryImages';
import { getStoryImage } from '../../utils/storyImages';

// Wall and floor tones of the small scene behind the category drawing.
const TONES = {
  light: [
    ['#FBE6B8', '#E8C48B'], ['#C9DBE0', '#93AEB8'], ['#E9DDC6', '#CFBB98'],
    ['#D8D0DF', '#B2A7BF'], ['#F5DCC6', '#DFB694'],
  ],
  dark: [
    ['#3D3421', '#57472A'], ['#22343A', '#314A52'], ['#34302A', '#4A4338'],
    ['#322D3A', '#463F52'], ['#3B2C22', '#543E2F'],
  ],
};

/** Story artwork: the story's own image, or the category's drawing on a tinted scene that varies per story. */
const StoryCover = ({ story, width = '100%', height, radius = 0 }) => {
  const { isDark } = useTheme();
  const seed = Math.abs(Number(story?.story_id) || 0);
  const tones = TONES[isDark ? 'dark' : 'light'];
  const [wall, floor] = tones[seed % tones.length];
  const sunOnLeft = seed % 2 === 0;
  const artwork = getCategoryEmblem(story?.parent_cat_raw || story?.parent_cat || story?.cat);
  const boxWidth = typeof width === 'number' ? width : Infinity;
  const storyImage = getStoryImage(story?.story_id, boxWidth / height);
  const artSize = Math.min(height * 0.82, boxWidth * 0.82);
  const sunSize = Math.min(height, boxWidth) * 0.34;

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.cover, { width, height, borderRadius: radius, backgroundColor: wall }]}
    >
      {storyImage ? (
        <Image source={storyImage} resizeMode="cover" style={styles.storyImage} />
      ) : (
        <>
          <View
            style={[
              styles.sun,
              { width: sunSize, height: sunSize, borderRadius: sunSize / 2, top: height * 0.12 },
              sunOnLeft ? { left: '12%' } : { right: '12%' },
            ]}
          />
          <View style={[styles.floor, { backgroundColor: floor }]} />
          {artwork?.source ? (
            <Image source={artwork.source} resizeMode="contain" style={{ width: artSize, height: artSize }} />
          ) : null}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  storyImage: { width: '100%', height: '100%' },
  sun: { position: 'absolute', backgroundColor: '#E87A24', opacity: 0.75 },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%' },
});

export default StoryCover;
