import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, Text, TouchableOpacity, StyleSheet, AppState, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../context/ThemeContext';
import { DAILY_PALETTE } from '../theme/theme';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { useCareerPath } from '../context/CareerPathContext';
import { t } from '../locales/i18n';
import CelebrationHost from '../features/achievements/CelebrationHost';
import DailyLimitHost from '../components/DailyLimitHost';

import OnboardingScreen from '../screens/OnboardingScreen';
import ReadingReminderScreen from '../screens/ReadingReminderScreen';
import HomeScreen from '../screens/HomeScreen';
import StoryDetailScreen from '../screens/StoryDetailScreen';
import PaywallScreen from '../screens/PaywallScreen';
import ProgressScreen from '../screens/ProgressScreen';
import YolumAwardsScreen from '../screens/YolumAwardsScreen';
import YolumHistoryScreen from '../screens/YolumHistoryScreen';
import YolumRoutesScreen from '../screens/YolumRoutesScreen';
import YolumRouteScreen from '../screens/YolumRouteScreen';
import YolumBadgeScreen from '../screens/YolumBadgeScreen';
import YolumJourneyScreen from '../screens/YolumJourneyScreen';
import { FEATURE_FLAGS } from '../config/featureFlags';
import LibraryScreen from '../screens/LibraryScreen';
import LibrarySavedScreen from '../screens/LibrarySavedScreen';
import LibraryStoriesScreen from '../screens/LibraryStoriesScreen';
import LucideIcon from '../components/icons/LucideIcon';
import ProfileScreen from '../screens/ProfileScreen';
import SearchScreen from '../screens/SearchScreen';
import UseInConversationScreen from '../screens/UseInConversationScreen';
import CareerPathSelectionScreen from '../screens/CareerPathSelectionScreen';
import CareerToolkitScreen from '../screens/CareerToolkitScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
export const appNavigationRef = React.createRef();
// The trial offer may only land while the reader sits on a tab — never over the
// reader, the paywall itself, or another full-screen route.
// LibraryHome and YolumHome are their tabs' roots once those stacks are mounted.
const TAB_ROUTE_NAMES = ['HomeTab', 'LibraryTab', 'LibraryHome', 'ProgressTab', 'YolumHome', 'ProfileTab'];
// Tab bar from the navigation design kit: Lucide outline icons on the flat
// page colour, a 1px top divider, accent for the selected tab.
const TAB_ICONS = {
  HomeTab: 'House',
  LibraryTab: 'Library',
  ProgressTab: 'Route',
  ProfileTab: 'UserRound',
};

function TabBarIcon({ name, focused, badge }) {
  const { isDark } = useTheme();
  const palette = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  return (
    <View style={{ width: 32, height: 23, alignItems: 'center', justifyContent: 'center' }}>
      <LucideIcon name={name} size={23} color={focused ? palette.accent : palette.muted} strokeWidth={focused ? 2.1 : 1.65} />
      {badge}
    </View>
  );
}

// Four labels share the bar: larger text than this no longer fits a tab.
const TAB_LABEL_MAX_SCALE = 1.3;

function TabLabel({ focused, children }) {
  const { isDark } = useTheme();
  const palette = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  return (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={TAB_LABEL_MAX_SCALE}
      style={{
        marginTop: 4, fontSize: 11.5, lineHeight: 16,
        color: focused ? palette.accent : palette.muted,
        fontFamily: focused ? 'Inter_700Bold' : 'Inter_400Regular',
      }}
    >
      {children}
    </Text>
  );
}

const LibraryStack = createNativeStackNavigator();

// The Library tab keeps its own back stack: saved stories and one book's or
// one topic's stories open inside it, so the tab bar stays visible.
function LibraryTabStack() {
  return (
    <LibraryStack.Navigator screenOptions={{ headerShown: false }}>
      <LibraryStack.Screen name="LibraryHome" component={LibraryScreen} />
      <LibraryStack.Screen name="LibrarySaved" component={LibrarySavedScreen} />
      <LibraryStack.Screen name="LibraryStories" component={LibraryStoriesScreen} />
    </LibraryStack.Navigator>
  );
}

const YolumStack = createNativeStackNavigator();

// Yolum keeps its own back stack: achievements and reading history open
// inside it, so the tab bar stays visible with Yolum selected.
function YolumTabStack() {
  return (
    <YolumStack.Navigator screenOptions={{ headerShown: false }}>
      <YolumStack.Screen name="YolumHome" component={ProgressScreen} />
      <YolumStack.Screen name="YolumAwards" component={YolumAwardsScreen} />
      <YolumStack.Screen name="YolumHistory" component={YolumHistoryScreen} />
      <YolumStack.Screen name="YolumRoutes" component={YolumRoutesScreen} />
      <YolumStack.Screen name="YolumRoute" component={YolumRouteScreen} />
      <YolumStack.Screen name="YolumBadge" component={YolumBadgeScreen} />
      <YolumStack.Screen name="YolumJourney" component={YolumJourneyScreen} />
    </YolumStack.Navigator>
  );
}

function MainTabs() {
  const { isDark, lang } = useTheme();
  const palette = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const { fontScale } = useWindowDimensions();
  const { unseenEarnedBadgeCount } = useUserData();
  const { unseenPathNodeCount } = useCareerPath();
  // With Yolum on, the dot means "a new rank since you last opened Yolum".
  const showProgressDot = FEATURE_FLAGS.careerPathV1 ? unseenPathNodeCount > 0 : unseenEarnedBadgeCount > 0;
  const insets = useSafeAreaInsets();
  // React Navigation already reserves the device safe area for the tab bar.
  // Cap the custom inset used for sizing so devices with a large home-indicator
  // inset (for example iPhone 17) do not get an oversized empty band below the
  // labels. Android keeps a small minimum for gesture/navigation-bar devices.
  const tabBarInset = Platform.OS === 'android'
    ? Math.max(Math.min(insets.bottom, 12), 8)
    : Math.min(insets.bottom, 12);
  // 58 = 9 top + 23 icon + 4 gap + 16 label + 6 bottom; the label line grows with the text size.
  const barBody = 42 + Math.ceil(16 * Math.min(Math.max(fontScale || 1, 1), TAB_LABEL_MAX_SCALE));
  const tabLabels = {
    HomeTab: t('navHome', lang),
    LibraryTab: t('navLibrary', lang),
    ProgressTab: t(FEATURE_FLAGS.careerPathV1 ? 'navPath' : 'tabProgress', lang),
    ProfileTab: t('navProfile', lang),
  };
  const tabOptions = (name, badge = null) => ({
    tabBarLabel: (props) => <TabLabel {...props}>{tabLabels[name]}</TabLabel>,
    tabBarAccessibilityLabel: tabLabels[name],
    tabBarIcon: ({ focused }) => <TabBarIcon name={TAB_ICONS[name]} focused={focused} badge={badge} />,
  });

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: palette.page,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: palette.divider,
          height: barBody + tabBarInset,
          paddingBottom: tabBarInset + 6,
          paddingTop: 9,
          paddingHorizontal: 7,
          marginBottom: 0,
        },
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.muted,
        tabBarIconStyle: { height: 23 },
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={tabOptions('HomeTab')} />
      <Tab.Screen name="LibraryTab" component={LibraryTabStack} options={tabOptions('LibraryTab')} />
      <Tab.Screen
        name="ProgressTab"
        component={YolumTabStack}
        options={tabOptions('ProgressTab', showProgressDot ? (
          <View style={{
            position: 'absolute', top: -2, right: 2,
            width: 9, height: 9, borderRadius: 5,
            backgroundColor: palette.accent,
            borderWidth: 1.5, borderColor: palette.page,
          }} />
        ) : null)}
      />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={tabOptions('ProfileTab')} />
    </Tab.Navigator>
  );
}

import LaunchScreen from '../screens/LaunchScreen';
import { PENDING_ONBOARDING_PAYWALL_KEY } from '../screens/OnboardingScreen';
import { LAST_OFFER_KEY, shouldOfferPaywall } from '../utils/paywallSchedule';
import { getInstallAt } from '../utils/installGrace';

export default function AppNavigator({ fontsReady = true }) {
  const {
    isOnboarded,
    isPremium,
    isLoadingUserData,
    loadErrorMsg,
    retryUserDataLoad,
    setBadgePresentationBlocked,
  } = useUserData();
  const { errorMsg, refreshStories, storiesLoading } = useStories();
  // Only the first story load holds the launch screen; later reloads (language change) must not unmount the app.
  const storiesLoadedOnce = useRef(false);
  if (!storiesLoading) storiesLoadedOnce.current = true;
  const { isDark } = useTheme();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [activeRouteName, setActiveRouteName] = useState(null);
  const readActiveRouteName = () => setActiveRouteName(appNavigationRef.current?.getCurrentRoute?.()?.name ?? null);

  useEffect(() => {
    setBadgePresentationBlocked('navigation', !isNavigationReady);
    return () => setBadgePresentationBlocked('navigation', false);
  }, [isNavigationReady, setBadgePresentationBlocked]);

  // Post-onboarding Premium offer.
  //
  // OnboardingScreen arms a flag rather than navigating, because completing
  // onboarding swaps the navigator's screen set out from under it. Once the
  // reader lands on a tab, the offer opens. `skip` never arms this flag.
  //
  // Fires once per install and only for a non-premium reader. It also starts
  // the gap before the next scheduled offer (see utils/paywallSchedule.js).
  const onboardingPaywallHandledRef = useRef(false);
  useEffect(() => {
    if (!isOnboarded || !isNavigationReady || isLoadingUserData) return;
    if (onboardingPaywallHandledRef.current) return;
    if (!TAB_ROUTE_NAMES.includes(activeRouteName)) return;

    let cancelled = false;
    (async () => {
      let pending = null;
      try {
        pending = await AsyncStorage.getItem(PENDING_ONBOARDING_PAYWALL_KEY);
      } catch (e) {
        return;
      }
      if (cancelled || pending !== 'true') return;

      onboardingPaywallHandledRef.current = true;
      // Clear first: a crash while the paywall is up must not re-offer forever.
      await AsyncStorage.removeItem(PENDING_ONBOARDING_PAYWALL_KEY).catch(() => {});

      if (isPremium) return;
      await AsyncStorage.setItem(LAST_OFFER_KEY, String(Date.now())).catch(() => {});
      appNavigationRef.current?.navigate('Paywall', {
        reason: 'early_trial',
        source: 'onboarding_complete',
      });
    })();

    return () => { cancelled = true; };
  }, [isOnboarded, isNavigationReady, isLoadingUserData, isPremium, activeRouteName]);

  // Scheduled Premium offer: when the app is opened before noon or in the
  // evening, at most once per OFFER_GAP_DAYS (utils/paywallSchedule.js). The
  // post-onboarding offer above goes first and starts the gap.
  const [foregroundTick, setForegroundTick] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setForegroundTick((n) => n + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isOnboarded || !isNavigationReady || isLoadingUserData || isPremium) return;
    if (!TAB_ROUTE_NAMES.includes(activeRouteName)) return;

    let cancelled = false;
    (async () => {
      try {
        if ((await AsyncStorage.getItem(PENDING_ONBOARDING_PAYWALL_KEY)) === 'true') return;
        const storedLast = Number(await AsyncStorage.getItem(LAST_OFFER_KEY));
        const lastOfferAt = Number.isFinite(storedLast) && storedLast > 0 ? storedLast : getInstallAt();
        if (cancelled || !shouldOfferPaywall({ lastOfferAt, isPremium, isOnboarded })) return;
        await AsyncStorage.setItem(LAST_OFFER_KEY, String(Date.now()));
        appNavigationRef.current?.navigate('Paywall', {
          reason: 'scheduled_offer',
          source: 'scheduled_offer',
        });
      } catch (e) {
        // Storage unavailable: skip the offer rather than risk repeating it.
      }
    })();

    return () => { cancelled = true; };
  }, [isOnboarded, isNavigationReady, isLoadingUserData, isPremium, activeRouteName, foregroundTick]);

  // No minimum display time: leave the launch screen as soon as data, stories and fonts are ready.
  if (isLoadingUserData || !fontsReady || !storiesLoadedOnce.current) {
    return (
      <LaunchScreen
        errorMessage={loadErrorMsg || errorMsg}
        onRetry={() => {
          retryUserDataLoad?.();
          refreshStories?.();
        }}
      />
    ); 
  }

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: DAILY_PALETTE[isDark ? 'dark' : 'light'].page,
    },
  };

  return (
    <>
      <NavigationContainer
        ref={appNavigationRef}
        theme={navTheme}
        onReady={() => {
          setIsNavigationReady(true);
          readActiveRouteName();
        }}
        onStateChange={readActiveRouteName}
      >
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!isOnboarded ? (
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          ) : (
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} />
              <Stack.Screen name="StoryDetail" component={StoryDetailScreen} />
              <Stack.Screen name="UseInConversation" component={UseInConversationScreen} />
              <Stack.Screen name="CareerPathSelection" component={CareerPathSelectionScreen} />
              <Stack.Screen name="CareerToolkit" component={CareerToolkitScreen} />
              <Stack.Screen name="Search" component={SearchScreen} />
              <Stack.Screen name="ReadingReminder" component={ReadingReminderScreen} />
              <Stack.Screen 
                name="Paywall" 
                component={PaywallScreen} 
                options={{ animation: 'slide_from_bottom' }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>

      <CelebrationHost navigationRef={appNavigationRef} navigationReady={isNavigationReady} />
      <DailyLimitHost navigationRef={appNavigationRef} />
    </>
  );
}
