import React from 'react';
import {
  ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import NativeAdCard from '../cards/NativeAdCard';
import StoryCover from './StoryCover';
import { Rays, Sun } from '../AnimatedLogo';
import { isAdSlot } from '../../utils/adSlots';
import { getCategoryImage } from '../../utils/categoryImages';
import { getStoryImage } from '../../utils/storyImages';
import { toUpperFor } from '../../utils/locale';
import { HOME_PALETTE } from '../../theme/theme';

const HERO_MIN_HEIGHT = 190;

const durationFor = (story, defaultMinutes, getDurationLabel, lang) => getDurationLabel
  ? getDurationLabel(story)
  : `${Number(story?.min || story?.possible_read_minutes) || defaultMinutes} ${t('minLabel', lang)}`;

export const HomePathHeader = ({ homePath, nextRankTitle = '', streak = 0, navigation, onOpenPath, isSmallPhone = false }) => {
  const { layout, lang, isDark } = useTheme();
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];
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
        <Text style={[styles.rankEyebrow, { color: c.textSecondary }]}>{t('homeRankLabel', lang)}</Text>
        <View style={styles.rankTitleRow}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.rankTitle, { color: c.text, fontSize: isSmallPhone ? 22 : 26 }]}>
            {t(titleKey, lang)}
          </Text>
          <Ionicons name="star" size={17} color={c.amber} />
        </View>
        <View style={[styles.rankTrack, { backgroundColor: c.amberTrack }]}>
          <View style={[styles.rankFill, { width: `${progress * 100}%`, backgroundColor: c.amber }]} />
        </View>
        {nextRankText ? <Text numberOfLines={1} style={[styles.nextRank, { color: c.textSecondary }]}>{nextRankText}</Text> : null}
      </TouchableOpacity>
      <View style={styles.headerActions}>
        <TouchableOpacity
          onPress={() => navigation.navigate('Search')}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel={t('searchInputAccessibility', lang)}
          style={[styles.searchButton, { borderColor: c.border, backgroundColor: c.card }]}
        >
          <Ionicons name="search-outline" size={20} color={c.brand} />
        </TouchableOpacity>
        {streak > 0 ? (
          <View
            accessible
            accessibilityLabel={t('home_daily_strip_streak', lang, { count: streak })}
            style={[styles.streakPill, { borderColor: c.border, backgroundColor: c.card }]}
          >
            <View style={[styles.streakDot, { backgroundColor: c.amber }]} />
            <Text style={[styles.streakText, { color: c.text }]}>{streak}</Text>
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
      if (step.missingRequirement === 'continue') return t('homePath.step.label', lang);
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

// The logo's sun, kept faint: the story details are written over it.
const LogoSunWatermark = ({ areaLeft, areaWidth }) => {
  const size = Math.min(areaWidth * 1.9, 420);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.sunMark, { width: size, height: size, left: areaLeft + (areaWidth - size) / 2, marginTop: -size / 2 }]}
    >
      <View style={StyleSheet.absoluteFill}><Rays /></View>
      <View style={StyleSheet.absoluteFill}><Sun /></View>
    </View>
  );
};

export const HomePathStepCard = ({ homePath, nextRankTitle, loading = false, onStepPress, width }) => {
  const { layout, lang, isDark } = useTheme();
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];
  const step = homePath?.step || { kind: 'open_path', route: 'ProgressTab' };
  const headline = stepMessage(step, nextRankTitle, lang);
  const buttonLabel = stepCta(step, lang);
  const story = step.story;
  const title = story ? story.title : headline;
  const summary = story ? null : stepBody(step, lang);
  const bookInfo = [story?.source_book, story?.author].filter(Boolean).join(' · ');
  const artwork = story
    ? getStoryImage(story.story_id, 1, story.parent_cat_raw || story.parent_cat || story.cat, story.book_no) || getCategoryImage(story.parent_cat_raw || story.parent_cat || story.cat, isDark).source
    : null;
  const cardWidth = width - layout.padding.horizontal * 2;
  const artWidth = artwork ? cardWidth / 2 : 0;

  return (
    <TouchableOpacity
      onPress={onStepPress}
      disabled={loading}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={story ? `${buttonLabel}: ${story.title}` : buttonLabel}
      style={[styles.stepCard, { marginHorizontal: layout.padding.horizontal, backgroundColor: c.card, borderColor: c.border }]}
    >
      {loading ? (
        <View style={styles.loadingStep}>
          <ActivityIndicator color={c.brand} />
        </View>
      ) : (
        <>
          <LogoSunWatermark areaLeft={artWidth} areaWidth={cardWidth - artWidth} />
          {artwork ? (
            <View style={styles.stepArtArea}>
              <Image testID="hero-story-art" accessible={false} source={artwork} resizeMode="cover" style={styles.stepArt} />
            </View>
          ) : null}
          <View style={styles.stepCopy}>
            {story ? null : (
              <View style={styles.stepLabelRow}>
                <View style={[styles.stepDot, { backgroundColor: c.amber }]} />
                <Text style={[styles.stepLabel, { color: c.text }]}>{toUpperFor(t('homePath.step.label', lang), lang)}</Text>
              </View>
            )}
            <Text accessibilityRole="header" numberOfLines={3} style={[styles.stepTitle, { color: c.text }]}>{title}</Text>
            {bookInfo ? <Text numberOfLines={2} style={[styles.stepBook, { color: c.amberText }]}>{bookInfo}</Text> : null}
            {summary ? <Text numberOfLines={2} style={[styles.stepSummary, { color: c.textSecondary }]}>{summary}</Text> : null}
            <View style={[styles.stepCta, { backgroundColor: c.amber }]}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.stepCtaText, { color: c.onAmber }]}>{buttonLabel}</Text>
              <Ionicons name="arrow-forward" size={16} color={c.onAmber} />
            </View>
          </View>
        </>
      )}
    </TouchableOpacity>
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
  const { layout, lang, isDark } = useTheme();
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];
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
            : null;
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
        accessibilityLabel={`${story.title}, ${categoryLabel}${statusKey ? `, ${t(statusKey, lang)}` : ''}`}
        style={[styles.feedRow, { backgroundColor: c.card, borderColor: c.border, marginHorizontal: layout.padding.horizontal }]}
      >
        <StoryCover story={story} width={storyWidth} height={84} radius={12} />
        <View style={styles.feedCopy}>
          {statusKey ? (
            <View style={styles.feedStatusRow}>
              {locked ? <Ionicons name="lock-closed" size={11} color={c.textSecondary} /> : null}
              <Text numberOfLines={1} style={[styles.feedStatus, { color: locked ? c.textSecondary : c.brand }]}>{t(statusKey, lang)}</Text>
            </View>
          ) : null}
          <Text numberOfLines={2} style={[styles.feedTitle, { color: c.text }]}>{story.title}</Text>
          {story.source_book ? <Text numberOfLines={1} style={[styles.feedBook, { color: c.textSecondary }]}>{story.source_book}</Text> : null}
          <Text numberOfLines={1} style={[styles.feedMeta, { color: c.textSecondary }]}>
            {categoryLabel} · {durationFor(story, defaultMinutes, getDurationLabel, lang)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
      </TouchableOpacity>
    );
  };

  if (loading) return <ActivityIndicator style={styles.spinner} color={c.brand} />;
  if (!entries.length) {
    if (!hasStories && !isSearchActive) {
      return (
        <View style={[styles.empty, { marginHorizontal: layout.padding.horizontal, backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.emptyTitle, { color: c.text }]}>{t('noStoriesTitle', lang)}</Text>
          <Text style={[styles.emptyBody, { color: c.textSecondary }]}>{t('noStoriesBody', lang)}</Text>
        </View>
      );
    }
    return (
      <View style={[styles.empty, { marginHorizontal: layout.padding.horizontal, backgroundColor: c.card, borderColor: c.border }]}>
        <Text style={[styles.emptyTitle, { color: c.text }]}>{t('homePathNoUnreadStories', lang)}</Text>
        <Text style={[styles.emptyBody, { color: c.textSecondary }]}>{t('homePathNoUnreadStoriesCopy', lang)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.feed}>
      {entries.map((entry) => renderEntry(entry))}
      {isFetchingMore ? <ActivityIndicator style={styles.spinner} color={c.brand} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  rankBlock: { flex: 1, minWidth: 0, maxWidth: 220 },
  rankEyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  rankTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rankTitle: { flexShrink: 1, fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 34 },
  rankTrack: { height: 5, overflow: 'hidden', borderRadius: 3, marginTop: 4 },
  rankFill: { height: '100%', borderRadius: 3 },
  nextRank: { fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 5 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  streakPill: { minWidth: 44, height: 44, paddingHorizontal: 13, borderRadius: 22, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  streakDot: { width: 9, height: 9, borderRadius: 5 },
  streakText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  stepCard: { minHeight: HERO_MIN_HEIGHT, marginTop: 14, borderWidth: 1, borderRadius: 20, overflow: 'hidden', flexDirection: 'row' },
  stepArtArea: { width: '50%' },
  stepArt: { position: 'absolute', width: '100%', height: '100%' },
  sunMark: { position: 'absolute', top: '62%', opacity: 0.12 },
  stepCopy: { flex: 1, minWidth: 0, paddingLeft: 14, paddingRight: 14, paddingVertical: 14, justifyContent: 'center' },
  stepLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stepDot: { width: 6, height: 6, borderRadius: 3 },
  stepLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 0.4 },
  stepTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, lineHeight: 23, marginTop: 5 },
  stepBook: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 15, marginTop: 4 },
  stepSummary: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15, marginTop: 7 },
  stepCta: { minHeight: 38, borderRadius: 19, marginTop: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  stepCtaText: { flexShrink: 1, fontFamily: 'Inter_700Bold', fontSize: 14 },
  loadingStep: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  feed: { gap: 8, paddingBottom: 5 },
  feedRow: { minHeight: 96, padding: 9, borderWidth: 1, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 11 },
  feedCopy: { flex: 1, minWidth: 0 },
  feedStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  feedStatus: { flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 0.35, textTransform: 'uppercase' },
  feedTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 17, marginTop: 2 },
  feedBook: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 15, marginTop: 2 },
  feedMeta: { fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 3 },
  ad: { marginHorizontal: 20, width: undefined },
  empty: { borderWidth: 1, borderRadius: 16, padding: 16 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 4 },
  spinner: { paddingVertical: 18 },
});
