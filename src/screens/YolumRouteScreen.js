import React from 'react';
import {
  Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import LucideIcon from '../components/icons/LucideIcon';
import { BackHeader, useLibraryTheme } from '../components/library/LibraryParts';
import { BigButton, CenterMessage } from '../components/yolum/YolumParts';
import useYolum from '../hooks/useYolum';
import { ProgressBar } from '../features/achievements/AchievementParts';
import { routeCoverFor } from '../features/achievements/visuals';
import { routeDone } from './YolumRoutesScreen';

const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

// Seçtiğim yol: the route in its own order. Finished stops show a check, the
// next one is bold. Opening a story follows the app's access rules.
const YolumRouteScreen = ({ navigation, route: navRoute }) => {
  const { c, isDark, lang, gutter, width } = useLibraryTheme();
  const insets = useSafeAreaInsets();
  const { routes, routeId, openStory } = useYolum(navigation);
  const id = navRoute?.params?.routeId || routeId;
  const route = routes.find((item) => item.id === id) || null;
  const pick = () => navigation.navigate('YolumRoutes');

  if (!route || route.empty) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
        <BackHeader title={t('yolum.selectedRoute', lang)} onBack={() => navigation.goBack()} />
        <View style={{ paddingHorizontal: gutter }}>
          <CenterMessage icon="Route" title={t('yolum.unavailable', lang)} actionLabel={t('yolum.otherRoutes', lang)} onAction={pick} />
        </View>
      </SafeAreaView>
    );
  }

  const done = routeDone(route);
  const total = route.steps.length;
  const next = route.nextIndex >= 0 ? route.steps[route.nextIndex].story : null;
  const coverWidth = width - gutter * 2;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('yolum.selectedRoute', lang)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 24 }}>
        <Image {...hidden} source={routeCoverFor(route.id)} resizeMode="cover" style={[styles.cover, { width: coverWidth, height: Math.round(coverWidth / 2) }]} />
        <Text accessibilityRole="header" style={[styles.name, { color: c.title }]}>{t(`yolumRoute_${route.id}`, lang)}</Text>
        <Text style={[styles.question, { color: c.body }]}>{t(`yolumRouteQuestion_${route.id}`, lang)}</Text>
        <ProgressBar ratio={total ? done / total : 0} style={styles.bar} />
        <Text style={[styles.count, { color: c.accent }]}>
          {route.complete ? t('yolum.routeProgressDone', lang, { total }) : t('yolum.routeCount', lang, { done, total })}
        </Text>

        <View style={styles.steps}>
          {route.steps.map((step) => {
            const isDone = step.status === 'completed';
            const isNext = step.status === 'next';
            const state = isDone ? t('yolum.stepDone', lang) : isNext ? t('yolum.stepNext', lang) : null;
            return (
              <Pressable
                key={step.story.story_id}
                accessibilityRole="button"
                accessibilityLabel={[step.story.title, state].filter(Boolean).join(', ')}
                onPress={() => openStory(step.story, 'path')}
                style={({ pressed }) => [styles.step, pressed && styles.pressed]}
              >
                <LucideIcon name={isDone ? 'CircleCheck' : 'BookOpen'} size={24} color={isDone || isNext ? c.accent : c.muted} />
                <Text style={[styles.stepTitle, { color: c.title, fontFamily: isNext ? 'Inter_700Bold' : 'Inter_400Regular' }]}>{step.story.title}</Text>
                <LucideIcon name="ChevronRight" size={18} color={c.body} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: gutter, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 16) }}>
        {route.complete
          ? <BigButton label={t('yolum.newRoute', lang)} onPress={pick} />
          : <BigButton label={t('yolum.readNext', lang)} onPress={() => openStory(next, 'path')} />}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  cover: { borderRadius: 15, marginTop: 20 },
  name: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 38, marginTop: 20 },
  question: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 4 },
  bar: { marginTop: 18 },
  count: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 19, marginTop: 10 },
  steps: { marginTop: 12 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingVertical: 8 },
  stepTitle: { flex: 1, fontSize: 15, lineHeight: 21 },
});

export default YolumRouteScreen;
