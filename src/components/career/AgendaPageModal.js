import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useCareerPath } from '../../context/CareerPathContext';
import { useStories } from '../../context/StoriesContext';
import { useTheme } from '../../context/ThemeContext';
import { useUserData } from '../../context/UserDataContext';
import useAgendaPaths from '../../hooks/useAgendaPaths';
import useReducedMotion from '../../hooks/useReducedMotion';
import { t } from '../../locales/i18n';
import { detectNewAgendaPages } from '../../utils/agendaPath';
import { buildAgendaPageShare } from '../../utils/careerShare';
import { toLocalDay } from '../../utils/localDate';
import { extractShareParts } from '../../utils/storyMarkup';
import BadgeShareSheet from '../BadgeShareSheet';
import { CelebrationButton, CelebrationChip, CelebrationQuote, celebrationBackdrop } from '../CelebrationCard';

const BLOCKER_KEY = 'agenda_page';

/**
 * Watches the completed agenda paths and returns the page earned in this
 * session. Pages already complete when the data first settles form the
 * baseline and never open. Detection is in memory only, by design.
 */
export const useEarnedAgendaPage = () => {
  const { pages } = useAgendaPaths();
  const { loading, refreshing } = useCareerPath();
  const { isLoadingUserData } = useUserData();
  const { storiesLoading } = useStories();
  const ready = !loading && !refreshing && !isLoadingUserData && !storiesLoading;
  const completedIds = useRef(null);
  const [page, setPage] = useState(null);

  useEffect(() => {
    if (completedIds.current === null) {
      if (ready) completedIds.current = new Set(pages.map((item) => item.id));
      return;
    }
    const [earned] = detectNewAgendaPages(completedIds.current, pages, toLocalDay(new Date()));
    completedIds.current = new Set(pages.map((item) => item.id));
    if (earned) setPage((previous) => previous || earned);
  }, [ready, pages]);

  return [page, () => setPage(null)];
};

// Same text as a "Cebimdekiler" card: the pocket takeaway, else the lesson.
const takeawayText = (story) => {
  let parts = null;
  try {
    parts = story?.body ? extractShareParts(story.body) : null;
  } catch (e) {
    parts = null;
  }
  return String(parts?.pocket || parts?.lesson || story?.lesson || '').trim();
};

/** The most recently saved takeaway among the path's stories, or null. */
const pickTakeaway = (path, careerTakeaways) => {
  const saved = (path?.stories || [])
    .map(({ story }) => ({ story, meta: careerTakeaways?.[String(story?.story_id)] }))
    .filter((entry) => entry.meta)
    .sort((a, b) => String(b.meta.savedAt || '').localeCompare(String(a.meta.savedAt || '')));
  for (const entry of saved) {
    const text = takeawayText(entry.story);
    if (text) return { text, storyTitle: entry.story.title };
  }
  return null;
};

const AgendaPageModal = () => {
  const { colors, isDark, lang } = useTheme();
  const { unseenPromotions, milestoneVisible } = useCareerPath();
  const { isLoadingUserData, activeBadgeModal, setBadgePresentationBlocked, badgePresentationBlockers, userProfile, careerTakeaways } = useUserData();
  const [page, clearPage] = useEarnedAgendaPage();
  const [shareAchievement, setShareAchievement] = useState(null);
  const reduceMotion = useReducedMotion();
  const takeaway = useMemo(() => pickTakeaway(page, careerTakeaways), [page, careerTakeaways]);

  // Held while a title promotion or another celebration surface is up, so
  // two modals never stack; shown once they are gone.
  const otherSurfaceOpen = Object.keys(badgePresentationBlockers || {}).some((key) => key !== BLOCKER_KEY);
  const visible = Boolean(page) && !isLoadingUserData && !activeBadgeModal && !milestoneVisible
    && !(unseenPromotions?.length > 0) && !otherSurfaceOpen;

  useEffect(() => {
    setBadgePresentationBlocked(BLOCKER_KEY, visible || !!shareAchievement);
    return () => setBadgePresentationBlocked(BLOCKER_KEY, false);
  }, [visible, setBadgePresentationBlocked, shareAchievement]);

  useEffect(() => {
    if (!visible) return;
    if (!reduceMotion) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [visible, page?.id, reduceMotion]);

  const openShare = () => {
    if (!page) return;
    const achievement = buildAgendaPageShare({ path: page, lang });
    clearPage();
    setShareAchievement(achievement);
  };

  if (!page && !shareAchievement) return null;
  return (
    <>
      {page ? <Modal visible={visible} transparent animationType="fade" onRequestClose={clearPage} accessibilityViewIsModal>
        <View style={celebrationBackdrop(isDark)}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={[styles.card, { backgroundColor: colors.modalSurface, borderColor: colors.border }]}>
              <Text accessibilityRole="header" style={[styles.kicker, { color: colors.dawnText }]}>{t('agenda.page.title', lang)}</Text>
              <Text style={[styles.title, { color: colors.text }]}>{page.title}</Text>
              {page.idea ? <Text style={[styles.idea, { color: colors.textSecondary }]}>{page.idea}</Text> : null}
              {takeaway ? <CelebrationQuote quote={takeaway.text} author={takeaway.storyTitle} /> : null}
              {page.inWindow ? <CelebrationChip tone="reward" icon="calendar-outline" label={t('agenda.inWindow', lang)} /> : null}
              <View style={styles.actions}>
                <CelebrationButton variant="primary" icon="share-social-outline" label={t('agenda.page.share', lang)} onPress={openShare} />
                <CelebrationButton variant="text" label={t('career.close', lang)} onPress={clearPage} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal> : null}
      <BadgeShareSheet visible={!!shareAchievement} achievement={shareAchievement} name={userProfile?.displayName} onClose={() => setShareAchievement(null)} />
    </>
  );
};

const styles = StyleSheet.create({
  scroll: { alignSelf: 'stretch', flexGrow: 0 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  card: { width: '100%', maxWidth: 380, borderRadius: 28, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 22, alignItems: 'center' },
  kicker: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  title: { alignSelf: 'stretch', fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, lineHeight: 34, textAlign: 'center', marginTop: 8 },
  idea: { alignSelf: 'stretch', fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10 },
  actions: { alignSelf: 'stretch', gap: 10, marginTop: 20 },
});

export default AgendaPageModal;
