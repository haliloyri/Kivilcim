import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { DAILY_PALETTE } from '../../theme/theme';
import { coverPlan } from '../../constants/categoryCovers';
import { getCategoryCoverId } from '../../utils/categoryImages';
import { getBookCoverUri, getStoryArtworkUri } from '../../utils/storyImages';

/**
 * Story artwork: the story's own image, else its book's cover, else its
 * category cover, else the general Albor cover. A picture that fails to load gives way to the next one;
 * when all fail, the plain surface stays.
 */
const StoryCover = ({ story, width = '100%', height, radius = 0 }) => {
  const { isDark } = useTheme();
  const boxWidth = typeof width === 'number' ? width : Infinity;
  const catName = story?.parent_cat_raw || story?.parent_cat || story?.cat;
  const storyUri = getStoryArtworkUri(story?.story_id, boxWidth / height);
  const bookUri = getBookCoverUri(story?.book_no, boxWidth / height);
  const { sources } = coverPlan({ storyUri, bookUri, categoryId: getCategoryCoverId(catName) });

  // A new story starts again from its first source; a late error from the
  // previous story's image carries the old key and is ignored.
  const key = `${story?.story_id ?? ''}|${storyUri ?? ''}|${bookUri ?? ''}|${catName ?? ''}`;
  const [failed, setFailed] = useState({ key, index: 0 });
  const index = failed.key === key ? failed.index : 0;
  const source = sources[index];

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.cover,
        { width, height, borderRadius: radius, backgroundColor: DAILY_PALETTE[isDark ? 'dark' : 'light'].surface },
      ]}
    >
      {source ? (
        <Image
          key={`${key}#${index}`}
          source={source}
          resizeMode="cover"
          onError={() => setFailed((prev) => (
            prev.key === key && prev.index > index ? prev : { key, index: index + 1 }
          ))}
          style={styles.image}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  cover: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});

export default StoryCover;
