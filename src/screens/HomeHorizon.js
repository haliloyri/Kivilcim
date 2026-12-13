import React from 'react';
import {
  ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { t } from '../locales/i18n';
import {
  HomeDeepenSection,
  HomeNewCategorySection,
  HomePathCategoryFilters,
  HomePathFeed,
  HomePathHeader,
  HomePathStepCard,
  HomeResumeStrip,
  HomeSameCategorySection,
} from '../components/home/HomePathSections';

const HomeHorizon = ({
  navigation,
  homePath,
  nextRankTitle = '',
  onOpenPath,
  onStepPress,
  isLocked,
  streak = 0,
  loading = false,
  isOffline = false,
  resumeItem,
  openStory,
  getCategoryLabel,
  getDurationLabel,
  doneCount = 0,
  dailyTarget = 3,
  defaultMinutes = 9,
  categories = [],
  activeFilter = 'all',
  onSelectFilter,
  entries = [],
  hasStories = false,
  isSearchActive = false,
  checkIfRead,
  onLockedPress,
  onLoadMore,
  isFetchingMore = false,
}) => {
  const { colors, layout, isDark, lang } = useTheme();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 380;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {isFocused ? <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} /> : null}
      <View style={{ height: insets.top, backgroundColor: colors.background }} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(26, insets.bottom + 20) }]}
        onScroll={({ nativeEvent }) => onLoadMore?.(nativeEvent)}
        onMomentumScrollEnd={({ nativeEvent }) => onLoadMore?.(nativeEvent)}
        scrollEventThrottle={100}
      >
        <HomePathHeader
          homePath={homePath}
          nextRankTitle={nextRankTitle}
          streak={streak}
          navigation={navigation}
          onOpenPath={onOpenPath}
          isSmallPhone={isSmallPhone}
        />

        {isOffline ? (
          <View style={[styles.offline, { marginHorizontal: layout.padding.horizontal, backgroundColor: colors.primaryContainer }]}>
            <Ionicons name="cloud-offline-outline" size={15} color={colors.primary} />
            <Text style={[styles.offlineText, { color: colors.textSecondary }]}>{t('homeOfflineStoriesNotice', lang)}</Text>
          </View>
        ) : null}

        <HomePathStepCard
          homePath={homePath}
          nextRankTitle={nextRankTitle}
          loading={loading}
          onStepPress={onStepPress}
          getCategoryLabel={getCategoryLabel}
          getDurationLabel={getDurationLabel}
          doneCount={doneCount}
          dailyTarget={dailyTarget}
          defaultMinutes={defaultMinutes}
          isSmallPhone={isSmallPhone}
        />

        <HomeResumeStrip
          item={resumeItem}
          onPress={() => resumeItem?.story && openStory?.(resumeItem.story, { source: 'home_resume' })}
        />

        <HomeSameCategorySection
          homePath={homePath}
          width={width}
          getCategoryLabel={getCategoryLabel}
          getDurationLabel={getDurationLabel}
          defaultMinutes={defaultMinutes}
          isLocked={isLocked}
          openStory={openStory}
          onLockedPress={onLockedPress}
        />
        <HomeNewCategorySection
          homePath={homePath}
          width={width}
          getCategoryLabel={getCategoryLabel}
          getDurationLabel={getDurationLabel}
          defaultMinutes={defaultMinutes}
          isLocked={isLocked}
          openStory={openStory}
          onLockedPress={onLockedPress}
        />
        <HomeDeepenSection
          homePath={homePath}
          width={width}
          getCategoryLabel={getCategoryLabel}
          getDurationLabel={getDurationLabel}
          defaultMinutes={defaultMinutes}
          isLocked={isLocked}
          openStory={openStory}
          onLockedPress={onLockedPress}
        />

        <View style={styles.feedSection}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text, paddingHorizontal: layout.padding.horizontal }]}>
            {t('homePath.feed.title', lang)}
          </Text>
          <HomePathCategoryFilters categories={categories} activeFilter={activeFilter} onSelectFilter={onSelectFilter} />
          <HomePathFeed
            entries={entries}
            width={width}
            loading={loading}
            isFetchingMore={isFetchingMore}
            hasStories={hasStories}
            isSearchActive={isSearchActive}
            getCategoryLabel={getCategoryLabel}
            getDurationLabel={getDurationLabel}
            defaultMinutes={defaultMinutes}
            checkIfRead={checkIfRead}
            isLocked={isLocked}
            openStory={openStory}
            onLockedPress={onLockedPress}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 8 },
  offline: { marginTop: 13, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  offlineText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15 },
  feedSection: { marginTop: 25 },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, lineHeight: 28, marginBottom: 10 },
});

export default HomeHorizon;
