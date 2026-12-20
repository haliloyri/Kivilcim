import React, { useEffect, useState } from 'react';
import {
  Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import LucideIcon from '../components/icons/LucideIcon';
import { BackHeader, useLibraryTheme } from '../components/library/LibraryParts';
import { BigButton } from '../components/yolum/YolumParts';
import useYolum from '../hooks/useYolum';
import { routeCoverFor } from '../features/achievements/visuals';

const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

export const routeDone = (route) => route.steps.filter((step) => step.status === 'completed').length;

// Yolunu seç: the active route is marked Aktif, the draft Seçildi. Only a
// successful save changes the active route; back, cancel and a failed save
// keep the old one. Every route keeps its own progress.
const YolumRoutesScreen = ({ navigation }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const insets = useSafeAreaInsets();
  const { routes, routeId, changeRoute } = useYolum(navigation);
  const [draft, setDraft] = useState(routeId);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // The saved route may load after the screen opens.
  useEffect(() => { if (!draft && routeId) setDraft(routeId); }, [draft, routeId]);

  const confirm = async () => {
    if (!draft || saving) return;
    if (draft === routeId) { navigation.goBack(); return; }
    setSaving(true);
    setFailed(false);
    const saved = await changeRoute(draft);
    setSaving(false);
    if (saved) navigation.goBack();
    else setFailed(true);
  };

  const statusOf = (route) => {
    const done = routeDone(route);
    const total = route.steps.length;
    if (route.empty) return t('yolum.unavailable', lang);
    const tag = route.id === routeId ? t('yolum.active', lang) : route.id === draft ? t('yolum.selected', lang) : null;
    const count = route.complete
      ? t('yolum.routeDone', lang)
      : done > 0 || tag ? `${done} / ${total}` : t(total === 1 ? 'yolum.storyCountOne' : 'yolum.storyCount', lang, { count: total });
    return tag ? `${tag} · ${count}` : count;
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('yolum.pickTitle', lang)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 24 }}>
        <Text style={[styles.intro, { color: c.body }]}>{t('yolum.pickBody', lang)}</Text>
        <View accessibilityRole="radiogroup" style={styles.list}>
          {routes.map((route) => {
            const selected = route.id === draft;
            const name = t(`yolumRoute_${route.id}`, lang);
            const question = t(`yolumRouteQuestion_${route.id}`, lang);
            const status = statusOf(route);
            return (
              <Pressable
                key={route.id}
                accessibilityRole="radio"
                accessibilityLabel={`${name}, ${question}, ${status}`}
                accessibilityState={{ checked: selected, disabled: route.empty }}
                disabled={route.empty}
                onPress={() => { setDraft(route.id); setFailed(false); }}
                style={({ pressed }) => [styles.row, selected && { backgroundColor: c.surface }, pressed && styles.pressed]}
              >
                <Image {...hidden} source={routeCoverFor(route.id)} resizeMode="cover" style={styles.cover} />
                <View style={styles.flex}>
                  <Text style={[styles.name, { color: c.title }]}>{name}</Text>
                  <Text style={[styles.question, { color: c.body }]}>{question}</Text>
                  <Text style={[styles.status, { color: route.id === routeId || selected ? c.accent : c.muted }]}>{status}</Text>
                </View>
                {selected ? <LucideIcon name="CircleCheck" size={22} color={c.accent} /> : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: gutter, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 16) }}>
        {failed ? <Text accessibilityLiveRegion="polite" style={[styles.error, { color: c.accent }]}>{t('yolumSaveError', lang)}</Text> : null}
        <BigButton
          label={failed ? t('yolumRetry', lang) : t('yolum.pickConfirm', lang)}
          onPress={confirm}
          disabled={!draft || saving}
          busy={saving}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  intro: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 20 },
  list: { marginTop: 12, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8, borderRadius: 15, minHeight: 88 },
  cover: { width: 72, height: 72, borderRadius: 10 },
  name: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24 },
  question: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginTop: 2 },
  status: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18, marginTop: 4 },
  error: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 8 },
});

export default YolumRoutesScreen;
