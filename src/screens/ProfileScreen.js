import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, StatusBar, Platform, Switch, Alert,
  Linking, Modal, TextInput, AppState, Image, KeyboardAvoidingView, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../context/ThemeContext';
import { DAILY_PALETTE, HOME_PALETTE } from '../theme/theme';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { STORY_COLLECTIONS, DEFAULT_STORY_COLLECTIONS } from '../constants/storyCollections';
import { getLegalUrls, localizedHomeUrl, SUPPORT_EMAIL, SUBSCRIPTION_URLS } from '../constants/externalLinks';
import { t } from '../locales/i18n';
import { toUpperFor } from '../utils/locale';
import { isPrivacyOptionsRequired, showPrivacyOptions } from '../utils/adsConsent';
import {
  DEFAULT_READER_PREFS, NARRATION_RATES, TEXT_SIZES, loadReaderPrefs, saveReaderPrefs,
} from '../utils/readerPrefs';
import LucideIcon from '../components/icons/LucideIcon';

// Profile = "how do I want to read?" (Albor-Profil design kit). The page lists
// the preferences; each one opens a bottom panel that edits a draft and only
// applies it on Save. Test tools stay in the __DEV__ section.

const HERO = {
  light: require('../../assets/profile/profile-light.webp'),
  dark: require('../../assets/profile/profile-dark.webp'),
};
const HERO_RATIO = 1170 / 657;
// Share of the hero's width taken by the drawing on its right side.
const HERO_ART_SHARE = 0.48;
const GUTTER = 22;
const COMPACT_GUTTER = 16;
const NAME_MAX_LENGTH = 40;

const LANGUAGES = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
];
const THEMES = [['light', 'profLight'], ['dark', 'profDark'], ['system', 'profSystem']];
const SIZES = [['small', 'profSmall'], ['medium', 'profMedium'], ['large', 'profLarge']];
const REMINDER_WINDOWS = [['morning', 'reminder_morning'], ['noon', 'reminder_noon'], ['evening', 'reminder_evening']];
const DEFAULT_REMINDER_TIME = { hour: 20, minute: 0 };
const MINUTE_STEP = 15;
const rateLabel = (rate) => `${rate}×`;
const pad = (n) => String(n).padStart(2, '0');
const timeLabel = ({ hour, minute }) => `${pad(hour)}:${pad(minute)}`;

const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

const Row = ({ c, icon, title, value, onPress, last, stackValue, danger, right }) => {
  const Wrapper = onPress ? Pressable : View;
  return (
    <Wrapper
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[title, value].filter(Boolean).join(', ')}
      onPress={onPress}
      style={onPress ? (state) => [styles.row, pressed(state)] : styles.row}
    >
      {icon ? <View style={styles.rowIcon}><LucideIcon name={icon} size={21} color={c.accent} /></View> : null}
      <View style={[styles.rowMain, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider }]}>
        <View style={[styles.rowText, stackValue && styles.rowTextStacked]}>
          <Text style={[styles.rowTitle, { color: danger || c.title }, !stackValue && styles.flex]}>{title}</Text>
          {value ? <Text style={[styles.rowValue, { color: c.muted }]}>{value}</Text> : null}
        </View>
        {right || (onPress ? <LucideIcon name="ChevronRight" size={16} color={c.body} /> : null)}
      </View>
    </Wrapper>
  );
};

const SectionLabel = ({ c, lang, children, style }) => (
  <Text accessibilityRole="header" style={[styles.sectionLabel, { color: c.accent }, style]}>
    {toUpperFor(children, lang)}
  </Text>
);

/** One choice in a panel: a radio, or a checkbox when `multiple`. */
const Option = ({ c, label, selected, multiple, onPress }) => (
  <Pressable
    accessibilityRole={multiple ? 'checkbox' : 'radio'}
    accessibilityState={multiple ? { checked: selected } : { selected }}
    accessibilityLabel={label}
    onPress={onPress}
    style={(state) => [styles.option, { borderBottomColor: c.divider }, pressed(state)]}
  >
    <View style={[
      styles.mark, multiple && styles.markSquare,
      { borderColor: selected ? c.accent : c.muted, backgroundColor: selected ? c.accent : 'transparent' },
    ]}>
      {selected ? <LucideIcon name="Check" size={12} color={c.page} strokeWidth={3} /> : null}
    </View>
    <View style={styles.optionText}>
      <Text style={[styles.rowTitle, { color: c.title }]}>{label}</Text>
    </View>
  </Pressable>
);

/** One part of the reminder time (hour or minute) with its − and + buttons. */
const Stepper = ({ c, label, value, disabled, onStep }) => (
  <View style={styles.stepper}>
    {[['Minus', -1, '−'], ['Plus', 1, '+']].map(([icon, direction, sign]) => (
      <Pressable
        key={icon}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${sign}`}
        accessibilityValue={{ text: pad(value) }}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onStep(direction)}
        style={(state) => [styles.stepButton, pressed(state)]}
      >
        <LucideIcon name={icon} size={18} color={c.accent} />
      </Pressable>
    ))}
    <Text style={[styles.stepValue, { color: c.title }]} accessible={false}>{pad(value)}</Text>
  </View>
);

const ProfileScreen = ({ navigation }) => {
  const {
    colors, isDark, lang, setLang, themeMode, themePreference, setThemePreference,
    selectedCategories, setSelectedCategories, resetAppSettings,
  } = useTheme();
  const { parentCategories } = useStories();
  const {
    clearUserData, deleteAccount, isPremium, preferences, updatePreferences,
    userProfile, updateUserProfile, devSetPremium, restorePremium,
  } = useUserData();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();

  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const danger = HOME_PALETTE[isDark ? 'dark' : 'light'].danger;
  const gutter = width < 360 ? COMPACT_GUTTER : GUTTER;
  const largeText = (fontScale || 1) >= 1.3;
  const stackValue = largeText || width < 340;

  // panel: { id, draft } while a bottom panel is open.
  const [panel, setPanel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null); // 'failed' | 'permission'
  const savingRef = useRef(false);
  const [readerPrefs, setReaderPrefs] = useState(DEFAULT_READER_PREFS);
  // null until the real OS status has been read, so the reminder row doesn't
  // flicker to "off" for a reader who has already granted permission.
  const [notifPermission, setNotifPermission] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const testNotifIndex = useRef(0);

  // ── Derived state ────────────────────────────────────────────────────────
  const displayName = userProfile?.displayName || null;
  const selectedReminders = preferences?.reminderWindows || [preferences?.reminderWindow || 'evening'];
  const reminderTime = preferences?.reminderTime || null;
  const selectedStoryCollections = preferences?.storyCollections?.length ? preferences.storyCollections : DEFAULT_STORY_COLLECTIONS;
  // Reminders are enabled in preferences from setup on, but without OS
  // permission none is delivered: show that as off.
  const remindersOn = preferences?.remindersEnabled !== false
    && notifPermission !== 'denied' && notifPermission !== 'undetermined';
  const themeValue = themePreference || themeMode || 'system';
  const topicCount = selectedCategories.length;
  const windowLabel = (value) => t(REMINDER_WINDOWS.find(([key]) => key === value)?.[1] || 'reminder_evening', lang);
  const values = {
    topics: topicCount === 0
      ? t('profileInterestsAll', lang)
      : t(topicCount === 1 ? 'profTopicOne' : 'profTopicMany', lang, { count: topicCount }),
    lang: (LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0]).label,
    theme: t(THEMES.find(([key]) => key === themeValue)?.[1] || 'profSystem', lang),
    size: t(SIZES.find(([key]) => key === readerPrefs.textSize)[1], lang),
    audio: rateLabel(readerPrefs.narrationRate),
    // Readers who have not picked a time yet still get the onboarding windows.
    bell: !remindersOn ? t('profOff', lang)
      : reminderTime ? timeLabel(reminderTime) : selectedReminders.map(windowLabel).join(', '),
  };
  const appVersion = Constants.expoConfig?.version || Constants.manifest?.version || '';

  useEffect(() => {
    let active = true;
    loadReaderPrefs().then((prefs) => { if (active) setReaderPrefs(prefs); });
    return () => { active = false; };
  }, []);

  // ── Notification permission (refresh when returning from system settings) ──
  const refreshPermission = useCallback(async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      setNotifPermission(status);
    } catch { /* noop */ }
  }, []);
  useEffect(() => {
    refreshPermission();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refreshPermission(); });
    return () => sub.remove();
  }, [refreshPermission]);

  // ── Panels ───────────────────────────────────────────────────────────────
  const openPanel = (id) => {
    const drafts = {
      edit: displayName || '',
      topics: selectedCategories.map(Number),
      lang,
      theme: themeValue,
      size: readerPrefs.textSize,
      audio: readerPrefs.narrationRate,
      bell: { enabled: remindersOn, time: reminderTime || DEFAULT_REMINDER_TIME },
    };
    setSaveError(null);
    setPanel({ id, draft: drafts[id] });
  };
  // Cancel, back and a tap outside all drop the draft.
  const closePanel = () => { setPanel(null); setSaveError(null); };
  const setDraft = (draft) => setPanel((current) => (current ? { ...current, draft } : current));

  const SAVE = {
    edit: (name) => updateUserProfile({ displayName: name.trim() }),
    topics: (ids) => setSelectedCategories(ids),
    lang: (code) => setLang(code),
    theme: (value) => setThemePreference(value),
    size: async (textSize) => setReaderPrefs(await saveReaderPrefs({ textSize })),
    audio: async (narrationRate) => setReaderPrefs(await saveReaderPrefs({ narrationRate })),
    bell: async ({ enabled, time }) => {
      if (!enabled) {
        await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
        await updatePreferences({ remindersEnabled: false });
        return;
      }
      let status = notifPermission;
      if (status !== 'granted') {
        status = (await Notifications.requestPermissionsAsync()).status;
        setNotifPermission(status);
      }
      if (status !== 'granted') throw new Error('permission');
      await updatePreferences({ remindersEnabled: true, reminderTime: time });
    },
  };
  const canSave = panel?.id !== 'edit' || panel.draft.trim().length > 0;

  const save = async () => {
    if (savingRef.current || !panel || !canSave) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await SAVE[panel.id](panel.draft);
      setPanel(null);
    } catch (error) {
      setSaveError(error?.message === 'permission' ? 'permission' : 'failed');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // ── Account and support actions ──────────────────────────────────────────
  const openUrl = async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('alert_error', lang), t('profileExternalLinkError', lang));
    }
  };

  const openPaywall = () => {
    closePanel();
    navigation.navigate('Paywall', { source: 'profile_settings', reason: 'profile_upgrade' });
  };

  const handleRestore = async () => {
    if (restoring || !restorePremium) return;
    setRestoring(true);
    try {
      const result = await restorePremium();
      if (result?.live === false) {
        Alert.alert(t('paywallRestoreUnavailableTitle', lang), t('paywallRestoreUnavailableSub', lang));
        return;
      }
      if (!result?.success) throw new Error(result?.error || 'restore_failed');
      const restored = !!result.entitled;
      Alert.alert(
        t(restored ? 'profileRestoreSuccessTitle' : 'profileRestoreNoneTitle', lang),
        t(restored ? 'profileRestoreSuccessSub' : 'profileRestoreNoneSub', lang),
      );
    } catch {
      Alert.alert(t('alert_error', lang), t('profileRestoreError', lang));
    } finally {
      setRestoring(false);
    }
  };

  const manageSubscription = () => openUrl(Platform.OS === 'ios' ? SUBSCRIPTION_URLS.ios : SUBSCRIPTION_URLS.android);
  const rateApp = async () => {
    try {
      if (await StoreReview.hasAction()) { await StoreReview.requestReview(); return; }
      const url = StoreReview.storeUrl();
      if (url) { await openUrl(url); return; }
    } catch { /* fall through */ }
    // No store listing yet (e.g. iOS without appStoreUrl) → the website.
    await openUrl(localizedHomeUrl(lang));
  };
  const sendFeedback = () => {
    const subject = encodeURIComponent(`Albor ${appVersion} — ${t('profileFeedback', lang)}`);
    const body = encodeURIComponent(`\n\n—\n${Platform.OS} ${Platform.Version} · ${appVersion} · ${lang}`);
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(() => {
      // No mail client configured (simulator, or a phone with no Mail account):
      // show the address so the reader can still reach us.
      Alert.alert(
        t('profileFeedback', lang),
        t('profileFeedbackNoMail', lang, { email: SUPPORT_EMAIL }),
        [
          { text: t('profileFeedbackCopy', lang), onPress: () => Clipboard.setStringAsync(SUPPORT_EMAIL) },
          { text: t('alert_ok', lang), style: 'cancel' },
        ],
      );
    });
  };

  const handleResetData = () => {
    Alert.alert(t('profileResetDataTitle', lang), t('profileResetDataSub', lang), [
      { text: t('profileCancel', lang), style: 'cancel' },
      {
        text: t('profileResetDataCta', lang), style: 'destructive',
        onPress: async () => {
          closePanel();
          await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
          await clearUserData();
          await resetAppSettings();
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(t('profileDeleteAccountTitle', lang), t('profileDeleteAccountSub', lang), [
      { text: t('profileCancel', lang), style: 'cancel' },
      {
        text: t('profileDeleteAccountCta', lang), style: 'destructive',
        onPress: async () => {
          const ok = await deleteAccount();
          if (!ok) { Alert.alert(t('profileDeleteAccountFailed', lang)); return; }
          closePanel();
          await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
          await resetAppSettings();
        },
      },
    ]);
  };

  // ── Developer tools ──────────────────────────────────────────────────────
  const handleStoryCollectionToggle = async (id) => {
    const next = selectedStoryCollections.includes(id)
      ? selectedStoryCollections.filter((x) => x !== id)
      : [...selectedStoryCollections, id];
    if (next.length === 0) return;
    await updatePreferences({ storyCollections: next });
  };

  const scheduleTestNotification = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    let finalStatus = status;
    if (status !== 'granted') finalStatus = (await Notifications.requestPermissionsAsync()).status;
    if (finalStatus !== 'granted') { Alert.alert(t('notif_perm_denied', lang)); return; }
    const keys = ['notif_8', 'notif_13', 'notif_16', 'notif_21'];
    await Notifications.scheduleNotificationAsync({
      content: { title: t('brandText', lang), body: t(keys[testNotifIndex.current], lang), data: {} },
      trigger: null,
    });
    testNotifIndex.current = (testNotifIndex.current + 1) % keys.length;
  };

  // ── Header: the drawing fills the box from the top edge, Albi on the right ──
  const heroHeight = Math.round(width / HERO_RATIO) + insets.top;
  const heroWidth = heroHeight * HERO_RATIO;
  const nameWidth = Math.max(width - gutter - heroWidth * HERO_ART_SHARE, 120);
  const identity = (
    <View style={largeText ? { paddingHorizontal: gutter, paddingTop: 12 } : { maxWidth: nameWidth }}>
      <Text
        style={[styles.name, { color: c.title }]}
        numberOfLines={largeText ? undefined : 1}
        accessibilityLabel={displayName || t('profileGuestName', lang)}
      >
        {displayName || t('profileGuestName', lang)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profEdit', lang)}
        onPress={() => openPanel('edit')}
        style={(state) => [styles.editLink, pressed(state)]}
      >
        <LucideIcon name="PenLine" size={16} color={c.accent} />
        <Text style={[styles.editText, { color: c.accent }]}>{t('profEdit', lang)}</Text>
      </Pressable>
    </View>
  );

  const prefRow = (id, icon, last) => (
    <Row
      key={id} c={c} icon={icon} title={t(PANEL_TITLES[id], lang)} value={values[id]}
      stackValue={stackValue} last={last} onPress={() => openPanel(id)}
    />
  );

  // ── Panel bodies ─────────────────────────────────────────────────────────
  const draft = panel?.draft;
  const radios = (options) => options.map(([value, label]) => (
    <Option
      key={String(value)} c={c} label={label} selected={draft === value}
      onPress={() => setDraft(value)}
    />
  ));
  const actionRow = (title, onPress, extra = {}) => (
    <Row key={title} c={c} title={title} onPress={onPress} stackValue={stackValue} {...extra} />
  );

  const renderPanel = () => {
    switch (panel?.id) {
      case 'edit':
        return (
          <>
            <Text style={[styles.fieldLabel, { color: c.muted }]}>{t('profName', lang)}</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              accessibilityLabel={t('profName', lang)}
              placeholder={t('profileNamePlaceholder', lang)}
              placeholderTextColor={c.muted}
              autoFocus
              maxLength={NAME_MAX_LENGTH}
              returnKeyType="done"
              onSubmitEditing={save}
              style={[styles.input, { backgroundColor: c.surface, color: c.title }]}
            />
          </>
        );
      case 'topics':
        return parentCategories.map((topic) => {
          const id = Number(topic.id);
          const selected = draft.includes(id);
          return (
            <Option
              key={id} c={c} multiple label={topic.name} selected={selected}
              onPress={() => setDraft(selected ? draft.filter((x) => x !== id) : [...draft, id])}
            />
          );
        });
      case 'lang':
        return radios(LANGUAGES.map((l) => [l.code, l.label]));
      case 'theme':
        return radios(THEMES.map(([value, key]) => [value, t(key, lang)]));
      case 'size':
        return (
          <>
            {radios(SIZES.map(([value, key]) => [value, t(key, lang)]))}
            <View style={[styles.sample, { backgroundColor: c.surface }]}>
              <Text style={{
                fontFamily: 'Lora_400Regular', color: c.title,
                fontSize: TEXT_SIZES[draft], lineHeight: Math.round(TEXT_SIZES[draft] * 1.4),
              }}>
                {t('profSample', lang)}
              </Text>
            </View>
          </>
        );
      case 'audio':
        return radios(NARRATION_RATES.map((rate) => [rate, rateLabel(rate)]));
      case 'bell':
        return (
          <>
            <Option c={c} label={t('profOff', lang)} selected={!draft.enabled}
              onPress={() => setDraft({ ...draft, enabled: false })} />
            <Option c={c} label={t('profEveryDay', lang)} selected={draft.enabled}
              onPress={() => setDraft({ ...draft, enabled: true })} />
            <View
              style={[styles.time, { backgroundColor: c.surface }, !draft.enabled && styles.disabled]}
              accessibilityLabel={timeLabel(draft.time)}
            >
              <Stepper
                c={c} label={t('profHour', lang)} value={draft.time.hour} disabled={!draft.enabled}
                onStep={(d) => setDraft({ ...draft, time: { ...draft.time, hour: (draft.time.hour + d + 24) % 24 } })}
              />
              <Text style={[styles.timeColon, { color: c.title }]} accessible={false}>:</Text>
              <Stepper
                c={c} label={t('profMinute', lang)} value={draft.time.minute} disabled={!draft.enabled}
                onStep={(d) => setDraft({ ...draft, time: { ...draft.time, minute: (draft.time.minute + d * MINUTE_STEP + 60) % 60 } })}
              />
            </View>
          </>
        );
      case 'account':
        return (
          <>
            {isPremium
              ? actionRow(t('profileManageSubscription', lang), manageSubscription)
              : actionRow(t('profileGoPremium', lang), openPaywall)}
            {actionRow(t('profileRestorePurchases', lang), handleRestore, { value: restoring ? t('profileRestoring', lang) : null })}
            {actionRow(t('privacy', lang), () => openUrl(getLegalUrls(lang).privacy))}
            {isPrivacyOptionsRequired() ? actionRow(t('profileAdPrivacy', lang), showPrivacyOptions) : null}
            {actionRow(t('profileTerms', lang), () => openUrl(getLegalUrls(lang).terms))}
            {actionRow(t('profileResetDataLabel', lang), handleResetData, { danger })}
            {actionRow(t('profileDeleteAccountLabel', lang), handleDeleteAccount, { danger, last: true })}
          </>
        );
      case 'help':
        return (
          <>
            {SUPPORT_EMAIL ? actionRow(t('profileFeedback', lang), sendFeedback) : null}
            {actionRow(t('profileRateApp', lang), rateApp, { last: true })}
            <Text style={[styles.version, { color: c.muted }]}>{`Albor ${appVersion}`}</Text>
          </>
        );
      default:
        return null;
    }
  };

  const isSettingsPanel = panel && panel.id !== 'account' && panel.id !== 'help';

  return (
    <View style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={{ height: heroHeight }}>
          <Image
            source={HERO[isDark ? 'dark' : 'light']}
            accessible={false}
            importantForAccessibility="no"
            style={[styles.heroArt, { width: heroWidth, height: heroHeight }]}
          />
          <View style={{ paddingTop: insets.top + 30, paddingLeft: gutter }}>
            <Text accessibilityRole="header" style={[styles.title, { color: c.title }]} numberOfLines={1}>
              {t('navProfile', lang)}
            </Text>
            {largeText ? null : identity}
          </View>
        </View>
        {largeText ? identity : null}

        <View style={{ paddingHorizontal: gutter }}>
          <SectionLabel c={c} lang={lang}>{t('profPrefs', lang)}</SectionLabel>
          {prefRow('topics', 'Heart')}
          {prefRow('lang', 'Globe')}
          {prefRow('theme', 'SunMoon')}
          {prefRow('size', 'Type')}
          {prefRow('audio', 'Headphones')}
          {prefRow('bell', 'Bell', true)}
          <View style={[styles.groupDivider, { backgroundColor: c.divider }]} />

          <SectionLabel c={c} lang={lang} style={styles.sectionLabelNext}>{t('profSupport', lang)}</SectionLabel>
          {prefRow('account', 'ShieldCheck')}
          {prefRow('help', 'CircleHelp', true)}

          {/* Geliştirici (yalnızca __DEV__) */}
          {__DEV__ && (
            <>
              <View style={[styles.groupDivider, { backgroundColor: c.divider }]} />
              <SectionLabel c={c} lang="en" style={styles.sectionLabelNext}>Developer</SectionLabel>
              <Row
                c={c} title="Premium" value={isPremium ? 'Premium (reklam yok)' : 'Free (reklam açık)'} stackValue
                right={(
                  <Switch value={isPremium} onValueChange={(v) => devSetPremium(v)}
                    trackColor={{ false: c.divider, true: c.primary }} thumbColor="#FFFFFF" />
                )}
              />
              <Row c={c} title={t('notifyTest', lang)} onPress={scheduleTestNotification} />
              {/* Collection picker names internal generation batches (model names);
                  readers get DEFAULT_STORY_COLLECTIONS, so it stays a dev tool. */}
              <Row c={c} last title={t('storyVersionSetting', lang)} value={t('storyVersionSettingSub', lang)} stackValue />
              <View style={styles.windows}>
                {STORY_COLLECTIONS.map(({ id, label }) => {
                  const selected = selectedStoryCollections.includes(id);
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => handleStoryCollectionToggle(id)}
                      style={[styles.window, { backgroundColor: c.surface, borderColor: selected ? c.accent : c.surface }]}
                    >
                      <Text style={[styles.windowText, { color: c.title }, selected && styles.bold]}>{t(label, lang)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* ── Alt panel (tek Modal; iOS'ta iç içe Modal açma) ── */}
      <Modal visible={panel !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={closePanel}>
        {/* Keeps the field and the actions above the keyboard. */}
        <KeyboardAvoidingView style={[styles.overlay, { backgroundColor: colors.modalOverlay }]} behavior="padding">
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closePanel}
            accessibilityRole="button"
            accessibilityLabel={t('profileCancel', lang)}
          />
          {panel ? (
            <View
              accessibilityViewIsModal
              style={[styles.sheet, {
                backgroundColor: c.page, paddingHorizontal: gutter,
                paddingBottom: Math.max(insets.bottom, 12), maxHeight: height - insets.top - 24,
              }]}
            >
              <Text accessibilityRole="header" style={[styles.sheetTitle, { color: c.title }]}>
                {t(PANEL_TITLES[panel.id], lang)}
              </Text>
              <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {renderPanel()}
              </ScrollView>

              {saveError === 'permission' ? (
                <Pressable accessibilityRole="link" onPress={() => Linking.openSettings()} style={styles.error}>
                  <Text accessibilityLiveRegion="polite" style={[styles.errorText, { color: c.accent }]}>
                    {`${t('profileRemindersOff', lang)}. ${t('profileRemindersOffSub', lang)}`}
                  </Text>
                </Pressable>
              ) : saveError ? (
                <View style={styles.error}>
                  <Text accessibilityLiveRegion="polite" style={[styles.errorText, { color: c.accent }]}>
                    {t('profSaveError', lang)}
                  </Text>
                </View>
              ) : null}

              {isSettingsPanel ? (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canSave || saving, busy: saving }}
                    disabled={!canSave || saving}
                    onPress={save}
                    style={(state) => [
                      styles.saveButton, { backgroundColor: c.primary },
                      (!canSave || saving) && styles.disabled, pressed(state),
                    ]}
                  >
                    <Text style={[styles.saveText, { color: c.onPrimary }]}>
                      {t(saveError === 'failed' ? 'profRetry' : 'profileSave', lang)}
                    </Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={closePanel} style={(state) => [styles.cancel, pressed(state)]}>
                    <Text style={[styles.cancelText, { color: c.accent }]}>{t('profileCancel', lang)}</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={closePanel} style={(state) => [styles.cancel, pressed(state)]}>
                  <Text style={[styles.cancelText, { color: c.accent }]}>{t('profileDone', lang)}</Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const PANEL_TITLES = {
  edit: 'profEdit',
  topics: 'profTopics',
  lang: 'profLang',
  theme: 'profTheme',
  size: 'profSize',
  audio: 'profAudio',
  bell: 'profBell',
  account: 'profAccount',
  help: 'profHelp',
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontFamily: 'Inter_700Bold' },
  disabled: { opacity: 0.45 },
  scroll: { paddingBottom: 32 },

  // Header
  heroArt: { position: 'absolute', top: 0, right: 0 },
  title: { fontFamily: 'Lora_700Bold', fontSize: 34, lineHeight: 42, letterSpacing: -1.1 },
  name: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 29, marginTop: 30 },
  editLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, minHeight: 48 },
  editText: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18 },

  // List
  sectionLabel: { fontFamily: 'Inter_700Bold', fontSize: 10.6, lineHeight: 14, letterSpacing: 1.35, marginTop: 20, marginBottom: 7 },
  sectionLabelNext: { marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 51 },
  rowIcon: { width: 38 },
  rowMain: { flex: 1, minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTextStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 2 },
  rowTitle: { fontFamily: 'Inter_400Regular', fontSize: 15.2, lineHeight: 21 },
  rowValue: { fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 18, flexShrink: 1 },
  groupDivider: { height: StyleSheet.hairlineWidth, marginTop: 10 },

  // Panel
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 26 },
  sheetTitle: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 29, marginBottom: 8 },
  sheetBody: { flexShrink: 1 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth },
  mark: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  markSquare: { borderRadius: 4.5 },
  optionText: { flex: 1, minHeight: 48, justifyContent: 'center', paddingVertical: 10 },
  fieldLabel: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginBottom: 6 },
  input: { minHeight: 50, borderRadius: 12, paddingHorizontal: 15, paddingVertical: 12, fontFamily: 'Inter_400Regular', fontSize: 15.2 },
  sample: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, marginTop: 10 },
  windows: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  window: { flexGrow: 1, minHeight: 50, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 14, marginTop: 12 },
  timeColon: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24, marginHorizontal: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: 132 },
  stepButton: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  stepValue: { position: 'absolute', left: 48, right: 48, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24 },
  windowText: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21 },
  version: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 12 },
  error: { minHeight: 44, justifyContent: 'center', marginTop: 8 },
  errorText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  saveButton: { minHeight: 54, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingVertical: 12 },
  saveText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  cancelText: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21 },
});

export default ProfileScreen;
