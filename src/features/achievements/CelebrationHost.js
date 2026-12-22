import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, AppState, Image, Modal, Pressable, Text, View, findNodeHandle,
} from 'react-native';
import { t } from '../../locales/i18n';
import LucideIcon from '../../components/icons/LucideIcon';
import { useLibraryTheme } from '../../components/library/LibraryParts';
import { ACHIEVEMENT_BY_ID } from './catalog';
import { earnedOf, kickerOf, titleOf } from './copy';
import { medalFor, sceneFor } from './visuals';
import { useAchievements } from './AchievementsContext';
import {
  CelebrationFrame, SCRIM, celebrationStyles as styles, hidden,
} from './CelebrationFrame';

// The one celebration window (prompts/02-Modal-UX.md). It opens when an award
// is stored with a pending celebration and nothing else is on screen: not
// during reading, a question, the microphone, a share sheet or another modal.

const MedalImage = ({ id, size, style }) => {
  const source = medalFor(id);
  const { c } = useLibraryTheme();
  if (!source) {
    return (
      <View {...hidden} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }, style]}>
        <LucideIcon name="Award" size={size * 0.5} color={c.onPrimary} />
      </View>
    );
  }
  return <Image {...hidden} source={source} resizeMode="contain" style={[{ width: size, height: size }, style]} />;
};

export const CelebrationCard = ({ pending, onContinue, onSeeAll }) => {
  const { c, lang } = useLibraryTheme();
  const titleRef = useRef(null);
  const def = ACHIEVEMENT_BY_ID[pending.primary];
  const extra = (pending.more || []).filter((id) => ACHIEVEMENT_BY_ID[id]);
  const title = titleOf(def, lang);
  const description = earnedOf(def, lang);
  const moreLabel = extra.length === 1 ? t('ach.moreOne', lang) : t('ach.more', lang, { count: extra.length });

  useEffect(() => {
    // Read once: title, what was done and how many more.
    AccessibilityInfo.announceForAccessibility([title, description, extra.length ? moreLabel : null].filter(Boolean).join('. '));
    const node = findNodeHandle(titleRef.current);
    if (node) setTimeout(() => AccessibilityInfo.setAccessibilityFocus(node), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending.txId]);

  return (
    <CelebrationFrame
      frameKey={pending.txId}
      scene={sceneFor(def.scene)}
      pose={def.pose}
      renderMedal={(size) => <MedalImage id={def.id} size={size} />}
      onClose={onContinue}
      closeLabel={t('ach.close', lang)}
      footer={(
        <>
          <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ach.continue', lang)}
          onPress={onContinue}
          style={({ pressed }) => [styles.primary, { backgroundColor: c.primary }, pressed && styles.pressed]}
        >
          <Text style={[styles.primaryText, { color: c.onPrimary }]}>{t('ach.continue', lang)}</Text>
        </Pressable>
        {extra.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ach.seeCollection', lang)}
            onPress={onSeeAll}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          >
            <Text style={[styles.secondaryText, { color: c.accent }]}>{t('ach.seeCollection', lang)}</Text>
          </Pressable>
        ) : null}
        </>
      )}
    >
      <Text style={[styles.kicker, { color: c.accent }]}>{kickerOf(def, lang).toLocaleUpperCase(lang)}</Text>
      <Text ref={titleRef} accessibilityRole="header" style={[styles.title, { color: c.title }]}>{title}</Text>
      <Text style={[styles.body, { color: c.body }]}>{description}</Text>
      {extra.length ? (
        <View style={styles.more}>
          <View {...hidden} style={styles.moreMedals}>
            {extra.slice(0, 2).map((id) => <MedalImage key={id} id={id} size={34} />)}
          </View>
          <Text style={[styles.moreText, { color: c.title }]}>{moreLabel}</Text>
        </View>
      ) : null}
    </CelebrationFrame>
  );
};

/** Mounted once at the app root, outside the navigator. */
const CelebrationHost = ({ navigationRef, navigationReady }) => {
  const { ready, pending, presentationBlocked, dismissCelebration } = useAchievements();
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  const [shown, setShown] = useState(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);

  // Open only when nothing else holds the screen; once open, stay until closed.
  useEffect(() => {
    if (shown || !pending || !ready || !navigationReady || !foreground || presentationBlocked) return undefined;
    if (!ACHIEVEMENT_BY_ID[pending.primary]) { dismissCelebration(pending.txId); return undefined; }
    const timer = setTimeout(() => setShown(pending), 400);
    return () => clearTimeout(timer);
  }, [shown, pending, ready, navigationReady, foreground, presentationBlocked, dismissCelebration]);

  const close = () => {
    if (shown) dismissCelebration(shown.txId);
    setShown(null);
  };
  const seeAll = () => {
    close();
    navigationRef?.current?.navigate('MainTabs', { screen: 'ProgressTab', params: { screen: 'YolumAwards', initial: false } });
  };

  return (
    <Modal visible={Boolean(shown)} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {/* The scrim catches taps but does not close: a stray tap must not dismiss the award. */}
      <View style={[styles.scrim, { backgroundColor: SCRIM }]}>
        {shown ? <CelebrationCard pending={shown} onContinue={close} onSeeAll={seeAll} /> : null}
      </View>
    </Modal>
  );
};

export default CelebrationHost;
