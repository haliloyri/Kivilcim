import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Modal, Pressable, Text, View, StyleSheet, findNodeHandle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { CAREER_NODES } from '../../constants/careerPath';
import { useCareerPath } from '../../context/CareerPathContext';
import { useTheme } from '../../context/ThemeContext';
import { useLibraryTheme } from '../library/LibraryParts';
import { useUserData } from '../../context/UserDataContext';
import { appNavigationRef } from '../../navigation/AppNavigator';
import { t } from '../../locales/i18n';
import { ANALYTICS_EVENTS, trackEvent } from '../../utils/analytics';
import BadgeShareSheet from '../BadgeShareSheet';
import { useStories } from '../../context/StoriesContext';
import { buildLearningSummary } from '../../utils/careerLearning';
import { buildRankShare } from '../../utils/careerShare';
import useReducedMotion from '../../hooks/useReducedMotion';
import { getCareerVisual } from '../../constants/careerVisuals';
import { CelebrationChip } from '../cards/CelebrationCard';
import { SCRIM, CelebrationFrame, celebrationStyles as frame } from '../../features/achievements/CelebrationFrame';
import { sceneFor } from '../../features/achievements/visuals';
import { toUpperFor } from '../../utils/locale';

const nodeIndex = new Map(CAREER_NODES.map((node, index) => [node.id, index]));

// Same window as the awards: each path has its scene, and Albi lifts the
// emblem higher at each step of a path.
const SCENE_BY_PATH = { common: 'reading', exploration: 'discovery', depth: 'philosophy', transfer: 'conversation' };
const POSE_BY_ORDER = { 1: 'hold', 2: 'raise', 3: 'jump' };

const CareerPromotionModal = () => {
  const { colors, lang } = useTheme();
  const { c: d } = useLibraryTheme();
  const { career, careerEvents, unseenPromotions, markPromotionsSeen, requestPathSwitch, milestoneVisible } = useCareerPath();
  const { stories } = useStories();
  const { isLoadingUserData, activeBadgeModal, setBadgePresentationBlocked, badgePresentationBlockers, userProfile } = useUserData();
  const [shareAchievement, setShareAchievement] = useState(null);
  const reduceMotion = useReducedMotion();
  const promotions = useMemo(() => [...(unseenPromotions || [])].sort((a, b) => (nodeIndex.get(a.nodeId) || 0) - (nodeIndex.get(b.nodeId) || 0)), [unseenPromotions]);
  const promotion = promotions[promotions.length - 1] || null;
  const node = promotion ? CAREER_NODES.find((item) => item.id === promotion.nodeId) : null;
  const isCapstone = Boolean(node?.pathId && node.pathId !== 'common' && node.order === 3 && node.pathId === career?.activePath);
  // The reader holds a new title back until its closing card is finished.
  const visible = Boolean(node) && !isLoadingUserData && !activeBadgeModal && !milestoneVisible && !badgePresentationBlockers?.story_ending;
  const titleRef = useRef(null);
  // Over the reader the main button returns to the finished story.
  const overStory = appNavigationRef.current?.getCurrentRoute?.()?.name === 'StoryDetail';
  const primaryKey = isCapstone ? 'career.capstone.stay' : overStory ? 'career.promotion.backToStory' : 'career.promotion.continue';

  useEffect(() => {
    setBadgePresentationBlocked('career_promotion', visible || !!shareAchievement);
    return () => setBadgePresentationBlocked('career_promotion', false);
  }, [visible, setBadgePresentationBlocked, shareAchievement]);

  useEffect(() => {
    if (!visible) return;
    const handle = findNodeHandle(titleRef.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
    if (!reduceMotion) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    trackEvent(ANALYTICS_EVENTS.CAREER_PROMOTION_SHOWN, {
      nodeId: node?.id,
      additionalPromotionCount: Math.max(0, promotions.length - 1),
    });
  }, [visible, node?.id, reduceMotion]);

  const dismiss = async () => {
    trackEvent(ANALYTICS_EVENTS.CAREER_PROMOTION_DISMISSED, { careerVersion: 1, pathId: node?.pathId, nodeId: node?.id, source: 'dismiss' });
    await markPromotionsSeen(promotions.map((item) => item.nodeId));
    trackEvent(ANALYTICS_EVENTS.CAREER_PROMOTION_SEEN, { careerVersion: 1, pathId: node?.pathId, nodeId: node?.id });
  };

  const focusAnotherPath = async () => {
    await dismiss();
    requestPathSwitch();
    appNavigationRef.current?.navigate('MainTabs', { screen: 'ProgressTab' });
  };

  const openShare = async () => {
    if (!node) return;
    const achievement = buildRankShare({
      titleKey: node.titleKey,
      pathId: node.pathId,
      visualKey: node.visualKey,
      learning: buildLearningSummary({ events: careerEvents, stories }),
      name: userProfile?.displayName,
      lang,
      earnedAt: promotion?.earnedAt,
    });
    // The title window stays open behind the share sheet, so a cancelled share returns to it.
    trackEvent(ANALYTICS_EVENTS.CAREER_PROMOTION_SHARED, { careerVersion: 1, pathId: node.pathId, nodeId: node.id });
    trackEvent(ANALYTICS_EVENTS.CAREER_TITLE_SHARE_OPENED, { careerVersion: 1, pathId: node.pathId, nodeId: node.id, source: 'promotion', hasStats: Boolean(achievement.stats) });
    setShareAchievement(achievement);
  };

  if (!node && !shareAchievement) return null;
  return (
    <>
      {node ? <Modal visible={visible && !shareAchievement} transparent animationType="fade" statusBarTranslucent onRequestClose={dismiss} accessibilityViewIsModal>
        <View style={[frame.scrim, { backgroundColor: SCRIM }]}>
          <CelebrationFrame
            frameKey={node.id}
            scene={sceneFor(SCENE_BY_PATH[node.pathId] || 'reading')}
            pose={POSE_BY_ORDER[node.order] || 'hold'}
            renderMedal={(size) => <Image accessible={false} source={getCareerVisual(node.visualKey).image} resizeMode="cover" style={{ width: size, height: size, borderRadius: size / 2 }} />}
            onClose={dismiss}
            closeLabel={t('career.close', lang)}
            footer={(
              <>
                <Pressable accessibilityRole="button" onPress={dismiss} style={({ pressed }) => [frame.primary, { backgroundColor: d.primary }, pressed && frame.pressed]}>
                  <Text style={[frame.primaryText, { color: d.onPrimary }]}>{t(primaryKey, lang)}</Text>
                </Pressable>
                {isCapstone ? (
                  <Pressable accessibilityRole="button" onPress={focusAnotherPath} style={({ pressed }) => [frame.secondary, pressed && frame.pressed]}>
                    <Text style={[frame.secondaryText, { color: d.accent }]}>{t('career.capstone.focusAnother', lang)}</Text>
                  </Pressable>
                ) : null}
                <Pressable accessibilityRole="button" onPress={openShare} style={({ pressed }) => [frame.secondary, styles.share, pressed && frame.pressed]}>
                  <Ionicons name="share-social-outline" size={18} color={d.accent} />
                  <Text style={[frame.secondaryText, { color: d.accent }]}>{t('career.share.title', lang)}</Text>
                </Pressable>
              </>
            )}
          >
            <Text style={[frame.kicker, { color: d.accent }]}>{toUpperFor(t(isCapstone ? 'career.capstone.title' : 'career.promotion.kicker', lang), lang)}</Text>
            <Text ref={titleRef} accessibilityRole="header" style={[frame.title, { color: d.title }]}>{t(node.titleKey, lang)}</Text>
            {node.pathId && node.pathId !== 'common' ? <Text style={[styles.path, { color: d.accent }]}>{t(`careerPath.${node.pathId}.title`, lang)}</Text> : null}
            <Text style={[frame.body, { color: d.body }]}>
              {isCapstone ? t('career.capstone.body', lang) : `${t(node.reasonKey || node.identityKey, lang)}\n${t('career.promotion.where', lang)}`}
            </Text>
            {isCapstone ? <CelebrationChip tone="reward" icon="ribbon-outline" label={t('career.capstone.profileBadge', lang, { title: t(node.titleKey, lang) })} /> : null}
            {isCapstone ? (
              <View style={[styles.pathNote, { borderColor: colors.mutedText }]}>
                <Text selectable style={[styles.pathNoteText, { color: colors.textSecondary }]}>{t('career.capstone.periodSummary', lang, { path: t(`careerPath.${node.pathId}.title`, lang) })}</Text>
              </View>
            ) : null}
            {promotions.length > 1 ? (
              <View style={styles.more}>
                <Ionicons name="add" size={16} color={d.accent} />
                <Text selectable style={[styles.moreText, { color: d.muted }]}>{`${promotions.length - 1} ${t('career.promotion.more', lang)}`}</Text>
              </View>
            ) : null}
          </CelebrationFrame>
        </View>
      </Modal> : null}
      <BadgeShareSheet visible={!!shareAchievement} achievement={shareAchievement} name={userProfile?.displayName} onClose={() => setShareAchievement(null)} />
    </>
  );
};

const styles = StyleSheet.create({
  share: { flexDirection: 'row', gap: 10 },
  path: { marginTop: 2, fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  pathNote: { alignSelf: 'stretch', marginTop: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed' },
  pathNoteText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, textAlign: 'left' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
  moreText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});

export default CareerPromotionModal;
