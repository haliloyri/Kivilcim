import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { DAILY_PALETTE } from '../../theme/theme';
import { t } from '../../locales/i18n';

/** Shown instead of the reader while a story's text is fetched, or when it can't be. */
const StoryBodyStatus = ({ missing, title, lang, onBack, onRetry }) => {
  const { isDark } = useTheme();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  return (
    <View style={styles.screen}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('backBtn', lang)} onPress={onBack} style={styles.back}>
        <Ionicons name="arrow-back" size={22} color={c.title} />
      </Pressable>
      <View style={styles.center}>
        <Text accessibilityRole="header" style={[styles.title, { color: c.title }]}>{title}</Text>
        {missing ? (
          <>
            <Text accessibilityLiveRegion="polite" style={[styles.text, { color: c.body }]}>{t('storyNotDownloaded', lang)}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onRetry}
              style={({ pressed }) => [styles.retry, { backgroundColor: c.primary }, pressed && styles.pressed]}
            >
              <Text style={[styles.retryText, { color: c.onPrimary }]}>{t('libRetry', lang)}</Text>
            </Pressable>
          </>
        ) : <ActivityIndicator color={c.accent} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { width: 48, height: 48, marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 18, paddingHorizontal: 28, paddingBottom: 80 },
  title: { fontFamily: 'Lora_700Bold', fontSize: 25, lineHeight: 33, textAlign: 'center' },
  text: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  retry: { minHeight: 50, borderRadius: 15, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  retryText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 },
  pressed: { opacity: 0.7 },
});

export default StoryBodyStatus;
