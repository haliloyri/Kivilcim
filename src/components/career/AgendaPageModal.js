import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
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
import { getTakeawayText } from '../../utils/storyMarkup';
import BadgeShareSheet from '../BadgeShareSheet';
import { sceneFor } from '../../features/achievements/visuals';
import {
  CelebrationButton, CelebrationCard, CelebrationChip, CelebrationIconEmblem, CelebrationQuote, celebrationBackdrop,
} from '../cards/CelebrationCard';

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
    // Grow only: a page that drops out for a moment (local events before the
    // remote merge, a language switch) must not count as new when it returns.
    completedIds.current = new Set([...completedIds.current, ...pages.map((item) => item.id)]);
    if (earned) setPage((previous) => previous || earned);
  }, [ready, pages]);

  return [page, () => setPage(null)];
};

/** The most recently saved takeaway among the path's stories, or null. */
const pickTakeaway = (path, careerTakeaways) => {
  const saved = (path?.stories || [])
    .map(({ story }) => ({ story, meta: careerTakeaways?.[String(story?.story_id)] }))
    .filter((entry) => entry.meta)
    .sort((a, b) => String(b.meta.savedAt || '').localeCompare(String(a.meta.savedAt || '')));
  for (const entry of saved) {
    const text = getTakeawayText(entry.story);
    if (text) return { text, storyTitle: entry.story.title };
  }
  return null;
};

const AgendaPageModal = () => {
  const { lang } = useTheme();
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
        <View style={celebrationBackdrop()}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <CelebrationCard
              onClose={clearPage}
              scene={sceneFor('route')}
              emblem={<CelebrationIconEmblem icon="journal-outline" />}
              kicker={t('agenda.page.title', lang)}
              title={page.title}
              description={page.idea}
              actions={(
                <>
                  <CelebrationButton variant="primary" icon="share-social-outline" label={t('agenda.page.share', lang)} onPress={openShare} />
                  <CelebrationButton variant="text" label={t('career.close', lang)} onPress={clearPage} />
                </>
              )}
            >
              {takeaway ? <CelebrationQuote quote={takeaway.text} author={takeaway.storyTitle} /> : null}
              {page.inWindow ? <CelebrationChip tone="reward" icon="calendar-outline" label={t('agenda.inWindow', lang)} /> : null}
            </CelebrationCard>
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
});

export default AgendaPageModal;
