import './src/utils/devDateShift';
import React, { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import * as Linking from 'expo-linking';
import { LogBox, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { setupNotificationHandler, registerAndSavePushToken, WEEKLY_RECAP_NOTIFICATION_TYPE } from './src/utils/notifications';
import { ANALYTICS_EVENTS, trackEvent, initAnalytics, setAnalyticsContext } from './src/utils/analytics';
import { initAds } from './src/utils/ads';
import { initInstallGrace } from './src/utils/installGrace';
import { getDeviceLang } from './src/utils/locale';

setupNotificationHandler();

// Fontlar
import {
  useFonts,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_400Regular_Italic,
} from '@expo-google-fonts/playfair-display';
import {
  DMSans_400Regular,
  DMSans_500Medium,
} from '@expo-google-fonts/dm-sans';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_400Regular_Italic,
  Inter_500Medium_Italic,
  Inter_700Bold_Italic,
} from '@expo-google-fonts/inter';

// Tema ve Data
import { ThemeProvider } from './src/context/ThemeContext';
import { UserDataProvider, useUserData } from './src/context/UserDataContext';
import { StoriesProvider } from './src/context/StoriesContext';
import { CareerPathProvider } from './src/context/CareerPathContext';
import { AchievementsProvider } from './src/features/achievements/AchievementsContext';
import CareerPromotionModal from './src/components/career/CareerPromotionModal';
import AgendaPageModal from './src/components/career/AgendaPageModal';
import RecoveryPrompt from './src/components/RecoveryPrompt';
import LearningMilestoneModal from './src/components/career/LearningMilestoneModal';
import { appNavigationRef } from './src/navigation/AppNavigator';

// Keep the native launch screen visible until LaunchScreen has drawn its scene.
SplashScreen.preventAutoHideAsync().catch(() => {});
import { initDb, seedData } from './src/db/db';
import { initUserDb } from './src/db/userDb';
import { ensureDeviceSession, claimReferral, getCachedDeviceUserId } from './src/services/supabase';
import { migrateLocalToServer } from './src/services/migrateLocalToServer';
import { findPreviousRecords, removeReplacedAccount } from './src/services/accountLink';
import { initOfflineQueueFlush } from './src/services/offlineQueue';
import { isOnline, onReconnect } from './src/services/connectivity';

// Mağaza ekran görüntüsü çekiminde geliştirici uyarı kutuları karelere girmesin.
if (process.env.EXPO_PUBLIC_STORE_SHOTS === '1') LogBox.ignoreAllLogs();

// Share links (see src/utils/share.js) carry `?s={referrerDeviceId}&st={storyId}&l={lang}`.
// A universal-link tap while the app is installed — or a custom `albor://`
// link — lands here; a store-redirect "cold" install can't deliver these
// params without the website's own deferred-deep-link piece (out of scope
// for this repo), so this only captures attribution for opens that carry them.
const FIRST_OPEN_RECORDED_KEY = '@albor_first_open_recorded';
const REFERRAL_CLAIMED_KEY = '@albor_referral_claimed';

const parseShareAttribution = (url) => {
  if (!url) return null;
  try {
    const { queryParams } = Linking.parse(url);
    const referrerId = queryParams?.s ? String(queryParams.s) : null;
    if (!referrerId) return null;
    return {
      referrerId,
      storyId: queryParams?.st != null ? String(queryParams.st) : null,
      lang: queryParams?.l != null ? String(queryParams.l) : null,
    };
  } catch (e) {
    return null;
  }
};

function Main() {
  const { applyReferralBonus } = useUserData();
  // Records from before a reinstall, waiting for the reader's answer.
  const [previousRecords, setPreviousRecords] = useState(null);

  // Capture share-link attribution: track the open, and (once per device)
  // claim the referral reward through the server RPC — never granted
  // client-side, see applyReferralBonus / claim_referral.
  useEffect(() => {
    const handleIncomingUrl = async (url, { isColdStart = false } = {}) => {
      const attribution = parseShareAttribution(url);
      if (!attribution) return;

      trackEvent(ANALYTICS_EVENTS.SHARE_LINK_OPENED, attribution);

      try {
        const firstOpenAlreadyRecorded = await AsyncStorage.getItem(FIRST_OPEN_RECORDED_KEY);
        if (!firstOpenAlreadyRecorded) {
          await AsyncStorage.setItem(FIRST_OPEN_RECORDED_KEY, '1');
          if (isColdStart) {
            trackEvent(ANALYTICS_EVENTS.INSTALL_FROM_SHARE, attribution);
          }
        }
      } catch (e) {}

      try {
        const alreadyClaimed = await AsyncStorage.getItem(REFERRAL_CLAIMED_KEY);
        if (alreadyClaimed) return;

        const myId = getCachedDeviceUserId() || (await ensureDeviceSession())?.id;
        if (!myId) return; // session not ready yet — retry on the next link open

        if (myId === attribution.referrerId) {
          await AsyncStorage.setItem(REFERRAL_CLAIMED_KEY, '1'); // can't refer yourself, don't keep retrying
          return;
        }

        const result = await claimReferral(attribution);
        await AsyncStorage.setItem(REFERRAL_CLAIMED_KEY, '1');
        if (result.claimed && result.premiumBonusUntil) {
          await applyReferralBonus(result.premiumBonusUntil, attribution);
        }
      } catch (e) {
        console.warn('[referral] claim failed:', e?.message);
      }
    };

    Linking.getInitialURL().then((url) => handleIncomingUrl(url, { isColdStart: true }));
    const subscription = Linking.addEventListener('url', ({ url }) => handleIncomingUrl(url, { isColdStart: false }));
    return () => subscription.remove();
  }, [applyReferralBonus]);

  // Initialize DB and seed data on first run
  useEffect(() => {
    const startup = async () => {
      // Same default as ThemeContext: a different default here would
      // mislabel the language on every first-run event (onboarding included).
      let savedLang = getDeviceLang();
      try {
        const stored = await AsyncStorage.getItem('lang');
        if (stored) {
          savedLang = stored;
        }
      } catch (e) {}
      // Analytics: init as early as possible, then tag every event with lang.
      initAnalytics();
      setAnalyticsContext({ lang: savedLang });
      await initDb();
      await seedData();
      await initUserDb();
      await initInstallGrace();
      initAds().catch(e => console.warn('initAds error:', e?.message));

      // Online membership: reuse the device session or create an anonymous one.
      // Non-blocking — the app runs on local data while Supabase is offline or
      // unreachable, and retries on every reconnect until it succeeds.
      let sessionStarted = false;
      let backfillDone = false;
      let connecting = false;
      const connectToServer = async () => {
        if (backfillDone || connecting) return;
        connecting = true;
        try {
          // Offline: wait for the reconnect. Writes made meanwhile are kept
          // in the offline queue.
          if (!(await isOnline())) return;
          const user = await ensureDeviceSession();
          if (!user) return;
          if (!sessionStarted) {
            sessionStarted = true;
            setAnalyticsContext({ userId: user.id });
            findPreviousRecords().then(setPreviousRecords);
            // Send writes marked pending while offline, then again on every
            // foreground / reconnect.
            initOfflineQueueFlush();
            // Register this device for server-side (Supabase) push notifications
            // and save the Expo push token — no-ops on simulator/Expo Go.
            registerAndSavePushToken(user.id).catch((e) => console.warn('registerAndSavePushToken error:', e?.message));
          }
          // One-time, all-or-nothing backfill of pre-existing local data
          // (favorites, reads, streak, preferences, ...). If it doesn't
          // finish (e.g. the connection drops), the next reconnect retries it.
          const result = await migrateLocalToServer();
          backfillDone = result.migrated || result.reason === 'already_migrated' || result.reason === 'not_live';
          if (backfillDone) {
            stopReconnectWatch();
            removeReplacedAccount();
          }
        } catch (e) {
          console.warn('connectToServer error:', e?.message);
        } finally {
          connecting = false;
        }
      };
      const stopReconnectWatch = onReconnect(connectToServer);
      connectToServer();

      // UserDataProvider schedules reminders after preferences and reading
      // statistics have loaded. Keeping scheduling there prevents a second,
      // incomplete startup pass that can cancel and recreate notifications.
    };
    startup().catch(e => console.error('App.js startup error:', e));
  }, []);

  useEffect(() => {
    const openWeeklyRecap = (response) => {
      if (response?.notification?.request?.content?.data?.type !== WEEKLY_RECAP_NOTIFICATION_TYPE) return;
      const go = (attempt = 0) => {
        if (appNavigationRef.current?.isReady?.()) {
          appNavigationRef.current.navigate('MainTabs', {
            screen: 'ProgressTab',
            params: { screen: 'YolumHome', params: { openWeeklyRecap: Date.now() }, pop: true },
          }, { pop: true });
        } else if (attempt < 20) {
          setTimeout(() => go(attempt + 1), 250);
        }
      };
      go();
    };
    // Cold start: the app was opened by tapping the weekly recap.
    Notifications.getLastNotificationResponseAsync?.().then(openWeeklyRecap).catch(() => {});
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      openWeeklyRecap(response);
      const notification = response?.notification;
      trackEvent(ANALYTICS_EVENTS.NOTIFICATION_OPENED, {
        identifier: notification?.request?.identifier,
        title: notification?.request?.content?.title,
        triggerType: notification?.request?.trigger?.type,
      });
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlayfairDisplay_400Regular_Italic,
    DMSans_400Regular,
    DMSans_500Medium,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    // Real italic faces: iOS does not synthesize italics for custom fonts.
    Inter_400Regular_Italic,
    Inter_500Medium_Italic,
    Inter_700Bold_Italic,
    // Home "story of the day" serif (assets/fonts/lora, SIL OFL).
    Lora_400Regular: require('./assets/fonts/lora/Lora_400Regular.ttf'),
    Lora_400Regular_Italic: require('./assets/fonts/lora/Lora_400Regular_Italic.ttf'),
    Lora_700Bold: require('./assets/fonts/lora/Lora_700Bold.ttf'),
  });

  const [fontTimeout, setFontTimeout] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setFontTimeout(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  const appReady = fontsLoaded || fontTimeout;

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  // LaunchScreen needs no custom font, so it covers the font wait as well.
  return (
    <View style={{ flex: 1 }}>
      <AppNavigator fontsReady={appReady} />
      {appReady && previousRecords ? (
        <RecoveryPrompt records={previousRecords} onClose={() => setPreviousRecords(null)} />
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <UserDataProvider>
          <StoriesProvider>
            <CareerPathProvider>
              <AchievementsProvider>
                <Main />
                <CareerPromotionModal />
                <AgendaPageModal />
                <LearningMilestoneModal />
              </AchievementsProvider>
            </CareerPathProvider>
          </StoriesProvider>
        </UserDataProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
