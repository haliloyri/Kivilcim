import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable, ScrollView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { useIsFocused, useScrollToTop } from '@react-navigation/native';
import { t } from '../locales/i18n';
import { useCareerPath } from '../context/CareerPathContext';
import { useUserData } from '../context/UserDataContext';
import useYolum from '../hooks/useYolum';
import { useStatusBackdrop } from '../components/TabHero';
import LucideIcon from '../components/icons/LucideIcon';
import { Divider, StoryArt, useLibraryTheme } from '../components/library/LibraryParts';
import {
  BigButton, CenterMessage, Eyebrow, QuickLink, YolumHero,
} from '../components/yolum/YolumParts';
import { ACHIEVEMENT_BY_ID } from '../features/achievements/catalog';
import { fullTitleOf, lockedOf, titleOf } from '../features/achievements/copy';
import { Medal, ProgressBar, recentEarned } from '../features/achievements/AchievementParts';
import { routeDone } from './YolumRoutesScreen';
import BadgeShareSheet from '../components/BadgeShareSheet';
import { buildLearningSummary } from '../utils/careerLearning';
import { buildWeeklyShare } from '../utils/careerShare';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';

/** Fixed blocks in the shape of the page while it loads; never a fake zero. */
const Placeholder = () => {
  const { c, lang } = useLibraryTheme();
  const block = (style) => <View style={[{ backgroundColor: c.surface, borderRadius: 8 }, style]} />;
  return (
    <View accessibilityLabel={t('yolumLoading', lang)} accessibilityLiveRegion="polite" style={styles.placeholder}>
      {block({ width: 110, height: 12 })}
      {block({ width: 170, height: 30, marginTop: 12 })}
      {block({ width: '100%', height: 6, marginTop: 16 })}
      <View style={styles.placeholderRow}>
        {block({ width: 76, height: 76, borderRadius: 10 })}
        {block({ flex: 1, height: 18 })}
      </View>
      {block({ width: '100%', height: 54, marginTop: 24, borderRadius: 15 })}
    </View>
  );
};

/** Last three awards, or the first target while nothing is earned. */
const Recent = ({ achievements, onOpen, onAll }) => {
  const { c, lang } = useLibraryTheme();
  const recent = recentEarned(achievements.earned, 3);
  if (!achievements.ready) return null;
  if (!recent.length) {
    const first = ACHIEVEMENT_BY_ID.first_read;
    return (
      <>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${titleOf(first, lang)}, ${lockedOf(first, lang)}`}
          onPress={() => onOpen(first.slot)}
          style={({ pressed }) => [styles.firstGoal, pressed && styles.pressed]}
        >
          <Medal id={first.id} size={64} earned={false} />
          <View style={styles.flex}>
            <Text style={[styles.goalTitle, { color: c.title }]}>{titleOf(first, lang)}</Text>
            <Text style={[styles.goalBody, { color: c.body }]}>{lockedOf(first, lang)}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ach.seeAllLong', lang)}
          onPress={onAll}
          style={({ pressed }) => [styles.allRow, pressed && styles.pressed]}
        >
          <Text style={[styles.allText, { color: c.accent }]}>{t('ach.seeAllLong', lang)}</Text>
          <LucideIcon name="ChevronRight" size={18} color={c.accent} />
        </Pressable>
      </>
    );
  }
  return (
    <>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={[styles.section, { color: c.title }]}>{t('ach.recentTitle', lang)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ach.seeAllLong', lang)}
          onPress={onAll}
          hitSlop={8}
          style={({ pressed }) => [styles.sectionAction, pressed && styles.pressed]}
        >
          <Text style={[styles.allText, { color: c.accent }]}>{t('ach.seeAll', lang)}</Text>
          <LucideIcon name="ChevronRight" size={18} color={c.accent} />
        </Pressable>
      </View>
      <View style={styles.recent}>
        {recent.map(({ def }) => (
          <Pressable
            key={def.id}
            accessibilityRole="button"
            accessibilityLabel={fullTitleOf(def, lang)}
            onPress={() => onOpen(def.slot)}
            style={({ pressed }) => [styles.recentCell, pressed && styles.pressed]}
          >
            <Medal id={def.id} size={64} />
            <Text style={[styles.recentName, { color: c.title }]}>{fullTitleOf(def, lang)}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
};

// Yolum: the chosen route and its next story come first, then recent awards
// and the way into Yolculuğum. Route choice and awards are kept apart.
const ProgressScreen = ({ navigation, route: screen }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const isFocused = useIsFocused();
  const { markPathTabSeen, loading: careerLoading, career } = useCareerPath();
  const { userProfile } = useUserData();
  const [weeklyShare, setWeeklyShare] = useState(null);
  const data = useYolum(navigation);
  const { onScroll, backdrop } = useStatusBackdrop(c);
  const scrollRef = useRef(null);
  useScrollToTop(scrollRef);

  // Opening Yolum clears the tab dot.
  useEffect(() => {
    if (isFocused) markPathTabSeen();
  }, [isFocused, markPathTabSeen]);

  // Opened from the weekly recap notification: show this week's card once the
  // records are here. A week without a story has no card, only the page.
  const weeklyRecapRequest = screen?.params?.openWeeklyRecap;
  const recapReady = Boolean(weeklyRecapRequest) && !data.loading && !careerLoading;
  useEffect(() => {
    if (!recapReady) return;
    navigation.setParams({ openWeeklyRecap: undefined });
    const learning = buildLearningSummary({ events: data.careerEvents, stories: data.stories });
    const hasRecap = learning.week.stories > 0;
    trackEvent(ANALYTICS_EVENTS.WEEKLY_RECAP_NOTIFICATION_OPENED, { stories: learning.week.stories, hasRecap });
    if (hasRecap) setWeeklyShare(buildWeeklyShare({ learning, name: userProfile?.displayName, lang }));
  }, [recapReady, navigation, data.careerEvents, data.stories, userProfile?.displayName, lang]);

  const { route, stats, achievements } = data;
  const openPicker = () => navigation.navigate('YolumRoutes');
  const openRoute = () => navigation.navigate('YolumRoute', { routeId: route?.id });
  const openAwards = () => navigation.navigate('YolumAwards');
  const openBadge = (slot) => navigation.navigate('YolumBadge', { slot });
  const openJourney = () => navigation.navigate('YolumJourney');

  const journeyLink = (
    <>
      <Divider style={styles.sectionDivider} />
      <QuickLink
        icon="Route"
        plain
        title={t('ach.journeyTitle', lang)}
        subtitle={career?.displayedTitle ? t('career.share.currentTitle', lang, { title: t(career.displayedTitle, lang) }) : null}
        onPress={openJourney}
      />
    </>
  );
  const recent = <Recent achievements={achievements} onOpen={openBadge} onAll={openAwards} />;

  let body;
  if (data.loading) {
    body = <Placeholder />;
  } else if (data.error) {
    body = (
      <CenterMessage
        icon="RotateCw"
        title={t('yolumErrorTitle', lang)}
        body={t('yolumErrorBody', lang)}
        actionLabel={t('yolumRetry', lang)}
        onAction={data.retry}
      />
    );
  } else if (!route) {
    body = (
      <>
        <Eyebrow>{t('yolum.firstEyebrow', lang)}</Eyebrow>
        <Text accessibilityRole="header" style={[styles.firstTitle, { color: c.title }]}>{t('yolum.firstTitle', lang)}</Text>
        <Text style={[styles.firstBody, { color: c.body }]}>{t('yolum.firstBody', lang)}</Text>
        <View style={styles.cta}><BigButton label={t('yolum.firstCta', lang)} onPress={openPicker} /></View>
        <Divider style={styles.sectionDivider} />
        <View style={styles.recentWrap}>{recent}</View>
        {stats.stories > 0 ? journeyLink : null}
      </>
    );
  } else if (route.empty) {
    body = (
      <>
        <CenterMessage icon="Route" title={t('yolum.unavailable', lang)} actionLabel={t('yolum.otherRoutes', lang)} onAction={openPicker} />
        <Divider style={styles.sectionDivider} />
        <View style={styles.recentWrap}>{recent}</View>
        {journeyLink}
      </>
    );
  } else {
    const done = routeDone(route);
    const total = route.steps.length;
    const next = route.nextIndex >= 0 ? route.steps[route.nextIndex].story : null;
    const name = t(`yolumRoute_${route.id}`, lang);
    const progressText = route.complete
      ? t('yolum.routeProgressDone', lang, { total })
      : done === 0 ? t('yolum.routeProgressNone', lang, { total }) : t('yolum.routeProgress', lang, { done, total });
    body = (
      <>
        <Eyebrow>{t('yolum.selectedRoute', lang)}</Eyebrow>
        <View style={styles.routeHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name}, ${progressText}`}
            onPress={openRoute}
            style={({ pressed }) => [styles.routeNameWrap, pressed && styles.pressed]}
          >
            <Text accessibilityRole="header" style={[styles.routeName, { color: c.title }]}>{name}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('yolum.changeRoute', lang)}
            onPress={openPicker}
            hitSlop={6}
            style={({ pressed }) => [styles.change, pressed && styles.pressed]}
          >
            <Text style={[styles.changeText, { color: c.accent }]}>{t('yolum.changeRoute', lang)}</Text>
            <LucideIcon name="ChevronRight" size={18} color={c.accent} />
          </Pressable>
        </View>
        <ProgressBar ratio={total ? done / total : 0} style={styles.bar} />
        <Text style={[styles.progressText, { color: c.body }]}>{progressText}</Text>

        {next ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('yolum.nextStory', lang)}, ${next.title}`}
              onPress={() => data.openStory(next, 'path')}
              style={({ pressed }) => [styles.next, pressed && styles.pressed]}
            >
              <StoryArt story={next} width={76} height={76} radius={10} />
              <View style={styles.flex}>
                <Eyebrow>{t('yolum.nextStory', lang)}</Eyebrow>
                <Text style={[styles.nextTitle, { color: c.title }]}>{next.title}</Text>
              </View>
            </Pressable>
            <View style={styles.cta}><BigButton label={t('yolum.continue', lang)} onPress={() => data.openStory(next, 'path')} /></View>
          </>
        ) : (
          <View style={styles.cta}><BigButton label={t('yolum.newRoute', lang)} onPress={openPicker} /></View>
        )}

        <View style={styles.recentWrap}>{recent}</View>
        {journeyLink}
      </>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <ScrollView ref={scrollRef} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={styles.content}>
        <YolumHero stats={data.loading || data.error ? null : stats} />
        <View style={{ paddingHorizontal: gutter, paddingTop: 16 }}>{body}</View>
      </ScrollView>
      {backdrop}
      <BadgeShareSheet visible={Boolean(weeklyShare)} achievement={weeklyShare} name={userProfile?.displayName} onClose={() => setWeeklyShare(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  content: { paddingBottom: 32 },
  routeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12, marginTop: 4 },
  routeNameWrap: { flexShrink: 1, minHeight: 44, justifyContent: 'center' },
  routeName: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 38 },
  change: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  changeText: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 19 },
  bar: { marginTop: 10 },
  progressText: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginTop: 10 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24, minHeight: 76 },
  nextTitle: { fontFamily: 'Lora_700Bold', fontSize: 19, lineHeight: 25, marginTop: 4 },
  cta: { marginTop: 24 },
  firstTitle: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 38, marginTop: 12 },
  firstBody: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, marginTop: 12 },
  sectionDivider: { marginTop: 28 },
  recentWrap: { marginTop: 28 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  section: { fontFamily: 'Lora_700Bold', fontSize: 22, lineHeight: 28 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  allText: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 19 },
  recent: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 },
  recentCell: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 4, minHeight: 48 },
  recentName: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  firstGoal: { flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 64 },
  goalTitle: { fontFamily: 'Lora_700Bold', fontSize: 19, lineHeight: 25 },
  goalBody: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 2 },
  allRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, marginTop: 16, alignSelf: 'flex-start' },
  placeholder: { paddingTop: 4 },
  placeholderRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24 },
});

export default ProgressScreen;
