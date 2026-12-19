import React, { useEffect, useRef, useState } from 'react';
import { Platform, Modal, View, Text, Pressable, TouchableOpacity, StyleSheet, Animated, Easing, Image, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../context/ThemeContext';
import { HOME_PALETTE } from '../theme/theme';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { useCareerPath } from '../context/CareerPathContext';
import { t } from '../locales/i18n';
import BadgeIcon, { BADGE_MAP, BADGE_IMAGES } from '../components/BadgeIcon';
import { BADGE_DEFINITIONS } from '../utils/badges';
import BadgeShareSheet from '../components/BadgeShareSheet';
import { CelebrationCard, CelebrationButton, CelebrationChip, CelebrationQuote, celebrationBackdrop } from '../components/cards/CelebrationCard';

import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';
import StoryDetailScreen from '../screens/StoryDetailScreen';
import PaywallScreen from '../screens/PaywallScreen';
import ProgressScreen from '../screens/ProgressScreen';
import { FEATURE_FLAGS } from '../config/featureFlags';
import LibraryScreen from '../screens/LibraryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SearchScreen from '../screens/SearchScreen';
import UseInConversationScreen from '../screens/UseInConversationScreen';
import CareerPathSelectionScreen from '../screens/CareerPathSelectionScreen';
import CareerToolkitScreen from '../screens/CareerToolkitScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
export const appNavigationRef = React.createRef();
// Intro ends at ~1700 ms (wordmark fade-in) + 1 s hold so the effect is seen in full.
const LAUNCH_MIN_MS = 2700;
// The trial offer may only land while the reader sits on a tab — never over the
// reader, the paywall itself, or another full-screen route.
const TAB_ROUTE_NAMES = ['HomeTab', 'LibraryTab', 'ProgressTab', 'ProfileTab'];
const BADGE_SOUND_ASSET = require('../../assets/sounds/badge.wav');

// Famous quote per badge — shown softly at the bottom of the badge modal and
// appended to the share text. Localized per language. { q: quote, a: author }
const BADGE_QUOTES = {
  tr: {
    first_read:     { q: 'Bin millik yolculuk tek bir adımla başlar.', a: 'Lao Tzu' },
    explorer:       { q: 'Gerçek keşif, yeni manzaralar aramak değil, yeni gözlere sahip olmaktır.', a: 'Marcel Proust' },
    sage:           { q: 'Tek bildiğim, hiçbir şey bilmediğimdir.', a: 'Sokrates' },
    bookworm:       { q: 'Okumak zihne, egzersizin bedene yaptığını yapar.', a: 'Joseph Addison' },
    streak_7:       { q: 'Biz tekrar tekrar yaptığımız şeyiz; mükemmellik bir eylem değil, alışkanlıktır.', a: 'Aristoteles' },
    cat_variety_3:  { q: 'Özel bir yeteneğim yok; sadece tutkuyla meraklıyım.', a: 'Albert Einstein' },
    cat_variety_5:  { q: 'Ne kadar çok okursan o kadar çok bilirsin; ne kadar öğrenirsen o kadar çok yere gidersin.', a: 'Dr. Seuss' },
    cat_variety_10: { q: 'Dünya bir kitaptır; seyahat etmeyenler yalnızca bir sayfasını okur.', a: 'Aziz Augustinus' },
    cat_master_5:   { q: 'Bir şeyi basitçe anlatamıyorsan, onu yeterince anlamamışsındır.', a: 'Albert Einstein' },
    cat_master_10:  { q: 'Mükemmellik küçük şeylerin toplamıdır, ama küçük bir şey değildir.', a: 'Michelangelo' },
    cat_master_25:  { q: 'Ne yaparsan yap, iyi yap.', a: 'Abraham Lincoln' },
    cat_master_50:  { q: 'Dehanın yüzde biri ilham, yüzde doksan dokuzu terdir.', a: 'Thomas Edison' },
    cat_master_100: { q: 'Başarı, küçük çabaların gün be gün tekrarıdır.', a: 'Robert Collier' },
    philosopher:    { q: 'Sorgulanmamış bir hayat yaşanmaya değmez.', a: 'Sokrates' },
    save_5:         { q: 'Kitaplığı olmayan ev, ruhu olmayan bedene benzer.', a: 'Cicero' },
    save_10:        { q: 'Kitaplar, en sessiz ve en sadık dostlardır.', a: 'Charles W. Eliot' },
    save_50:        { q: 'Bir kütüphaneniz ve bir bahçeniz varsa, her şeyiniz var demektir.', a: 'Cicero' },
    save_100:       { q: 'İyi bir kitap, ruhun damıtılmış özüdür.', a: 'Thomas Carlyle' },
    share_1:        { q: 'Bir mum, başka bir mumu yakmakla ışığından bir şey yitirmez.', a: 'Atasözü' },
    share_10:       { q: 'Bilgi, paylaştıkça çoğalan tek hazinedir.', a: 'Atasözü' },
    share_20:       { q: 'Başkalarını aydınlatan, kendi yolunu da aydınlatır.', a: 'Atasözü' },
    share_30:       { q: 'İyi bir fikir, anlatıldıkça büyür.', a: 'Atasözü' },
    share_50:       { q: 'Paylaşılmayan bilgi, yakılmamış bir mum gibidir.', a: 'Atasözü' },
    storyteller:    { q: 'İnsanlar gerçekleri unutur ama iyi bir hikâyeyi asla.', a: 'Atasözü' },
    icebreaker:     { q: 'Her büyük dostluk basit bir merhaba ile başlar.', a: 'Atasözü' },
  },
  en: {
    first_read:     { q: 'A journey of a thousand miles begins with a single step.', a: 'Lao Tzu' },
    explorer:       { q: 'The real voyage of discovery consists not in seeking new landscapes, but in having new eyes.', a: 'Marcel Proust' },
    sage:           { q: 'The only thing I know is that I know nothing.', a: 'Socrates' },
    bookworm:       { q: 'Reading is to the mind what exercise is to the body.', a: 'Joseph Addison' },
    streak_7:       { q: 'We are what we repeatedly do. Excellence, then, is not an act but a habit.', a: 'Aristotle' },
    cat_variety_3:  { q: 'I have no special talent. I am only passionately curious.', a: 'Albert Einstein' },
    cat_variety_5:  { q: 'The more that you read, the more things you will know. The more that you learn, the more places you\'ll go.', a: 'Dr. Seuss' },
    cat_variety_10: { q: 'The world is a book, and those who do not travel read only one page.', a: 'Saint Augustine' },
    cat_master_5:   { q: 'If you can\'t explain it simply, you don\'t understand it well enough.', a: 'Albert Einstein' },
    cat_master_10:  { q: 'Perfection is made up of trifles, but perfection is no trifle.', a: 'Michelangelo' },
    cat_master_25:  { q: 'Whatever you are, be a good one.', a: 'Abraham Lincoln' },
    cat_master_50:  { q: 'Genius is one percent inspiration and ninety-nine percent perspiration.', a: 'Thomas Edison' },
    cat_master_100: { q: 'Success is the sum of small efforts repeated day in and day out.', a: 'Robert Collier' },
    philosopher:    { q: 'The unexamined life is not worth living.', a: 'Socrates' },
    save_5:         { q: 'A room without books is like a body without a soul.', a: 'Cicero' },
    save_10:        { q: 'Books are the quietest and most constant of friends.', a: 'Charles W. Eliot' },
    save_50:        { q: 'If you have a garden and a library, you have everything you need.', a: 'Cicero' },
    save_100:       { q: 'A good book is the purest essence of a human soul.', a: 'Thomas Carlyle' },
    share_1:        { q: 'A candle loses nothing by lighting another candle.', a: 'Proverb' },
    share_10:       { q: 'Knowledge is the only treasure that grows when shared.', a: 'Proverb' },
    share_20:       { q: 'Those who light the way for others also light their own path.', a: 'Proverb' },
    share_30:       { q: 'A good idea grows each time it is shared.', a: 'Proverb' },
    share_50:       { q: 'Knowledge not shared is like a candle never lit.', a: 'Proverb' },
    storyteller:    { q: 'People forget facts, but they never forget a good story.', a: 'Proverb' },
    icebreaker:     { q: 'Every great friendship begins with a simple hello.', a: 'Proverb' },
  },
  es: {
    first_read:     { q: 'Un viaje de mil millas comienza con un solo paso.', a: 'Lao-Tse' },
    explorer:       { q: 'El verdadero viaje de descubrimiento no consiste en buscar nuevos paisajes, sino en tener nuevos ojos.', a: 'Marcel Proust' },
    sage:           { q: 'Solo sé que no sé nada.', a: 'Sócrates' },
    bookworm:       { q: 'La lectura es a la mente lo que el ejercicio al cuerpo.', a: 'Joseph Addison' },
    streak_7:       { q: 'Somos lo que hacemos repetidamente. La excelencia, entonces, no es un acto, sino un hábito.', a: 'Aristóteles' },
    cat_variety_3:  { q: 'No tengo ningún talento especial. Solo soy apasionadamente curioso.', a: 'Albert Einstein' },
    cat_variety_5:  { q: 'Cuanto más leas, más cosas sabrás. Cuanto más aprendas, a más lugares irás.', a: 'Dr. Seuss' },
    cat_variety_10: { q: 'El mundo es un libro, y quienes no viajan leen solo una página.', a: 'San Agustín' },
    cat_master_5:   { q: 'Si no puedes explicarlo de forma sencilla, no lo entiendes lo suficiente.', a: 'Albert Einstein' },
    cat_master_10:  { q: 'La perfección se compone de pequeñeces, pero la perfección no es una pequeñez.', a: 'Miguel Ángel' },
    cat_master_25:  { q: 'Hagas lo que hagas, hazlo bien.', a: 'Abraham Lincoln' },
    cat_master_50:  { q: 'El genio es uno por ciento inspiración y noventa y nueve por ciento transpiración.', a: 'Thomas Edison' },
    cat_master_100: { q: 'El éxito es la suma de pequeños esfuerzos repetidos día tras día.', a: 'Robert Collier' },
    philosopher:    { q: 'Una vida sin examen no merece ser vivida.', a: 'Sócrates' },
    save_5:         { q: 'Una habitación sin libros es como un cuerpo sin alma.', a: 'Cicerón' },
    save_10:        { q: 'Los libros son los amigos más silenciosos y constantes.', a: 'Charles W. Eliot' },
    save_50:        { q: 'Si tienes un jardín y una biblioteca, tienes todo lo que necesitas.', a: 'Cicerón' },
    save_100:       { q: 'Un buen libro es la esencia más pura del alma humana.', a: 'Thomas Carlyle' },
    share_1:        { q: 'Una vela no pierde nada por encender otra vela.', a: 'Proverbio' },
    share_10:       { q: 'El conocimiento es el único tesoro que crece al compartirlo.', a: 'Proverbio' },
    share_20:       { q: 'Quien ilumina el camino de los demás, también ilumina el suyo.', a: 'Proverbio' },
    share_30:       { q: 'Una buena idea crece cada vez que se comparte.', a: 'Proverbio' },
    share_50:       { q: 'El conocimiento que no se comparte es como una vela sin encender.', a: 'Proverbio' },
    storyteller:    { q: 'La gente olvida los hechos, pero nunca una buena historia.', a: 'Proverbio' },
    icebreaker:     { q: 'Toda gran amistad comienza con un simple hola.', a: 'Proverbio' },
  },
  de: {
    first_read:     { q: 'Eine Reise von tausend Meilen beginnt mit einem einzigen Schritt.', a: 'Laotse' },
    explorer:       { q: 'Die wahre Entdeckungsreise besteht nicht darin, neue Landschaften zu suchen, sondern mit neuen Augen zu sehen.', a: 'Marcel Proust' },
    sage:           { q: 'Ich weiß, dass ich nichts weiß.', a: 'Sokrates' },
    bookworm:       { q: 'Lesen ist für den Geist, was Bewegung für den Körper ist.', a: 'Joseph Addison' },
    streak_7:       { q: 'Wir sind, was wir wiederholt tun. Exzellenz ist daher keine Tat, sondern eine Gewohnheit.', a: 'Aristoteles' },
    cat_variety_3:  { q: 'Ich habe keine besondere Begabung, ich bin nur leidenschaftlich neugierig.', a: 'Albert Einstein' },
    cat_variety_5:  { q: 'Je mehr du liest, desto mehr wirst du wissen. Je mehr du lernst, desto mehr Orte wirst du sehen.', a: 'Dr. Seuss' },
    cat_variety_10: { q: 'Die Welt ist ein Buch. Wer nie reist, sieht nur eine Seite davon.', a: 'Augustinus' },
    cat_master_5:   { q: 'Wenn du es nicht einfach erklären kannst, hast du es nicht gut genug verstanden.', a: 'Albert Einstein' },
    cat_master_10:  { q: 'Vollkommenheit besteht aus Kleinigkeiten, doch Vollkommenheit ist keine Kleinigkeit.', a: 'Michelangelo' },
    cat_master_25:  { q: 'Was auch immer du tust, mach es gut.', a: 'Abraham Lincoln' },
    cat_master_50:  { q: 'Genie ist ein Prozent Inspiration und neunundneunzig Prozent Transpiration.', a: 'Thomas Edison' },
    cat_master_100: { q: 'Erfolg ist die Summe kleiner Anstrengungen, die sich Tag für Tag wiederholen.', a: 'Robert Collier' },
    philosopher:    { q: 'Ein Leben ohne Selbstprüfung ist nicht lebenswert.', a: 'Sokrates' },
    save_5:         { q: 'Ein Raum ohne Bücher ist wie ein Körper ohne Seele.', a: 'Cicero' },
    save_10:        { q: 'Bücher sind die stillsten und treuesten Freunde.', a: 'Charles W. Eliot' },
    save_50:        { q: 'Wenn du einen Garten und eine Bibliothek hast, hast du alles, was du brauchst.', a: 'Cicero' },
    save_100:       { q: 'Ein gutes Buch ist die reinste Essenz einer menschlichen Seele.', a: 'Thomas Carlyle' },
    share_1:        { q: 'Eine Kerze verliert nichts, wenn sie eine andere Kerze entzündet.', a: 'Sprichwort' },
    share_10:       { q: 'Wissen ist der einzige Schatz, der wächst, wenn man ihn teilt.', a: 'Sprichwort' },
    share_20:       { q: 'Wer anderen den Weg leuchtet, erhellt auch den eigenen.', a: 'Sprichwort' },
    share_30:       { q: 'Eine gute Idee wächst, je öfter man sie erzählt.', a: 'Sprichwort' },
    share_50:       { q: 'Ungeteiltes Wissen ist wie eine Kerze, die nie angezündet wurde.', a: 'Sprichwort' },
    storyteller:    { q: 'Menschen vergessen Fakten, aber niemals eine gute Geschichte.', a: 'Sprichwort' },
    icebreaker:     { q: 'Jede große Freundschaft beginnt mit einem einfachen Hallo.', a: 'Sprichwort' },
  },
};

// Pick a badge's quote in the active language, falling back to English (then
// Turkish) so the modal and share card never render an empty quote.
const getBadgeQuote = (id, lang) => {
  if (!id) return null;
  const table = BADGE_QUOTES[lang] || BADGE_QUOTES.en;
  return table[id] || BADGE_QUOTES.en[id] || BADGE_QUOTES.tr[id] || null;
};

const TAB_ICONS = {
  HomeTab: require('../../assets/tabs/kesfet.png'),
  LibraryTab: require('../../assets/tabs/kutuphane.png'),
  ProgressTab: require('../../assets/tabs/ritim.png'),
  ProfileTab: require('../../assets/tabs/profil.png'),
};

// Illustrated tab icon. When selected, only the image gets the frame from the
// navigation icon spec: an amber outer border, a tinted face and a thin petrol
// inset line.
function TabBarIcon({ source, focused, badge }) {
  const { isDark } = useTheme();
  const palette = HOME_PALETTE[isDark ? 'dark' : 'light'];
  return (
    <View style={{ width: 58, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      {focused ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', width: 46, height: 40,
            borderRadius: 11, borderWidth: 1.5, borderColor: palette.amber,
            backgroundColor: `${palette.amber}${isDark ? '1F' : '14'}`,
          }}
        >
          <View style={{
            position: 'absolute', top: 2.5, bottom: 2.5, left: 2.5, right: 2.5,
            borderRadius: 8, borderWidth: StyleSheet.hairlineWidth * 2,
            borderColor: palette.petrol, opacity: 0.55,
          }} />
        </View>
      ) : null}
      <Image source={source} style={{ width: 30, height: 30 }} resizeMode="contain" />
      {badge}
    </View>
  );
}

function TabLabel({ focused, color, children }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text numberOfLines={1} style={{ marginTop: 2, fontSize: 11.5, letterSpacing: 0.2, color, fontFamily: focused ? 'Inter_700Bold' : 'Inter_500Medium' }}>
        {children}
      </Text>
    </View>
  );
}

function MainTabs() {
  const { isDark, lang } = useTheme();
  const palette = HOME_PALETTE[isDark ? 'dark' : 'light'];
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

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: palette.background,
          borderTopWidth: 1,
          borderTopColor: palette.hairline,
          height: 78 + tabBarInset,
          paddingBottom: tabBarInset + 2,
          paddingTop: 6,
          marginBottom: 0,
        },
        // Same label color in both states; the selected label is only bold.
        tabBarActiveTintColor: palette.textSecondary,
        tabBarInactiveTintColor: palette.textSecondary,
        tabBarIconStyle: {
          marginTop: 2,
          height: 40,
        },
      }}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={HomeScreen} 
        options={{ 
          tabBarLabel: (props) => <TabLabel {...props}>{t('tabHome', lang)}</TabLabel>,
          tabBarAccessibilityLabel: t('tabHome', lang),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon source={TAB_ICONS.HomeTab} focused={focused} />
          ),
        }}
      />
      <Tab.Screen 
        name="LibraryTab" 
        component={LibraryScreen} 
        options={{ 
          tabBarLabel: (props) => <TabLabel {...props}>{t('tabLibrary', lang)}</TabLabel>,
          tabBarAccessibilityLabel: t('tabLibrary', lang),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon source={TAB_ICONS.LibraryTab} focused={focused} />
          ),
        }}
      />
      <Tab.Screen 
        name="ProgressTab" 
        component={ProgressScreen} 
        options={{ 
          tabBarLabel: (props) => <TabLabel {...props}>{t(FEATURE_FLAGS.careerPathV1 ? 'tabMyPath' : 'tabProgress', lang)}</TabLabel>,
          tabBarAccessibilityLabel: t(FEATURE_FLAGS.careerPathV1 ? 'tabMyPath' : 'tabProgress', lang),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon
              source={TAB_ICONS.ProgressTab}
              focused={focused}
              badge={showProgressDot ? (
                <View style={{
                  position: 'absolute', top: 1, right: 8,
                  width: 9, height: 9, borderRadius: 5,
                  backgroundColor: palette.amber,
                  borderWidth: 1.5, borderColor: palette.background,
                }} />
              ) : null}
            />
          ),
        }}
      />
      <Tab.Screen 
        name="ProfileTab" 
        component={ProfileScreen} 
        options={{ 
          tabBarLabel: (props) => <TabLabel {...props}>{t('tabProfile', lang)}</TabLabel>,
          tabBarAccessibilityLabel: t('tabProfile', lang),
          tabBarIcon: ({ focused }) => (
            <TabBarIcon source={TAB_ICONS.ProfileTab} focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

import LaunchScreen from '../screens/LaunchScreen';
import { PENDING_ONBOARDING_PAYWALL_KEY } from '../screens/OnboardingScreen';
import { LAST_OFFER_KEY, shouldOfferPaywall } from '../utils/paywallSchedule';
import { getInstallAt } from '../utils/installGrace';

export default function AppNavigator() {
  const {
    isOnboarded,
    isPremium,
    totalReads,
    categoryStats,
    isLoadingUserData,
    loadErrorMsg,
    retryUserDataLoad,
    activeBadgeModal,
    closeBadgeModal,
    userProfile,
    isBadgeCollectionCompletionVisible,
    closeBadgeCollectionCompletionModal,
    setBadgePresentationBlocked,
  } = useUserData();
  const { errorMsg, refreshStories } = useStories();
  const { colors, lang, isDark } = useTheme();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  // Native splash is a static image; keep the animated launch screen up long
  // enough for its intro to play even when data loads instantly.
  const [launchHold, setLaunchHold] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLaunchHold(false), LAUNCH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);
  const [activeRouteName, setActiveRouteName] = useState(null);
  const readActiveRouteName = () => setActiveRouteName(appNavigationRef.current?.getCurrentRoute?.()?.name ?? null);
  const modalAnim = useRef(new Animated.Value(0)).current;
  const iconAnim = useRef(new Animated.Value(0.7)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const soundRef = useRef(null);
  const [shareSheetBadge, setShareSheetBadge] = useState(null);

  useEffect(() => {
    setBadgePresentationBlocked('navigation', !isNavigationReady);
    return () => setBadgePresentationBlocked('navigation', false);
  }, [isNavigationReady, setBadgePresentationBlocked]);

  useEffect(() => {
    setBadgePresentationBlocked('badge_share_sheet', !!shareSheetBadge);
    return () => setBadgePresentationBlocked('badge_share_sheet', false);
  }, [shareSheetBadge, setBadgePresentationBlocked]);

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

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.remove();
        soundRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const triggerCelebrationFeedback = async () => {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.warn('Haptic feedback failed:', error);
      }

      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
        });

        if (soundRef.current) {
          soundRef.current.remove();
          soundRef.current = null;
        }

        const sound = createAudioPlayer(BADGE_SOUND_ASSET);
        sound.volume = 0.35;
        soundRef.current = sound;
        sound.addListener('playbackStatusUpdate', (status) => {
          if (!status.isLoaded) return;
          if (status.didJustFinish) {
            sound.remove();
            if (soundRef.current === sound) soundRef.current = null;
          }
        });
        sound.play();
      } catch (error) {
        console.warn('Badge sound playback failed:', error);
      }
    };

    if (!activeBadgeModal) {
      modalAnim.setValue(0);
      iconAnim.setValue(0.7);
      confettiAnim.setValue(0);
      return;
    }

    const isEarnedCelebration = activeBadgeModal.presentation === 'earned';
    if (isEarnedCelebration) triggerCelebrationFeedback();

    Animated.parallel([
      Animated.timing(modalAnim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.spring(iconAnim, {
          toValue: 1.18,
          speed: 16,
          bounciness: 9,
          useNativeDriver: true,
        }),
        Animated.spring(iconAnim, {
          toValue: 1,
          speed: 14,
          bounciness: 6,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(confettiAnim, {
        toValue: isEarnedCelebration ? 1 : 0,
        duration: isEarnedCelebration ? 1000 : 1,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeBadgeModal, modalAnim, iconAnim, confettiAnim]);

  const cardScale = modalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1],
  });

  const cardOpacity = modalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  if (isLoadingUserData || launchHold) {
    return (
      <LaunchScreen
        status="user"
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
      background: colors.background,
    },
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      ...celebrationBackdrop(isDark),
    },
    confettiLayer: {
      ...StyleSheet.absoluteFillObject,
      pointerEvents: 'none',
    },
    confettiPiece: {
      position: 'absolute',
      top: 8,
      width: 8,
      height: 14,
      borderRadius: 2,
    },
  });

  const modalMeta = activeBadgeModal
    ? (BADGE_MAP[activeBadgeModal.id] || { icon: 'trophy', colors: ['#C89B3C', '#8C701B'] })
    : null;
  const modalQuote = getBadgeQuote(activeBadgeModal?.id, lang);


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
              <Stack.Screen 
                name="Paywall" 
                component={PaywallScreen} 
                options={{ animation: 'slide_from_bottom' }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>

      <Modal
        visible={!!activeBadgeModal}
        transparent
        animationType="fade"
        onRequestClose={closeBadgeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeBadgeModal} />
          {activeBadgeModal && (
            <Animated.View style={{ width: '100%', alignItems: 'center', opacity: cardOpacity, transform: [{ scale: cardScale }] }}>
              <CelebrationCard
                locked={!activeBadgeModal.earned}
                onClose={closeBadgeModal}
                closeLabel={t('badgeModalClose', lang)}
                bandChildren={activeBadgeModal.earned ? (
                  <View style={styles.confettiLayer}>
                    {[0, 1, 2, 3, 4, 5].map((i) => {
                      const startX = 26 + i * 44;
                      const drift = (i % 2 === 0 ? -1 : 1) * (10 + i * 2);
                      const translateY = confettiAnim.interpolate({ inputRange: [0, 1], outputRange: [-18, 130 + i * 8] });
                      const translateX = confettiAnim.interpolate({ inputRange: [0, 1], outputRange: [0, drift] });
                      const rotate = confettiAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', i % 2 === 0 ? '-190deg' : '190deg'] });
                      const opacity = confettiAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 1, 0] });
                      return (
                        <Animated.View
                          key={`confetti-${i}`}
                          style={[
                            styles.confettiPiece,
                            {
                              left: startX,
                              backgroundColor: i % 2 ? '#F5F1E8' : colors.dawn,
                              opacity,
                              transform: [{ translateY }, { translateX }, { rotate }],
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                ) : undefined}
                emblem={(
                  <Animated.View style={{ width: '100%', height: '100%', transform: [{ scale: iconAnim }] }}>
                    {BADGE_IMAGES[activeBadgeModal.id] ? (
                      <>
                        <Image
                          source={BADGE_IMAGES[activeBadgeModal.id]}
                          resizeMode="cover"
                          style={{ width: '100%', height: '100%', borderRadius: 55, opacity: activeBadgeModal.earned ? 1 : 0.34 }}
                        />
                        {!activeBadgeModal.earned && (
                          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
                            <Ionicons name="lock-closed-outline" size={30} color={colors.textSecondary} />
                          </View>
                        )}
                      </>
                    ) : (
                      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 55, backgroundColor: colors.heroSurface }}>
                        <Ionicons
                          name={activeBadgeModal.earned ? modalMeta.icon : 'lock-closed-outline'}
                          size={44}
                          color={activeBadgeModal.earned ? colors.dawn : colors.textSecondary}
                        />
                      </View>
                    )}
                  </Animated.View>
                )}
                kicker={activeBadgeModal.earned ? t('badgeModalKickerEarned', lang) : t('badgeModalKicker', lang)}
                title={t(activeBadgeModal.titleKey, lang)}
                subtitle={t(activeBadgeModal.subKey, lang)}
                description={t(activeBadgeModal.descKey, lang)}
                actions={activeBadgeModal.earned ? (
                  <>
                    <CelebrationButton
                      variant="primary"
                      icon="share-social-outline"
                      label={t('shareBtn', lang)}
                      onPress={() => {
                        const b = activeBadgeModal;
                        setBadgePresentationBlocked('badge_share_sheet', true);
                        closeBadgeModal();
                        setTimeout(() => setShareSheetBadge(b), 320);
                      }}
                    />
                    <CelebrationButton variant="text" label={t('badgeModalClose', lang)} onPress={closeBadgeModal} />
                  </>
                ) : (
                  <CelebrationButton variant="secondary" tone="primary" label={t('badgeModalClose', lang)} onPress={closeBadgeModal} />
                )}
              >
                <CelebrationChip
                  tone={activeBadgeModal.earned ? 'success' : 'muted'}
                  icon={activeBadgeModal.earned ? 'checkmark' : 'lock-closed-outline'}
                  label={activeBadgeModal.earned ? t('badgeModalEarned', lang) : t('badgeModalLocked', lang)}
                />
                {modalQuote ? <CelebrationQuote quote={modalQuote.q} author={modalQuote.a} /> : null}
              </CelebrationCard>
            </Animated.View>
          )}
        </View>
      </Modal>

      <Modal
        visible={isBadgeCollectionCompletionVisible}
        transparent
        animationType="fade"
        onRequestClose={closeBadgeCollectionCompletionModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeBadgeCollectionCompletionModal} />
          <CelebrationCard
            onClose={closeBadgeCollectionCompletionModal}
            closeLabel={t('badgeModalClose', lang)}
            emblem={(
              <View style={{ flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRadius: 55, backgroundColor: colors.heroSurface }}>
                <Ionicons name="trophy-outline" size={46} color={colors.dawn} />
              </View>
            )}
            kicker={t('badgeCollectionCompleteKicker', lang)}
            title={t('badgeCollectionCompleteTitle', lang)}
            subtitle={t('badgeCollectionCompleteSub', lang)}
            description={t('badgeCollectionCompleteDesc', lang)}
            stats={[
              { value: BADGE_DEFINITIONS.length, label: t('badgeStatBadges', lang) },
              { value: totalReads, label: t('badgeStatStories', lang) },
              { value: Object.keys(categoryStats || {}).length, label: t('badgeStatCategories', lang) },
            ]}
            actions={(
              <CelebrationButton variant="primary" label={t('badgeCollectionCompleteClose', lang)} onPress={closeBadgeCollectionCompletionModal} />
            )}
          />
        </View>
      </Modal>

      <BadgeShareSheet
        visible={!!shareSheetBadge}
        badge={shareSheetBadge}
        name={userProfile?.displayName}
        quote={getBadgeQuote(shareSheetBadge?.id, lang)}
        onClose={() => {
          setShareSheetBadge(null);
          setBadgePresentationBlocked('badge_share_sheet', false);
        }}
      />
    </>
  );
}
