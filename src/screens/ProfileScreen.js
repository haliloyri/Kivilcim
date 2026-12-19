import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  StatusBar, Platform, Switch, Alert, Linking, Modal, TextInput,
  AppState, Image, KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { HOME_PALETTE } from '../theme/theme';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { useCareerPath } from '../context/CareerPathContext';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { STORY_COLLECTIONS, DEFAULT_STORY_COLLECTIONS } from '../constants/storyCollections';
import { getLegalUrls, localizedHomeUrl, SUPPORT_EMAIL, SUBSCRIPTION_URLS } from '../constants/externalLinks';
import { t } from '../locales/i18n';
import { toUpperFor } from '../utils/locale';
import CategoryPill from '../components/CategoryPill';
import { getCategoryPillImage } from '../utils/categoryImages';
import { isPrivacyOptionsRequired, showPrivacyOptions } from '../utils/adsConsent';

// Profil = kimlik + okuma ritmi + tercihler + abonelik/destek.
// İlerleme/rozetler İlerleme sekmesinde; gerçek bir hesap sistemi olmadığı
// için e-posta ve "oturumu kapat" yok. Test araçları yalnızca __DEV__ bölümünde.

const REMINDER_OPTIONS = [
  { value: 'morning', labelKey: 'reminder_morning', icon: 'partly-sunny-outline' },
  { value: 'noon', labelKey: 'reminder_noon', icon: 'sunny-outline' },
  { value: 'evening', labelKey: 'reminder_evening', icon: 'moon-outline' },
];
const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
];

const ProfileScreen = ({ navigation }) => {
  const {
    colors, layout, isDark, lang, setLang,
    themeMode, themePreference, setThemePreference,
    selectedCategories, toggleSelectedCategory, resetAppSettings,
  } = useTheme();
  const { parentCategories } = useStories();
  const { career } = useCareerPath();
  const {
    clearUserData, deleteAccount, isPremium, preferences, updatePreferences,
    userProfile, updateUserProfile, devSetPremium, restorePremium,
  } = useUserData();

  const [sheet, setSheet] = useState(null); // 'name' | 'interests' | 'language' | null
  const [editName, setEditName] = useState('');
  // null until the real OS status has been read, so the switch below doesn't
  // flicker off for a reader who has already granted permission.
  const [notifPermission, setNotifPermission] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const testNotifIndex = React.useRef(0);

  // ── Derived state ────────────────────────────────────────────────────────
  const displayName = userProfile?.displayName || null;
  const isGuest = !displayName;
  const initials = (displayName || t('profileGuestAvatar', lang))
    .split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const careerTitle = FEATURE_FLAGS.careerPathV1 && career?.profileTitle
    ? t(career.profileTitle, lang) : null;

  const remindersEnabled = preferences?.remindersEnabled !== false;
  const selectedReminders = preferences?.reminderWindows || [preferences?.reminderWindow || 'evening'];
  const selectedStoryCollections = preferences?.storyCollections?.length ? preferences.storyCollections : DEFAULT_STORY_COLLECTIONS;
  const themeValue = themePreference || themeMode || 'system';
  const langLabel = (LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0]).label;
  const interestCount = selectedCategories.length;
  const interestSummary = interestCount === 0 || interestCount === parentCategories.length
    ? t('profileInterestsAll', lang)
    : t('profileInterestsCount', lang).replace('{{count}}', String(interestCount));
  const interestPreview = (interestCount === 0 || interestCount === parentCategories.length
    ? []
    : parentCategories.filter((p) => selectedCategories.includes(Number(p.id)))).slice(0, 7);
  const appVersion = Constants.expoConfig?.version || Constants.manifest?.version || '';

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

  // ── Handlers ─────────────────────────────────────────────────────────────
  const openUrl = async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('alert_error', lang), t('profileExternalLinkError', lang));
    }
  };

  const handleRemindersEnabled = async (enabled) => {
    if (enabled && notifPermission !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      setNotifPermission(status);
      if (status !== 'granted') return;
    }
    if (!enabled) {
      await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    }
    await updatePreferences({ remindersEnabled: enabled });
  };

  const handleReminderToggle = async (value) => {
    const isOn = selectedReminders.includes(value);
    if (isOn && selectedReminders.length === 1) {
      // Son saati kapatmak = hatırlatmaları kapatmak.
      await handleRemindersEnabled(false);
      return;
    }
    const next = isOn ? selectedReminders.filter((w) => w !== value) : [...selectedReminders, value];
    await updatePreferences({ reminderWindows: next });
  };

  const handleStoryCollectionToggle = async (id) => {
    const next = selectedStoryCollections.includes(id)
      ? selectedStoryCollections.filter((x) => x !== id)
      : [...selectedStoryCollections, id];
    if (next.length === 0) return;
    await updatePreferences({ storyCollections: next });
  };

  const openNameSheet = () => {
    setEditName(displayName || '');
    setSheet('name');
  };
  const saveName = async () => {
    await updateUserProfile({ displayName: editName.trim() || null });
    setSheet(null);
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
          await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
          await resetAppSettings();
        },
      },
    ]);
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

  // ── Tokens: rows sit directly on the paper, split by hairlines ───────────
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];

  const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    scroll: { paddingBottom: 120 },

    // Title
    titleWrap: { paddingHorizontal: layout.padding.horizontal, paddingTop: layout.padding.screenTop },
    title: {
      fontFamily: 'PlayfairDisplay_700Bold', fontSize: 30, lineHeight: 38, color: c.petrol,
      borderLeftWidth: 3, borderLeftColor: c.amber, paddingLeft: 12,
    },

    // Identity
    header: {
      flexDirection: 'row', alignItems: 'center', gap: 16,
      paddingHorizontal: layout.padding.horizontal, paddingTop: 20, paddingBottom: 4, minHeight: 76,
    },
    avatar: {
      width: 68, height: 68, borderRadius: 34,
      backgroundColor: c.petrol,
      borderWidth: 2, borderColor: c.amber,
      alignItems: 'center', justifyContent: 'center',
    },
    avatarText: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 26, color: c.onPetrol },
    editBtn: {
      width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: c.hairline,
    },
    headerInfo: { flex: 1, minWidth: 0 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: c.petrol, flexShrink: 1 },
    premiumTag: {
      paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: c.petrol,
    },
    premiumTagText: { fontFamily: 'Inter_500Medium', fontSize: 11, color: c.onPetrol },
    sublineAccent: { fontFamily: 'Inter_500Medium', fontSize: 14, color: c.amber, marginTop: 3 },
    guestHint: { fontFamily: 'Inter_400Regular', fontSize: 12, color: c.textSecondary, marginTop: 2 },

    // Premium card
    premiumCard: {
      marginHorizontal: layout.padding.horizontal, marginTop: 20, padding: 18,
      borderRadius: 16, backgroundColor: c.surfaceSoft,
      borderWidth: 1.5, borderLeftWidth: 6, borderColor: c.amber,
    },
    premiumEyebrow: { fontFamily: 'Inter_700Bold', fontSize: 12, letterSpacing: 1, color: c.amber },
    premiumTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, lineHeight: 28, color: c.petrol, marginTop: 6 },
    premiumSub: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, color: c.text, marginTop: 6 },
    perks: { marginTop: 12, gap: 8 },
    perkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    perkText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: c.text },
    premiumCta: {
      minHeight: 48, borderRadius: 12, marginTop: 16, backgroundColor: c.amber,
      alignItems: 'center', justifyContent: 'center',
    },
    premiumCtaText: { fontFamily: 'Inter_700Bold', fontSize: 16, color: c.onAmber },

    // Sections
    section: { marginTop: 30, paddingHorizontal: layout.padding.horizontal },
    sectionLabel: {
      fontFamily: 'Inter_700Bold', fontSize: 12, lineHeight: 16, color: c.petrol, letterSpacing: 0.96,
      borderLeftWidth: 3, borderLeftColor: c.amber, paddingLeft: 10, marginBottom: 12,
    },
    sectionBody: { borderTopWidth: 1, borderTopColor: c.hairline },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12, minHeight: 52 },
    divider: { borderTopWidth: 1, borderTopColor: c.hairline },
    rowBody: { flex: 1, minWidth: 0 },
    rowTitle: { fontFamily: 'Inter_500Medium', fontSize: 15, color: c.text },
    rowSub: { fontFamily: 'Inter_400Regular', fontSize: 12, color: c.textSecondary, marginTop: 2 },
    rowValue: { fontFamily: 'Inter_400Regular', fontSize: 14, color: c.textSecondary },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    rowExtra: { paddingTop: 4, paddingBottom: 14 },

    // Segmented control
    segTrack: {
      flexDirection: 'row', borderWidth: 1, borderColor: c.hairline, borderRadius: 12,
      backgroundColor: c.surfaceSoft, overflow: 'hidden',
    },
    seg: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
    segDivider: { borderLeftWidth: 1, borderLeftColor: c.hairline },
    segActive: { backgroundColor: c.petrol },
    segTitle: { fontFamily: 'Inter_500Medium', fontSize: 14, color: c.text },
    segActiveText: { color: c.onPetrol },

    // Chips
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 14, minHeight: 44, borderRadius: 22,
      backgroundColor: c.surfaceSoft, borderWidth: 1, borderColor: c.hairline,
    },
    chipActive: { backgroundColor: c.petrol, borderColor: c.petrol },
    chipDisabled: { opacity: 0.45 },
    chipText: { fontFamily: 'Inter_500Medium', fontSize: 14, color: c.text },
    chipActiveText: { color: c.onPetrol },

    // Interest preview (category icon tiles)
    previewRow: { flexDirection: 'row', gap: 8, paddingBottom: 14, flexWrap: 'wrap' },
    previewBadge: {
      width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: c.hairline, backgroundColor: c.surfaceSoft,
    },
    previewImg: { width: 30, height: 30 },

    // Footer
    footer: { alignItems: 'center', marginTop: 30, gap: 2 },
    footLink: { minHeight: 44, justifyContent: 'center' },
    resetText: { fontFamily: 'Inter_500Medium', fontSize: 14, color: c.danger },
    versionText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: c.textSecondary },

    // Bottom sheet
    overlay: { flex: 1, backgroundColor: colors.modalOverlay },
    overlayTap: { flex: 1, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.surfaceSoft,
      borderTopLeftRadius: 24, borderTopRightRadius: 24,
      paddingHorizontal: layout.padding.horizontal, paddingTop: 10, paddingBottom: 34,
    },
    grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: c.hairline, marginBottom: 14 },
    sheetTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: c.petrol },
    sheetSub: { fontFamily: 'Inter_400Regular', fontSize: 13, color: c.textSecondary, marginTop: 4, marginBottom: 16 },
    input: {
      borderWidth: 1, borderColor: c.hairline, borderRadius: 12,
      paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
      color: c.text, fontFamily: 'Inter_400Regular', backgroundColor: c.background,
    },
    sheetActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
    btnGhost: { paddingHorizontal: 14, paddingVertical: 11 },
    btnGhostText: { fontFamily: 'Inter_500Medium', fontSize: 14, color: c.textSecondary },
    btnPrimary: { backgroundColor: c.petrol, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 11 },
    btnPrimaryText: { fontFamily: 'Inter_500Medium', fontSize: 14, color: c.onPetrol },
    btnPrimaryWide: {
      backgroundColor: c.petrol, borderRadius: 12, minHeight: 48,
      alignItems: 'center', justifyContent: 'center', marginTop: 20,
    },
    btnPrimaryWideText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: c.onPetrol },
    langRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
    langText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 16, color: c.text },
  });

  // ── Small building blocks ────────────────────────────────────────────────
  const Row = ({ icon, title, sub, value, onPress, right, first, chevron = !!onPress }) => {
    const Wrapper = onPress ? TouchableOpacity : View;
    return (
      <Wrapper style={[s.row, !first && s.divider]} onPress={onPress} activeOpacity={0.7}>
        {icon ? <Ionicons name={icon} size={20} color={c.petrol} /> : null}
        <View style={s.rowBody}>
          <Text style={s.rowTitle}>{title}</Text>
          {sub ? <Text style={s.rowSub}>{sub}</Text> : null}
        </View>
        <View style={s.rowRight}>
          {value ? <Text style={s.rowValue} numberOfLines={1}>{value}</Text> : null}
          {right}
          {chevron && !right ? <Ionicons name="chevron-forward" size={16} color={c.textSecondary} /> : null}
        </View>
      </Wrapper>
    );
  };

  const Section = ({ label, children, style }) => (
    <View style={s.section}>
      <Text style={s.sectionLabel} accessibilityRole="header">{toUpperFor(label, lang)}</Text>
      <View style={[s.sectionBody, style]}>{children}</View>
    </View>
  );

  const Segmented = ({ options, value, onChange }) => (
    <View style={s.segTrack}>
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <TouchableOpacity
            key={o.value}
            style={[s.seg, i > 0 && s.segDivider, active && s.segActive]}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[s.segTitle, active && s.segActiveText]}>{o.title}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const Chip = ({ label, icon, active, disabled = false, onPress }) => (
    <TouchableOpacity
      style={[s.chip, active && s.chipActive, disabled && s.chipDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
    >
      {icon ? <Ionicons name={icon} size={14} color={active ? c.onPetrol : c.text} /> : null}
      <Text style={[s.chipText, active && s.chipActiveText]}>{label}</Text>
    </TouchableOpacity>
  );

  const permissionDenied = notifPermission === 'denied';
  // Setup no longer asks for permission unless the reader reaches the last step,
  // so someone who skipped it sits at 'undetermined': reminders are enabled in
  // preferences but the OS will never deliver them. Show that honestly — toggling
  // the switch on from here is what asks for permission (handleRemindersEnabled).
  const permissionMissing = notifPermission === 'undetermined';
  const remindersOn = remindersEnabled && !permissionDenied && !permissionMissing;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={c.background} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        <View style={s.titleWrap}>
          <Text style={s.title} numberOfLines={1} accessibilityRole="header">{t('tabProfile', lang)}</Text>
        </View>

        {/* 1 · Kimlik */}
        <TouchableOpacity style={s.header} onPress={openNameSheet} activeOpacity={0.8}
          accessibilityRole="button" accessibilityLabel={t('profileEditName', lang)}>
          <View style={s.avatar}><Text style={s.avatarText}>{initials}</Text></View>
          <View style={s.headerInfo}>
            <View style={s.nameRow}>
              <Text style={s.name} numberOfLines={1}>{displayName || t('profileGuestName', lang)}</Text>
              {isPremium ? (
                <View style={s.premiumTag}><Text style={s.premiumTagText}>Premium</Text></View>
              ) : null}
            </View>
            {isGuest ? (
              <>
                <Text style={s.sublineAccent}>{t('profileAddName', lang)}</Text>
                <Text style={s.guestHint}>{t('profileAddNameHint', lang)}</Text>
              </>
            ) : careerTitle ? (
              <Text
                style={s.sublineAccent}
                numberOfLines={1}
                onPress={() => navigation.navigate('ProgressTab')}
              >
                {careerTitle} ›
              </Text>
            ) : null}
          </View>
          <View style={s.editBtn}><Ionicons name="create-outline" size={19} color={c.petrol} /></View>
        </TouchableOpacity>

        {/* 2 · Premium kartı */}
        {!isPremium && (
          <View style={s.premiumCard}>
            {/* Brand name, so no locale casing: Turkish would give PREMİUM. */}
            <Text style={s.premiumEyebrow}>{t('profilePremiumStripTitle', lang).toUpperCase()}</Text>
            <Text style={s.premiumTitle}>{t('profilePremiumHeadline', lang)}</Text>
            <Text style={s.premiumSub}>{t('profilePremiumCopy', lang)}</Text>
            <View style={s.perks}>
              {['profilePerkQuota', 'profilePerkNoAds', 'profilePerkFreeze'].map((k) => (
                <View key={k} style={s.perkRow}>
                  <Ionicons name="checkmark" size={16} color={c.amber} />
                  <Text style={s.perkText}>{t(k, lang)}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={s.premiumCta}
              activeOpacity={0.85}
              accessibilityRole="button"
              onPress={() => navigation.navigate('Paywall', { source: 'profile_upsell', reason: 'profile_upgrade' })}
            >
              <Text style={s.premiumCtaText}>{t('profileGoPremium', lang)}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3 · Okuma ritmi */}
        <Section label={t('profileSectionRhythm', lang)}>
          {permissionDenied ? (
            <Row
              first
              icon="notifications-off-outline"
              title={t('profileRemindersOff', lang)}
              sub={t('profileRemindersOffSub', lang)}
              onPress={() => Linking.openSettings()}
            />
          ) : (
            <View>
              <Row
                first
                icon="notifications-outline"
                title={t('profileReminders', lang)}
                sub={remindersOn ? null : t('profileRemindersDisabledSub', lang)}
                right={(
                  <Switch
                    value={remindersOn}
                    onValueChange={handleRemindersEnabled}
                    trackColor={{ false: c.hairline, true: c.petrol }}
                    thumbColor="#FFFFFF"
                  />
                )}
              />
              <View style={[s.rowExtra, s.chipRow]}>
                {REMINDER_OPTIONS.map((o) => (
                  <Chip
                    key={o.value}
                    icon={o.icon}
                    label={t(o.labelKey, lang)}
                    active={selectedReminders.includes(o.value)}
                    disabled={!remindersOn}
                    onPress={() => handleReminderToggle(o.value)}
                  />
                ))}
              </View>
            </View>
          )}
        </Section>

        {/* 4 · İçerik */}
        <Section label={t('profileSectionContent', lang)}>
          <Row first title={t('profileInterests', lang)} value={interestSummary} onPress={() => setSheet('interests')} />
          {interestPreview.length > 0 ? (
            <View style={s.previewRow}>
              {interestPreview.map((p) => {
                const name = p.raw_name || p.name;
                const img = getCategoryPillImage(name, isDark).source;
                return (
                  <View key={p.id} style={s.previewBadge}>
                    {img ? <Image source={img} style={s.previewImg} resizeMode="contain" /> : null}
                  </View>
                );
              })}
            </View>
          ) : null}
          <Row title={t('languageLabel', lang)} value={langLabel} onPress={() => setSheet('language')} />
        </Section>

        {/* 5 · Görünüm */}
        <Section label={t('profileSectionAppearance', lang)} style={{ borderTopWidth: 0 }}>
          <Segmented
            value={themeValue}
            onChange={setThemePreference}
            options={[
              { value: 'light', title: t('themeModeLight', lang) },
              { value: 'dark', title: t('themeModeDark', lang) },
              { value: 'system', title: t('themeModeSystem', lang) },
            ]}
          />
        </Section>

        {/* 6 · Abonelik & destek */}
        <Section label={t('profileSectionSupport', lang)}>
          {isPremium ? (
            <Row first title={t('profileManageSubscription', lang)} onPress={manageSubscription} />
          ) : (
            <Row first title={t('profileGoPremium', lang)}
              onPress={() => navigation.navigate('Paywall', { source: 'profile_settings', reason: 'profile_upgrade' })} />
          )}
          <Row title={t('profileRestorePurchases', lang)}
            value={restoring ? t('profileRestoring', lang) : null} onPress={handleRestore} />
          {SUPPORT_EMAIL ? (
            <Row title={t('profileFeedback', lang)} onPress={sendFeedback} />
          ) : null}
          <Row title={t('profileRateApp', lang)} onPress={rateApp} />
          <Row title={t('privacy', lang)} onPress={() => openUrl(getLegalUrls(lang).privacy)} />
          {isPrivacyOptionsRequired() ? (
            <Row title={t('profileAdPrivacy', lang)} onPress={showPrivacyOptions} />
          ) : null}
          <Row title={t('profileTerms', lang)} onPress={() => openUrl(getLegalUrls(lang).terms)} />
        </Section>

        {/* 7 · Alt kısım */}
        <View style={s.footer}>
          <TouchableOpacity style={s.footLink} onPress={handleResetData}>
            <Text style={s.resetText}>{t('profileResetDataLabel', lang)}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.footLink} onPress={handleDeleteAccount}>
            <Text style={s.resetText}>{t('profileDeleteAccountLabel', lang)}</Text>
          </TouchableOpacity>
          <Text style={s.versionText}>{`Albor ${appVersion}`}</Text>
        </View>

        {/* 8 · Geliştirici (yalnızca __DEV__) */}
        {__DEV__ && (
          <Section label="Developer">
            <Row
              first icon="construct-outline" title="Premium"
              sub={isPremium ? 'Premium (reklam yok)' : 'Free (reklam açık)'}
              right={(
                <Switch value={isPremium} onValueChange={(v) => devSetPremium(v)}
                  trackColor={{ false: c.hairline, true: c.petrol }} thumbColor="#FFFFFF" />
              )}
            />
            <Row icon="paper-plane-outline" title={t('notifyTest', lang)} onPress={scheduleTestNotification} />
            {/* Collection picker names internal generation batches (model names);
                readers get DEFAULT_STORY_COLLECTIONS, so it stays a dev tool. */}
            <Row icon="albums-outline" title={t('storyVersionSetting', lang)} sub={t('storyVersionSettingSub', lang)} />
            <View style={[s.rowExtra, s.chipRow]}>
              {STORY_COLLECTIONS.map(({ id, label, icon }) => (
                <Chip key={id} label={t(label, lang)} icon={icon}
                  active={selectedStoryCollections.includes(id)}
                  onPress={() => handleStoryCollectionToggle(id)} />
              ))}
            </View>
          </Section>
        )}
      </ScrollView>

      {/* ── Alt paneller (tek Modal; iOS'ta iç içe Modal açma) ── */}
      <Modal
        visible={sheet !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSheet(null)}
      >
        {/* Keeps the name field above the keyboard, which opens with the sheet. */}
        <KeyboardAvoidingView style={s.overlay} behavior="padding">
        <TouchableOpacity style={s.overlayTap} activeOpacity={1} onPress={() => setSheet(null)}>
          <TouchableOpacity activeOpacity={1} style={s.sheet} onPress={() => {}}>
            <View style={s.grabber} />

            {sheet === 'name' && (
              <>
                <Text style={s.sheetTitle}>{t('profileEditName', lang)}</Text>
                <Text style={s.sheetSub}>{t('profileAddNameHint', lang)}</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  placeholder={t('profileNamePlaceholder', lang)}
                  placeholderTextColor={c.textSecondary}
                  autoFocus
                  maxLength={40}
                  returnKeyType="done"
                  onSubmitEditing={saveName}
                  style={s.input}
                />
                <View style={s.sheetActions}>
                  <TouchableOpacity style={s.btnGhost} onPress={() => setSheet(null)}>
                    <Text style={s.btnGhostText}>{t('profileCancel', lang)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.btnPrimary} onPress={saveName}>
                    <Text style={s.btnPrimaryText}>{t('profileSave', lang)}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {sheet === 'interests' && (
              <>
                <Text style={s.sheetTitle}>{t('profileInterests', lang)}</Text>
                <Text style={s.sheetSub}>{t('profileInterestsSub', lang)}</Text>
                <View style={s.chipRow}>
                  {parentCategories.map((p) => {
                    const id = Number(p.id);
                    return (
                      <CategoryPill
                        key={id}
                        label={p.name}
                        categoryName={p.raw_name || p.name}
                        active={selectedCategories.includes(id)}
                        isDark={isDark}
                        inline
                        onPress={() => toggleSelectedCategory(id)}
                      />
                    );
                  })}
                </View>
                <TouchableOpacity style={s.btnPrimaryWide} activeOpacity={0.85} onPress={() => setSheet(null)}>
                  <Text style={s.btnPrimaryWideText}>{t('profileDone', lang)}</Text>
                </TouchableOpacity>
              </>
            )}

            {sheet === 'language' && (
              <>
                <Text style={[s.sheetTitle, { marginBottom: 8 }]}>{t('languageLabel', lang)}</Text>
                {LANGUAGES.map((l, i) => (
                  <TouchableOpacity
                    key={l.code}
                    style={[s.langRow, i > 0 && s.divider]}
                    onPress={() => { setLang(l.code); setSheet(null); }}
                  >
                    <Text style={s.langText}>{l.label}</Text>
                    {lang === l.code ? <Ionicons name="checkmark" size={20} color={c.petrol} /> : null}
                  </TouchableOpacity>
                ))}
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

export default ProfileScreen;
