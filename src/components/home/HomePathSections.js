import React from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import CategoryPill from '../CategoryPill';
import NativeAdCard from '../NativeAdCard';
import StoryCover from './StoryCover';
import { isAdSlot } from '../../utils/adSlots';

const durationFor = (story, defaultMinutes, getDurationLabel, lang) => getDurationLabel
  ? getDurationLabel(story)
  : `${Number(story?.min || story?.possible_read_minutes) || defaultMinutes} ${t('minLabel', lang)}`;

export const HomePathHeader = ({ homePath, nextRankTitle = '', streak = 0, navigation, onOpenPath, isSmallPhone = false }) => {
  const { colors, layout, lang } = useTheme();
  const titleKey = homePath?.header?.titleKey || 'homePath.header.start';
  const progress = Math.max(0, Math.min(1, Number(homePath?.header?.progress) || 0));
  const nextRankText = nextRankTitle
    ? t('homePathNextRank', lang, { title: nextRankTitle })
    : homePath?.step?.kind === 'choose_path'
      ? t('homePathChoosePathProgress', lang)
      : homePath?.step?.kind === 'path_complete'
        ? t('homePathNoNextRank', lang)
        : '';

  return (
    <View style={[styles.header, { paddingHorizontal: layout.padding.horizontal }]}>
      <TouchableOpacity
        onPress={onOpenPath}
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={t('homePath.header.open', lang)}
        style={styles.rankBlock}
      >
        <Text style={[styles.rankEyebrow, { color: colors.primaryText }]}>{t('homePathHeaderLabel', lang)}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.rankTitle, { color: colors.text, fontSize: isSmallPhone ? 22 : 25 }]}>
          {t(titleKey, lang)}
        </Text>
        <View style={[styles.rankTrack, { backgroundColor: colors.surfaceContainerHigh }]}>
          <View style={[styles.rankFill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
        </View>
        {nextRankText ? <Text numberOfLines={1} style={[styles.nextRank, { color: colors.textSecondary }]}>{nextRankText}</Text> : null}
      </TouchableOpacity>
      <View style={styles.headerActions}>
        <TouchableOpacity
          onPress={() => navigation.navigate('Search')}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel={t('searchInputAccessibility', lang)}
          style={[styles.searchButton, { borderColor: colors.border, backgroundColor: colors.cardBackground }]}
        >
          <Ionicons name="search-outline" size={21} color={colors.primary} />
          <Text style={[styles.searchLabel, { color: colors.primaryText }]}>{t('homePathSearch', lang)}</Text>
        </TouchableOpacity>
        {streak > 0 ? (
          <View
            style={[styles.streakPill, { borderColor: colors.border, backgroundColor: colors.cardBackground }]}
            accessibilityLabel={t('home_daily_strip_streak', lang, { count: streak })}
          >
            <Ionicons name="flame" size={16} color={colors.reward || colors.dawn} />
            <Text style={[styles.streakText, { color: colors.rewardText || colors.text }]}>{streak}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const stepMessage = (step, nextRankTitle, lang) => {
  const count = step?.remaining ?? 0;
  const rank = nextRankTitle || '';
  switch (step?.kind) {
    case 'story':
      return step.missingRequirement === 'activeDays'
        ? t('homePath.step.activeDay', lang)
        : step.missingRequirement === 'stories'
          ? t('homePath.step.stories', lang, { rank, count })
          : t('homePath.header.start', lang);
    case 'category':
      return t('homePath.step.categories', lang, { rank, count });
    case 'insight':
      return t('homePath.step.insight', lang, { rank, count });
    case 'conversation':
      return t('homePath.step.conversation', lang, { rank, count });
    case 'activeDay':
      return t('homePath.step.activeDay', lang);
    case 'today_complete':
      return t('homePath.step.todayComplete', lang);
    case 'choose_path':
      return t('careerAction.choosePath.title', lang);
    case 'path_complete':
      return t('careerAction.pathComplete.title', lang);
    default:
      return t('homePath.step.openPath', lang);
  }
};

const stepBody = (step, lang) => {
  if (step?.kind === 'choose_path') return t('careerAction.choosePath.body', lang);
  if (step?.kind === 'path_complete') return t('careerAction.pathComplete.body', lang);
  if (step?.kind === 'today_complete') return t('careerAction.todayComplete.body', lang);
  return step?.story ? t('homePathTargetStoryCopy', lang) : t('homePathNextStepCopy', lang);
};

const stepCta = (step, lang) => {
  switch (step?.kind) {
    case 'story':
    case 'category':
    case 'activeDay':
      return t('homePath.step.ctaRead', lang);
    case 'insight':
      return t('homePath.step.ctaInsight', lang);
    case 'conversation':
      return t('homePath.step.ctaConversation', lang);
    case 'choose_path':
      return t('careerAction.choosePath.cta', lang);
    case 'path_complete':
      return t('careerAction.pathComplete.cta', lang);
    default:
      return t('homePath.header.open', lang);
  }
};

export const HomePathStepCard = ({
  homePath,
  nextRankTitle,
  loading = false,
  onStepPress,
  getCategoryLabel,
  getDurationLabel,
  doneCount = 0,
  dailyTarget = 3,
  defaultMinutes = 9,
  isSmallPhone = false,
}) => {
  const { colors, lang } = useTheme();
  const step = homePath?.step || { kind: 'open_path', route: 'ProgressTab' };
  const total = Math.max(1, Number(dailyTarget) || 3);
  const done = Math.max(0, Math.min(total, Number(doneCount) || 0));
  const headline = stepMessage(step, nextRankTitle, lang);
  const body = stepBody(step, lang);
  const buttonLabel = stepCta(step, lang);
  const story = step.story;
  const categoryLabel = story ? getCategoryLabel?.(story) || story.parent_cat || story.cat || '' : '';

  return (
    <View style={styles.stepWrap}>
      <TouchableOpacity
        onPress={onStepPress}
        activeOpacity={0.88}
        accessibilityRole="button"
        accessibilityLabel={story ? `${buttonLabel}: ${story.title}` : buttonLabel}
        style={[styles.stepCard, { backgroundColor: colors.heroSurface, borderColor: colors.heroBorder }]}
      >
        <View pointerEvents="none" style={styles.stepGlow} />
        {loading ? (
          <View style={styles.loadingStep}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.onHeroSoft || colors.textSecondary }]}>{t('homePath.step.label', lang)}</Text>
          </View>
        ) : (
          <>
            <Text style={[styles.stepLabel, { color: colors.dawn }]}>{t('homePath.step.label', lang)}</Text>
            <Text accessibilityRole="header" adjustsFontSizeToFit minimumFontScale={0.78} style={[styles.stepHeadline, { color: colors.onHero, fontSize: isSmallPhone ? 19 : 21 }]}>
              {headline}
            </Text>
            {body ? <Text style={[styles.stepBody, { color: colors.onHeroSoft }]}>{body}</Text> : null}
            {story ? (
              <View style={styles.stepStory}>
                <View style={styles.stepStoryCopy}>
                  <Text numberOfLines={3} style={[styles.stepStoryTitle, { color: colors.onHero }]}>{story.title}</Text>
                  {categoryLabel ? <Text numberOfLines={1} style={[styles.stepCategory, { color: colors.onHeroSoft }]}>{categoryLabel}</Text> : null}
                  <Text style={[styles.stepDuration, { color: colors.onHeroSoft }]}>{durationFor(story, defaultMinutes, getDurationLabel, lang)}</Text>
                </View>
                <StoryCover story={story} categoryLabel={categoryLabel} width={isSmallPhone ? 76 : 88} height={104} showTitle={false} />
              </View>
            ) : null}
            <View style={[styles.stepCta, { backgroundColor: colors.dawn || colors.primary }]}>
              <Text numberOfLines={1} style={[styles.stepCtaText, { color: colors.onDawn }]}>{buttonLabel}</Text>
              <Ionicons name="arrow-forward" size={18} color={colors.onDawn} />
            </View>
          </>
        )}
      </TouchableOpacity>
      <View style={styles.dailyRow}>
        <Ionicons name="calendar-clear-outline" size={14} color={colors.textSecondary} />
        <Text style={[styles.dailyText, { color: colors.textSecondary }]}>{t('homePath.daily', lang, { done, total })}</Text>
        <View style={styles.dailySegments}>
          {Array.from({ length: total }).map((_, index) => (
            <View key={`daily-${index}`} style={[styles.dailySegment, { backgroundColor: index < done ? colors.primary : colors.surfaceContainerHigh }]} />
          ))}
        </View>
      </View>
    </View>
  );
};

export const HomeResumeStrip = ({ item, onPress }) => {
  const { colors, lang } = useTheme();
  if (!item?.story) return null;
  const durationLabel = t('home_resume_remaining', lang, { count: item.minutesLeft });
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={`${t('homePathResumeTitle', lang)}: ${item.story.title}, ${durationLabel}`}
      style={[styles.resume, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}
    >
      <View style={[styles.resumeIcon, { backgroundColor: colors.primaryContainer }]}>
        <Ionicons name="play" size={16} color={colors.primary} />
      </View>
      <View style={styles.resumeCopy}>
        <View style={styles.resumeTitleRow}>
          <Text numberOfLines={1} style={[styles.resumeLabel, { color: colors.primaryText }]}>{t('homePathResumeTitle', lang)}</Text>
          <Text style={[styles.resumeDuration, { color: colors.textSecondary }]}>{durationLabel}</Text>
        </View>
        <Text numberOfLines={1} style={[styles.resumeStory, { color: colors.text }]}>{item.story.title}</Text>
        <View style={[styles.resumeTrack, { backgroundColor: colors.surfaceContainerHigh }]}>
          <View style={[styles.resumeFill, { width: `${item.percent}%`, backgroundColor: colors.primary }]} />
        </View>
      </View>
      <Ionicons name="chevron-forward" size={19} color={colors.textSecondary} />
    </TouchableOpacity>
  );
};

const sectionTitle = (key, lang) => t(key, lang);

const HomeStoryShelf = ({
  title,
  items = [],
  width,
  getCategoryLabel,
  getDurationLabel,
  defaultMinutes,
  isLocked,
  openStory,
  onLockedPress,
  source,
  showCategory = false,
}) => {
  const { colors, layout, lang } = useTheme();
  if (!items.length) return null;
  const cardWidth = Math.min(232, Math.max(158, width * 0.6));
  const handlePress = (story) => {
    if (isLocked?.(story.story_id)) onLockedPress?.('home_path_shelf', story.story_id);
    else openStory?.(story, { source });
  };

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text, marginHorizontal: layout.padding.horizontal }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.padding.horizontal, gap: 12 }}>
        {items.map(({ story }, index) => {
          const categoryLabel = getCategoryLabel?.(story) || story.parent_cat || story.cat || '';
          const locked = Boolean(isLocked?.(story.story_id));
          return (
            <TouchableOpacity
              key={`${story.story_id}-${index}`}
              onPress={() => handlePress(story)}
              activeOpacity={0.84}
              accessibilityRole="button"
              accessibilityLabel={`${story.title}, ${categoryLabel}`}
              style={[styles.shelfCard, { width: cardWidth }]}
            >
              {showCategory ? <Text numberOfLines={1} style={[styles.shelfCategory, { color: colors.primaryText }]}>{categoryLabel}</Text> : null}
              <StoryCover story={story} categoryLabel={categoryLabel} width={cardWidth} height={showCategory ? 150 : 166} locked={locked} />
              <Text style={[styles.shelfDuration, { color: colors.textSecondary }]}>{durationFor(story, defaultMinutes, getDurationLabel, lang)}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

export const HomeSameCategorySection = ({ homePath, width, getCategoryLabel, getDurationLabel, defaultMinutes, isLocked, openStory, onLockedPress }) => {
  const { lang } = useTheme();
  const shelf = homePath?.sameCategory;
  if (!shelf?.stories?.length) return null;
  const categoryLabel = getCategoryLabel?.(shelf.stories[0]) || shelf.stories[0].parent_cat || shelf.stories[0].cat || '';
  const items = shelf.stories.map((story) => ({ story }));
  return (
    <HomeStoryShelf
      title={t('homePath.sameCategory.title', lang, { category: categoryLabel })}
      items={items}
      width={width}
      getCategoryLabel={getCategoryLabel}
      getDurationLabel={getDurationLabel}
      defaultMinutes={defaultMinutes}
      isLocked={isLocked}
      openStory={openStory}
      onLockedPress={onLockedPress}
      source="home_path_same_category"
    />
  );
};

export const HomeNewCategorySection = ({ homePath, width, getCategoryLabel, getDurationLabel, defaultMinutes, isLocked, openStory, onLockedPress }) => {
  const { lang } = useTheme();
  const items = homePath?.newCategories || [];
  return (
    <HomeStoryShelf
      title={items.length ? sectionTitle('homePath.newCategory.title', lang) : ''}
      items={items}
      width={width}
      getCategoryLabel={getCategoryLabel}
      getDurationLabel={getDurationLabel}
      defaultMinutes={defaultMinutes}
      isLocked={isLocked}
      openStory={openStory}
      onLockedPress={onLockedPress}
      source="home_path_new_category"
      showCategory
    />
  );
};

export const HomeDeepenSection = ({ homePath, width, getCategoryLabel, getDurationLabel, defaultMinutes, isLocked, openStory, onLockedPress }) => {
  const { colors, layout, lang } = useTheme();
  const items = homePath?.deepen || [];
  if (!items.length) return null;
  const cardWidth = Math.max(150, width - layout.padding.horizontal * 2);

  return (
    <View style={styles.deepenSection}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text, marginHorizontal: layout.padding.horizontal }]}>{t('homePath.deepen.title', lang)}</Text>
      <View style={[styles.deepenList, { marginHorizontal: layout.padding.horizontal }]}>
        {items.map(({ story, action }) => {
          const locked = Boolean(isLocked?.(story.story_id));
          const actionLabel = t(action === 'conversation' ? 'homePath.step.ctaConversation' : 'homePath.step.ctaInsight', lang);
          const categoryLabel = getCategoryLabel?.(story) || story.parent_cat || story.cat || '';
          const onPress = () => locked
            ? onLockedPress?.('home_path_shelf', story.story_id)
            : openStory?.(story, { source: 'home_path_deepen' });
          return (
            <TouchableOpacity
              key={`${story.story_id}-${action}`}
              onPress={onPress}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel={`${actionLabel}: ${story.title}, ${categoryLabel}`}
              style={[styles.deepenRow, { width: cardWidth, backgroundColor: colors.cardBackground, borderColor: colors.border }]}
            >
              <StoryCover story={story} categoryLabel={categoryLabel} width={58} height={66} locked={locked} showTitle={false} />
              <View style={styles.deepenCopy}>
                <Text numberOfLines={1} style={[styles.deepenAction, { color: colors.primaryText }]}>{actionLabel}</Text>
                <Text numberOfLines={2} style={[styles.deepenTitle, { color: colors.text }]}>{story.title}</Text>
                <Text numberOfLines={1} style={[styles.deepenMeta, { color: colors.textSecondary }]}>
                  {categoryLabel} · {durationFor(story, defaultMinutes, getDurationLabel, lang)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textSecondary} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export const HomePathCategoryFilters = ({ categories = [], activeFilter, onSelectFilter }) => {
  const { isDark, layout } = useTheme();
  if (!categories.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.padding.horizontal, gap: 8 }}>
      {categories.map((item) => (
        <CategoryPill
          key={String(item.key)}
          inline
          label={item.label}
          categoryName={item.rawName}
          active={item.key === activeFilter}
          isDark={isDark}
          onPress={() => onSelectFilter(item.key)}
        />
      ))}
    </ScrollView>
  );
};

export const HomePathFeed = ({
  entries = [],
  width,
  loading = false,
  isFetchingMore = false,
  hasStories = false,
  isSearchActive = false,
  getCategoryLabel,
  getDurationLabel,
  defaultMinutes = 9,
  checkIfRead,
  isLocked,
  openStory,
  onLockedPress,
}) => {
  const { colors, layout, lang } = useTheme();
  const storyWidth = Math.min(82, Math.max(68, width * 0.2));

  const renderEntry = (entry) => {
    if (isAdSlot(entry)) return <NativeAdCard key={entry.key} lang={lang} compact style={styles.ad} />;
    const story = entry?.story;
    if (!story) return null;
    const isBonus = entry.kind === 'bonus';
    const isTeaser = entry.kind === 'teaser';
    const isRead = checkIfRead?.(story.story_id) || false;
    const locked = !isBonus && !isRead && (isTeaser || entry.kind === 'locked' || Boolean(isLocked?.(story.story_id)));
    const statusKey = isBonus
      ? 'homeStudioStatusBonus'
      : isTeaser
        ? 'homeStudioStatusPreview'
        : locked
          ? 'homePathStatusLocked'
          : isRead
            ? 'homeStudioStatusRead'
            : 'homeStudioStatusReady';
    const categoryLabel = getCategoryLabel?.(story) || story.parent_cat || story.cat || '';
    const onPress = () => {
      if (isBonus) {
        openStory?.(story, { source: 'home_weekly_bonus', bypassQuota: true });
      } else if (locked) {
        onLockedPress?.(isTeaser ? 'home_feed_teaser' : 'home_feed_locked', story.story_id);
      } else {
        openStory?.(story, { source: 'home_feed_locked' });
      }
    };
    return (
      <TouchableOpacity
        key={entry.key}
        onPress={onPress}
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={`${story.title}, ${categoryLabel}, ${t(statusKey, lang)}`}
        style={[styles.feedRow, { backgroundColor: colors.cardBackground, borderColor: colors.border, marginHorizontal: layout.padding.horizontal }]}
      >
        <StoryCover story={story} categoryLabel={categoryLabel} width={storyWidth} height={84} locked={locked} showTitle={false} />
        <View style={styles.feedCopy}>
          <Text numberOfLines={1} style={[styles.feedStatus, { color: locked ? colors.textSecondary : colors.primaryText }]}>{t(statusKey, lang)}</Text>
          <Text numberOfLines={2} style={[styles.feedTitle, { color: colors.text }]}>{story.title}</Text>
          <Text numberOfLines={1} style={[styles.feedMeta, { color: colors.textSecondary }]}>
            {categoryLabel} · {durationFor(story, defaultMinutes, getDurationLabel, lang)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
      </TouchableOpacity>
    );
  };

  if (loading) return <ActivityIndicator style={styles.spinner} color={colors.primary} />;
  if (!entries.length) {
    if (!hasStories && !isSearchActive) {
      return (
        <View style={[styles.empty, { marginHorizontal: layout.padding.horizontal, backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('noStoriesTitle', lang)}</Text>
          <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>{t('noStoriesBody', lang)}</Text>
        </View>
      );
    }
    if (isSearchActive) {
      return (
        <View style={[styles.empty, { marginHorizontal: layout.padding.horizontal, backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('homePathNoUnreadStories', lang)}</Text>
          <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>{t('homePathNoUnreadStoriesCopy', lang)}</Text>
        </View>
      );
    }
    return null;
  }

  return (
    <View style={styles.feed}>
      {entries.map((entry) => renderEntry(entry))}
      {isFetchingMore ? <ActivityIndicator style={styles.spinner} color={colors.primary} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rankBlock: { flex: 1, minWidth: 0 },
  rankEyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 1.15 },
  rankTitle: { fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 31 },
  rankTrack: { height: 5, overflow: 'hidden', borderRadius: 3, marginTop: 5 },
  rankFill: { height: '100%', borderRadius: 3 },
  nextRank: { fontFamily: 'Inter_500Medium', fontSize: 10, marginTop: 4 },
  headerActions: { alignItems: 'center', justifyContent: 'center', gap: 7 },
  searchButton: { height: 38, borderRadius: 19, borderWidth: 1, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  searchLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  streakPill: { minWidth: 52, height: 31, paddingHorizontal: 9, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  streakText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  stepWrap: { marginHorizontal: 20, marginTop: 18 },
  stepCard: { borderWidth: 1, borderRadius: 23, padding: 17, overflow: 'hidden' },
  stepGlow: { position: 'absolute', top: -70, right: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(233,169,75,0.12)' },
  stepLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 1.15, textTransform: 'uppercase' },
  stepHeadline: { fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 27, marginTop: 6 },
  stepBody: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 5 },
  stepStory: { minHeight: 104, marginTop: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  stepStoryCopy: { flex: 1, minWidth: 0, justifyContent: 'center' },
  stepStoryTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 16, lineHeight: 21 },
  stepCategory: { fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 4 },
  stepDuration: { fontFamily: 'Inter_500Medium', fontSize: 10, marginTop: 3 },
  stepCta: { minHeight: 45, borderRadius: 23, marginTop: 14, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stepCtaText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  loadingStep: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  dailyRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10, paddingHorizontal: 2 },
  dailyText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  dailySegments: { flex: 1, flexDirection: 'row', gap: 4, marginLeft: 3 },
  dailySegment: { flex: 1, height: 5, borderRadius: 3 },
  resume: { minHeight: 78, marginTop: 14, marginHorizontal: 20, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 17, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  resumeIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  resumeCopy: { flex: 1, minWidth: 0 },
  resumeTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  resumeLabel: { flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  resumeDuration: { fontFamily: 'Inter_500Medium', fontSize: 10 },
  resumeStory: { fontFamily: 'Inter_600SemiBold', fontSize: 14, marginTop: 2 },
  resumeTrack: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: 7 },
  resumeFill: { height: '100%', borderRadius: 2 },
  section: { marginTop: 23 },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, lineHeight: 28, marginBottom: 10 },
  shelfCard: { gap: 6 },
  shelfCategory: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  shelfDuration: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  deepenSection: { marginTop: 23 },
  deepenList: { gap: 9 },
  deepenRow: { minHeight: 84, padding: 9, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  deepenCopy: { flex: 1, minWidth: 0 },
  deepenAction: { fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  deepenTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 17, marginTop: 2 },
  deepenMeta: { fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 3 },
  feed: { gap: 8, paddingBottom: 5 },
  feedRow: { minHeight: 96, padding: 9, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 11 },
  feedCopy: { flex: 1, minWidth: 0 },
  feedStatus: { fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 0.35, textTransform: 'uppercase' },
  feedTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 17, marginTop: 2 },
  feedMeta: { fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 3 },
  ad: { marginHorizontal: 20, width: undefined },
  empty: { borderWidth: 1, borderRadius: 16, padding: 16 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 4 },
  spinner: { paddingVertical: 18 },
});
